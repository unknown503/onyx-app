import { type EnrichedMarkdownTextInputInstance } from 'react-native-enriched-markdown';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  BackHandler,
  Keyboard,
  useWindowDimensions,
  KeyboardAvoidingView,
  Platform,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionsSheet } from '../../components/ActionsSheet/ActionsSheet';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { NoteBody, type NoteBodyHandle } from '../../components/NoteBody/NoteBody';
import { Touchable } from '../../components/Touchable/Touchable';
import { getNote, listFolders, runSerializedSave, saveNote } from '../../db/notes';
import { displayTitle, formatWhenLong } from '../../utils/format';
import { afterKeyboardHidden } from '../../utils/keyboard';
import { haptics } from '../../utils/haptics';
import { shareNote, trashWithUndo } from '../../utils/noteActions';
import { styles } from '../../styles/note.styles';
import { colors, spacing } from '../../utils/theme';
import type { Folder, NoteDraft, NoteSaveStatus } from '../../types';

const SAVE_DEBOUNCE_MS = 280;
const formatActions: {
  label: string;
  run: (input: EnrichedMarkdownTextInputInstance) => void;
}[] = [
  { label: 'B', run: (input) => input.toggleBold() },
  { label: 'I', run: (input) => input.toggleItalic() },
  { label: 'H', run: (input) => input.toggleHeading(2) },
  { label: '•', run: (input) => input.toggleUnorderedList() },
  { label: '1.', run: (input) => input.toggleOrderedList() },
  { label: '→', run: (input) => input.indentList() },
  { label: '←', run: (input) => input.outdentList() },
];

const SCROLL_TOP_SCREENS = 0.2;
const SAVED_VISIBLE_MS = 2000;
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
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  const scrollRef = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const { height: windowHeight } = useWindowDimensions();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [keyboardOverlap, setKeyboardOverlap] = useState(0);
  const [keyboardVisible, setKeyboardVisible] = useState(false);
  const areaRef = useRef<ComponentRef<typeof View>>(null);
  const [updatedAt, setUpdatedAt] = useState('');
  const [saveErrorOpen, setSaveErrorOpen] = useState(false);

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
  const bodyRef = useRef<NoteBodyHandle>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const enqueueSaveRef = useRef<() => void>(() => undefined);
  const isDirty = !!title.trim().length || !!body.trim().length;

  useEffect(() => {
    if (status !== 'Saved') {
      return;
    }
    const timeout = setTimeout(() => setStatus(''), SAVED_VISIBLE_MS);
    return () => clearTimeout(timeout);
  }, [status]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (event) => {
      setKeyboardVisible(true);
      const keyboardTop = event.endCoordinates.screenY;
      setTimeout(() => {
        areaRef.current?.measureInWindow((_x, y, _w, height) => {
          setKeyboardOverlap(Math.max(0, y + height - keyboardTop));
        });
      }, 150);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardOverlap(0);
      setKeyboardVisible(false);
    });
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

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
  }

  function togglePinned() {
    const next = !pinned;
    haptics.success();
    setPinned(next);
    update({ pinned: next });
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
        <Touchable onPress={() => router.back()} style={[styles.toolButton, styles.missingBack]}>
          <Text style={styles.backLabel}>Back</Text>
        </Touchable>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.toolbar}>
        <Touchable onPress={leave} style={styles.toolButton}>
          <Text style={styles.backLabel}>Back</Text>
        </Touchable>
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
        <Touchable
          onPress={() => afterKeyboardHidden(() => setSheetOpen(true))}
          style={[styles.toolButton, styles.dotsButton]}
          accessibilityLabel="More actions"
        >
          <View style={styles.dots}>
            <View style={styles.dot} />
            <View style={styles.dot} />
            <View style={styles.dot} />
          </View>
        </Touchable>
      </View>

      <View ref={areaRef} style={styles.flex} collapsable={false}>
        <KeyboardAvoidingView
          style={[styles.flex, Platform.OS === 'android' && { paddingBottom: keyboardOverlap }]}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Animated.ScrollView
            ref={scrollRef}
            style={styles.flex}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: spacing.lg }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            onScroll={(event) => {
              const offset = event.nativeEvent.contentOffset.y;
              scrollY.setValue(offset);
              const past = offset > windowHeight * SCROLL_TOP_SCREENS;
              setShowScrollTop((current) => (current === past ? current : past));
            }}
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

            {ready ? (
              <NoteBody
                ref={bodyRef}
                initialMarkdown={body}
                onChange={(value) => {
                  setBody(value);
                  update({ body: value });
                }}
              />
            ) : null}
          </Animated.ScrollView>
          {ready ? (
            <View
              onLayout={(event) => setBarHeight(event.nativeEvent.layout.height)}
              style={[styles.formatBar, { paddingBottom: keyboardVisible ? 0 : insets.bottom }]}
            >
              <View style={styles.formatBarContent}>
                {formatActions.map((item) => (
                  <Touchable
                    key={item.label}
                    style={styles.formatButton}
                    onPress={() => bodyRef.current?.format(item.run)}
                  >
                    <Text style={styles.formatLabel} numberOfLines={1}>
                      {item.label}
                    </Text>
                  </Touchable>
                ))}
                <Touchable style={styles.formatButton} onPress={() => bodyRef.current?.addTask()}>
                  <Text style={styles.formatLabel} numberOfLines={1}>
                    ☐
                  </Text>
                </Touchable>
              </View>
            </View>
          ) : null}
        </KeyboardAvoidingView>
        {showScrollTop ? (
          <Touchable
            style={[styles.scrollTop, { bottom: barHeight + keyboardOverlap + spacing.md }]}
            onPress={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
            accessibilityLabel="Scroll to top"
          >
            <Text style={styles.scrollTopLabel}>↑</Text>
          </Touchable>
        ) : null}
      </View>

      <ActionsSheet
        visible={sheetOpen}
        title={displayTitle(title)}
        pinned={pinned}
        subtitle={updatedAt ? `Edited ${formatWhenLong(updatedAt)}` : undefined}
        folders={folders}
        folderId={folderId}
        onSelectFolder={(next) => {
          setFolderId(next);
          update({ folderId: next });
        }}
        onClose={() => setSheetOpen(false)}
        onShare={() => void shareNote(draftRef.current.title, draftRef.current.body)}
        onTogglePin={togglePinned}
        onTrash={onTrashPress}
        canShare={isDirty}
        canPin={isDirty}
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
