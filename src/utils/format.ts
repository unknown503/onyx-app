import { MS_PER_DAY } from './constants';
import type { Selection } from '../types';

export function displayTitle(title: string): string {
  const trimmed = title.trim();
  return trimmed.length > 0 ? trimmed : 'Untitled';
}


export function previewText(body: string): string {
  const stripped = body
    .replace(/#{1,6}\s/g, '')
    .replace(/\*\*/g, '')
    .replace(/__/g, '')
    .replace(/\*/g, '')
    .replace(/_/g, '')
    .replace(/~~/g, '')
    .replace(/`{1,3}/g, '')
    .replace(/^>\s*/gm, '')
    .replace(/^\s*[-*+]\s*\[[ xX]\]\s*/gm, '')
    .replace(/^\s*[-*+]\s*/gm, '')
    .replace(/^\s*\d+\.\s*/gm, '')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
  return stripped.length > 0 ? stripped : 'Empty note';
}

export function trashCountdown(deletedAt: string, retentionDays: number): string {
  const deleted = new Date(deletedAt).getTime();
  if (Number.isNaN(deleted)) {
    return '';
  }
  const msLeft = deleted + retentionDays * MS_PER_DAY - Date.now();
  if (msLeft <= 0) {
    return 'Deletes soon';
  }
  const days = Math.ceil(msLeft / MS_PER_DAY);
  return `Deletes in ${days} ${days === 1 ? 'day' : 'days'}`;
}

export function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const now = new Date();
  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function formatWhenLong(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const now = new Date();
  const datePart = date.toLocaleDateString([], { month: 'long', day: 'numeric', year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
  const timePart = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
  return `${datePart} · ${timePart}`;
}

export function selectionTitle(selection: Selection, folderName?: string): string {
  if (selection.type === 'all') {
    return 'All notes';
  }
  if (selection.type === 'uncategorized') {
    return 'Uncategorized';
  }
  return folderName ?? 'Folder';
}
