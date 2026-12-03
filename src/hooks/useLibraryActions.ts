import { type SQLiteDatabase } from 'expo-sqlite';
import { useState } from 'react';

import type { DialogAction } from '../components/ConfirmDialog/ConfirmDialog';
import { createFolder, deleteFolder, isUniqueConstraintError, updateFolder } from '../db/notes';
import type { Folder, FolderDialogState } from '../types';

export type ConfirmState = null | {
  title: string;
  message?: string;
  actions: DialogAction[];
};

export function useLibraryActions(db: SQLiteDatabase, reload: () => Promise<void>) {
  const [dialog, setDialog] = useState<FolderDialogState>(null);
  const [confirm, setConfirm] = useState<ConfirmState>(null);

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
        { label: 'Delete folder', tone: 'danger', onPress: () => confirmDeleteFolder(folder) },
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

  return { dialog, setDialog, confirm, setConfirm, runAction, folderActions, saveFolder };
}
