export type ThemeMode = 'dark' | 'light';
export type LanguageCode = 'en' | 'hi';
export type ScreenName = 'home' | 'search' | 'library' | 'playlists' | 'playlist' | 'settings';
export type CategoryChip = 'playlists' | 'artists' | 'albums' | 'podcasts';
export type RepeatMode = 'off' | 'all' | 'one';

export type TrackSourceType =
  | 'builtin-synth'   // Instant offline Web Audio musical synth engine
  | 'licensed-indie'  // Approved independent artist upload with ownership & license consent
  | 'online-audius'   // Open Audius Discovery API full-length stream
  | 'local-file'      // User-imported personal audio stored in IndexedDB
  | 'external-url'    // Direct CORS-allowed authorized audio URL
  | 'online-itunes'   // Open iTunes Search API 30s preview (opt-in only)
  | 'metadata-only';  // Imported metadata without authorized playable audio source

export type TrackAvailability = 'available' | 'preview' | 'unavailable';

export type LicenseType =
  | 'non-exclusive-streaming'
  | 'cc-by-4.0'
  | 'cc-by-nc-4.0';

export type SubmissionStatus = 'pending_review' | 'approved_local' | 'rejected';

export interface LicenseConsentRecord {
  id: string;
  submissionId: string;
  consentVersion: string;
  licenseType: LicenseType;
  legalOwnerName: string;
  stageName: string;
  contactEmail: string;
  profileOrWebsite?: string;
  isrcOrUpc?: string;
  ownershipNote?: string;
  audioSha256: string;
  audioFileName: string;
  audioMimeType: string;
  audioSizeBytes: number;
  declarations: {
    ownsOriginalRights: boolean;
    noUnclearedSamples: boolean;
    grantsStreamingPermission: boolean;
    confirmsAccuracy: boolean;
  };
  signature: string;
  signedAtIso: string;
}

export interface ArtistSubmission {
  id: string;
  trackId: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  genre: string;
  moods: string[];
  year: number;
  lyricsText?: string;
  audioBlobKey: string;
  coverBlobKey?: string;
  artworkFallback: string;
  accentHex: string;
  licenseType: LicenseType;
  consentRecordId: string;
  status: SubmissionStatus;
  reviewNote?: string;
  submittedAt: number;
  reviewedAt?: number;
}

export interface SynthPreset {
  bpm: number;
  rootMidi: number;
  scale: 'minor' | 'major' | 'dorian' | 'pentatonic' | 'phrygian';
  chordProgression: number[]; // degree offsets
  style: 'lofi' | 'ambient' | 'edm' | 'acoustic' | 'hiphop' | 'bollywood' | 'focus' | 'podcast';
  warmth: number; // filter cutoff 0.2 - 1.0
  groove: number; // drum intensity 0 - 1.0
}

export interface LyricLine {
  time: number; // seconds
  text: string;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // seconds
  artwork: string;
  accentHex: string;
  accentSoftHex?: string;
  moods: string[];
  genres: string[];
  kind: 'song' | 'podcast';
  sourceType: TrackSourceType;
  availability?: TrackAvailability;
  unavailableReason?: string;
  licenseLabel?: string;
  submissionId?: string;
  coverBlobKey?: string;
  streamUrl?: string;
  localBlobKey?: string;
  synthPreset?: SynthPreset;
  lyrics?: LyricLine[];
  explicit?: boolean;
  addedAt: number;
  year?: number;
  playCountLabel?: string;
}

export interface Playlist {
  id: string;
  name: string;
  description: string;
  artwork: string;
  creator: string;
  accentHex: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
  isSystem?: boolean;
  isRegularMix?: boolean;
  likesLabel?: string;
  source?: 'curated' | 'user' | 'imported' | 'mix' | 'saved-queue';
}

export interface TasteSignal {
  trackId: string;
  playCount: number;
  skipCount: number;
  totalListenSeconds: number;
  completionSum: number;
  completionCount: number;
  lastPlayedAt: number;
}

export interface PlaybackSettings {
  autoplayNext: boolean;
  enableOnlineSearch: boolean;
  enableAudius: boolean;
  audioQuality: 'balanced' | 'high';
  crossfadeSeconds: number;
  normalizedVolume: boolean;
  showVisualizer: boolean;
  fallbackToAmbient: boolean;
}

export interface NotificationSettings {
  trackChangeToasts: boolean;
  mixRefreshReminders: boolean;
  updateAlerts: boolean;
}

export interface UserProfile {
  displayName: string;
  subtitle: string;
  avatarEmoji: string;
  avatarHue: number;
  hasSetName?: boolean;
}

export interface FeatureFlags {
  enableOnlineSearch: boolean;
  enableAudiusProvider: boolean;
  enableSynthOfflineEngine: boolean;
  enableDynamicAccent: boolean;
  enableLyricsPanel: boolean;
  enableVisualizer: boolean;
  enablePlaylistImporter: boolean;
  enableLocalAudioUpload: boolean;
  enableArtistSubmissions: boolean;
  enableInstallPrompt: boolean;
}

export interface PersistedUserData {
  schemaVersion: number;
  appVersion: string;
  profile: UserProfile;
  theme: ThemeMode;
  language: LanguageCode;
  likedTrackIds: string[];
  userPlaylists: Playlist[];
  localTracks: Track[];
  licensedIndieTracks: Track[];
  artistSubmissions: ArtistSubmission[];
  consentRecords: LicenseConsentRecord[];
  externalTrackCache: Record<string, Track>;
  recentTrackIds: string[];
  recentPlaylistIds: string[];
  tasteSignals: Record<string, TasteSignal>;
  moodAffinity: Record<string, number>;
  genreAffinity: Record<string, number>;
  regularMixSeed: number;
  regularMixTrackIds: string[];
  regularMixUpdatedAt: number;
  regularMixReason: string;
  queueTrackIds: string[];
  lastTrackId: string | null;
  volume: number;
  shuffle: boolean;
  repeat: RepeatMode;
  playbackSettings: PlaybackSettings;
  notificationSettings: NotificationSettings;
  featureFlags: FeatureFlags;
  migrationLog: string[];
}

export interface AudioFallbackState {
  trackId: string;
  trackTitle: string;
  reason: string;
  isUsingSynthFallback: boolean;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
  actionLabel?: string;
  onAction?: () => void;
}
