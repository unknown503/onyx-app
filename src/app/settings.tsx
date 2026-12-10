import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConfirmDialog } from '@/components/ConfirmDialog/ConfirmDialog';
import { Touchable } from '@/components/Touchable/Touchable';
import { ArrowLeft, Download, Share } from '@/components/icons';
import { backupFileName, createBackup, restoreBackup } from '@/db/backup';
import { emitLibraryChanged } from '@/utils/events';
import { haptics } from '@/utils/haptics';
import { colors } from '@/utils/theme';
import { styles } from '@/styles/settings.styles';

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
          <ArrowLeft size={18} color={colors.text} />
        </Touchable>
        <Text style={styles.heading}>Settings</Text>
      </View>

      <Text style={styles.section}>Backup</Text>
      <View style={styles.card}>
        <Touchable style={styles.option} onPress={() => void exportNotes()} disabled={busy}>
          <Share size={20} color={colors.textFaint} />
          <View style={styles.optionBodyWrap}>
            <Text style={styles.optionTitle} numberOfLines={1}>
              Export backup
            </Text>
            <Text style={styles.optionBody} numberOfLines={1}>
              Save notes externally
            </Text>
          </View>
        </Touchable>
        <View style={styles.divider} />
        <Touchable style={styles.option} onPress={() => void importNotes()} disabled={busy}>
          <Download size={20} color={colors.textFaint} />
          <View style={styles.optionBodyWrap}>
            <Text style={styles.optionTitle} numberOfLines={1}>
              Restore backup
            </Text>
            <Text style={styles.optionBody} numberOfLines={1}>
              Import an existing backup
            </Text>
          </View>
        </Touchable>
      </View>

      <Text style={styles.section}>Sharing</Text>
      <View style={styles.card}>
        <Touchable style={styles.option} onPress={() => router.push('/share')}>
          <Share size={20} color={colors.textFaint} />
          <View style={styles.optionBodyWrap}>
            <Text style={styles.optionTitle} numberOfLines={1}>
              Share over LAN
            </Text>
            <Text style={styles.optionBody} numberOfLines={1}>
              Open notes from a browser on the same Wi-Fi
            </Text>
          </View>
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
