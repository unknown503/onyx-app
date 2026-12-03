import { router, useFocusEffect } from 'expo-router';
import { type SQLiteDatabase } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler } from 'react-native';

import { runSerializedSave, saveNote } from '../db/notes';
import { trashWithUndo } from '../utils/noteActions';
import type { NoteDraft, NoteSaveStatus } from '../types';

const SAVE_DEBOUNCE_MS = 280;
const SAVED_VISIBLE_MS = 2000;

type Options = {
  db: SQLiteDatabase;
  noteId: string | null;
  initialFolderId: string | null;
  ready: boolean;
};

export function useNoteAutosave({ db, noteId, initialFolderId, ready }: Options) {
  const [status, setStatus] = useState<NoteSaveStatus>('');
  const [updatedAt, setUpdatedAt] = useState('');
  const [saveErrorOpen, setSaveErrorOpen] = useState(false);

  const mountedRef = useRef(true);
  const leavingRef = useRef(false);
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
      if (draftRef.current === draft) {
        draftRef.current = { ...draft, dirty: false };
      } else {
        enqueueSaveRef.current();
      }
      if (mountedRef.current) {
        setStatus('Saved');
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
    if (leavingRef.current) {
      return;
    }
    leavingRef.current = true;
    clearTimer();
    runSerializedSave(() => flushSave()).then(
      () => router.back(),
      () => {
        leavingRef.current = false;
        setSaveErrorOpen(true);
      },
    );
  }, [clearTimer, flushSave]);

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
      if (!ready) {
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
    void (async () => {
      leavingRef.current = true;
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
        leavingRef.current = false;
        setSaveErrorOpen(true);
        return;
      }
      draftRef.current = { ...draftRef.current, dirty: false };
      router.back();
    })();
  }, [clearTimer, db, flushSave, isUnsavedEmpty, leave]);

  const discardAndLeave = useCallback(() => {
    setSaveErrorOpen(false);
    leavingRef.current = true;
    draftRef.current = { ...draftRef.current, dirty: false };
    router.back();
  }, []);

  return {
    draftRef,
    status,
    updatedAt,
    saveErrorOpen,
    setSaveErrorOpen,
    hydrate,
    update,
    leave,
    trash,
    discardAndLeave,
  };
}
