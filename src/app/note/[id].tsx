import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip } from '../../components/Chip/Chip';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { getNote, listFolders, runSerializedSave, saveNote, trashNote } from '../../db/notes';
import { formatWhenLong } from '../../format';
import { styles } from '../../styles/note.styles';
import { colors, spacing } from '../../theme';
import type { Folder, NoteDraft, NoteSaveStatus } from '../../types';

const SAVE_DEBOUNCE_MS = 280;
const TITLE_FADE_START = 20;
const TITLE_FADE_END = 60;

export default function NoteScreen() {
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string; folderId?: string }>();
  const isNew = params.id === 'new';
  const initialFolderId = typeof params.folderId === 'string' ? params.folderId : null;

  const [ready, setReady] = useState(false);
  const [missing, setMissing] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [folderId, setFolderId] = useState<string | null>(isNew ? initialFolderId : null);
  const [pinned, setPinned] = useState(false);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [status, setStatus] = useState<NoteSaveStatus>('');
  const [trashConfirmOpen, setTrashConfirmOpen] = useState(false);
  const [updatedAt, setUpdatedAt] = useState('');
  const [saveErrorOpen, setSaveErrorOpen] = useState(false);

  // Compact title fades into the toolbar as the inline title scrolls out of view.
  const [scrollY] = useState(() => new Animated.Value(0));
  const titleOpacity = scrollY.interpolate({
    inputRange: [TITLE_FADE_START, TITLE_FADE_END],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const titleShift = scrollY.interpolate({
    inputRange: [TITLE_FADE_START, TITLE_FADE_END],
    outputRange: [8, 0],
    extrapolate: 'clamp',
  });

  const mountedRef = useRef(true);
  const leavingRef = useRef(false);
  const noteIdRef = useRef<string | null>(isNew ? null : params.id);
  const draftRef = useRef<NoteDraft>({
    title: '',
    body: '',
    folderId: isNew ? initialFolderId : null,
    pinned: false,
    dirty: false,
  });
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const enqueueSaveRef = useRef<() => void>(() => undefined);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const remember = useCallback((next: NoteDraft, dirty: boolean) => {
    draftRef.current = { ...next, dirty };
  }, []);

  const flushSave = useCallback(async () => {
    const draft = draftRef.current;
    if (!draft.dirty) {
      return;
    }
    const empty =
      !noteIdRef.current &&
      draft.title.trim().length === 0 &&
      draft.body.trim().length === 0 &&
      !draft.pinned;
    if (empty) {
      draftRef.current = { ...draft, dirty: false };
      return;
    }
    if (mountedRef.current) {
      setStatus('Saving');
    }
    try {
      const { id, updatedAt: savedAt } = await saveNote(db, {
        id: noteIdRef.current,
        title: draft.title,
        body: draft.body,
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
  }, [db]);

  const enqueueSave = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
    }
    timer.current = setTimeout(() => {
      void runSerializedSave(() => flushSave()).catch(() => undefined);
    }, SAVE_DEBOUNCE_MS);
  }, [flushSave]);

  useEffect(() => {
    enqueueSaveRef.current = enqueueSave;
  }, [enqueueSave]);

  const leave = useCallback(() => {
    if (leavingRef.current) {
      return;
    }
    leavingRef.current = true;
    if (timer.current) {
      clearTimeout(timer.current);
    }
    runSerializedSave(() => flushSave()).then(
      () => router.back(),
      () => {
        leavingRef.current = false;
        setSaveErrorOpen(true);
      },
    );
  }, [flushSave]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const folderRows = await listFolders(db);
      if (cancelled) {
        return;
      }
      setFolders(folderRows);
      if (!isNew) {
        const note = await getNote(db, params.id);
        if (!note) {
          setMissing(true);
          setReady(true);
          return;
        }
        setTitle(note.title);
        setBody(note.body);
        setFolderId(note.folderId);
        setPinned(note.pinned);
        setUpdatedAt(note.updatedAt);
        draftRef.current = {
          title: note.title,
          body: note.body,
          folderId: note.folderId,
          pinned: note.pinned,
          dirty: false,
        };
      }
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [db, isNew, params.id]);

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
        if (timer.current) {
          clearTimeout(timer.current);
        }
        void runSerializedSave(() => flushSave()).catch(() => undefined);
      });
      return () => {
        subscription.remove();
        appStateSubscription.remove();
        if (timer.current) {
          clearTimeout(timer.current);
        }
        void runSerializedSave(() => flushSave()).catch(() => undefined);
      };
    }, [flushSave, leave]),
  );

  function update(partial: Partial<NoteDraft>) {
    if (!ready) {
      return;
    }
    const next = { ...draftRef.current, ...partial, dirty: true };
    remember(next, true);
    enqueueSave();
  }

  function isUnsavedEmpty() {
    const draft = draftRef.current;
    return (
      !noteIdRef.current &&
      draft.title.trim().length === 0 &&
      draft.body.trim().length === 0 &&
      !draft.pinned
    );
  }

  function onTrashPress() {
    if (isUnsavedEmpty()) {
      leave();
      return;
    }
    setTrashConfirmOpen(true);
  }

  function confirmMoveToTrash() {
    setTrashConfirmOpen(false);
    void (async () => {
      leavingRef.current = true;
      if (timer.current) {
        clearTimeout(timer.current);
      }
      try {
        await runSerializedSave(async () => {
          await flushSave();
          const id = noteIdRef.current;
          if (id) {
            await trashNote(db, id);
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
  }

  function discardAndLeave() {
    setSaveErrorOpen(false);
    leavingRef.current = true;
    draftRef.current = { ...draftRef.current, dirty: false };
    router.back();
  }

  if (missing) {
    return (
      <SafeAreaView style={styles.screen}>
        <Text style={styles.missing}>This note is no longer available.</Text>
        <Pressable onPress={() => router.back()} style={[styles.toolButton, styles.missingBack]}>
          <Text style={styles.backLabel}>Back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.toolbar}>
        <Pressable onPress={leave} style={styles.toolButton}>
          <Text style={styles.backLabel}>Back</Text>
        </Pressable>
        <View style={styles.titleSlot}>
          {title.trim() ? (
            <Animated.Text
              numberOfLines={1}
              style={[
                styles.compactTitle,
                { opacity: titleOpacity, transform: [{ translateY: titleShift }] },
              ]}
            >
              {title.trim()}
            </Animated.Text>
          ) : null}
        </View>
        <Text style={[styles.status, status === 'Failed' && styles.statusFailed]}>
          {ready ? status : ''}
        </Text>
        <Pressable
          onPress={() => {
            const next = !pinned;
            setPinned(next);
            update({ pinned: next });
          }}
          style={[styles.toolButton, pinned && styles.toolActive]}
        >
          <Text style={[styles.toolText, pinned && styles.toolTextActive]}>
            {pinned ? 'Pinned' : 'Pin'}
          </Text>
        </Pressable>
        <Pressable onPress={onTrashPress} style={styles.toolButton}>
          <Text style={styles.danger}>Trash</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Animated.ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(spacing.lg, insets.bottom + spacing.md) },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
            useNativeDriver: true,
          })}
          scrollEventThrottle={16}
        >
          <TextInput
            value={title}
            onChangeText={(value) => {
              setTitle(value);
              update({ title: value });
            }}
            placeholder="Title"
            placeholderTextColor={colors.textFaint}
            style={styles.title}
            editable={ready}
          />

          {updatedAt ? (
            <Text style={styles.whenLong}>{formatWhenLong(updatedAt)}</Text>
          ) : null}

          <View style={styles.folderSection}>
            <Text style={styles.label}>Folder</Text>
            <ScrollView
              horizontal
              style={styles.chipsScroll}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chips}
              keyboardShouldPersistTaps="handled"
            >
              <Chip
                label="None"
                color={colors.textFaint}
                active={folderId === null}
                onPress={() => {
                  setFolderId(null);
                  update({ folderId: null });
                }}
              />
              {folders.map((folder) => (
                <Chip
                  key={folder.id}
                  label={folder.name}
                  color={folder.color}
                  active={folderId === folder.id}
                  onPress={() => {
                    setFolderId(folder.id);
                    update({ folderId: folder.id });
                  }}
                />
              ))}
            </ScrollView>
          </View>

          <TextInput
            value={body}
            onChangeText={(value) => {
              setBody(value);
              update({ body: value });
            }}
            placeholder="Write the note"
            placeholderTextColor={colors.textFaint}
            style={styles.body}
            editable={ready}
            multiline
            scrollEnabled={false}
            textAlignVertical="top"
          />
        </Animated.ScrollView>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={trashConfirmOpen}
        title="Move to trash?"
        message="You can restore this note from Trash."
        actions={[
          { label: 'Cancel', onPress: () => setTrashConfirmOpen(false) },
          { label: 'Move to trash', tone: 'danger', onPress: confirmMoveToTrash },
        ]}
        onClose={() => setTrashConfirmOpen(false)}
      />

      <ConfirmDialog
        visible={saveErrorOpen}
        title="Couldn't save this note"
        message="Your latest changes were not saved. Retry, or leave and lose them."
        actions={[
          {
            label: 'Retry',
            tone: 'accent',
            onPress: () => {
              setSaveErrorOpen(false);
              leave();
            },
          },
          { label: 'Leave without saving', tone: 'danger', onPress: discardAndLeave },
        ]}
        onClose={() => setSaveErrorOpen(false)}
      />
    </SafeAreaView>
  );
}
