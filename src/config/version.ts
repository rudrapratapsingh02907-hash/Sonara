export const APP_NAME = 'SONARA';
export const APP_TAGLINE = 'Feel every frequency.';
export const APP_VERSION = '1.2.0';
export const SCHEMA_VERSION = 4;

export const CHANGELOG = [
  {
    version: '1.2.0',
    date: '2026-12-28',
    notes: [
      'Pure audio-only experience: zero video players, zero YouTube embeds or extractors.',
      'Honest track availability: unavailable tracks are clearly labeled instead of silently substituting fallback audio.',
      'Dedicated top-level Playlists screen alongside Home, Search, Library, Now Playing, Queue, and Settings.',
      'Independent Artist Audio Upload prototype with ownership verification, mandatory licensing consent, SHA-256 fingerprint, downloadable JSON receipt, and local review workflow.',
      'Upgraded IndexedDB v2 storage & backend-ready repository/provider contracts (zero budget, no paid cloud/API).',
      'Enhanced MediaSession positionState & lockscreen controls for smoother background audio playback.',
    ],
  },
  {
    version: '1.1.0',
    date: '2026-12-28',
    notes: [
      'Standalone Capacitor Android APK build with custom glossy adaptive launcher icons.',
      'Prioritized full-length Audius open streams with Full Songs Only filter.',
    ],
  },
];
