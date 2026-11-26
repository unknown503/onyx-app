import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmDialog, type DialogAction } from '../components/ConfirmDialog/ConfirmDialog';
import { EmptyState } from '../components/EmptyState/EmptyState';
import { FolderDialog } from '../components/FolderDialog/FolderDialog';
import { NoteRow } from '../components/NoteRow/NoteRow';
import { Sidebar } from '../components/Sidebar/Sidebar';
import { SideDrawer } from '../components/SideDrawer/SideDrawer';
import {
  createFolder,
  deleteFolder,
  libraryCounts,
  listFolders,
  listNotes,
  trashNote,
  updateFolder,
  waitForPendingSaves,
} from '../db/notes';
import { selectionTitle } from '../format';
import { styles } from '../styles/home.styles';
import { colors, folderPalette, spacing } from '../theme';
import type { Folder, FolderDialogState, LibraryCounts, NoteListItem, Selection } from '../types';

const emptyCounts: LibraryCounts = { all: 0, uncategorized: 0, trash: 0, byFolder: {} };

type ConfirmState = null | {
  title: string;
  message?: string;
  actions: DialogAction[];
};

export default function HomeScreen() {
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const [selection, setSelection] = useState<Selection>({ type: 'all' });
  const [query, setQuery] = useState('');
  const [notes, setNotes] = useState<NoteListItem[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [counts, setCounts] = useState<LibraryCounts>(emptyCounts);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarManaging, setSidebarManaging] = useState(false);
  const [dialog, setDialog] = useState<FolderDialogState>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);

  const load = useCallback(async () => {
    await waitForPendingSaves();
    const [nextFolders, nextNotes, nextCounts] = await Promise.all([
      listFolders(db),
      listNotes(db, selection, query),
      libraryCounts(db),
    ]);
    setFolders(nextFolders);
    setNotes(nextNotes);
    setCounts(nextCounts);
    if (
      selection.type === 'folder' &&
      !nextFolders.some((folder) => folder.id === selection.folderId)
    ) {
      setSelection({ type: 'all' });
    }
  }, [db, query, selection]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const activeFolder =
    selection.type === 'folder'
      ? folders.find((folder) => folder.id === selection.folderId)
      : undefined;
  const heading = selectionTitle(selection, activeFolder?.name);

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

  function confirmTrashNote(note: NoteListItem) {
    setConfirm({
      title: 'Move to trash?',
      message: `"${note.title.trim() || 'Untitled'}" will be moved to Trash.`,
      actions: [
        { label: 'Cancel', onPress: () => setConfirm(null) },
        {
          label: 'Move to trash',
          tone: 'danger',
          onPress: () => {
            setConfirm(null);
            void trashNote(db, note.id).then(() => load());
          },
        },
      ],
    });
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
            void deleteFolder(db, folder.id).then(() => load());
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
            setConfirm(null);
            void deleteFolder(db, folder.id).then(() => load());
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
      await load();
    } catch {
      setConfirm({
        title: 'Name already in use',
        message: 'Choose a different folder name.',
        actions: [{ label: 'OK', tone: 'accent', onPress: () => setConfirm(null) }],
      });
    }
  }

  return (
    <View style={styles.root}>
      <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
        <View style={styles.header}>
          <Pressable
            style={({ pressed }) => [styles.menu, pressed && styles.pressed]}
            onPress={() => setDrawerOpen(true)}
          >
            <Text style={styles.menuLabel}>Menu</Text>
          </Pressable>
          <View style={styles.headingWrap}>
            <Text style={styles.kicker}>Notes</Text>
            <Text style={styles.heading} numberOfLines={1}>
              {heading}
            </Text>
          </View>
        </View>

        <View style={styles.searchWrap}>
          <View style={styles.searchBox}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={`Search ${heading.toLowerCase()}`}
              placeholderTextColor={colors.textFaint}
              style={styles.search}
              autoCorrect={false}
              returnKeyType="search"
            />
            {query.length > 0 ? (
              <Pressable style={styles.clearButton} onPress={() => setQuery('')}>
                <Text style={styles.clearLabel}>Clear</Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        <FlatList
          data={notes}
          keyExtractor={(item) => item.id}
          contentContainerStyle={[styles.list, { paddingBottom: 110 + insets.bottom }]}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => <NoteRow note={item} onPress={() => openNote(item.id)} onLongPress={() => confirmTrashNote(item)} />}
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

        <Pressable
          style={({ pressed }) => [
            styles.fab,
            { bottom: spacing.lg + insets.bottom },
            pressed && styles.pressed,
          ]}
          onPress={createNote}
        >
          <Text style={styles.fabLabel}>New note</Text>
        </Pressable>
      </SafeAreaView>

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
