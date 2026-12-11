import type { SQLiteDatabase } from 'expo-sqlite';

import { createHandler } from './api';
import { beginSession, endSession } from './auth';
import { startServer, stopServer, type LanServerInfo } from './server';

export type SharingInfo = LanServerInfo & { pin: string };

let current: SharingInfo | null = null;
const listeners = new Set<() => void>();

function setCurrent(next: SharingInfo | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

export function subscribeSharing(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSharing(): SharingInfo | null {
  return current;
}

export async function startSharing(db: SQLiteDatabase): Promise<SharingInfo> {
  const info = await startServer(createHandler(db));
  const started = { ...info, pin: beginSession() };
  setCurrent(started);
  return started;
}

export async function stopSharing(): Promise<void> {
  setCurrent(null);
  await stopServer();
  endSession();
}
