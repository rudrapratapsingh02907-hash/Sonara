import type { Track } from '../types';
import { searchAudiusCatalog, searchItunesCatalog } from './audioProviders';

export interface ParsedTrackEntry {
  title: string;
  artist: string;
  duration?: number;
}

export interface PlaylistParseResult {
  entries: ParsedTrackEntry[];
  detectedPlatformUrl: 'spotify' | 'apple' | 'youtube' | null;
}

function parseDuration(str: string): number | undefined {
  const m = str.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return undefined;
  return parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
}

/**
 * Parses pasted Spotify / Apple Music tracklists, "Song - Artist", "Song by Artist",
 * CSV rows ("Title,Artist"), or numbered multi-line clipboard copies.
 * Explicitly refuses YouTube URLs — SONARA is audio-only and never extracts YouTube audio.
 */
export function parsePastedTracklist(rawText: string, swapArtistTitle = false): PlaylistParseResult {
  const text = rawText.trim();
  if (!text) return { entries: [], detectedPlatformUrl: null };

  const detectedPlatformUrl: 'spotify' | 'apple' | 'youtube' | null =
    /(?:youtube\.com|youtu\.be|music\.youtube\.com)/i.test(text)
      ? 'youtube'
      : /open\.spotify\.com|spotify:/i.test(text)
        ? 'spotify'
        : /music\.apple\.com/i.test(text)
          ? 'apple'
          : null;

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !/^https?:\/\//i.test(l) && !/^(title|song|track)\s*[,\t]/i.test(l));

  const entries: ParsedTrackEntry[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].replace(/^\d+[\.\)]\s*/, '').trim();
    if (!line) continue;

    // Tab-separated (typical desktop copy)
    if (line.includes('\t')) {
      const parts = line.split('\t').map((p) => p.trim()).filter(Boolean);
      if (parts.length >= 2) {
        const dur = parts.map(parseDuration).find(Boolean);
        const first = swapArtistTitle ? parts[1] : parts[0];
        const second = swapArtistTitle ? parts[0] : parts[1];
        entries.push({ title: first, artist: second, duration: dur });
        continue;
      }
    }

    // "Song - Artist" or "Song — Artist" or "Song – Artist"
    const dashMatch = line.match(/^(.+?)\s+[—–-]\s+(.+)$/);
    if (dashMatch) {
      const a = dashMatch[1].trim();
      const b = dashMatch[2].replace(/\s+\d{1,2}:\d{2}$/, '').trim();
      const durMatch = dashMatch[2].match(/(\d{1,2}:\d{2})$/);
      entries.push({
        title: swapArtistTitle ? b : a,
        artist: swapArtistTitle ? a : b,
        duration: durMatch ? parseDuration(durMatch[1]) : undefined,
      });
      continue;
    }

    // "Song by Artist"
    const byMatch = line.match(/^(.+?)\s+by\s+(.+)$/i);
    if (byMatch) {
      entries.push({
        title: swapArtistTitle ? byMatch[2].trim() : byMatch[1].trim(),
        artist: swapArtistTitle ? byMatch[1].trim() : byMatch[2].trim(),
      });
      continue;
    }

    // CSV "Song, Artist"
    if (line.includes(',')) {
      const parts = line.split(',').map((p) => p.replace(/^"|"$/g, '').trim()).filter(Boolean);
      if (parts.length >= 2) {
        entries.push({
          title: swapArtistTitle ? parts[1] : parts[0],
          artist: swapArtistTitle ? parts[0] : parts[1],
        });
        continue;
      }
    }

    // Plain song name (check if next line looks like artist + optional duration)
    if (i + 1 < lines.length && !parseDuration(line)) {
      const next = lines[i + 1];
      const nextIsDurOnly = Boolean(parseDuration(next));
      if (!nextIsDurOnly && !next.includes(' - ') && !next.includes(' — ') && next.length < 48) {
        const maybeDur = i + 2 < lines.length ? parseDuration(lines[i + 2]) : undefined;
        entries.push({ title: line, artist: next, duration: maybeDur });
        i += maybeDur ? 2 : 1;
        continue;
      }
    }

    if (!parseDuration(line) && line.length >= 2) {
      entries.push({ title: line, artist: 'Unknown Artist' });
    }
  }

  return { entries: entries.slice(0, 60), detectedPlatformUrl };
}

export async function buildImportedTracks(
  entries: ParsedTrackEntry[],
  autoMatchOnline: boolean,
  onProgress?: (done: number, total: number) => void,
): Promise<Track[]> {
  const results: Track[] = [];
  const total = entries.length;
  const fallbackArt = [
    '/assets/cover-saanjh.webp',
    '/assets/cover-chill-vibes.webp',
    '/assets/cover-midnight-lofi.webp',
    '/assets/cover-bollywood.webp',
  ];
  const fallbackAccents = ['#a855f7', '#c084fc', '#6366f1', '#f97316'];

  for (let i = 0; i < total; i += 1) {
    const entry = entries[i];
    let matched: Track | null = null;
    if (autoMatchOnline && navigator.onLine && i < 18) {
      const query = entry.artist !== 'Unknown Artist' ? `${entry.title} ${entry.artist}` : entry.title;
      const fullFound = await searchAudiusCatalog(query, 1);
      const found = fullFound.length > 0 ? fullFound : await searchItunesCatalog(query, 1);
      if (found.length > 0) {
        matched = {
          ...found[0],
          id: `imp-${Date.now()}-${i}-${found[0].id}`,
          title: entry.title || found[0].title,
          artist: entry.artist !== 'Unknown Artist' ? entry.artist : found[0].artist,
          availability: found[0].sourceType === 'online-itunes' ? 'preview' : 'available',
        };
      }
    }
    if (matched) {
      results.push(matched);
    } else {
      // Honestly mark unmatched tracks as unavailable instead of pretending they play
      results.push({
        id: `imp-meta-${Date.now()}-${i}`,
        title: entry.title,
        artist: entry.artist,
        album: 'Imported Playlist',
        duration: entry.duration ?? 0,
        artwork: fallbackArt[i % fallbackArt.length],
        accentHex: fallbackAccents[i % fallbackAccents.length],
        moods: ['Chill'],
        genres: ['Indie'],
        kind: 'song',
        sourceType: 'metadata-only',
        availability: 'unavailable',
        unavailableReason: 'No authorized full-length audio source matched yet. Import a local MP3 file to play.',
        addedAt: Date.now(),
      });
    }
    onProgress?.(i + 1, total);
  }

  return results;
}
