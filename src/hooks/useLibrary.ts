import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useEffect, useRef, useState } from 'react';

import { libraryCounts, listFolders, listNotes, waitForPendingSaves } from '@/db/notes';
import { onLibraryChanged } from '@/utils/events';
import type { Folder, LibraryCounts, NoteListItem, Selection } from '@/types';
import { useDebouncedValue } from './useDebouncedValue';

export const SelectionTypeAll: Selection = { type: 'all' };
const SEARCH_DEBOUNCE_MS = 200;
const emptyCounts: LibraryCounts = { all: 0, uncategorized: 0, trash: 0, byFolder: {} };

export function useLibrary() {
  const db = useSQLiteContext();
  const [selection, setSelection] = useState<Selection>(SelectionTypeAll);
  const [query, setQuery] = useState('');
  const [notes, setNotes] = useState<NoteListItem[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [counts, setCounts] = useState<LibraryCounts>(emptyCounts);
  const searchTerm = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const latestNotesRequest = useRef(0);
  const latestMetaRequest = useRef(0);

  const loadMeta = useCallback(async () => {
    const request = ++latestMetaRequest.current;
    await waitForPendingSaves();
    const [nextFolders, nextCounts] = await Promise.all([listFolders(db), libraryCounts(db)]);
    if (request !== latestMetaRequest.current) {
      return;
    }
    setFolders(nextFolders);
    setCounts(nextCounts);
    setSelection((current) =>
      current.type === 'folder' &&
      !nextFolders.some((folder) => folder.id === current.folderId)
        ? SelectionTypeAll
        : current,
    );
  }, [db]);

  const loadNotes = useCallback(async () => {
    const request = ++latestNotesRequest.current;
    await waitForPendingSaves();
    const nextNotes = await listNotes(db, selection, searchTerm);
    if (request !== latestNotesRequest.current) {
      return;
    }
    setNotes(nextNotes);
    setLoaded(true);
  }, [db, searchTerm, selection]);

  const reload = useCallback(() => Promise.all([loadMeta(), loadNotes()]).then(() => undefined), [
    loadMeta,
    loadNotes,
  ]);

  useEffect(() => onLibraryChanged(() => void reload()), [reload]);

  useFocusEffect(
    useCallback(() => {
      void loadMeta();
    }, [loadMeta]),
  );

  useFocusEffect(
    useCallback(() => {
      void loadNotes();
    }, [loadNotes]),
  );

  return { selection, setSelection, query, setQuery, notes, loaded, folders, counts, reload };
}
