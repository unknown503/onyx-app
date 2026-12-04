import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionsSheet } from '../../components/ActionsSheet/ActionsSheet';
import { ConfirmDialog } from '../../components/ConfirmDialog/ConfirmDialog';
import { FormatBar } from '../../components/FormatBar/FormatBar';
import { NoteBody, type NoteBodyHandle } from '../../components/NoteBody/NoteBody';
import { NoteToolbar } from '../../components/NoteToolbar/NoteToolbar';
import { Touchable } from '../../components/Touchable/Touchable';
import { getNote, listFolders } from '../../db/notes';
import { useKeyboardOverlap } from '../../hooks/useKeyboardOverlap';
import { useNoteAutosave } from '../../hooks/useNoteAutosave';
import { displayTitle, formatWhenLong } from '../../utils/format';
import { afterKeyboardHidden } from '../../utils/keyboard';
import { haptics } from '../../utils/haptics';
import { shareNote } from '../../utils/noteActions';
import { styles } from '../../styles/note.styles';
import { colors, spacing } from '../../utils/theme';
import type { Folder } from '../../types';

const SCROLL_TOP_SCREENS = 0.2;
const SCROLL_TOP_SIZE = 44;
const CARET_MARGIN = 24;
const END_SPACER_HEIGHT = 160;
const TRANSITION_MS = 400;

export default function NoteScreen() {
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id: string; folderId?: string }>();
  const isNew = params.id === 'new';
  const initialFolderId = isNew && typeof params.folderId === 'string' ? params.folderId : null;

  const [ready, setReady] = useState(false);
  const [transitionDone, setTransitionDone] = useState(false);
  const bodyShown = ready && transitionDone;
  const [missing, setMissing] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [folderId, setFolderId] = useState<string | null>(initialFolderId);
  const [pinned, setPinned] = useState(false);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  const [scrollTopDimmed, setScrollTopDimmed] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const scrollRef = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const areaRef = useRef<ComponentRef<typeof View>>(null);
  const bodyRef = useRef<NoteBodyHandle>(null);
  const scrollOffset = useRef(0);
  const areaRect = useRef({ y: 0, height: 0 });
  const lastCaret = useRef<{ bottom: number; offset: number } | null>(null);
  const { height: windowHeight } = useWindowDimensions();
  const [scrollY] = useState(() => new Animated.Value(0));
  const { overlap: keyboardOverlap, visible: keyboardVisible } = useKeyboardOverlap(areaRef);
  const isDirty = !!title.trim().length || !!body.trim().length;

  const {
    draftRef,
    status,
    updatedAt,
    saveErrorOpen,
    dismissError,
    hydrate,
    update,
    leave,
    trash,
    discardAndLeave,
  } = useNoteAutosave({
    db,
    noteId: isNew ? null : params.id,
    initialFolderId,
    ready,
  });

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
        hydrate(
          {
            title: note.title,
            body: note.body,
            folderId: note.folderId,
            pinned: note.pinned,
          },
          note.updatedAt,
        );
      }
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [db, isNew, params.id, hydrate]);

  useEffect(() => {
    const timer = setTimeout(() => setTransitionDone(true), TRANSITION_MS);
    return () => clearTimeout(timer);
  }, []);

  function updateScrollTopDim() {
    const caret = lastCaret.current;
    if (!caret) {
      return;
    }
    const caretBottom = caret.bottom - (scrollOffset.current - caret.offset);
    const { y, height } = areaRect.current;
    const buttonTop = y + height - (barHeight + keyboardOverlap + spacing.md) - SCROLL_TOP_SIZE;
    setScrollTopDimmed(caretBottom > buttonTop - spacing.md);
  }

  function measureArea(then?: () => void) {
    areaRef.current?.measureInWindow((_x, y, _w, height) => {
      areaRect.current = { y, height };
      then?.();
    });
  }

  function handleCaretMove(caretY: number, caretHeight: number, reveal: boolean) {
    measureArea(() => {
      const caretBottom = caretY + caretHeight;
      lastCaret.current = { bottom: caretBottom, offset: scrollOffset.current };
      if (reveal) {
        const { y: areaY, height: areaHeight } = areaRect.current;
        const visibleBottom = areaY + areaHeight - keyboardOverlap - barHeight - CARET_MARGIN;
        const visibleTop = areaY + CARET_MARGIN;
        if (caretBottom > visibleBottom) {
          scrollRef.current?.scrollTo({
            y: scrollOffset.current + caretBottom - visibleBottom,
            animated: true,
          });
        } else if (caretY < visibleTop) {
          scrollRef.current?.scrollTo({
            y: Math.max(0, scrollOffset.current - (visibleTop - caretY)),
            animated: true,
          });
        }
      }
      updateScrollTopDim();
    });
  }

  useEffect(() => {
    measureArea(updateScrollTopDim);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyboardOverlap, keyboardVisible, barHeight, showScrollTop]);

  function togglePinned() {
    const next = !pinned;
    haptics.success();
    setPinned(next);
    update({ pinned: next });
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
      <NoteToolbar
        title={title}
        status={ready ? status : ''}
        scrollY={scrollY}
        onBack={leave}
        onMore={() => afterKeyboardHidden(() => setSheetOpen(true))}
      />

      <View
        ref={areaRef}
        style={styles.flex}
        collapsable={false}
        onLayout={() => measureArea(updateScrollTopDim)}
      >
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
              scrollOffset.current = offset;
              updateScrollTopDim();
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
              returnKeyType="next"
              submitBehavior="submit"
              onSubmitEditing={() => bodyRef.current?.focusStart()}
              editable={ready}
            />

            {!bodyShown && !missing ? (
              <ActivityIndicator color={colors.textFaint} style={styles.loading} />
            ) : null}
            {bodyShown ? (
              <NoteBody
                ref={bodyRef}
                initialMarkdown={body}
                onCaretMove={handleCaretMove}
                onChange={(value) => {
                  setBody(value);
                  update({ body: value });
                }}
              />
            ) : null}
            {bodyShown ? (
              <Pressable
                style={{ height: END_SPACER_HEIGHT }}
                onPress={() => bodyRef.current?.focusEnd()}
                accessibilityLabel="Go to end of note"
              />
            ) : null}
          </Animated.ScrollView>
          {ready && (
            <FormatBar
              bodyRef={bodyRef}
              bottomInset={keyboardVisible ? 0 : insets.bottom}
              onHeightChange={setBarHeight}
            />
          )}
        </KeyboardAvoidingView>
        {showScrollTop ? (
          <Touchable
            style={[
              styles.scrollTop,
              { bottom: barHeight + keyboardOverlap + spacing.md },
              scrollTopDimmed && styles.scrollTopDimmed,
            ]}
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
        onTrash={trash}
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
            onPress: leave,
          },
          { label: 'Leave without saving', tone: 'danger', onPress: discardAndLeave },
        ]}
        onClose={dismissError}
      />
    </SafeAreaView>
  );
}
