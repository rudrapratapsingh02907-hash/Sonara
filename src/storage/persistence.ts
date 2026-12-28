import { saveMetaSnapshot } from './db';
import { createDefaultUserData, migrateUserData } from './migrations';
import type { PersistedUserData } from '../types';

const STORAGE_KEY = 'sonara_user_state_v1';

export function loadPersistedData(): PersistedUserData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultUserData();
    const parsed = JSON.parse(raw);
    return migrateUserData(parsed);
  } catch {
    return createDefaultUserData();
  }
}

let saveTimer: number | null = null;

export function scheduleSavePersistedData(data: PersistedUserData): void {
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
  }
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    try {
      const serialized = JSON.stringify(data);
      localStorage.setItem(STORAGE_KEY, serialized);
      void saveMetaSnapshot('latest_state', data);
    } catch {
      // Handle storage quota safely by pruning external track cache
      try {
        const trimmed: PersistedUserData = { ...data, externalTrackCache: {} };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      } catch {
        // non-fatal
      }
    }
  }, 220);
}

export function clearPersistedData(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function exportBackupJson(data: PersistedUserData): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'SONARA',
      payload: data,
    },
    null,
    2,
  );
}

export function parseBackupJson(text: string): PersistedUserData | null {
  try {
    const parsed = JSON.parse(text);
    const payload = parsed && typeof parsed === 'object' && 'payload' in parsed ? parsed.payload : parsed;
    if (!payload || typeof payload !== 'object') return null;
    return migrateUserData(payload);
  } catch {
    return null;
  }
}
