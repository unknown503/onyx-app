import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Animated, FlatList, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ActionsSheet } from '../components/ActionsSheet/ActionsSheet';
import { ConfirmDialog, type DialogAction } from '../components/ConfirmDialog/ConfirmDialog';
import { EmptyState } from '../components/EmptyState/EmptyState';
import { FolderDialog } from '../components/FolderDialog/FolderDialog';
import { NoteRow } from '../components/NoteRow/NoteRow';
import { ToastHost } from '../components/Toast/ToastHost';
import { Touchable } from '../components/Touchable/Touchable';
import { Sidebar } from '../components/Sidebar/Sidebar';
import { SideDrawer } from '../components/SideDrawer/SideDrawer';
import {
  createFolder,
  deleteFolder,
  isUniqueConstraintError,
  setNotePinned,
  updateFolder,
} from '../db/notes';
import { displayTitle, selectionTitle } from '../utils/format';
import { afterKeyboardHidden } from '../utils/keyboard';
import { haptics } from '../utils/haptics';
import { shareNote, trashWithUndo } from '../utils/noteActions';
import { useLibrary } from '../hooks/useLibrary';
import { styles } from '../styles/home.styles';
import { colors, folderPalette, spacing } from '../utils/theme';
import type { Folder, FolderDialogState, NoteListItem, Selection } from '../types';

const KICKER_HEIGHT = 16;
const KICKER_MS = 140;
const COMPACT_HIDE_ABOVE = 40;
const COMPACT_SHOW_BELOW = 8;

type ConfirmState = null | {
  title: string;
  message?: string;
  actions: DialogAction[];
};

export default function HomeScreen() {
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const { selection, setSelection, query, setQuery, notes, folders, counts, reload } = useLibrary();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarManaging, setSidebarManaging] = useState(false);
  const [dialog, setDialog] = useState<FolderDialogState>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const [kicker] = useState(() => new Animated.Value(1));
  const [sheetNote, setSheetNote] = useState<NoteListItem | null>(null);

  const activeFolder =
    selection.type === 'folder'
      ? folders.find((folder) => folder.id === selection.folderId)
      : undefined;
  const heading = selectionTitle(selection, activeFolder?.name);

  function showError(title: string, message: string) {
    setConfirm({
      title,
      message,
      actions: [{ label: 'OK', tone: 'accent', onPress: () => setConfirm(null) }],
    });
  }

  async function runAction(action: () => Promise<void>) {
    try {
      await action();
      await reload();
    } catch {
      showError('Something went wrong', 'The change could not be saved. Please try again.');
    }
  }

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

  function choose(next: Selection) {
    setSelection(next);
    setQuery('');
    setSidebarManaging(false);
    setDrawerOpen(false);
  }

  function closeDrawer() {
    setSidebarManaging(false);
    setDrawerOpen(false);
  }

  function confirmDeleteFolder(folder: Folder) {
    setConfirm({
      title: 'Delete folder?',
      message: `Remove "${folder.name}"? Notes inside move to Uncategorized.`,
      actions: [
        { label: 'Cancel', onPress: () => setConfirm(null) },
        {
          label: 'Delete',
          tone: 'danger',
          onPress: () => {
            setConfirm(null);
            void runAction(() => deleteFolder(db, folder.id));
          },
        },
      ],
    });
  }

  function folderActions(folder: Folder) {
    setConfirm({
      title: folder.name,
      message: 'Edit this folder or remove it. Notes inside move to Uncategorized.',
      actions: [
        {
          label: 'Edit folder',
          tone: 'accent',
          onPress: () => {
            setConfirm(null);
            setDialog({ mode: 'edit', folder });
          },
        },
        {
          label: 'Delete folder',
          tone: 'danger',
          onPress: () => {
            confirmDeleteFolder(folder);
          },
        },
        { label: 'Cancel', onPress: () => setConfirm(null) },
      ],
    });
  }

  async function saveFolder(name: string, color: string) {
    try {
      if (dialog?.mode === 'edit') {
        await updateFolder(db, dialog.folder.id, name, color);
      } else {
        await createFolder(db, name, color);
      }
      setDialog(null);
      await reload();
    } catch (error) {
      if (isUniqueConstraintError(error)) {
        showError('Name already in use', 'Choose a different folder name.');
      } else {
        showError('Could not save folder', 'Something went wrong. Please try again.');
      }
    }
  }

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <Touchable style={styles.menu} onPress={() => setDrawerOpen(true)}>
            <Text style={styles.menuLabel}>Menu</Text>
          </Touchable>
          <View style={styles.headingWrap}>
            <Animated.View
              style={{
                opacity: kicker,
                height: kicker.interpolate({ inputRange: [0, 1], outputRange: [0, KICKER_HEIGHT] }),
                overflow: 'hidden',
              }}
            >
              <Text style={styles.kicker}>Onyx</Text>
            </Animated.View>
            <Text style={styles.heading} numberOfLines={1}>
              {heading}
            </Text>
          </View>
          <Touchable
            style={styles.searchToggle}
            onPress={() => {
              if (searchOpen) {
                setQuery('');
              }
              setSearchOpen(!searchOpen);
            }}
            accessibilityLabel={searchOpen ? 'Close search' : 'Search notes'}
          >
            <View style={styles.searchIcon}>
              <View style={styles.searchLens} />
              <View style={styles.searchHandle} />
            </View>
          </Touchable>
        </View>

        {searchOpen ? (
          <View style={styles.searchWrap}>
            <View style={styles.searchBox}>
              <TextInput
                autoFocus
                value={query}
                onChangeText={setQuery}
                placeholder={`Search ${heading.toLowerCase()}`}
                placeholderTextColor={colors.textFaint}
                style={styles.search}
                autoCorrect={false}
                returnKeyType="search"
              />
              {query.length > 0 ? (
                <Touchable style={styles.clearButton} onPress={() => setQuery('')}>
                  <Text style={styles.clearLabel}>Clear</Text>
                </Touchable>
              ) : null}
            </View>
          </View>
        ) : null}

        <FlatList
          data={notes}
          onScroll={(event) => {
            const offset = event.nativeEvent.contentOffset.y;
            const next = compact ? offset > COMPACT_SHOW_BELOW : offset > COMPACT_HIDE_ABOVE;
            if (next !== compact) {
              setCompact(next);
              Animated.timing(kicker, {
                toValue: next ? 0 : 1,
                duration: KICKER_MS,
                useNativeDriver: false,
              }).start();
            }
          }}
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
              onPress={() => openNote(item.id)}
              onLongPress={() => {
                haptics.tap();
                afterKeyboardHidden(() => setSheetNote(item));
              }}
            />
          )}
          ListEmptyComponent={
            <EmptyState
              title={query.trim() ? 'Nothing matches' : 'No notes here'}
              body={
                query.trim()
                  ? 'Try another word, or clear the search.'
                  : 'Start a note with the button below. It can live on its own, or inside a folder.'
              }
            />
          }
        />

        <Touchable
          style={[styles.fab, { bottom: spacing.lg + insets.bottom }]}
          onPress={createNote}
        >
          <View style={styles.fabPlus}>
            <View style={styles.fabPlusHorizontal} />
            <View style={styles.fabPlusVertical} />
          </View>
        </Touchable>
      </SafeAreaView>

      <ToastHost />

      <SideDrawer open={drawerOpen} onClose={closeDrawer}>
        <Sidebar
          folders={folders}
          counts={counts}
          selection={selection}
          managing={sidebarManaging}
          onToggleManaging={() => setSidebarManaging((v) => !v)}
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
          onEditFolder={(folder) => setDialog({ mode: 'edit', folder })}
          onDeleteFolder={confirmDeleteFolder}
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
