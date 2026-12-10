import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { EmptyState } from '@/components/EmptyState/EmptyState';
import { ArrowLeft, Trash, TrashSweep, Undo } from '@/components/icons';
import { Touchable } from '@/components/Touchable/Touchable';
import { deleteNoteForever, listTrash, purgeExpiredTrash, restoreNote } from '@/db/notes';
import { styles } from '@/styles/trash.styles';
import type { NoteListItem } from '@/types';
import { TRASH_RETENTION_DAYS } from '@/utils/constants';
import { displayTitle, previewText, trashCountdown } from '@/utils/format';
import { colors, spacing } from '@/utils/theme';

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
        <Touchable onPress={() => router.back()} style={styles.back}>
          <ArrowLeft size={18} color={colors.text} />
        </Touchable>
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
            <View style={styles.cardHeader}>
              <View style={styles.cardBody}>
                <Text style={styles.title}>{displayTitle(item.title)}</Text>
                <Text style={styles.preview} numberOfLines={2}>
                  {previewText(item.body)}
                </Text>
                <Text style={styles.when}>{item.deletedAt ? trashCountdown(item.deletedAt, TRASH_RETENTION_DAYS) : ''}</Text>
              </View>
              <View style={styles.actions}>
                <Touchable
                  style={styles.restore}
                  onPress={() => {
                    void restoreNote(db, item.id).then(load);
                  }}
                  accessibilityLabel="Restore"
                >
                  <Undo size={18} color={colors.onFilled} />
                </Touchable>
                <Touchable style={styles.remove} onPress={() => setPendingDelete(item)} accessibilityLabel="Delete forever">
                  <Trash size={18} color={colors.danger} />
                </Touchable>
              </View>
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
