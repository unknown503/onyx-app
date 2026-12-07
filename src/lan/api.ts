import Constants from 'expo-constants';
import type { SQLiteDatabase } from 'expo-sqlite';

import { createBackup, importNotes } from '@/db/backup';
import { getNote, listNotes } from '@/db/notes';
import { emitLibraryChanged } from '@/utils/events';
import type { NoteListItem } from '@/types';

import { isAuthorized, tryPin } from './auth';
import { appJs, indexHtml, stylesCss } from './webAssets';
import type { HttpRequest, HttpResponse, RequestHandler } from './server';

const JSON_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' };

function json(status: number, data: unknown, headers?: Record<string, string>): HttpResponse {
  return { status, headers: { ...JSON_HEADERS, ...headers }, body: JSON.stringify(data) };
}

function parseJson(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
}

// The web UI is same-origin, so any request carrying a different Origin is rejected.
function hasForeignOrigin(request: HttpRequest): boolean {
  const origin = request.headers.origin;
  return origin !== undefined && origin !== `http://${request.headers.host}`;
}

function sharedNote(note: NoteListItem) {
  return {
    id: note.id,
    title: note.title,
    body: note.body,
    folderName: note.folderName,
    pinned: note.pinned,
    updatedAt: note.updatedAt,
  };
}

// No inline code is allowed: scripts and styles are separate same-origin files.
const WEB_HEADERS = {
  'Content-Security-Policy': "default-src 'self'; base-uri 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
};

const WEB_ASSETS: Record<string, { type: string; body: string }> = {
  '/': { type: 'text/html; charset=utf-8', body: indexHtml },
  '/assets/app.js': { type: 'text/javascript; charset=utf-8', body: appJs },
  '/assets/styles.css': { type: 'text/css; charset=utf-8', body: stylesCss },
};

const NOTE_PATH = /^\/api\/v1\/notes\/([^/]+)$/;

export function createHandler(db: SQLiteDatabase): RequestHandler {
  return (request) => route(db, request);
}

async function route(db: SQLiteDatabase, request: HttpRequest): Promise<HttpResponse> {
  if (hasForeignOrigin(request)) {
    return json(403, { error: 'Forbidden' });
  }

  if (request.path === '/api/v1/info') {
    return request.method === 'GET'
      ? json(200, { app: 'onyx', version: Constants.expoConfig?.version ?? '' })
      : json(405, { error: 'Method not allowed' });
  }

  if (request.path === '/api/v1/auth') {
    if (request.method !== 'POST') {
      return json(405, { error: 'Method not allowed' });
    }
    const payload = parseJson(request.body) as { pin?: unknown } | undefined;
    const result = tryPin(payload?.pin);
    if (result.ok) {
      return json(200, { token: result.token });
    }
    return json(
      result.status,
      { error: result.status === 429 ? 'Too many attempts' : 'Wrong PIN' },
      result.retryAfterSeconds ? { 'Retry-After': String(result.retryAfterSeconds) } : undefined,
    );
  }

  if (request.path.startsWith('/api/v1/')) {
    if (!isAuthorized(request.headers.authorization)) {
      return json(401, { error: 'Unauthorized' });
    }

    if (request.path === '/api/v1/notes') {
      if (request.method !== 'GET') {
        return json(405, { error: 'Method not allowed' });
      }
      return json(200, (await listNotes(db, { type: 'all' }, '')).map(sharedNote));
    }

    const noteMatch = NOTE_PATH.exec(request.path);
    if (noteMatch) {
      if (request.method !== 'GET') {
        return json(405, { error: 'Method not allowed' });
      }
      const note = await getNote(db, decodeURIComponent(noteMatch[1]));
      return note ? json(200, sharedNote(note)) : json(404, { error: 'Not found' });
    }

    if (request.path === '/api/v1/backup') {
      if (request.method !== 'GET') {
        return json(405, { error: 'Method not allowed' });
      }
      return {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': 'attachment; filename="onyx-backup.json"',
        },
        body: await createBackup(db),
      };
    }

    if (request.path === '/api/v1/import') {
      if (request.method !== 'POST') {
        return json(405, { error: 'Method not allowed' });
      }
      const payload = parseJson(request.body);
      if (payload === undefined) {
        return json(400, { error: 'Invalid JSON' });
      }
      try {
        const result = await importNotes(db, payload);
        if (result.added > 0) {
          emitLibraryChanged();
        }
        return json(200, result);
      } catch (error) {
        return json(400, { error: error instanceof Error ? error.message : 'Import failed' });
      }
    }

    return json(404, { error: 'Not found' });
  }

  if (request.method === 'GET') {
    const asset = WEB_ASSETS[request.path];
    if (asset) {
      return { status: 200, headers: { 'Content-Type': asset.type, ...WEB_HEADERS }, body: asset.body };
    }
  }

  return { status: 404, body: 'Not Found' };
}
