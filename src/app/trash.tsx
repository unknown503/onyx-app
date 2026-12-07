import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmDialog } from '../components/ConfirmDialog/ConfirmDialog';
import { EmptyState } from '../components/EmptyState/EmptyState';
import { TrashSweep } from '../components/icons';
import { TRASH_RETENTION_DAYS } from '../utils/constants';
import { deleteNoteForever, listTrash, purgeExpiredTrash, restoreNote } from '../db/notes';
import { displayTitle, previewText, trashCountdown } from '../utils/format';
import { styles } from '../styles/trash.styles';
import { spacing } from '../utils/theme';
import type { NoteListItem } from '../types';

export default function TrashScreen() {
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const [notes, setNotes] = useState<NoteListItem[]>([]);
  const [pendingDelete, setPendingDelete] = useState<NoteListItem | null>(null);

  const load = useCallback(async () => {
    try {
      await purgeExpiredTrash(db);
    } catch {
    }
    setNotes(await listTrash(db));
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  function confirmDelete() {
    if (!pendingDelete) {
      return;
    }
    const target = pendingDelete;
    setPendingDelete(null);
    void deleteNoteForever(db, target.id).then(load);
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Text style={styles.backLabel}>Back</Text>
        </Pressable>
        <View>
          <Text style={styles.kicker}>Vault</Text>
          <Text style={styles.heading}>Trash</Text>
        </View>
      </View>
      <FlatList
        data={notes}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: spacing.xl + insets.bottom }]}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Text style={styles.title}>{displayTitle(item.title)}</Text>
            <Text style={styles.preview} numberOfLines={2}>
              {previewText(item.body)}
            </Text>
            <Text style={styles.when}>{item.deletedAt ? trashCountdown(item.deletedAt, TRASH_RETENTION_DAYS) : ''}</Text>
            <View style={styles.actions}>
              <Pressable
                style={styles.restore}
                onPress={() => {
                  void restoreNote(db, item.id).then(load);
                }}
              >
                <Text style={styles.restoreLabel}>Restore</Text>
              </Pressable>
              <Pressable style={styles.remove} onPress={() => setPendingDelete(item)}>
                <Text style={styles.removeLabel}>Delete</Text>
              </Pressable>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            icon={TrashSweep}
            title="Trash is empty"
            body={`Notes you remove wait here for ${TRASH_RETENTION_DAYS} days, then are deleted for good.`}
          />
        }
      />

      <ConfirmDialog
        visible={pendingDelete !== null}
        title="Delete forever?"
        message={
          pendingDelete
            ? `Remove "${displayTitle(pendingDelete.title)}" permanently from this device?`
            : undefined
        }
        actions={[
          { label: 'Cancel', onPress: () => setPendingDelete(null) },
          { label: 'Delete forever', tone: 'danger', onPress: confirmDelete },
        ]}
        onClose={() => setPendingDelete(null)}
      />
    </SafeAreaView>
  );
}
