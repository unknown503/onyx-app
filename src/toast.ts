import { useSyncExternalStore } from 'react';

export type ToastState = {
  id: number;
  message: string;
  actionLabel: string;
  onAction: () => void;
} | null;

const TOAST_MS = 5000;

let current: ToastState = null;
let nextId = 1;
let hideTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function set(next: ToastState) {
  current = next;
  listeners.forEach((listener) => listener());
}

export function hideToast() {
  if (hideTimer) {
    clearTimeout(hideTimer);
    hideTimer = null;
  }
  set(null);
}

export function showToast(toast: { message: string; actionLabel: string; onAction: () => void }) {
  if (hideTimer) {
    clearTimeout(hideTimer);
  }
  set({ id: nextId++, ...toast });
  hideTimer = setTimeout(hideToast, TOAST_MS);
}

export function useToast(): ToastState {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    () => current,
  );
}
