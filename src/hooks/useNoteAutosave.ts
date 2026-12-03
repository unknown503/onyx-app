import { router, useFocusEffect } from 'expo-router';
import { type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler } from 'react-native';

import { runSerializedSave, saveNote } from '../db/notes';
import { trashWithUndo } from '../utils/noteActions';
import type { NoteDraft, NoteSaveStatus } from '../types';

const SAVE_DEBOUNCE_MS = 280;
const SAVED_VISIBLE_MS = 2000;

type Phase = 'editing' | 'leaving' | 'trashing' | 'error';

type Options = {
  db: SQLiteDatabase;
  noteId: string | null;
  initialFolderId: string | null;
  ready: boolean;
};

export function useNoteAutosave({ db, noteId, initialFolderId, ready }: Options) {
  const [status, setStatus] = useState<NoteSaveStatus>('');
  const [updatedAt, setUpdatedAt] = useState('');
  const [phase, setPhase] = useState<Phase>('editing');

  const mountedRef = useRef(true);
  const phaseRef = useRef<Phase>('editing');
  const noteIdRef = useRef<string | null>(noteId);
  const draftRef = useRef<NoteDraft>({
    title: '',
    body: '',
    folderId: initialFolderId,
    pinned: false,
    dirty: false,
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const enqueueSaveRef = useRef<() => void>(() => undefined);

  const go = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  useEffect(() => {
    if (status !== 'Saved') {
      return;
    }
    const timeout = setTimeout(() => setStatus(''), SAVED_VISIBLE_MS);
    return () => clearTimeout(timeout);
  }, [status]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const clearTimer = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
    }
  }, []);

  const isUnsavedEmpty = useCallback(() => {
    const draft = draftRef.current;
    return (
      !noteIdRef.current &&
      draft.title.trim().length === 0 &&
      draft.body.trim().length === 0 &&
      !draft.pinned
    );
  }, []);

  const flushSave = useCallback(async () => {
    const draft = draftRef.current;
    if (!draft.dirty) {
      return;
    }
    if (isUnsavedEmpty()) {
      draftRef.current = { ...draft, dirty: false };
      return;
    }
    if (mountedRef.current) {
      setStatus('Saving');
    }
    try {
      const { id, updatedAt: savedAt } = await saveNote(db, {
        id: noteIdRef.current,
        title: draft.title.trim(),
        body: draft.body.trim(),
        folderId: draft.folderId,
        pinned: draft.pinned,
      });
      noteIdRef.current = id;
      const settled = draftRef.current === draft;
      if (settled) {
        draftRef.current = { ...draft, dirty: false };
      } else {
        enqueueSaveRef.current();
      }
      if (mountedRef.current) {
        setStatus(settled ? 'Saved' : 'Saving');
        setUpdatedAt(savedAt);
      }
    } catch (error) {
      if (mountedRef.current) {
        setStatus('Failed');
      }
      throw error;
    }
  }, [db, isUnsavedEmpty]);

  const enqueueSave = useCallback(() => {
    clearTimer();
    timer.current = setTimeout(() => {
      void runSerializedSave(() => flushSave()).catch(() => undefined);
    }, SAVE_DEBOUNCE_MS);
  }, [clearTimer, flushSave]);

  useEffect(() => {
    enqueueSaveRef.current = enqueueSave;
  }, [enqueueSave]);

  const leave = useCallback(() => {
    if (phaseRef.current === 'leaving' || phaseRef.current === 'trashing') return;
    go('leaving');
    clearTimer();
    runSerializedSave(() => flushSave()).then(
      () => router.back(),
      () => go('error'),
    );
  }, [clearTimer, flushSave, go]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        leave();
        return true;
      });
      const appStateSubscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') {
          return;
        }
        clearTimer();
        void runSerializedSave(() => flushSave()).catch(() => undefined);
      });
      return () => {
        subscription.remove();
        appStateSubscription.remove();
        clearTimer();
        void runSerializedSave(() => flushSave()).catch(() => undefined);
      };
    }, [clearTimer, flushSave, leave]),
  );

  const hydrate = useCallback((draft: Omit<NoteDraft, 'dirty'>, savedAt: string) => {
    draftRef.current = { ...draft, dirty: false };
    setUpdatedAt(savedAt);
  }, []);

  const update = useCallback(
    (partial: Partial<NoteDraft>) => {
      if (!ready || phaseRef.current !== 'editing') {
        return;
      }
      draftRef.current = { ...draftRef.current, ...partial, dirty: true };
      enqueueSave();
    },
    [ready, enqueueSave],
  );

  const trash = useCallback(() => {
    if (isUnsavedEmpty()) {
      leave();
      return;
    }
    if (phaseRef.current !== 'editing') return;
    void (async () => {
      go('trashing');
      clearTimer();
      try {
        await runSerializedSave(async () => {
          await flushSave();
          const id = noteIdRef.current;
          if (id) {
            await trashWithUndo(db, id);
          }
        });
      } catch {
        go('error');
        return;
      }
      draftRef.current = { ...draftRef.current, dirty: false };
      router.back();
    })();
  }, [clearTimer, db, flushSave, go, isUnsavedEmpty, leave]);

  const discardAndLeave = useCallback(() => {
    go('leaving');
    draftRef.current = { ...draftRef.current, dirty: false };
    router.back();
  }, [go]);

  const dismissError = useCallback(() => go('editing'), [go]);

  return {
    draftRef,
    status,
    updatedAt,
    saveErrorOpen: phase === 'error',
    dismissError,
    hydrate,
    update,
    leave,
    trash,
    discardAndLeave,
  };
}
