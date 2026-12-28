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
    description: 'Fetch CORS-allowed previews & artwork from public music APIs.',
  },
  {
    key: 'enableAudiusProvider',
    label: 'Audius Open Streams',
    description: 'Include full-length royalty-free/indie tracks from Audius.',
  },
  {
    key: 'enableSynthOfflineEngine',
    label: 'Offline Synth Engine',
    description: 'Play built-in tracks & ambient fallbacks with zero network usage.',
  },
  {
    key: 'enableDynamicAccent',
    label: 'Dynamic Song Accent',
    description: 'Subtly shift ambient tint & glow based on the current cover art.',
  },
  {
    key: 'enableLyricsPanel',
    label: 'Synced Lyrics Panel',
    description: 'Show time-synced verse panel inside the Full Player.',
  },
  {
    key: 'enableVisualizer',
    label: 'Audio Visualizer',
    description: 'Live 60fps frequency bars (auto-pauses on hidden tabs).',
  },
  {
    key: 'enablePlaylistImporter',
    label: 'Playlist Importer',
    description: 'Paste tracklists from Spotify / Apple Music to build playlists.',
  },
  {
    key: 'enableLocalAudioUpload',
    label: 'Local Audio Library',
    description: 'Upload and persist device MP3/WAV/M4A files in IndexedDB.',
  },
  {
    key: 'enableInstallPrompt',
    label: 'Install App Prompt',
    description: 'Surface clean one-tap PWA installation controls when supported.',
  },
];
