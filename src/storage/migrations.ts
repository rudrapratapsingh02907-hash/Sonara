import { DEFAULT_FEATURE_FLAGS } from '../config/featureFlags';
import { APP_VERSION, SCHEMA_VERSION } from '../config/version';
import type { PersistedUserData } from '../types';

export function createDefaultUserData(): PersistedUserData {
  return {
    schemaVersion: SCHEMA_VERSION,
    appVersion: APP_VERSION,
    profile: {
      displayName: 'Listener',
      subtitle: 'Ad-Free Local Edition',
      avatarEmoji: '🎧',
      avatarHue: 272,
      hasSetName: false,
    },
    theme: 'dark',
    language: 'en',
    likedTrackIds: ['sn-saanjh', 'sn-purple-meadow', 'sn-midnight-bokeh'],
    userPlaylists: [
      {
        id: 'pl-user-favorites',
        name: 'My Playlist',
        description: 'Personal late-night rotation & saved discoveries.',
        artwork: '/assets/cover-saanjh.webp',
        creator: 'You',
        accentHex: '#a855f7',
        trackIds: ['sn-saanjh', 'sn-amber-terrace', 'sn-midnight-bokeh'],
        createdAt: Date.now() - 86400000 * 4,
        updatedAt: Date.now() - 86400000,
        source: 'user',
      },
    ],
    localTracks: [],
    externalTrackCache: {},
    recentTrackIds: ['sn-saanjh', 'sn-purple-meadow', 'sn-amber-terrace', 'sn-pulse-drive'],
    recentPlaylistIds: ['pl-chill-vibes', 'pl-bollywood-hits', 'pl-workout-beats'],
    tasteSignals: {
      'sn-saanjh': {
        trackId: 'sn-saanjh',
        playCount: 4,
        skipCount: 0,
        totalListenSeconds: 760,
        completionSum: 3.6,
        completionCount: 4,
        lastPlayedAt: Date.now() - 3600000,
      },
      'sn-purple-meadow': {
        trackId: 'sn-purple-meadow',
        playCount: 3,
        skipCount: 0,
        totalListenSeconds: 510,
        completionSum: 2.5,
        completionCount: 3,
        lastPlayedAt: Date.now() - 7200000,
      },
      'sn-midnight-bokeh': {
        trackId: 'sn-midnight-bokeh',
        playCount: 2,
        skipCount: 0,
        totalListenSeconds: 380,
        completionSum: 1.85,
        completionCount: 2,
        lastPlayedAt: Date.now() - 10800000,
      },
    },
    moodAffinity: {
      Chill: 6,
      'Late Night': 4,
      Focus: 2,
      Happy: 2,
    },
    genreAffinity: {
      'Lo-Fi': 5,
      Indie: 4,
      Ambient: 3,
      Bollywood: 2,
    },
    regularMixSeed: 1,
    regularMixTrackIds: [],
    regularMixUpdatedAt: 0,
    regularMixReason: 'Tuned to your Chill & Lo-Fi vibes',
    queueTrackIds: [
      'sn-saanjh',
      'sn-purple-meadow',
      'sn-amber-terrace',
      'sn-midnight-bokeh',
      'sn-pulse-drive',
      'sn-first-light',
    ],
    lastTrackId: 'sn-saanjh',
    volume: 0.85,
    shuffle: false,
    repeat: 'off',
    playbackSettings: {
      autoplayNext: true,
      enableOnlineSearch: true,
      enableAudius: true,
      audioQuality: 'high',
      crossfadeSeconds: 2,
      normalizedVolume: true,
      showVisualizer: true,
      fallbackToAmbient: true,
    },
    notificationSettings: {
      trackChangeToasts: true,
      mixRefreshReminders: true,
      updateAlerts: true,
    },
    featureFlags: { ...DEFAULT_FEATURE_FLAGS },
    migrationLog: [`Initialized schema v${SCHEMA_VERSION} (${APP_VERSION})`],
  };
}

/**
 * Safely migrates persisted data from any earlier schema version up to SCHEMA_VERSION
 * without dropping likes, playlists, local audio references, or listening history.
 */
export function migrateUserData(raw: unknown): PersistedUserData {
  const base = createDefaultUserData();
  if (!raw || typeof raw !== 'object') {
    return base;
  }

  const data = { ...(raw as Record<string, unknown>) };
  const log: string[] = Array.isArray(data.migrationLog)
    ? data.migrationLog.filter((item): item is string => typeof item === 'string').slice(-12)
    : [];

  let version = typeof data.schemaVersion === 'number' ? data.schemaVersion : 0;

  // v0 -> v1: normalize legacy likes / playlists / taste keys
  if (version < 1) {
    if (!Array.isArray(data.likedTrackIds) && Array.isArray(data.likes)) {
      data.likedTrackIds = data.likes;
    }
    if (!Array.isArray(data.userPlaylists) && Array.isArray(data.playlists)) {
      data.userPlaylists = data.playlists;
    }
    data.schemaVersion = 1;
    version = 1;
    log.push('Migrated v0 → v1 (preserved likes & playlists)');
  }

  // v1 -> v2: ensure featureFlags, moodAffinity, genreAffinity, externalTrackCache, migrationLog
  if (version < 2) {
    data.moodAffinity = data.moodAffinity && typeof data.moodAffinity === 'object' ? data.moodAffinity : base.moodAffinity;
    data.genreAffinity = data.genreAffinity && typeof data.genreAffinity === 'object' ? data.genreAffinity : base.genreAffinity;
    data.externalTrackCache =
      data.externalTrackCache && typeof data.externalTrackCache === 'object' ? data.externalTrackCache : {};
    data.featureFlags = { ...DEFAULT_FEATURE_FLAGS, ...((data.featureFlags as Record<string, boolean>) ?? {}) };
    data.schemaVersion = 2;
    version = 2;
    log.push(`Migrated v1 → v2 (added taste affinity & feature flags)`);
  }

  // v2 -> v3: replace legacy mockup default name with generic Listener & allow user-chosen names
  if (version < 3) {
    const prof = (data.profile as Record<string, unknown> | undefined) ?? {};
    if (!prof.displayName || prof.displayName === 'Rudra Pratap Singh') {
      data.profile = { ...prof, displayName: 'Listener', hasSetName: false };
    } else if (typeof prof.hasSetName !== 'boolean') {
      data.profile = { ...prof, hasSetName: true };
    }
    data.schemaVersion = 3;
    log.push('Migrated v2 → v3 (default profile set to Listener)');
  }

  const merged: PersistedUserData = {
    ...base,
    ...(data as Partial<PersistedUserData>),
    schemaVersion: SCHEMA_VERSION,
    appVersion: APP_VERSION,
    profile: { ...base.profile, ...((data.profile as Partial<PersistedUserData['profile']>) ?? {}) },
    playbackSettings: {
      ...base.playbackSettings,
      ...((data.playbackSettings as Partial<PersistedUserData['playbackSettings']>) ?? {}),
    },
    notificationSettings: {
      ...base.notificationSettings,
      ...((data.notificationSettings as Partial<PersistedUserData['notificationSettings']>) ?? {}),
    },
    featureFlags: {
      ...DEFAULT_FEATURE_FLAGS,
      ...((data.featureFlags as Partial<PersistedUserData['featureFlags']>) ?? {}),
    },
    likedTrackIds: Array.isArray(data.likedTrackIds) ? data.likedTrackIds.filter((x): x is string => typeof x === 'string') : base.likedTrackIds,
    userPlaylists: Array.isArray(data.userPlaylists) ? data.userPlaylists : base.userPlaylists,
    localTracks: Array.isArray(data.localTracks) ? data.localTracks : base.localTracks,
    recentTrackIds: Array.isArray(data.recentTrackIds) ? data.recentTrackIds : base.recentTrackIds,
    recentPlaylistIds: Array.isArray(data.recentPlaylistIds) ? data.recentPlaylistIds : base.recentPlaylistIds,
    queueTrackIds: Array.isArray(data.queueTrackIds) ? data.queueTrackIds : base.queueTrackIds,
    tasteSignals: data.tasteSignals && typeof data.tasteSignals === 'object' ? (data.tasteSignals as PersistedUserData['tasteSignals']) : base.tasteSignals,
    moodAffinity: data.moodAffinity && typeof data.moodAffinity === 'object' ? (data.moodAffinity as Record<string, number>) : base.moodAffinity,
    genreAffinity: data.genreAffinity && typeof data.genreAffinity === 'object' ? (data.genreAffinity as Record<string, number>) : base.genreAffinity,
    externalTrackCache:
      data.externalTrackCache && typeof data.externalTrackCache === 'object'
        ? (data.externalTrackCache as Record<string, any>)
        : {},
    migrationLog: log.length > 0 ? log : base.migrationLog,
  };

  if (merged.theme !== 'dark' && merged.theme !== 'light') merged.theme = 'dark';
  if (merged.language !== 'en' && merged.language !== 'hi') merged.language = 'en';
  if (typeof merged.volume !== 'number' || Number.isNaN(merged.volume)) merged.volume = 0.85;
  merged.volume = Math.max(0, Math.min(1, merged.volume));

  return merged;
}
