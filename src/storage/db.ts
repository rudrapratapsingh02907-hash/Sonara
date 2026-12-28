const DB_NAME = 'sonara_db';
const DB_VERSION = 2;

export const STORE_AUDIO = 'local_audio';
export const STORE_COVER = 'cover_art';
export const STORE_META = 'meta_snapshots';
export const STORE_TRACKS = 'tracks_meta';
export const STORE_PLAYLISTS = 'playlists';
export const STORE_SETTINGS = 'settings_state';
export const STORE_SUBMISSIONS = 'artist_submissions';
export const STORE_CONSENTS = 'consent_records';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      // Preserve existing v1 object stores non-destructively
      const stores = [
        STORE_AUDIO,
        STORE_COVER,
        STORE_META,
        STORE_TRACKS,
        STORE_PLAYLISTS,
        STORE_SETTINGS,
        STORE_SUBMISSIONS,
        STORE_CONSENTS,
      ];
      for (const name of stores) {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name);
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error ?? new Error('Failed to open IndexedDB'));
    };
  });
  return dbPromise;
}

export async function putInStore(storeName: string, key: string, value: unknown): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    tx.objectStore(storeName).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error(`IndexedDB put failed (${storeName})`));
  });
}

export async function getFromStore<T>(storeName: string, key: string): Promise<T | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const req = tx.objectStore(storeName).get(key);
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null);
      req.onerror = () => reject(req.error ?? new Error(`IndexedDB get failed (${storeName})`));
    });
  } catch {
    return null;
  }
}

export async function deleteFromStore(storeName: string, key: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // non-fatal
  }
}

export async function clearStore(storeName: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      tx.objectStore(storeName).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // non-fatal
  }
}

export async function saveAudioBlob(key: string, blob: Blob): Promise<void> {
  await putInStore(STORE_AUDIO, key, blob);
}

export async function getAudioBlob(key: string): Promise<Blob | null> {
  return getFromStore<Blob>(STORE_AUDIO, key);
}

export async function deleteAudioBlob(key: string): Promise<void> {
  await deleteFromStore(STORE_AUDIO, key);
}

export async function saveCoverBlob(key: string, blob: Blob): Promise<void> {
  await putInStore(STORE_COVER, key, blob);
}

export async function getCoverBlob(key: string): Promise<Blob | null> {
  return getFromStore<Blob>(STORE_COVER, key);
}

export async function deleteCoverBlob(key: string): Promise<void> {
  await deleteFromStore(STORE_COVER, key);
}

export async function clearAllAudioBlobs(): Promise<void> {
  await Promise.all([
    clearStore(STORE_AUDIO),
    clearStore(STORE_COVER),
    clearStore(STORE_TRACKS),
    clearStore(STORE_PLAYLISTS),
    clearStore(STORE_SETTINGS),
    clearStore(STORE_SUBMISSIONS),
    clearStore(STORE_CONSENTS),
  ]);
}

export async function saveMetaSnapshot(key: string, value: unknown): Promise<void> {
  try {
    await putInStore(STORE_META, key, value);
  } catch {
    // non-fatal fallback to LocalStorage
  }
}

export async function getStorageEstimateMB(): Promise<{ usedMB: number; quotaMB: number } | null> {
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      return {
        usedMB: Number(((est.usage ?? 0) / (1024 * 1024)).toFixed(2)),
        quotaMB: Number(((est.quota ?? 0) / (1024 * 1024)).toFixed(0)),
      };
    }
  } catch {
    // ignore
  }
  return null;
}
