import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  BackHandler,
  Easing,
  FlatList,
  PanResponder,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionsSheet } from '@/components/ActionsSheet/ActionsSheet';
import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState/EmptyState';
import { FolderDialog } from '@/components/FolderDialog/FolderDialog';
import { NoteRow } from '@/components/NoteRow/NoteRow';
import { ToastHost } from '@/components/Toast/ToastHost';
import { HomeHeader } from '@/components/HomeHeader/HomeHeader';
import { Touchable } from '@/components/Touchable/Touchable';
import { Sidebar } from '@/components/Sidebar/Sidebar';
import { SideDrawer } from '@/components/SideDrawer/SideDrawer';
import { SearchX, SquarePen, Trash } from '@/components/icons';
import {
  DRAWER_MAX_WIDTH,
  DRAWER_SNAP_MS,
  DRAWER_WIDTH_RATIO,
  SWIPE_AXIS_RATIO,
  SWIPE_OPEN_RATIO,
  SWIPE_OPEN_VELOCITY,
} from '@/components/SideDrawer/constants';
import { setNotePinned } from '@/db/notes';
import { displayTitle, selectionTitle } from '@/utils/format';
import { afterKeyboardHidden } from '@/utils/keyboard';
import { haptics } from '@/utils/haptics';
import { shareNote, trashManyWithUndo, trashWithUndo } from '@/utils/noteActions';
import { useCompactHeader } from '@/hooks/useCompactHeader';
import { SelectionTypeAll, useLibrary } from '@/hooks/useLibrary';
import { useLibraryActions } from '@/hooks/useLibraryActions';
import { styles } from '@/styles/home.styles';
import { colors, folderPalette, spacing } from '@/utils/theme';
import type { NoteListItem, Selection } from '@/types';

const SWIPE_OPEN_DX = 20;

export default function HomeScreen() {
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const drawerWidth = Math.min(Math.round(windowWidth * DRAWER_WIDTH_RATIO), DRAWER_MAX_WIDTH);
  const [drawerProgress] = useState(() => new Animated.Value(0));
  const { selection, setSelection, query, setQuery, notes, loaded, folders, counts, reload } = useLibrary();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { dialog, setDialog, confirm, setConfirm, runAction, folderActions, saveFolder } =
    useLibraryActions(db, reload);
  const [searchOpen, setSearchOpen] = useState(false);
  const { kicker, onScroll } = useCompactHeader();
  const [sheetNote, setSheetNote] = useState<NoteListItem | null>(null);
  const [selectMode, setSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const selectedNotes = notes.filter((note) => selectedIds.includes(note.id));

  const activeFolder =
    selection.type === 'folder'
      ? folders.find((folder) => folder.id === selection.folderId)
      : undefined;
  const heading = selectionTitle(selection, activeFolder?.name);

  const swipeOpen = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponderCapture: (_, gesture) =>
          gesture.dx > SWIPE_OPEN_DX &&
          Math.abs(gesture.dx) > Math.abs(gesture.dy) * SWIPE_AXIS_RATIO,
        onPanResponderMove: (_, gesture) => {
          drawerProgress.setValue(Math.max(0, Math.min(1, gesture.dx / drawerWidth)));
        },
        onPanResponderRelease: (_, gesture) => {
          if (gesture.dx > drawerWidth * SWIPE_OPEN_RATIO || gesture.vx > SWIPE_OPEN_VELOCITY) {
            setDrawerOpen(true);
          } else {
            Animated.timing(drawerProgress, {
              toValue: 0,
              duration: DRAWER_SNAP_MS,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: true,
            }).start();
          }
        },
        onPanResponderTerminate: () => {
          Animated.timing(drawerProgress, {
            toValue: 0,
            duration: DRAWER_SNAP_MS,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }).start();
        },
      }),
    [drawerWidth, drawerProgress],
  );

  function openNote(id: string) {
    router.push({ pathname: '/note/[id]', params: { id } });
  }

  function createNote() {
    const folderId = selection.type === 'folder' ? selection.folderId : undefined;
    setQuery('');
    router.push({
      pathname: '/note/[id]',
      params: folderId ? { id: 'new', folderId } : { id: 'new' },
    });
  }

  function toggleSelectMode() {
    setSelectMode(!selectMode);
    setSelectedIds([]);
  }

  function toggleSelected(id: string) {
    haptics.tap();
    setSelectedIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  function trashSelected() {
    const ids = selectedNotes.map((note) => note.id);
    setSelectMode(false);
    setSelectedIds([]);
    if (ids.length > 0) {
      void runAction(() => trashManyWithUndo(db, ids));
    }
  }

  function choose(next: Selection) {
    setSelectMode(false);
    setSelectedIds([]);
    setSelection(next);
    setQuery('');
    setDrawerOpen(false);
  }

  function closeDrawer() {
    setDrawerOpen(false);
  }

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectMode) {
        setSelectMode(false);
        setSelectedIds([]);
        return true;
      }
      if (searchOpen) {
        if (query) setQuery('');
        else setSearchOpen(false);
        return true;
      }
      if (selection.type !== 'all') {
        setSelection(SelectionTypeAll);
        return true;
      }
      return false;
    });
    return () => subscription.remove();
  }, [selectMode, searchOpen, query, selection, setSelection, setQuery]);

  return (
    <View style={styles.root}>
      <View
        style={[
          styles.screen,
          { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right },
        ]}
        {...swipeOpen.panHandlers}
      >
        <HomeHeader
          heading={selectMode ? `${selectedNotes.length} selected` : heading}
          selectMode={selectMode}
          onToggleSelect={toggleSelectMode}
          kicker={kicker}
          searchOpen={searchOpen}
          query={query}
          onMenu={() => setDrawerOpen(true)}
          onToggleSearch={() => {
            if (searchOpen) setQuery('');
            setSearchOpen(!searchOpen);
          }}
          onQueryChange={setQuery}
        />

        <FlatList
          data={notes}
          onScroll={onScroll}
          scrollEventThrottle={16}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[
            styles.list,
            { paddingTop: searchOpen ? 0 : spacing.md, paddingBottom: 110 + insets.bottom },
          ]}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <NoteRow
              note={item}
              selectMode={selectMode}
              selected={selectedIds.includes(item.id)}
              onPress={() => (selectMode ? toggleSelected(item.id) : openNote(item.id))}
              onLongPress={() => {
                if (selectMode) return;
                haptics.tap();
                afterKeyboardHidden(() => setSheetNote(item));
              }}
            />
          )}
          ListEmptyComponent={
            loaded ? (
              <EmptyState
                icon={query.trim() ? SearchX : SquarePen}
                title={query.trim() ? 'Nothing matches' : 'No notes here'}
                body={
                  query.trim()
                    ? 'Try another word, or clear the search.'
                    : 'Start a note with the button below. It can live on its own, or inside a folder.'
                }
              />
            ) : (
              <ActivityIndicator color={colors.textFaint} style={styles.loading} />
            )
          }
        />

        {selectMode ? (
          selectedNotes.length > 0 ? (
            <Touchable
              style={[styles.fab, styles.fabDanger, { bottom: spacing.lg + insets.bottom }]}
              onPress={trashSelected}
              accessibilityLabel="Move selected notes to trash"
            >
              <Trash size={24} color={colors.onFilled} />
            </Touchable>
          ) : null
        ) : (
          <Touchable
            style={[styles.fab, { bottom: spacing.lg + insets.bottom }]}
            onPress={createNote}
          >
            <View style={styles.fabPlus}>
              <View style={styles.fabPlusHorizontal} />
              <View style={styles.fabPlusVertical} />
            </View>
          </Touchable>
        )}
      </View>

      <ToastHost />

      <SideDrawer
        open={drawerOpen}
        onClose={closeDrawer}
        progress={drawerProgress}
        drawerWidth={drawerWidth}
      >
        <Sidebar
          folders={folders}
          counts={counts}
          selection={selection}
          onSelect={choose}
          onOpenTrash={() => {
            setDrawerOpen(false);
            router.push('/trash');
          }}
          onOpenSettings={() => {
            setDrawerOpen(false);
            router.push('/settings');
          }}
          onCreateFolder={() => setDialog({ mode: 'create' })}
          onFolderActions={folderActions}
        />
      </SideDrawer>

      <FolderDialog
        visible={dialog !== null}
        title={dialog?.mode === 'edit' ? 'Edit folder' : 'New folder'}
        initialName={dialog?.mode === 'edit' ? dialog.folder.name : ''}
        initialColor={dialog?.mode === 'edit' ? dialog.folder.color : folderPalette[0]}
        onClose={() => setDialog(null)}
        onSave={(name, color) => {
          void saveFolder(name, color);
        }}
      />

      <ActionsSheet
        visible={sheetNote !== null}
        title={sheetNote ? displayTitle(sheetNote.title) : ''}
        pinned={sheetNote?.pinned ?? false}
        onClose={() => setSheetNote(null)}
        onShare={() => {
          if (sheetNote) {
            void shareNote(sheetNote.title, sheetNote.body);
          }
        }}
        onTogglePin={() => {
          if (sheetNote) {
            haptics.success();
            void runAction(() => setNotePinned(db, sheetNote.id, !sheetNote.pinned));
          }
        }}
        onTrash={() => {
          if (sheetNote) {
            void runAction(() => trashWithUndo(db, sheetNote.id));
          }
        }}
      />

      <ConfirmDialog
        visible={confirm !== null}
        title={confirm?.title ?? ''}
        message={confirm?.message}
        actions={confirm?.actions ?? []}
        onClose={() => setConfirm(null)}
      />
    </View>
  );
}