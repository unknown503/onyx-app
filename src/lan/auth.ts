import { getRandomBytes } from 'expo-crypto';

const PIN_DIGITS = 4;
const PIN_SPACE = 10 ** PIN_DIGITS;
// Largest multiple of PIN_SPACE below 2^32: values at or above it are redrawn to avoid modulo bias.
const PIN_LIMIT = Math.floor(0x100000000 / PIN_SPACE) * PIN_SPACE;
const MAX_FAILURES = 5;
const LOCKOUT_MS = 60_000;

let pin: string | null = null;
const tokens = new Set<string>();
let failures = 0;
let lockedUntil = 0;

export type AuthResult =
  | { ok: true; token: string }
  | { ok: false; status: 401 | 429; retryAfterSeconds?: number };

function randomPin(): string {
  for (;;) {
    const bytes = getRandomBytes(4);
    const value = ((bytes[0] << 24) | (bytes[1] << 16) | (bytes[2] << 8) | bytes[3]) >>> 0;
    if (value < PIN_LIMIT) {
      return String(value % PIN_SPACE).padStart(PIN_DIGITS, '0');
    }
  }
}

function randomToken(): string {
  return Array.from(getRandomBytes(32), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i += 1) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

export function beginSession(): string {
  pin = randomPin();
  tokens.clear();
  failures = 0;
  lockedUntil = 0;
  return pin;
}

export function endSession(): void {
  pin = null;
  tokens.clear();
  failures = 0;
  lockedUntil = 0;
}

export function sessionCount(): number {
  return tokens.size;
}

export function tryPin(attempt: unknown): AuthResult {
  const now = Date.now();
  if (now < lockedUntil) {
    return { ok: false, status: 429, retryAfterSeconds: Math.ceil((lockedUntil - now) / 1000) };
  }
  if (pin !== null && typeof attempt === 'string' && safeEqual(attempt, pin)) {
    failures = 0;
    const token = randomToken();
    tokens.add(token);
    return { ok: true, token };
  }
  failures += 1;
  if (failures >= MAX_FAILURES) {
    failures = 0;
    lockedUntil = now + LOCKOUT_MS;
    return { ok: false, status: 429, retryAfterSeconds: LOCKOUT_MS / 1000 };
  }
  return { ok: false, status: 401 };
}

export function isAuthorized(authorization: string | undefined): boolean {
  if (!authorization?.startsWith('Bearer ')) {
    return false;
  }
  const candidate = authorization.slice('Bearer '.length);
  let match = false;
  for (const token of tokens) {
    if (safeEqual(candidate, token)) {
      match = true;
    }
  }
  return match;
}
