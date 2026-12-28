import type { TasteSignal, Track } from '../types';

function seededJitter(id: string, seed: number): number {
  let h = seed * 2654435761;
  for (let i = 0; i < id.length; i += 1) {
    h = (Math.imul(h ^ id.charCodeAt(i), 2246822507)) >>> 0;
  }
  return (h % 1000) / 1000;
}

export interface MixGenerationResult {
  trackIds: string[];
  reason: string;
  topMood: string;
  topGenre: string;
}

/**
 * Computes taste-based "Your Regular Mix" using plays, skips, completion ratio,
 * likes, mood/genre affinities, recency decay, and a refresh rotation seed.
 */
export function generateRegularMix(params: {
  allTracks: Track[];
  likedTrackIds: string[];
  tasteSignals: Record<string, TasteSignal>;
  moodAffinity: Record<string, number>;
  genreAffinity: Record<string, number>;
  seed: number;
  limit?: number;
}): MixGenerationResult {
  const { allTracks, likedTrackIds, tasteSignals, moodAffinity, genreAffinity, seed, limit = 8 } = params;
  const likedSet = new Set(likedTrackIds);
  const songs = allTracks.filter((t) => t.kind === 'song');
  const pool = songs.length > 0 ? songs : allTracks;

  const topMood =
    Object.entries(moodAffinity).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Chill';
  const topGenre =
    Object.entries(genreAffinity).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Lo-Fi';

  const now = Date.now();
  const scored = pool.map((track) => {
    const sig = tasteSignals[track.id];
    let score = 0;

    if (likedSet.has(track.id)) score += 3.6;

    if (sig) {
      const avgCompletion = sig.completionCount > 0 ? sig.completionSum / sig.completionCount : 0.5;
      score += Math.min(sig.playCount, 8) * 0.65;
      score += avgCompletion * 2.4;
      // Penalize tracks skipped early repeatedly
      if (sig.skipCount > 0 && avgCompletion < 0.35) {
        score -= sig.skipCount * 1.9;
      } else {
        score -= sig.skipCount * 0.55;
      }
      // Subtle recency decay so older favorites resurface smoothly
      const hoursAgo = (now - sig.lastPlayedAt) / 3600000;
      if (hoursAgo < 1) score -= 0.4;
      else if (hoursAgo < 72) score += 0.9;
      else score += 0.4;
    } else {
      // Unplayed discovery bonus
      score += 1.2;
    }

    // Mood & genre taste affinity
    for (const m of track.moods) {
      score += Math.min(moodAffinity[m] ?? 0, 12) * 0.25;
    }
    for (const g of track.genres) {
      score += Math.min(genreAffinity[g] ?? 0, 12) * 0.28;
    }

    // Local uploads get a gentle personal boost
    if (track.sourceType === 'local-file') score += 0.8;

    // Seeded novelty rotation so "Refresh Mix" yields genuinely fresh order
    score += seededJitter(track.id, seed) * 2.1;

    return { track, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const selected = scored.slice(0, Math.min(limit, scored.length)).map((x) => x.track.id);

  const reason = `Tuned to your ${topMood} & ${topGenre} taste`;
  return {
    trackIds: selected,
    reason,
    topMood,
    topGenre,
  };
}
