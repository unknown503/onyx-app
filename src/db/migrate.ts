import type { SQLiteDatabase } from 'expo-sqlite';

import { folderPalette } from '../utils/theme';
import { createId, nowIso } from './ids';
import { purgeExpiredTrash } from './notes';

const DATABASE_VERSION = 2;

const DEFAULT_FOLDERS: { name: string; color: string }[] = [
  { name: 'Journal', color: folderPalette[0] },
  { name: 'Ideas', color: folderPalette[1] },
];

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const versionRow = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion < DATABASE_VERSION) {
    if (currentVersion === 0) {
      await db.execAsync('PRAGMA journal_mode = WAL;');
    }
    await db.withExclusiveTransactionAsync(async (txn) => {
      if (currentVersion === 0) {
        await createInitialSchema(txn);
      } else {
        await txn.execAsync(`
          DROP TABLE IF EXISTS note_tags;
          DROP TABLE IF EXISTS tags;
        `);
      }
      await txn.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
    });
  }

  await purgeExpiredTrash(db);
}

async function createInitialSchema(txn: Pick<SQLiteDatabase, 'execAsync' | 'runAsync'>) {
  await txn.execAsync(`
    CREATE TABLE IF NOT EXISTS folders (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS notes (
      id TEXT PRIMARY KEY NOT NULL,
      folder_id TEXT,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      pinned INTEGER NOT NULL DEFAULT 0,
      deleted_at TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (folder_id) REFERENCES folders(id) ON DELETE SET NULL
    );
    CREATE INDEX IF NOT EXISTS notes_folder_idx ON notes (folder_id);
    CREATE INDEX IF NOT EXISTS notes_deleted_idx ON notes (deleted_at);
    CREATE UNIQUE INDEX IF NOT EXISTS folders_name_lower ON folders (lower(name));
  `);

  const createdAt = nowIso();
  for (const folder of DEFAULT_FOLDERS) {
    await txn.runAsync(
      'INSERT OR IGNORE INTO folders (id, name, color, created_at) VALUES (?, ?, ?, ?)',
      createId(),
      folder.name,
      folder.color,
      createdAt,
    );
  }
}
