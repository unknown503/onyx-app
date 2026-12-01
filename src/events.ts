type Listener = () => void;

const listeners = new Set<Listener>();

export function onLibraryChanged(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitLibraryChanged(): void {
  listeners.forEach((listener) => listener());
}
