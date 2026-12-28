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
      return 'Preview 30s';
    case 'online-audius':
      return 'Open Stream';
    case 'local-file':
      return 'Local File';
    case 'external-url':
      return 'Direct URL';
    case 'metadata-only':
      return 'Imported';
    default:
      return 'SONARA Offline';
  }
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}
