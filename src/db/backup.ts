import type { SQLiteDatabase } from 'expo-sqlite';

import { nowIso } from './ids';

const BACKUP_APP = 'onyx';
const BACKUP_VERSION = 1;

type BackupFolder = { id: string; name: string; color: string; createdAt: string };

type BackupNote = {
  id: string;
  folderId: string | null;
  title: string;
  body: string;
  pinned: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

type Backup = {
  app: typeof BACKUP_APP;
  version: number;
  exportedAt: string;
  folders: BackupFolder[];
  notes: BackupNote[];
};

export type ImportSummary = { added: number; updated: number; skipped: number };

export async function createBackup(db: SQLiteDatabase): Promise<string> {
  const folders = await db.getAllAsync<{
    id: string;
    name: string;
    color: string;
    created_at: string;
  }>('SELECT id, name, color, created_at FROM folders');
  const notes = await db.getAllAsync<{
    id: string;
    folder_id: string | null;
    title: string;
    body: string;
    pinned: number;
    deleted_at: string | null;
    created_at: string;
    updated_at: string;
  }>('SELECT id, folder_id, title, body, pinned, deleted_at, created_at, updated_at FROM notes');

  const backup: Backup = {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: nowIso(),
    folders: folders.map((row) => ({
      id: row.id,
      name: row.name,
      color: row.color,
      createdAt: row.created_at,
    })),
    notes: notes.map((row) => ({
      id: row.id,
      folderId: row.folder_id,
      title: row.title,
      body: row.body,
      pinned: row.pinned === 1,
      deletedAt: row.deleted_at,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    })),
  };
  return JSON.stringify(backup, null, 2);
}

function isText(value: unknown): value is string {
  return typeof value === 'string';
}

function parseBackup(json: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(json);
  } catch {
    throw new Error('This file is not a valid backup.');
  }
  const candidate = data as Partial<Backup> | null;
  if (
    !candidate ||
    candidate.app !== BACKUP_APP ||
    typeof candidate.version !== 'number' ||
    !Array.isArray(candidate.folders) ||
    !Array.isArray(candidate.notes)
  ) {
    throw new Error('This file is not an Onyx backup.');
  }
  if (candidate.version > BACKUP_VERSION) {
    throw new Error('This backup was made by a newer version of the app.');
  }
  return candidate as Backup;
}

export async function restoreBackup(db: SQLiteDatabase, json: string): Promise<ImportSummary> {
  const backup = parseBackup(json);
  const summary: ImportSummary = { added: 0, updated: 0, skipped: 0 };

  await db.withExclusiveTransactionAsync(async (txn) => {
    const folderMap = new Map<string, string>();

    for (const folder of backup.folders) {
      if (!isText(folder.id) || !isText(folder.name) || !isText(folder.color)) {
        continue;
      }
      const byId = await txn.getFirstAsync<{ id: string }>(
        'SELECT id FROM folders WHERE id = ?',
        folder.id,
      );
      if (byId) {
        folderMap.set(folder.id, byId.id);
        continue;
      }
      const byName = await txn.getFirstAsync<{ id: string }>(
        'SELECT id FROM folders WHERE lower(name) = lower(?)',
        folder.name,
      );
      if (byName) {
        folderMap.set(folder.id, byName.id);
        continue;
      }
      await txn.runAsync(
        'INSERT INTO folders (id, name, color, created_at) VALUES (?, ?, ?, ?)',
        folder.id,
        folder.name,
        folder.color,
        isText(folder.createdAt) ? folder.createdAt : nowIso(),
      );
      folderMap.set(folder.id, folder.id);
    }

    for (const note of backup.notes) {
      if (!isText(note.id) || !isText(note.title) || !isText(note.body)) {
        summary.skipped += 1;
        continue;
      }
      const updatedAt = isText(note.updatedAt) ? note.updatedAt : nowIso();
      const createdAt = isText(note.createdAt) ? note.createdAt : updatedAt;
      const folderId = note.folderId ? (folderMap.get(note.folderId) ?? null) : null;
      const deletedAt = isText(note.deletedAt) ? note.deletedAt : null;
      const existing = await txn.getFirstAsync<{ updated_at: string }>(
        'SELECT updated_at FROM notes WHERE id = ?',
        note.id,
      );

      if (!existing) {
        await txn.runAsync(
          `INSERT INTO notes (id, folder_id, title, body, pinned, deleted_at, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          note.id,
          folderId,
          note.title,
          note.body,
          note.pinned ? 1 : 0,
          deletedAt,
          createdAt,
          updatedAt,
        );
        summary.added += 1;
      } else if (updatedAt > existing.updated_at) {
        await txn.runAsync(
          `UPDATE notes
           SET folder_id = ?, title = ?, body = ?, pinned = ?, deleted_at = ?, updated_at = ?
           WHERE id = ?`,
          folderId,
          note.title,
          note.body,
          note.pinned ? 1 : 0,
          deletedAt,
          updatedAt,
          note.id,
        );
        summary.updated += 1;
      } else {
        summary.skipped += 1;
      }
    }
  });

  return summary;
}

export function backupFileName(): string {
  return `onyx-backup-${nowIso().slice(0, 10)}.json`;
}
