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

interface AudiusTrack {
  id: string;
  title?: string;
  duration?: number;
  genre?: string;
  mood?: string;
  artwork?: { '480x480'?: string; '150x150'?: string; '1000x1000'?: string };
  user?: { name?: string };
}

const FALLBACK_AUDIUS_HOSTS = [
  'https://discoveryprovider.audius.co',
  'https://discoveryprovider2.audius.co',
  'https://audius-discovery-1.cultur3stake.com',
];

let cachedAudiusHost: string | null = null;

async function getAudiusHosts(signal?: AbortSignal): Promise<string[]> {
  if (cachedAudiusHost) {
    return [cachedAudiusHost, ...FALLBACK_AUDIUS_HOSTS.filter((h) => h !== cachedAudiusHost)];
  }
  try {
    const res = await fetchWithTimeout('https://api.audius.co', 4500, signal);
    if (res.ok) {
      const json = (await res.json()) as { data?: string[] };
      const discovered = (json.data ?? []).filter((h) => typeof h === 'string' && h.startsWith('https://')).slice(0, 3);
      if (discovered.length > 0) {
        cachedAudiusHost = discovered[0];
        return [...discovered, ...FALLBACK_AUDIUS_HOSTS];
      }
    }
  } catch {
    // fall back to known healthy hosts
  }
  return FALLBACK_AUDIUS_HOSTS;
}

function mapAudiusTrack(item: AudiusTrack, host: string): Track {
  const genre = item.genre || 'Indie';
  return {
    id: `audius-${item.id}`,
    title: item.title || 'Untitled Track',
    artist: item.user?.name || 'Independent Artist',
    album: 'Audius Full Stream',
    duration: item.duration && item.duration > 10 ? item.duration : 180,
    artwork:
      item.artwork?.['480x480'] ||
      item.artwork?.['1000x1000'] ||
      item.artwork?.['150x150'] ||
      '/assets/cover-neon-edm.webp',
    accentHex: pickAccent(item.title || item.id),
    moods: item.mood ? [item.mood] : guessMoodsFromGenre(genre),
    genres: [genre],
    kind: 'song',
    sourceType: 'online-audius',
    streamUrl: `${host}/v1/tracks/${encodeURIComponent(item.id)}/stream?app_name=SONARA_APP`,
    addedAt: Date.now(),
  };
}

/**
 * Fetches FULL-LENGTH open-stream tracks from Audius (tries multiple discovery hosts for reliability).
 */
export async function searchAudiusCatalog(query: string, limit = 16, signal?: AbortSignal): Promise<Track[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];
  const hosts = await getAudiusHosts(signal);
  for (const host of hosts) {
    try {
      const url = `${host}/v1/tracks/search?query=${encodeURIComponent(trimmed)}&app_name=SONARA_APP&limit=${limit}`;
      const res = await fetchWithTimeout(url, 6000, signal);
      if (!res.ok) continue;
      const json = (await res.json()) as { data?: AudiusTrack[] };
      const rows = Array.isArray(json.data) ? json.data : [];
      const mapped = rows.filter((item) => item.id && item.title).map((item) => mapAudiusTrack(item, host));
      if (mapped.length > 0) {
        cachedAudiusHost = host;
        return mapped;
      }
    } catch {
      if (signal?.aborted) return [];
    }
  }
  return [];
}

/**
 * Fetches trending FULL-LENGTH open songs from Audius for live discovery on Home.
 */
export async function fetchAudiusTrending(limit = 10, signal?: AbortSignal): Promise<Track[]> {
  const hosts = await getAudiusHosts(signal);
  for (const host of hosts) {
    try {
      const url = `${host}/v1/tracks/trending?app_name=SONARA_APP&limit=${limit}`;
      const res = await fetchWithTimeout(url, 6000, signal);
      if (!res.ok) continue;
      const json = (await res.json()) as { data?: AudiusTrack[] };
      const rows = Array.isArray(json.data) ? json.data : [];
      const mapped = rows.filter((item) => item.id && item.title).map((item) => mapAudiusTrack(item, host));
      if (mapped.length > 0) {
        cachedAudiusHost = host;
        return mapped;
      }
    } catch {
      if (signal?.aborted) return [];
    }
  }
  return [];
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

export async function searchItunesCatalog(query: string, limit = 10, signal?: AbortSignal): Promise<Track[]> {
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
          duration: 30, // Apple's public API only permits 30s previews for commercial label tracks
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

export interface MultiSourceSearchResult {
  fullTracks: Track[];
  previewTracks: Track[];
  usedProviders: string[];
  hadNetworkError: boolean;
}

export async function searchOnlineProviders(
  query: string,
  options: { enableAudius: boolean },
  signal?: AbortSignal,
): Promise<MultiSourceSearchResult> {
  const jobs: Array<Promise<{ kind: 'full' | 'preview'; name: string; items: Track[] }>> = [];

  // Prioritize FULL-LENGTH open streams first!
  if (options.enableAudius) {
    jobs.push(searchAudiusCatalog(query, 16, signal).then((items) => ({ kind: 'full', name: 'Audius Full', items })));
  }
  jobs.push(searchItunesCatalog(query, 10, signal).then((items) => ({ kind: 'preview', name: 'iTunes 30s', items })));

  const settled = await Promise.allSettled(jobs);
  const usedProviders: string[] = [];
  const fullTracks: Track[] = [];
  const previewTracks: Track[] = [];
  const seen = new Set<string>();
  let anySuccess = false;

  for (const res of settled) {
    if (res.status === 'fulfilled' && res.value.items.length > 0) {
      anySuccess = true;
      usedProviders.push(res.value.name);
      for (const t of res.value.items) {
        const key = `${t.title.toLowerCase()}::${t.artist.toLowerCase()}::${res.value.kind}`;
        if (!seen.has(key)) {
          seen.add(key);
          if (res.value.kind === 'full') fullTracks.push(t);
          else previewTracks.push(t);
        }
      }
    }
  }

  return {
    fullTracks,
    previewTracks,
    usedProviders,
    hadNetworkError: !anySuccess && !navigator.onLine,
  };
}
