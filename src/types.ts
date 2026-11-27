export type Folder = {
  id: string;
  name: string;
  color: string;
  createdAt: string;
};

export type NoteListItem = {
  id: string;
  title: string;
  body: string;
  folderId: string | null;
  folderName: string | null;
  folderColor: string | null;
  pinned: boolean;
  updatedAt: string;
  deletedAt: string | null;
};

export type NoteDraft = {
  title: string;
  body: string;
  folderId: string | null;
  pinned: boolean;
  dirty: boolean;
};

export type NoteSaveStatus = 'Saved' | 'Saving' | 'Failed' | '';

export type FolderDialogState =
  | null
  | { mode: 'create' }
  | { mode: 'edit'; folder: Folder };

export type Selection =
  | { type: 'all' }
  | { type: 'uncategorized' }
  | { type: 'folder'; folderId: string };

export type LibraryCounts = {
  all: number;
  uncategorized: number;
  trash: number;
  byFolder: Record<string, number>;
};
