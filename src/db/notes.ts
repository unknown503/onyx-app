import type { SQLiteDatabase } from 'expo-sqlite';

import type { Folder, LibraryCounts, NoteListItem, Selection } from '../types';
import { createId, likeTerm, nowIso } from './ids';

let saveChain: Promise<void> = Promise.resolve();

/** Serialize note writes so screen navigation and reloads never race pending saves. */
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
  const totals = await db.getFirstAsync<{
    all_count: number;
    loose_count: number;
    trash_count: number;
  }>(`
    SELECT
      (SELECT COUNT(*) FROM notes WHERE deleted_at IS NULL) AS all_count,
      (SELECT COUNT(*) FROM notes WHERE deleted_at IS NULL AND folder_id IS NULL) AS loose_count,
      (SELECT COUNT(*) FROM notes WHERE deleted_at IS NOT NULL) AS trash_count
  `);
  const folderRows = await db.getAllAsync<{ folder_id: string; count: number }>(`
    SELECT folder_id, COUNT(*) AS count
    FROM notes
    WHERE deleted_at IS NULL AND folder_id IS NOT NULL
    GROUP BY folder_id
  `);
  const byFolder: Record<string, number> = {};
  for (const row of folderRows) {
    byFolder[row.folder_id] = row.count;
  }
  return {
    all: totals?.all_count ?? 0,
    uncategorized: totals?.loose_count ?? 0,
    trash: totals?.trash_count ?? 0,
    byFolder,
  };
}

export async function listNotes(
  db: SQLiteDatabase,
  selection: Selection,
  query: string,
): Promise<NoteListItem[]> {
  const trimmed = query.trim();
  const kind = selection.type === 'folder' ? 'folder' : selection.type;
  const folderId = selection.type === 'folder' ? selection.folderId : '';
  const rows = await db.getAllAsync<NoteRow>(
    `
      ${noteSelect}
      WHERE n.deleted_at IS NULL
        AND (
          ? = 'all'
          OR (? = 'uncategorized' AND n.folder_id IS NULL)
          OR (? = 'folder' AND n.folder_id = ?)
        )
        AND (
          ? = 0
          OR n.title LIKE ? ESCAPE '\\'
          OR n.body LIKE ? ESCAPE '\\'
        )
      ORDER BY n.pinned DESC, n.updated_at DESC
    `,
    kind,
    kind,
    kind,
    folderId,
    trimmed.length > 0 ? 1 : 0,
    likeTerm(trimmed),
    likeTerm(trimmed),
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

export async function saveNote(db: SQLiteDatabase, input: SaveNoteInput): Promise<string> {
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
  return id;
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
      'UPDATE notes SET folder_id = NULL, updated_at = ? WHERE folder_id = ?',
      nowIso(),
      id,
    );
    await txn.runAsync('DELETE FROM folders WHERE id = ?', id);
  });
}
