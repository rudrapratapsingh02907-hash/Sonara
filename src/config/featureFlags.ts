import type { FeatureFlags } from '../types';

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  enableOnlineSearch: true,
  enableAudiusProvider: true,
  enableSynthOfflineEngine: true,
  enableDynamicAccent: true,
  enableLyricsPanel: true,
  enableVisualizer: true,
  enablePlaylistImporter: true,
  enableLocalAudioUpload: true,
  enableArtistSubmissions: true,
  enableInstallPrompt: true,
};

export const FEATURE_FLAG_META: Array<{
  key: keyof FeatureFlags;
  label: string;
  description: string;
}> = [
  {
    key: 'enableOnlineSearch',
    label: 'Open Catalog Search',
    description: 'Fetch CORS-allowed full streams & optional previews from free public audio APIs.',
  },
  {
    key: 'enableAudiusProvider',
    label: 'Audius Open Streams',
    description: 'Include full-length royalty-free/indie audio tracks from Audius.',
  },
  {
    key: 'enableSynthOfflineEngine',
    label: 'Offline Synth Engine',
    description: 'Play built-in SONARA audio tracks with zero network usage.',
  },
  {
    key: 'enableDynamicAccent',
    label: 'Dynamic Song Accent',
    description: 'Subtly shift ambient tint & glow based on the current album artwork.',
  },
  {
    key: 'enableLyricsPanel',
    label: 'Synced Lyrics Panel',
    description: 'Show time-synced verse panel inside Now Playing.',
  },
  {
    key: 'enableVisualizer',
    label: 'Audio Visualizer',
    description: 'Live 60fps frequency bars (auto-pauses on hidden tabs).',
  },
  {
    key: 'enablePlaylistImporter',
    label: 'Playlist Importer',
    description: 'Paste text tracklists from Spotify / Apple Music (no YouTube extraction).',
  },
  {
    key: 'enableLocalAudioUpload',
    label: 'Local Audio Library',
    description: 'Import and persist personal MP3/WAV/M4A files in IndexedDB.',
  },
  {
    key: 'enableArtistSubmissions',
    label: 'Artist Upload Prototype',
    description: 'Submit independent audio locally with ownership & licensing consent.',
  },
  {
    key: 'enableInstallPrompt',
    label: 'Install App Prompt',
    description: 'Surface clean one-tap PWA installation controls when supported.',
  },
];
