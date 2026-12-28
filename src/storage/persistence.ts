import {
  STORE_CONSENTS,
  STORE_PLAYLISTS,
  STORE_SETTINGS,
  STORE_SUBMISSIONS,
  STORE_TRACKS,
  putInStore,
  saveMetaSnapshot,
} from './db';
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

async function syncToIndexedDb(data: PersistedUserData): Promise<void> {
  try {
    await Promise.all([
      putInStore(STORE_TRACKS, 'local_tracks', data.localTracks),
      putInStore(STORE_TRACKS, 'licensed_indie_tracks', data.licensedIndieTracks),
      putInStore(STORE_PLAYLISTS, 'user_playlists', data.userPlaylists),
      putInStore(STORE_SUBMISSIONS, 'all_submissions', data.artistSubmissions),
      putInStore(STORE_CONSENTS, 'all_consents', data.consentRecords),
      putInStore(STORE_SETTINGS, 'app_settings', {
        profile: data.profile,
        theme: data.theme,
        language: data.language,
        playbackSettings: data.playbackSettings,
        notificationSettings: data.notificationSettings,
        featureFlags: data.featureFlags,
        schemaVersion: data.schemaVersion,
        appVersion: data.appVersion,
      }),
      saveMetaSnapshot('latest_state', data),
    ]);
  } catch {
    // Non-fatal fallback when IndexedDB is restricted
  }
}

export function scheduleSavePersistedData(data: PersistedUserData): void {
  if (saveTimer !== null) {
    window.clearTimeout(saveTimer);
  }
  saveTimer = window.setTimeout(() => {
    saveTimer = null;
    try {
      const serialized = JSON.stringify(data);
      localStorage.setItem(STORAGE_KEY, serialized);
    } catch {
      // Handle storage quota safely by pruning external track cache
      try {
        const trimmed: PersistedUserData = { ...data, externalTrackCache: {} };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
      } catch {
        // non-fatal
      }
    }
    void syncToIndexedDb(data);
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
