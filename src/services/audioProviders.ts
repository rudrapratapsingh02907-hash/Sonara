import type { Track } from '../types';

const ACCENT_PALETTE = ['#a855f7', '#c084fc', '#6366f1', '#ec4899', '#f97316', '#38bdf8', '#2dd4bf', '#f59e0b'];

function pickAccent(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return ACCENT_PALETTE[hash % ACCENT_PALETTE.length];
}

function guessMoodsFromGenre(genre: string): string[] {
  const g = genre.toLowerCase();
  if (g.includes('lo-fi') || g.includes('lofi') || g.includes('ambient')) return ['Chill', 'Focus'];
  if (g.includes('electronic') || g.includes('dance') || g.includes('edm')) return ['Workout', 'Party'];
  if (g.includes('hip') || g.includes('rap')) return ['Party', 'Late Night'];
  if (g.includes('rock') || g.includes('metal')) return ['Workout'];
  if (g.includes('bollywood') || g.includes('indian') || g.includes('soundtrack')) return ['Romantic', 'Chill'];
  if (g.includes('indie') || g.includes('acoustic') || g.includes('singer')) return ['Chill', 'Sad'];
  if (g.includes('pop')) return ['Happy', 'Party'];
  return ['Chill'];
}

async function fetchWithTimeout(url: string, timeoutMs: number, signal?: AbortSignal): Promise<Response> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs);
  const onAbort = () => ctrl.abort();
  signal?.addEventListener('abort', onAbort, { once: true });
  try {
    return await fetch(url, { signal: ctrl.signal });
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

interface ItunesResult {
  trackId: number;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  previewUrl?: string;
  artworkUrl100?: string;
  trackTimeMillis?: number;
  primaryGenreName?: string;
  releaseDate?: string;
}

export async function searchItunesCatalog(query: string, limit = 12, signal?: AbortSignal): Promise<Track[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(trimmed)}&media=music&entity=song&limit=${limit}`;
    const res = await fetchWithTimeout(url, 6500, signal);
    if (!res.ok) return [];
    const data = (await res.json()) as { results?: ItunesResult[] };
    const results = Array.isArray(data.results) ? data.results : [];
    return results
      .filter((item) => item.trackName && item.artistName && item.previewUrl)
      .map((item) => {
        const genre = item.primaryGenreName || 'Pop';
        const art = (item.artworkUrl100 || '/assets/cover-saanjh.webp').replace('100x100bb', '600x600bb');
        const year = item.releaseDate ? new Date(item.releaseDate).getFullYear() : undefined;
        return {
          id: `itunes-${item.trackId}`,
          title: item.trackName!,
          artist: item.artistName!,
          album: item.collectionName || 'Single',
          duration: 30, // iTunes open previews are 30s CORS-friendly clips
          artwork: art,
          accentHex: pickAccent(item.trackName! + item.artistName!),
          moods: guessMoodsFromGenre(genre),
          genres: [genre],
          kind: 'song' as const,
          sourceType: 'online-itunes' as const,
          streamUrl: item.previewUrl,
          addedAt: Date.now(),
          year: Number.isFinite(year) ? year : undefined,
        };
      });
  } catch {
    return [];
  }
}

interface AudiusTrack {
  id: string;
  title?: string;
  duration?: number;
  genre?: string;
  mood?: string;
  artwork?: { '480x480'?: string; '150x150'?: string };
  user?: { name?: string };
}

let cachedAudiusHost: string | null = null;

async function getAudiusHost(signal?: AbortSignal): Promise<string | null> {
  if (cachedAudiusHost) return cachedAudiusHost;
  try {
    const res = await fetchWithTimeout('https://api.audius.co', 4500, signal);
    if (!res.ok) return null;
    const json = (await res.json()) as { data?: string[] };
    const host = json.data?.[0];
    if (host && host.startsWith('https://')) {
      cachedAudiusHost = host;
      return host;
    }
  } catch {
    // ignore
  }
  return null;
}

export async function searchAudiusCatalog(query: string, limit = 8, signal?: AbortSignal): Promise<Track[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  try {
    const host = await getAudiusHost(signal);
    if (!host) return [];
    const url = `${host}/v1/tracks/search?query=${encodeURIComponent(trimmed)}&app_name=SONARA_PWA&limit=${limit}`;
    const res = await fetchWithTimeout(url, 6500, signal);
    if (!res.ok) return [];
    const json = (await res.json()) as { data?: AudiusTrack[] };
    const rows = Array.isArray(json.data) ? json.data : [];
    return rows
      .filter((item) => item.id && item.title)
      .map((item) => {
        const genre = item.genre || 'Indie';
        return {
          id: `audius-${item.id}`,
          title: item.title!,
          artist: item.user?.name || 'Independent Artist',
          album: 'Audius Open Stream',
          duration: item.duration && item.duration > 5 ? item.duration : 180,
          artwork: item.artwork?.['480x480'] || item.artwork?.['150x150'] || '/assets/cover-neon-edm.webp',
          accentHex: pickAccent(item.title!),
          moods: item.mood ? [item.mood] : guessMoodsFromGenre(genre),
          genres: [genre],
          kind: 'song' as const,
          sourceType: 'online-audius' as const,
          streamUrl: `${host}/v1/tracks/${encodeURIComponent(item.id)}/stream?app_name=SONARA_PWA`,
          addedAt: Date.now(),
        };
      });
  } catch {
    return [];
  }
}

export interface MultiSourceSearchResult {
  tracks: Track[];
  usedProviders: string[];
  hadNetworkError: boolean;
}

export async function searchOnlineProviders(
  query: string,
  options: { enableAudius: boolean },
  signal?: AbortSignal,
): Promise<MultiSourceSearchResult> {
  const jobs: Array<Promise<{ name: string; items: Track[] }>> = [
    searchItunesCatalog(query, 12, signal).then((items) => ({ name: 'iTunes Previews', items })),
  ];
  if (options.enableAudius) {
    jobs.push(searchAudiusCatalog(query, 8, signal).then((items) => ({ name: 'Audius Open', items })));
  }

  const settled = await Promise.allSettled(jobs);
  const usedProviders: string[] = [];
  const merged: Track[] = [];
  const seen = new Set<string>();
  let anySuccess = false;

  for (const res of settled) {
    if (res.status === 'fulfilled') {
      if (res.value.items.length > 0) {
        anySuccess = true;
        usedProviders.push(res.value.name);
        for (const t of res.value.items) {
          const key = `${t.title.toLowerCase()}::${t.artist.toLowerCase()}`;
          if (!seen.has(key)) {
            seen.add(key);
            merged.push(t);
          }
        }
      }
    }
  }

  return {
    tracks: merged,
    usedProviders,
    hadNetworkError: !anySuccess && !navigator.onLine,
  };
}
