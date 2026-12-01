import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmDialog } from '../components/ConfirmDialog/ConfirmDialog';
import { Touchable } from '../components/Touchable/Touchable';
import { backupFileName, createBackup, restoreBackup } from '../db/backup';
import { emitLibraryChanged } from '../events';
import { haptics } from '../haptics';
import { styles } from '../styles/settings.styles';

type Message = { title: string; message: string } | null;

export default function SettingsScreen() {
  const db = useSQLiteContext();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  async function exportNotes() {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      if (!(await Sharing.isAvailableAsync())) {
        setMessage({ title: 'Sharing unavailable', message: 'This device cannot share files.' });
        return;
      }
      const file = new File(Paths.cache, backupFileName());
      file.create({ overwrite: true });
      file.write(await createBackup(db));
      await Sharing.shareAsync(file.uri, {
        mimeType: 'application/json',
        dialogTitle: 'Save Onyx backup',
      });
    } catch {
      setMessage({ title: 'Export failed', message: 'The backup could not be created.' });
    } finally {
      setBusy(false);
    }
  }

  async function importNotes() {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/json', 'text/plain', 'application/octet-stream'],
        copyToCacheDirectory: true,
      });
      if (result.canceled) {
        return;
      }
      const json = await new File(result.assets[0].uri).text();
      const summary = await restoreBackup(db, json);
      haptics.success();
      emitLibraryChanged();
      setMessage({
        title: 'Import complete',
        message: `${summary.added} added, ${summary.updated} updated, ${summary.skipped} unchanged.`,
      });
    } catch (error) {
      setMessage({
        title: 'Import failed',
        message: error instanceof Error ? error.message : 'The file could not be imported.',
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'left', 'right']}>
      <View style={styles.toolbar}>
        <Touchable onPress={() => router.back()} style={styles.back}>
          <Text style={styles.backLabel}>Back</Text>
        </Touchable>
      </View>

      <Text style={styles.heading}>Settings</Text>

      <Text style={styles.section}>Backup</Text>
      <View style={styles.card}>
        <Touchable style={styles.option} onPress={() => void exportNotes()} disabled={busy}>
          <Text style={styles.optionTitle}>Export notes</Text>
          <Text style={styles.optionBody}>
            Save all notes, folders and trash to a backup file you can keep or move to another
            device.
          </Text>
        </Touchable>
        <View style={styles.divider} />
        <Touchable style={styles.option} onPress={() => void importNotes()} disabled={busy}>
          <Text style={styles.optionTitle}>Import notes</Text>
          <Text style={styles.optionBody}>
            Add notes from a backup file. Existing notes are kept unless the backup has a newer
            version.
          </Text>
        </Touchable>
      </View>

      <ConfirmDialog
        visible={message !== null}
        title={message?.title ?? ''}
        message={message?.message}
        actions={[{ label: 'OK', tone: 'accent', onPress: () => setMessage(null) }]}
        onClose={() => setMessage(null)}
      />
    </SafeAreaView>
  );
}
