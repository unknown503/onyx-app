import type { SQLiteDatabase } from 'expo-sqlite';
import { Share } from 'react-native';

import { restoreNote, trashNote } from './db/notes';
import { emitLibraryChanged } from './events';
import { displayTitle } from './format';
import { haptics } from './haptics';
import { showToast } from './toast';

export async function trashWithUndo(db: SQLiteDatabase, id: string): Promise<void> {
  await trashNote(db, id);
  haptics.warning();
  emitLibraryChanged();
  showToast({
    message: 'Note moved to trash',
    actionLabel: 'Undo',
    onAction: () => {
      void restoreNote(db, id).then(() => {
        haptics.success();
        emitLibraryChanged();
      });
    },
  });
}

export async function shareNote(title: string, body: string): Promise<void> {
  const heading = title.trim();
  const text = [heading ? `# ${heading}` : '', body.trim()].filter(Boolean).join('\n\n');
  await Share.share({ message: text, title: displayTitle(title) });
}
