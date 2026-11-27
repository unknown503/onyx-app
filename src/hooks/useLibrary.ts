import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useRef, useState } from 'react';

import { libraryCounts, listFolders, listNotes, waitForPendingSaves } from '../db/notes';
import type { Folder, LibraryCounts, NoteListItem, Selection } from '../types';
import { useDebouncedValue } from './useDebouncedValue';

const SEARCH_DEBOUNCE_MS = 200;
const emptyCounts: LibraryCounts = { all: 0, uncategorized: 0, trash: 0, byFolder: {} };

/**
 * Folders, notes and counts for the home screen. Search is debounced and out-of-order
 * responses are dropped, so fast typing never shows stale results.
 */
export function useLibrary() {
  const db = useSQLiteContext();
  const [selection, setSelection] = useState<Selection>({ type: 'all' });
  const [query, setQuery] = useState('');
  const [notes, setNotes] = useState<NoteListItem[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [counts, setCounts] = useState<LibraryCounts>(emptyCounts);
  const searchTerm = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const request = ++latestRequest.current;
    await waitForPendingSaves();
    const [nextFolders, nextNotes, nextCounts] = await Promise.all([
      listFolders(db),
      listNotes(db, selection, searchTerm),
      libraryCounts(db),
    ]);
    if (request !== latestRequest.current) {
      return;
    }
    setFolders(nextFolders);
    setNotes(nextNotes);
    setCounts(nextCounts);
    if (
      selection.type === 'folder' &&
      !nextFolders.some((folder) => folder.id === selection.folderId)
    ) {
      setSelection({ type: 'all' });
    }
  }, [db, searchTerm, selection]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { selection, setSelection, query, setQuery, notes, folders, counts, reload: load };
}
