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

export function sourceLabel(sourceType: string): string {
  switch (sourceType) {
    case 'online-itunes':
      return '30s Preview';
    case 'online-audius':
      return 'Full • Open';
    case 'local-file':
      return 'Full • Local';
    case 'external-url':
      return 'Full • URL';
    case 'metadata-only':
      return 'Imported';
    default:
      return 'Full • Offline';
  }
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
