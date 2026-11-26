import type { SQLiteDatabase } from 'expo-sqlite';

import { createId, nowIso } from './ids';

const DATABASE_VERSION = 2;

export async function migrate(db: SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');

  const versionRow = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = versionRow?.user_version ?? 0;
  if (currentVersion >= DATABASE_VERSION) {
    return;
  }

  if (currentVersion === 0) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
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
    await db.runAsync(
      'INSERT INTO folders (id, name, color, created_at) VALUES (?, ?, ?, ?)',
      createId(),
      'Journal',
      '#8B7AE8',
      createdAt,
    );
    await db.runAsync(
      'INSERT INTO folders (id, name, color, created_at) VALUES (?, ?, ?, ?)',
      createId(),
      'Ideas',
      '#5E8FD6',
      createdAt,
    );
  } else {
    await db.execAsync(`
      DROP TABLE IF EXISTS note_tags;
      DROP TABLE IF EXISTS tags;
    `);
  }

  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
