import type { Track } from '../types';

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatTotalDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '0m';
  const hours = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${Math.max(1, mins)}m`;
}

export function sourceLabel(sourceType: string, availability?: Track['availability']): string {
  if (availability === 'unavailable' || sourceType === 'metadata-only') {
    return 'Unavailable';
  }
  switch (sourceType) {
    case 'online-itunes':
      return '30s Preview';
    case 'online-audius':
      return 'Full • Open';
    case 'licensed-indie':
      return 'Full • Licensed';
    case 'local-file':
      return 'Full • Local';
    case 'external-url':
      return 'Full • URL';
    default:
      return 'Full • Offline';
  }
}

export function licenseFriendlyName(licenseType: string): string {
  switch (licenseType) {
    case 'cc-by-4.0':
      return 'Creative Commons CC-BY 4.0';
    case 'cc-by-nc-4.0':
      return 'Creative Commons CC-BY-NC 4.0';
    default:
      return 'Non-Exclusive Streaming License';
  }
}

export function isTrackPlayable(track: Track | null | undefined): boolean {
  if (!track) return false;
  if (track.availability === 'unavailable' || track.sourceType === 'metadata-only') return false;
  return true;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
