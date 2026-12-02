import type { SQLiteDatabase } from 'expo-sqlite';

import { MS_PER_DAY, TRASH_RETENTION_DAYS } from '../utils/constants';
import type { Folder, LibraryCounts, NoteListItem, Selection } from '../types';
import { createId, likeTerm, nowIso } from './ids';

let saveChain: Promise<void> = Promise.resolve();

export function runSerializedSave<T>(task: () => Promise<T>): Promise<T> {
  const result = saveChain.then(task);
  saveChain = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

export function waitForPendingSaves(): Promise<void> {
  return saveChain;
}

type NoteRow = {
  id: string;
  title: string;
  body: string;
  folder_id: string | null;
  folder_name: string | null;
  folder_color: string | null;
  pinned: number;
  updated_at: string;
  deleted_at: string | null;
};

function mapNote(row: NoteRow): NoteListItem {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    folderId: row.folder_id,
    folderName: row.folder_name,
    folderColor: row.folder_color,
    pinned: row.pinned === 1,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
  };
}

const noteSelect = `
  SELECT
    n.id,
    n.title,
    n.body,
    n.folder_id,
    n.pinned,
    n.updated_at,
    n.deleted_at,
    f.name AS folder_name,
    f.color AS folder_color
  FROM notes n
  LEFT JOIN folders f ON f.id = n.folder_id
`;

export async function listFolders(db: SQLiteDatabase): Promise<Folder[]> {
  const rows = await db.getAllAsync<{
    id: string;
    name: string;
    color: string;
    created_at: string;
  }>('SELECT id, name, color, created_at FROM folders ORDER BY name COLLATE NOCASE');
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    color: row.color,
    createdAt: row.created_at,
  }));
}

export async function libraryCounts(db: SQLiteDatabase): Promise<LibraryCounts> {
  const rows = await db.getAllAsync<{ folder_id: string | null; trashed: number; count: number }>(`
    SELECT folder_id, deleted_at IS NOT NULL AS trashed, COUNT(*) AS count
    FROM notes
    GROUP BY folder_id, trashed
  `);
  const counts: LibraryCounts = { all: 0, uncategorized: 0, trash: 0, byFolder: {} };
  for (const row of rows) {
    if (row.trashed) {
      counts.trash += row.count;
      continue;
    }
    counts.all += row.count;
    if (row.folder_id === null) {
      counts.uncategorized += row.count;
    } else {
      counts.byFolder[row.folder_id] = row.count;
    }
  }
  return counts;
}

export async function listNotes(
  db: SQLiteDatabase,
  selection: Selection,
  query: string,
): Promise<NoteListItem[]> {
  const conditions = ['n.deleted_at IS NULL'];
  const params: string[] = [];
  if (selection.type === 'uncategorized') {
    conditions.push('n.folder_id IS NULL');
  } else if (selection.type === 'folder') {
    conditions.push('n.folder_id = ?');
    params.push(selection.folderId);
  }
  const trimmed = query.trim();
  if (trimmed.length > 0) {
    const term = likeTerm(trimmed);
    conditions.push("(n.title LIKE ? ESCAPE '\\' OR n.body LIKE ? ESCAPE '\\')");
    params.push(term, term);
  }
  const rows = await db.getAllAsync<NoteRow>(
    `${noteSelect}
     WHERE ${conditions.join(' AND ')}
     ORDER BY n.pinned DESC, n.updated_at DESC`,
    params,
  );
  return rows.map(mapNote);
}

export async function listTrash(db: SQLiteDatabase): Promise<NoteListItem[]> {
  const rows = await db.getAllAsync<NoteRow>(`
    ${noteSelect}
    WHERE n.deleted_at IS NOT NULL
    ORDER BY n.deleted_at DESC
  `);
  return rows.map(mapNote);
}

export async function getNote(db: SQLiteDatabase, id: string): Promise<NoteListItem | null> {
  const row = await db.getFirstAsync<NoteRow>(`${noteSelect} WHERE n.id = ?`, id);
  if (!row || row.deleted_at) {
    return null;
  }
  return mapNote(row);
}

export type SaveNoteInput = {
  id: string | null;
  title: string;
  body: string;
  folderId: string | null;
  pinned: boolean;
};

export async function saveNote(
  db: SQLiteDatabase,
  input: SaveNoteInput,
): Promise<{ id: string; updatedAt: string }> {
  const id = input.id ?? createId();
  const now = nowIso();
  if (input.id) {
    await db.runAsync(
      `UPDATE notes
       SET title = ?, body = ?, folder_id = ?, pinned = ?, updated_at = ?
       WHERE id = ? AND deleted_at IS NULL`,
      input.title,
      input.body,
      input.folderId,
      input.pinned ? 1 : 0,
      now,
      input.id,
    );
  } else {
    await db.runAsync(
      `INSERT INTO notes (id, folder_id, title, body, pinned, deleted_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, NULL, ?, ?)`,
      id,
      input.folderId,
      input.title,
      input.body,
      input.pinned ? 1 : 0,
      now,
      now,
    );
  }
  return { id, updatedAt: now };
}

export async function trashNote(db: SQLiteDatabase, id: string): Promise<void> {
  const now = nowIso();
  await db.runAsync(
    'UPDATE notes SET deleted_at = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL',
    now,
    now,
    id,
  );
}

export async function setNotePinned(
  db: SQLiteDatabase,
  id: string,
  pinned: boolean,
): Promise<void> {
  await db.runAsync(
    'UPDATE notes SET pinned = ?, updated_at = ? WHERE id = ? AND deleted_at IS NULL',
    pinned ? 1 : 0,
    nowIso(),
    id,
  );
}

export async function restoreNote(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync(
    'UPDATE notes SET deleted_at = NULL, updated_at = ? WHERE id = ?',
    nowIso(),
    id,
  );
}

export async function deleteNoteForever(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM notes WHERE id = ?', id);
}

export async function purgeExpiredTrash(db: SQLiteDatabase): Promise<void> {
  const cutoff = new Date(Date.now() - TRASH_RETENTION_DAYS * MS_PER_DAY).toISOString();
  await db.runAsync('DELETE FROM notes WHERE deleted_at IS NOT NULL AND deleted_at < ?', cutoff);
}

export function isUniqueConstraintError(error: unknown): boolean {
  return error instanceof Error && /UNIQUE constraint failed/i.test(error.message);
}

export async function createFolder(
  db: SQLiteDatabase,
  name: string,
  color: string,
): Promise<void> {
  await db.runAsync(
    'INSERT INTO folders (id, name, color, created_at) VALUES (?, ?, ?, ?)',
    createId(),
    name.trim(),
    color,
    nowIso(),
  );
}

export async function updateFolder(
  db: SQLiteDatabase,
  id: string,
  name: string,
  color: string,
): Promise<void> {
  await db.runAsync('UPDATE folders SET name = ?, color = ? WHERE id = ?', name.trim(), color, id);
}

export async function deleteFolder(db: SQLiteDatabase, id: string): Promise<void> {
  await db.withExclusiveTransactionAsync(async (txn) => {
    await txn.runAsync(
      `UPDATE notes
       SET folder_id = NULL,
           updated_at = CASE WHEN deleted_at IS NULL THEN ? ELSE updated_at END
       WHERE folder_id = ?`,
      nowIso(),
      id,
    );
    await txn.runAsync('DELETE FROM folders WHERE id = ?', id);
  });
}
