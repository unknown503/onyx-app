import type { SQLiteDatabase } from 'expo-sqlite';

import { createHandler } from './api';
import { beginSession, endSession } from './auth';
import { startServer, stopServer, type LanServerInfo } from './server';

export type SharingInfo = LanServerInfo & { pin: string };

export async function startSharing(db: SQLiteDatabase): Promise<SharingInfo> {
  const info = await startServer(createHandler(db));
  return { ...info, pin: beginSession() };
}

export async function stopSharing(): Promise<void> {
  await stopServer();
  endSession();
}
