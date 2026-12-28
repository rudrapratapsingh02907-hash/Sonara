import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { audioController } from '../audio/audioController';
import { extractDominantAccent, hexToRgbString } from '../audio/colorExtractor';
import { BUILTIN_TRACKS, CURATED_PLAYLISTS } from '../data/catalog';
import { TRANSLATIONS, type Translations } from '../data/i18n';
import { extractLocalAudioMeta } from '../services/id3Parser';
import { onCanInstallChange, onSwUpdateAvailable } from '../services/pwaInstall';
import { generateRegularMix } from '../services/tasteEngine';
import { computeFileSha256 } from '../repositories/local/indexedDbRepos';
import { clearAllAudioBlobs, deleteAudioBlob, deleteCoverBlob, saveAudioBlob, saveCoverBlob } from '../storage/db';
import { createDefaultUserData } from '../storage/migrations';
import {
  clearPersistedData,
  exportBackupJson,
  parseBackupJson,
  loadPersistedData,
  scheduleSavePersistedData,
} from '../storage/persistence';
import { isTrackPlayable, licenseFriendlyName } from '../utils/format';
import type {
  ArtistSubmission,
  AudioFallbackState,
  FeatureFlags,
  LanguageCode,
  LicenseConsentRecord,
  LicenseType,
  NotificationSettings,
  PersistedUserData,
  PlaybackSettings,
  Playlist,
  RepeatMode,
  ScreenName,
  ThemeMode,
  ToastItem,
  Track,
  UserProfile,
} from '../types';

export type ImportModalTab = 'playlist' | 'local' | 'importer';

export interface ArtistUploadInput {
  title: string;
  artist: string;
  album: string;
  genre: string;
  moods: string[];
  year: number;
  lyricsText?: string;
  audioFile: File;
  coverFile?: File | null;
  licenseType: LicenseType;
  legalOwnerName: string;
  contactEmail: string;
  profileOrWebsite?: string;
  isrcOrUpc?: string;
  ownershipNote?: string;
  signature: string;
  declarations: {
    ownsOriginalRights: boolean;
    noUnclearedSamples: boolean;
    grantsStreamingPermission: boolean;
    confirmsAccuracy: boolean;
  };
}

interface PlaybackState {
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  usingSynthFallback: boolean;
}

interface SonaraContextValue {
  // User persisted data
  data: PersistedUserData;
  t: Translations;
  allTracks: Track[];
  allPlaylists: Playlist[];
  regularMixPlaylist: Playlist;
  likedPlaylist: Playlist;
  currentTrack: Track | null;
  activeAccentHex: string;

  // Live playback state
  playback: PlaybackState;
  fallbackState: AudioFallbackState | null;

  // Navigation & overlays
  showSplash: boolean;
  dismissSplash: () => void;
  activeScreen: ScreenName;
  activePlaylistId: string | null;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  navigate: (screen: ScreenName, playlistId?: string | null) => void;
  openSearchWithQuery: (q: string) => void;
  isFullPlayerOpen: boolean;
  setFullPlayerOpen: (open: boolean) => void;
  isQueueOpen: boolean;
  setQueueOpen: (open: boolean) => void;
  actionTrack: Track | null;
  setActionTrack: (track: Track | null) => void;
  importModalTab: ImportModalTab | null;
  setImportModalTab: (tab: ImportModalTab | null) => void;
  isArtistModalOpen: boolean;
  setArtistModalOpen: (open: boolean) => void;
  isNameModalOpen: boolean;
  setNameModalOpen: (open: boolean) => void;
  settingsSubPage: string | null;
  setSettingsSubPage: (page: string | null) => void;

  // PWA & toasts
  canInstall: boolean;
  swUpdateReady: ServiceWorker | null;
  toasts: ToastItem[];
  pushToast: (message: string, tone?: ToastItem['tone'], actionLabel?: string, onAction?: () => void) => void;
  dismissToast: (id: string) => void;

  // Playback actions
  playTrack: (track: Track, queueOverride?: Track[], forceSynth?: boolean) => void;
  togglePlayPause: () => void;
  seekTo: (seconds: number) => void;
  playNext: (isAuto?: boolean) => void;
  playPrev: () => void;
  setVolume: (vol: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  dismissFallback: () => void;
  playBuiltInFallback: () => void;

  // Queue actions
  playTrackNextInQueue: (track: Track) => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (index: number) => void;
  reorderQueue: (fromIndex: number, toIndex: number) => void;
  clearQueue: () => void;
  saveQueueAsPlaylist: (name?: string) => void;

  // Library, uploads & artist submissions
  toggleLike: (trackId: string, trackHint?: Track) => void;
  isLiked: (trackId: string) => boolean;
  createPlaylist: (name: string, description?: string, trackIds?: string[], source?: Playlist['source']) => Playlist;
  deletePlaylist: (playlistId: string) => void;
  addTrackToPlaylist: (playlistId: string, track: Track) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  refreshRegularMix: () => void;
  saveRegularMixToLibrary: () => void;
  cacheExternalTrack: (track: Track) => void;
  uploadLocalFiles: (files: FileList | File[]) => Promise<number>;
  attachLocalAudioToTrack: (trackId: string, file: File) => Promise<boolean>;
  deleteLocalTrack: (trackId: string) => Promise<void>;
  submitArtistTrack: (input: ArtistUploadInput) => Promise<{ submission: ArtistSubmission; consent: LicenseConsentRecord }>;
  approveArtistSubmission: (submissionId: string) => void;
  rejectArtistSubmission: (submissionId: string, reason?: string) => void;
  deleteArtistSubmission: (submissionId: string) => Promise<void>;
  importExternalPlaylist: (name: string, tracks: Track[]) => Playlist;

  // Settings actions
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setLanguage: (lang: LanguageCode) => void;
  updateProfile: (patch: Partial<UserProfile>) => void;
  updatePlaybackSettings: (patch: Partial<PlaybackSettings>) => void;
  updateNotificationSettings: (patch: Partial<NotificationSettings>) => void;
  toggleFeatureFlag: (key: keyof FeatureFlags) => void;
  exportBackup: () => string;
  importBackup: (jsonText: string) => boolean;
  clearHistory: () => void;
  resetAllData: () => Promise<void>;
  getTrackById: (id: string) => Track | undefined;
}

const SonaraContext = createContext<SonaraContextValue | null>(null);

export const SonaraProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [data, setData] = useState<PersistedUserData>(() => loadPersistedData());
  const [playback, setPlayback] = useState<PlaybackState>({
    isPlaying: false,
    isBuffering: false,
    currentTime: 0,
    duration: 214,
    usingSynthFallback: false,
  });
  const [fallbackState, setFallbackState] = useState<AudioFallbackState | null>(null);
  const [activeAccentHex, setActiveAccentHex] = useState<string>('#a855f7');

  const [showSplash, setShowSplash] = useState(true);
  const [activeScreen, setActiveScreen] = useState<ScreenName>(() => {
    if (typeof window === 'undefined') return 'home';
    const tab = new URLSearchParams(window.location.search).get('tab');
    if (tab === 'search' || tab === 'library' || tab === 'settings') return tab;
    return 'home';
  });
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFullPlayerOpen, setFullPlayerOpen] = useState(false);
  const [isQueueOpen, setQueueOpen] = useState(false);
  const [actionTrack, setActionTrack] = useState<Track | null>(null);
  const [importModalTab, setImportModalTab] = useState<ImportModalTab | null>(null);
  const [isArtistModalOpen, setArtistModalOpen] = useState(false);
  const [isNameModalOpen, setNameModalOpen] = useState(false);
  const [settingsSubPage, setSettingsSubPage] = useState<string | null>(null);

  const [canInstall, setCanInstall] = useState(false);
  const [swUpdateReady, setSwUpdateReady] = useState<ServiceWorker | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dataRef = useRef(data);
  dataRef.current = data;

  const pushToast = useCallback(
    (message: string, tone: ToastItem['tone'] = 'info', actionLabel?: string, onAction?: () => void) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, message, tone, actionLabel, onAction }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, actionLabel ? 6000 : 3200);
    },
    [],
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Build unified audio track index (built-in + approved licensed indie + local imports + cached online tracks)
  const allTracks = useMemo(() => {
    const map = new Map<string, Track>();
    for (const tr of BUILTIN_TRACKS) map.set(tr.id, { ...tr, availability: tr.availability ?? 'available' });
    for (const tr of data.licensedIndieTracks) map.set(tr.id, tr);
    for (const tr of data.localTracks) map.set(tr.id, tr);
    for (const tr of Object.values(data.externalTrackCache)) map.set(tr.id, tr);
    return Array.from(map.values());
  }, [data.licensedIndieTracks, data.localTracks, data.externalTrackCache]);

  const trackMap = useMemo(() => {
    const m = new Map<string, Track>();
    for (const tr of allTracks) m.set(tr.id, tr);
    return m;
  }, [allTracks]);

  const getTrackById = useCallback((id: string) => trackMap.get(id), [trackMap]);

  const currentTrack = useMemo(() => {
    if (data.lastTrackId && trackMap.has(data.lastTrackId)) {
      return trackMap.get(data.lastTrackId) ?? null;
    }
    return BUILTIN_TRACKS[0] ?? null;
  }, [data.lastTrackId, trackMap]);

  // Compute taste-based Regular Mix if empty
  useEffect(() => {
    if (data.regularMixTrackIds.length === 0) {
      const result = generateRegularMix({
        allTracks,
        likedTrackIds: data.likedTrackIds,
        tasteSignals: data.tasteSignals,
        moodAffinity: data.moodAffinity,
        genreAffinity: data.genreAffinity,
        seed: data.regularMixSeed,
      });
      setData((prev) => ({
        ...prev,
        regularMixTrackIds: result.trackIds,
        regularMixReason: result.reason,
        regularMixUpdatedAt: Date.now(),
      }));
    }
  }, [allTracks, data.genreAffinity, data.likedTrackIds, data.moodAffinity, data.regularMixSeed, data.regularMixTrackIds.length, data.tasteSignals]);

  // Persist user data safely on change
  useEffect(() => {
    scheduleSavePersistedData(data);
  }, [data]);

  // Apply Dark / Light theme attribute on documentElement
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', data.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', data.theme === 'dark' ? '#0d0917' : '#f6f3fc');
    }
  }, [data.theme]);

  // Dynamic song-based accent transition
  useEffect(() => {
    let cancelled = false;
    const baseAccent = '#a855f7';
    if (!data.featureFlags.enableDynamicAccent || !currentTrack) {
      setActiveAccentHex(baseAccent);
      document.documentElement.style.setProperty('--song-accent', baseAccent);
      document.documentElement.style.setProperty('--song-accent-rgb', hexToRgbString(baseAccent));
      return;
    }
    const targetFallback = currentTrack.accentHex || baseAccent;
    void extractDominantAccent(currentTrack.artwork, targetFallback).then((hex) => {
      if (cancelled) return;
      setActiveAccentHex(hex);
      document.documentElement.style.setProperty('--song-accent', hex);
      document.documentElement.style.setProperty('--song-accent-rgb', hexToRgbString(hex));
    });
    return () => {
      cancelled = true;
    };
  }, [currentTrack, data.featureFlags.enableDynamicAccent]);

  // Sync audio volume & fallback setting
  useEffect(() => {
    audioController.setVolume(data.volume);
    audioController.setFallbackToAmbient(
      data.playbackSettings.fallbackToAmbient && data.featureFlags.enableSynthOfflineEngine,
    );
  }, [data.volume, data.playbackSettings.fallbackToAmbient, data.featureFlags.enableSynthOfflineEngine]);

  // PWA install & SW update subscriptions
  useEffect(() => {
    const unsubInstall = onCanInstallChange(setCanInstall);
    const unsubUpdate = onSwUpdateAvailable((sw) => {
      setSwUpdateReady(sw);
      if (dataRef.current.notificationSettings.updateAlerts) {
        pushToast('New SONARA update is ready!', 'info', 'Reload', () => {
          sw.postMessage({ type: 'SKIP_WAITING' });
          window.location.reload();
        });
      }
    });
    return () => {
      unsubInstall();
      unsubUpdate();
    };
  }, [pushToast]);

  // Record listening telemetry into Taste Engine
  const recordListenSession = useCallback((track: Track | null, listenedSec: number, totalSec: number, wasSkipped: boolean) => {
    if (!track || totalSec <= 0 || listenedSec < 1.5) return;
    const ratio = Math.max(0, Math.min(1, listenedSec / totalSec));
    setData((prev) => {
      const existing = prev.tasteSignals[track.id] ?? {
        trackId: track.id,
        playCount: 0,
        skipCount: 0,
        totalListenSeconds: 0,
        completionSum: 0,
        completionCount: 0,
        lastPlayedAt: Date.now(),
      };
      const isSkip = wasSkipped && ratio < 0.3;
      const updatedSignal = {
        ...existing,
        playCount: existing.playCount + 1,
        skipCount: existing.skipCount + (isSkip ? 1 : 0),
        totalListenSeconds: existing.totalListenSeconds + Math.round(listenedSec),
        completionSum: existing.completionSum + ratio,
        completionCount: existing.completionCount + 1,
        lastPlayedAt: Date.now(),
      };
      const moodAffinity = { ...prev.moodAffinity };
      const genreAffinity = { ...prev.genreAffinity };
      const delta = isSkip ? -0.4 : ratio > 0.65 ? 1.2 : 0.45;
      for (const m of track.moods) {
        moodAffinity[m] = Math.max(0, (moodAffinity[m] ?? 0) + delta);
      }
      for (const g of track.genres) {
        genreAffinity[g] = Math.max(0, (genreAffinity[g] ?? 0) + delta);
      }
      return {
        ...prev,
        tasteSignals: { ...prev.tasteSignals, [track.id]: updatedSignal },
        moodAffinity,
        genreAffinity,
      };
    });
  }, []);

  // Core playback runner
  const startTrackInternal = useCallback(
    (track: Track, queueOverride?: Track[], forceSynth = false) => {
      const prevTrack = dataRef.current.lastTrackId ? trackMap.get(dataRef.current.lastTrackId) ?? null : null;
      if (prevTrack && prevTrack.id !== track.id) {
        const elapsed = audioController.getCurrentTime();
        const dur = audioController.getDuration();
        if (elapsed > 2) {
          recordListenSession(prevTrack, elapsed, dur, elapsed / Math.max(1, dur) < 0.3);
        }
      }

      setFallbackState(null);
      setData((prev) => {
        const nextCache =
          track.sourceType === 'online-itunes' ||
          track.sourceType === 'online-audius' ||
          track.sourceType === 'metadata-only'
            ? { ...prev.externalTrackCache, [track.id]: track }
            : prev.externalTrackCache;

        // Bound external cache to last 60 tracks
        const cacheKeys = Object.keys(nextCache);
        if (cacheKeys.length > 60) {
          delete nextCache[cacheKeys[0]];
        }

        const nextQueue = queueOverride
          ? queueOverride.map((t) => t.id)
          : prev.queueTrackIds.includes(track.id)
            ? prev.queueTrackIds
            : [track.id, ...prev.queueTrackIds];

        const nextRecent = [track.id, ...prev.recentTrackIds.filter((id) => id !== track.id)].slice(0, 16);

        return {
          ...prev,
          lastTrackId: track.id,
          externalTrackCache: nextCache,
          queueTrackIds: nextQueue,
          recentTrackIds: nextRecent,
        };
      });

      void audioController.loadAndPlay(track, 0, forceSynth);
    },
    [recordListenSession, trackMap],
  );

  const playNextRef = useRef<(isAuto?: boolean) => void>(() => undefined);

  const playNext = useCallback(
    (isAuto = false) => {
      const state = dataRef.current;
      const curId = state.lastTrackId;
      const curTrack = curId ? trackMap.get(curId) ?? null : null;

      if (curTrack) {
        const elapsed = audioController.getCurrentTime();
        const dur = audioController.getDuration();
        recordListenSession(curTrack, isAuto ? dur : elapsed, dur, !isAuto);
      }

      if (isAuto && state.repeat === 'one' && curTrack) {
        audioController.seek(0);
        void audioController.resume();
        return;
      }

      const validQueue = state.queueTrackIds.filter((id) => {
        const tr = trackMap.get(id);
        return tr ? isTrackPlayable(tr) : false;
      });
      if (validQueue.length === 0) {
        audioController.pause();
        pushToast('No playable tracks available in queue', 'warning');
        return;
      }

      let nextId: string | undefined;
      if (state.shuffle && validQueue.length > 1) {
        const candidates = validQueue.filter((id) => id !== curId);
        nextId = candidates[Math.floor(Math.random() * candidates.length)];
      } else {
        const idx = curId ? validQueue.indexOf(curId) : -1;
        if (idx >= 0 && idx + 1 < validQueue.length) {
          nextId = validQueue[idx + 1];
        } else if (state.repeat === 'all' || !isAuto || state.playbackSettings.autoplayNext) {
          nextId = validQueue[0];
        }
      }

      if (nextId) {
        const nextTrack = trackMap.get(nextId);
        if (nextTrack) {
          startTrackInternal(nextTrack);
          if (state.notificationSettings.trackChangeToasts && !isFullPlayerOpen) {
            pushToast(`Now playing: ${nextTrack.title}`, 'info');
          }
        }
      } else {
        audioController.pause();
      }
    },
    [isFullPlayerOpen, pushToast, recordListenSession, startTrackInternal, trackMap],
  );
  playNextRef.current = playNext;

  const playPrev = useCallback(() => {
    const elapsed = audioController.getCurrentTime();
    if (elapsed > 3.5) {
      audioController.seek(0);
      return;
    }
    const state = dataRef.current;
    const validQueue = state.queueTrackIds.filter((id) => {
      const tr = trackMap.get(id);
      return tr ? isTrackPlayable(tr) : false;
    });
    if (validQueue.length === 0) return;
    const idx = state.lastTrackId ? validQueue.indexOf(state.lastTrackId) : -1;
    const prevIdx = idx > 0 ? idx - 1 : validQueue.length - 1;
    const prevTrack = trackMap.get(validQueue[prevIdx]);
    if (prevTrack) startTrackInternal(prevTrack);
  }, [startTrackInternal, trackMap]);

  // Wire singleton audioController callbacks once
  useEffect(() => {
    audioController.init({
      onSnapshot: (snap) => {
        setPlayback(snap);
      },
      onTrackEnded: () => {
        playNextRef.current(true);
      },
      onStreamError: (track, reason, startedFallback) => {
        setFallbackState({
          trackId: track.id,
          trackTitle: track.title,
          reason,
          isUsingSynthFallback: startedFallback,
        });
        pushToast(
          startedFallback
            ? `Stream unavailable — playing optional ambient soundscape`
            : `Unavailable: "${track.title}"`,
          'warning',
          'Next playable',
          () => playNextRef.current(false),
        );
      },
    });
  }, [pushToast]);

  // Wire Media Session hardware/lockscreen handlers for background audio playback
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler('play', () => {
        if (currentTrack && !playback.isPlaying && isTrackPlayable(currentTrack)) {
          void audioController.resume();
        }
      });
      navigator.mediaSession.setActionHandler('pause', () => audioController.pause());
      navigator.mediaSession.setActionHandler('stop', () => audioController.stop());
      navigator.mediaSession.setActionHandler('nexttrack', () => playNext(false));
      navigator.mediaSession.setActionHandler('previoustrack', () => playPrev());
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') {
          audioController.seek(details.seekTime);
        }
      });
    } catch {
      // unsupported actions on some browsers
    }
  }, [currentTrack, playback.isPlaying, playNext, playPrev]);

  // Public playback API
  const playTrack = useCallback(
    (track: Track, queueOverride?: Track[], forceSynth = false) => {
      if (!forceSynth && !isTrackPlayable(track)) {
        const reason =
          track.unavailableReason || 'Unavailable — no authorized audio file or stream linked yet.';
        setFallbackState({
          trackId: track.id,
          trackTitle: track.title,
          reason,
          isUsingSynthFallback: false,
        });
        pushToast(`"${track.title}" is unavailable (no authorized audio)`, 'warning');
        return;
      }
      if (dataRef.current.lastTrackId === track.id && !queueOverride && !forceSynth) {
        if (audioController.isPlaying()) {
          audioController.pause();
        } else {
          if (playback.currentTime === 0 && !playback.usingSynthFallback) {
            startTrackInternal(track);
          } else {
            void audioController.resume();
          }
        }
        return;
      }
      startTrackInternal(track, queueOverride, forceSynth);
    },
    [playback.currentTime, playback.usingSynthFallback, pushToast, startTrackInternal],
  );

  const togglePlayPause = useCallback(() => {
    if (!currentTrack) return;
    if (audioController.isPlaying()) {
      audioController.pause();
    } else if (playback.currentTime === 0 && playback.duration === currentTrack.duration && !playback.isBuffering) {
      startTrackInternal(currentTrack);
    } else {
      void audioController.resume();
    }
  }, [currentTrack, playback.currentTime, playback.duration, playback.isBuffering, startTrackInternal]);

  const seekTo = useCallback((seconds: number) => audioController.seek(seconds), []);
  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setData((prev) => ({ ...prev, volume: clamped }));
  }, []);
  const toggleShuffle = useCallback(() => {
    setData((prev) => ({ ...prev, shuffle: !prev.shuffle }));
  }, []);
  const cycleRepeat = useCallback(() => {
    const order: RepeatMode[] = ['off', 'all', 'one'];
    setData((prev) => {
      const next = order[(order.indexOf(prev.repeat) + 1) % order.length];
      return { ...prev, repeat: next };
    });
  }, []);

  const playBuiltInFallback = useCallback(() => {
    const safe = BUILTIN_TRACKS[0];
    setFallbackState(null);
    startTrackInternal(safe, undefined, true);
  }, [startTrackInternal]);

  // Queue operations
  const cacheExternalTrack = useCallback((track: Track) => {
    if (track.sourceType === 'builtin-synth' || track.sourceType === 'local-file') return;
    setData((prev) => ({
      ...prev,
      externalTrackCache: { ...prev.externalTrackCache, [track.id]: track },
    }));
  }, []);

  const playTrackNextInQueue = useCallback(
    (track: Track) => {
      cacheExternalTrack(track);
      setData((prev) => {
        const filtered = prev.queueTrackIds.filter((id) => id !== track.id);
        const curIdx = prev.lastTrackId ? filtered.indexOf(prev.lastTrackId) : -1;
        const insertAt = curIdx >= 0 ? curIdx + 1 : 0;
        filtered.splice(insertAt, 0, track.id);
        return { ...prev, queueTrackIds: filtered };
      });
      pushToast(`"${track.title}" will play next`, 'success');
    },
    [cacheExternalTrack, pushToast],
  );

  const addToQueue = useCallback(
    (track: Track) => {
      cacheExternalTrack(track);
      setData((prev) => ({
        ...prev,
        queueTrackIds: prev.queueTrackIds.includes(track.id)
          ? prev.queueTrackIds
          : [...prev.queueTrackIds, track.id],
      }));
      pushToast(`Added "${track.title}" to queue`, 'success');
    },
    [cacheExternalTrack, pushToast],
  );

  const removeFromQueue = useCallback((index: number) => {
    setData((prev) => {
      const next = [...prev.queueTrackIds];
      next.splice(index, 1);
      return { ...prev, queueTrackIds: next };
    });
  }, []);

  const reorderQueue = useCallback((fromIndex: number, toIndex: number) => {
    if (fromIndex === toIndex) return;
    setData((prev) => {
      const next = [...prev.queueTrackIds];
      if (fromIndex < 0 || fromIndex >= next.length || toIndex < 0 || toIndex >= next.length) return prev;
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return { ...prev, queueTrackIds: next };
    });
  }, []);

  const clearQueue = useCallback(() => {
    setData((prev) => ({
      ...prev,
      queueTrackIds: prev.lastTrackId ? [prev.lastTrackId] : [],
    }));
    pushToast('Queue cleared', 'info');
  }, [pushToast]);

  const createPlaylist = useCallback(
    (name: string, description = 'Curated in SONARA', trackIds: string[] = [], source: Playlist['source'] = 'user'): Playlist => {
      const art = trackIds.length > 0 ? trackMap.get(trackIds[0])?.artwork ?? '/assets/cover-chill-vibes.webp' : '/assets/cover-saanjh.webp';
      const accent = trackIds.length > 0 ? trackMap.get(trackIds[0])?.accentHex ?? '#a855f7' : '#a855f7';
      const pl: Playlist = {
        id: `pl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: name.trim() || 'Untitled Playlist',
        description,
        artwork: art,
        creator: dataRef.current.profile.displayName || 'You',
        accentHex: accent,
        trackIds: Array.from(new Set(trackIds)),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        source,
      };
      setData((prev) => ({
        ...prev,
        userPlaylists: [pl, ...prev.userPlaylists],
      }));
      return pl;
    },
    [trackMap],
  );

  const saveQueueAsPlaylist = useCallback(
    (name?: string) => {
      const ids = dataRef.current.queueTrackIds.filter((id) => trackMap.has(id));
      if (ids.length === 0) {
        pushToast('Queue is empty — add tracks first', 'warning');
        return;
      }
      const plName = name?.trim() || `Saved Queue (${new Date().toLocaleDateString()})`;
      createPlaylist(plName, 'Snapshot saved from your playback queue.', ids, 'saved-queue');
      pushToast(`Saved "${plName}" to Library`, 'success');
    },
    [createPlaylist, pushToast, trackMap],
  );

  // Likes & playlists
  const isLiked = useCallback((trackId: string) => data.likedTrackIds.includes(trackId), [data.likedTrackIds]);

  const toggleLike = useCallback(
    (trackId: string, trackHint?: Track) => {
      if (trackHint) cacheExternalTrack(trackHint);
      setData((prev) => {
        const exists = prev.likedTrackIds.includes(trackId);
        const likedTrackIds = exists
          ? prev.likedTrackIds.filter((id) => id !== trackId)
          : [trackId, ...prev.likedTrackIds];
        const track = trackHint ?? trackMap.get(trackId);
        const moodAffinity = { ...prev.moodAffinity };
        const genreAffinity = { ...prev.genreAffinity };
        if (track) {
          const delta = exists ? -1 : 1.5;
          for (const m of track.moods) moodAffinity[m] = Math.max(0, (moodAffinity[m] ?? 0) + delta);
          for (const g of track.genres) genreAffinity[g] = Math.max(0, (genreAffinity[g] ?? 0) + delta);
        }
        return { ...prev, likedTrackIds, moodAffinity, genreAffinity };
      });
    },
    [cacheExternalTrack, trackMap],
  );

  const deletePlaylist = useCallback(
    (playlistId: string) => {
      setData((prev) => ({
        ...prev,
        userPlaylists: prev.userPlaylists.filter((p) => p.id !== playlistId),
      }));
      if (activePlaylistId === playlistId) {
        setActiveScreen('library');
        setActivePlaylistId(null);
      }
      pushToast('Playlist removed', 'info');
    },
    [activePlaylistId, pushToast],
  );

  const addTrackToPlaylist = useCallback(
    (playlistId: string, track: Track) => {
      cacheExternalTrack(track);
      setData((prev) => ({
        ...prev,
        userPlaylists: prev.userPlaylists.map((p) =>
          p.id === playlistId
            ? {
                ...p,
                trackIds: p.trackIds.includes(track.id) ? p.trackIds : [...p.trackIds, track.id],
                updatedAt: Date.now(),
                artwork: p.trackIds.length === 0 ? track.artwork : p.artwork,
              }
            : p,
        ),
      }));
      pushToast(`Saved "${track.title}" to playlist`, 'success');
    },
    [cacheExternalTrack, pushToast],
  );

  const removeTrackFromPlaylist = useCallback((playlistId: string, trackId: string) => {
    setData((prev) => ({
      ...prev,
      userPlaylists: prev.userPlaylists.map((p) =>
        p.id === playlistId
          ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId), updatedAt: Date.now() }
          : p,
      ),
    }));
  }, []);

  // Taste-based Regular Mix actions
  const refreshRegularMix = useCallback(() => {
    const nextSeed = dataRef.current.regularMixSeed + 1;
    const result = generateRegularMix({
      allTracks,
      likedTrackIds: dataRef.current.likedTrackIds,
      tasteSignals: dataRef.current.tasteSignals,
      moodAffinity: dataRef.current.moodAffinity,
      genreAffinity: dataRef.current.genreAffinity,
      seed: nextSeed,
    });
    setData((prev) => ({
      ...prev,
      regularMixSeed: nextSeed,
      regularMixTrackIds: result.trackIds,
      regularMixReason: result.reason,
      regularMixUpdatedAt: Date.now(),
    }));
    pushToast('Your Regular Mix refreshed!', 'success');
  }, [allTracks, pushToast]);

  const saveRegularMixToLibrary = useCallback(() => {
    const ids = dataRef.current.regularMixTrackIds.filter((id) => trackMap.has(id));
    if (ids.length === 0) return;
    const name = `Regular Mix • ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    createPlaylist(name, dataRef.current.regularMixReason, ids, 'mix');
    pushToast(`Saved "${name}" to Your Library`, 'success');
  }, [createPlaylist, pushToast, trackMap]);

  // Local audio file upload (persisted in IndexedDB)
  const uploadLocalFiles = useCallback(
    async (files: FileList | File[]): Promise<number> => {
      const list = Array.from(files).filter(
        (f) => f.type.startsWith('audio/') || /\.(mp3|m4a|wav|ogg|flac|aac|webm)$/i.test(f.name),
      );
      if (list.length === 0) {
        pushToast('No supported audio files selected', 'warning');
        return 0;
      }
      const created: Track[] = [];
      for (const file of list) {
        try {
          const meta = await extractLocalAudioMeta(file);
          const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
          const blobKey = `blob-${id}`;
          await saveAudioBlob(blobKey, file);
          created.push({
            id,
            title: meta.title,
            artist: meta.artist,
            album: meta.album,
            duration: meta.duration,
            artwork: '/assets/cover-hiphop-nights.webp',
            accentHex: '#f59e0b',
            moods: ['Chill'],
            genres: ['Local'],
            kind: 'song',
            sourceType: 'local-file',
            localBlobKey: blobKey,
            addedAt: Date.now(),
          });
        } catch {
          pushToast(`Could not store "${file.name}"`, 'error');
        }
      }
      if (created.length > 0) {
        setData((prev) => ({
          ...prev,
          localTracks: [...created, ...prev.localTracks],
        }));
        pushToast(`Added ${created.length} local track${created.length > 1 ? 's' : ''}`, 'success');
      }
      return created.length;
    },
    [pushToast],
  );

  const deleteLocalTrack = useCallback(
    async (trackId: string) => {
      const target = dataRef.current.localTracks.find((t) => t.id === trackId);
      if (target?.localBlobKey) {
        await deleteAudioBlob(target.localBlobKey);
      }
      setData((prev) => ({
        ...prev,
        localTracks: prev.localTracks.filter((t) => t.id !== trackId),
        likedTrackIds: prev.likedTrackIds.filter((id) => id !== trackId),
        queueTrackIds: prev.queueTrackIds.filter((id) => id !== trackId),
      }));
      pushToast('Removed local track from device storage', 'info');
    },
    [pushToast],
  );

  const attachLocalAudioToTrack = useCallback(
    async (trackId: string, file: File): Promise<boolean> => {
      try {
        const meta = await extractLocalAudioMeta(file);
        const blobKey = `blob-attach-${trackId}-${Date.now()}`;
        await saveAudioBlob(blobKey, file);
        setData((prev) => {
          const existing = prev.externalTrackCache[trackId] ?? prev.localTracks.find((t) => t.id === trackId);
          if (!existing) return prev;
          const updated: Track = {
            ...existing,
            duration: meta.duration || existing.duration,
            sourceType: 'local-file',
            availability: 'available',
            unavailableReason: undefined,
            localBlobKey: blobKey,
          };
          const nextCache = { ...prev.externalTrackCache };
          delete nextCache[trackId];
          return {
            ...prev,
            externalTrackCache: nextCache,
            localTracks: [updated, ...prev.localTracks.filter((t) => t.id !== trackId)],
          };
        });
        pushToast('Local audio attached — track is now playable offline!', 'success');
        return true;
      } catch {
        pushToast('Could not attach local audio file', 'error');
        return false;
      }
    },
    [pushToast],
  );

  const submitArtistTrack = useCallback(
    async (input: ArtistUploadInput): Promise<{ submission: ArtistSubmission; consent: LicenseConsentRecord }> => {
      const id = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const trackId = `indie-${id}`;
      const consentId = `consent-${id}`;
      const audioBlobKey = `blob-${trackId}`;
      const coverBlobKey = input.coverFile ? `cover-${trackId}` : undefined;

      const [meta, sha256] = await Promise.all([
        extractLocalAudioMeta(input.audioFile),
        computeFileSha256(input.audioFile),
      ]);

      await saveAudioBlob(audioBlobKey, input.audioFile);
      let artworkUrl = '/assets/cover-chill-vibes.webp';
      if (input.coverFile && coverBlobKey) {
        await saveCoverBlob(coverBlobKey, input.coverFile);
        artworkUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '/assets/cover-chill-vibes.webp');
          reader.onerror = () => resolve('/assets/cover-chill-vibes.webp');
          reader.readAsDataURL(input.coverFile as File);
        });
      }

      const consent: LicenseConsentRecord = {
        id: consentId,
        submissionId: id,
        consentVersion: '1.0',
        licenseType: input.licenseType,
        legalOwnerName: input.legalOwnerName.trim(),
        stageName: input.artist.trim(),
        contactEmail: input.contactEmail.trim(),
        profileOrWebsite: input.profileOrWebsite?.trim() || undefined,
        isrcOrUpc: input.isrcOrUpc?.trim() || undefined,
        ownershipNote: input.ownershipNote?.trim() || undefined,
        audioSha256: sha256,
        audioFileName: input.audioFile.name,
        audioMimeType: input.audioFile.type || 'audio/mpeg',
        audioSizeBytes: input.audioFile.size,
        declarations: { ...input.declarations },
        signature: input.signature.trim(),
        signedAtIso: new Date().toISOString(),
      };

      const submission: ArtistSubmission = {
        id,
        trackId,
        title: input.title.trim() || meta.title,
        artist: input.artist.trim() || meta.artist,
        album: input.album.trim() || 'Independent Release',
        duration: meta.duration,
        genre: input.genre || 'Indie',
        moods: input.moods.length > 0 ? input.moods : ['Chill'],
        year: input.year || new Date().getFullYear(),
        lyricsText: input.lyricsText?.trim() || undefined,
        audioBlobKey,
        coverBlobKey,
        artworkFallback: artworkUrl.startsWith('data:') ? '/assets/cover-chill-vibes.webp' : artworkUrl,
        accentHex: '#10b981',
        licenseType: input.licenseType,
        consentRecordId: consentId,
        status: 'pending_review',
        submittedAt: Date.now(),
      };

      setData((prev) => ({
        ...prev,
        artistSubmissions: [submission, ...prev.artistSubmissions],
        consentRecords: [consent, ...prev.consentRecords],
      }));
      pushToast(`Submitted "${submission.title}" for local review`, 'success');
      return { submission, consent };
    },
    [pushToast],
  );

  const approveArtistSubmission = useCallback(
    (submissionId: string) => {
      const sub = dataRef.current.artistSubmissions.find((s) => s.id === submissionId);
      if (!sub) return;
      const lines = sub.lyricsText
        ? sub.lyricsText
            .split(/\r?\n/)
            .map((text, idx) => ({ time: idx * 14, text: text.trim() }))
            .filter((l) => l.text.length > 0)
        : undefined;

      const track: Track = {
        id: sub.trackId,
        title: sub.title,
        artist: sub.artist,
        album: sub.album,
        duration: sub.duration,
        artwork: sub.artworkFallback,
        accentHex: sub.accentHex,
        moods: sub.moods,
        genres: [sub.genre],
        kind: 'song',
        sourceType: 'licensed-indie',
        availability: 'available',
        licenseLabel: licenseFriendlyName(sub.licenseType),
        submissionId: sub.id,
        localBlobKey: sub.audioBlobKey,
        coverBlobKey: sub.coverBlobKey,
        lyrics: lines,
        year: sub.year,
        addedAt: Date.now(),
      };

      setData((prev) => ({
        ...prev,
        artistSubmissions: prev.artistSubmissions.map((s) =>
          s.id === submissionId
            ? { ...s, status: 'approved_local', reviewNote: 'Approved locally (prototype)', reviewedAt: Date.now() }
            : s,
        ),
        licensedIndieTracks: [track, ...prev.licensedIndieTracks.filter((t) => t.id !== track.id)],
      }));
      pushToast(`Approved "${sub.title}" — now playable as Licensed Indie!`, 'success');
    },
    [pushToast],
  );

  const rejectArtistSubmission = useCallback(
    (submissionId: string, reason = 'Ownership or license proof incomplete.') => {
      const sub = dataRef.current.artistSubmissions.find((s) => s.id === submissionId);
      if (!sub) return;
      setData((prev) => ({
        ...prev,
        artistSubmissions: prev.artistSubmissions.map((s) =>
          s.id === submissionId ? { ...s, status: 'rejected', reviewNote: reason, reviewedAt: Date.now() } : s,
        ),
        licensedIndieTracks: prev.licensedIndieTracks.filter((t) => t.id !== sub.trackId),
      }));
      pushToast(`Marked "${sub.title}" as rejected`, 'info');
    },
    [pushToast],
  );

  const deleteArtistSubmission = useCallback(
    async (submissionId: string) => {
      const sub = dataRef.current.artistSubmissions.find((s) => s.id === submissionId);
      if (sub) {
        await deleteAudioBlob(sub.audioBlobKey);
        if (sub.coverBlobKey) await deleteCoverBlob(sub.coverBlobKey);
      }
      setData((prev) => ({
        ...prev,
        artistSubmissions: prev.artistSubmissions.filter((s) => s.id !== submissionId),
        consentRecords: sub
          ? prev.consentRecords.filter((c) => c.id !== sub.consentRecordId)
          : prev.consentRecords,
        licensedIndieTracks: sub
          ? prev.licensedIndieTracks.filter((t) => t.id !== sub.trackId)
          : prev.licensedIndieTracks,
        queueTrackIds: sub ? prev.queueTrackIds.filter((id) => id !== sub.trackId) : prev.queueTrackIds,
        likedTrackIds: sub ? prev.likedTrackIds.filter((id) => id !== sub.trackId) : prev.likedTrackIds,
      }));
      pushToast('Deleted artist submission from local storage', 'info');
    },
    [pushToast],
  );

  const importExternalPlaylist = useCallback(
    (name: string, tracks: Track[]): Playlist => {
      setData((prev) => {
        const nextCache = { ...prev.externalTrackCache };
        for (const tr of tracks) nextCache[tr.id] = tr;
        const pl: Playlist = {
          id: `pl-imp-${Date.now()}`,
          name: name.trim() || 'Imported Playlist',
          description: `${tracks.length} tracks organized via SONARA Importer`,
          artwork: tracks[0]?.artwork ?? '/assets/cover-chill-vibes.webp',
          creator: prev.profile.displayName || 'You',
          accentHex: tracks[0]?.accentHex ?? '#a855f7',
          trackIds: tracks.map((t) => t.id),
          createdAt: Date.now(),
          updatedAt: Date.now(),
          source: 'imported',
        };
        return {
          ...prev,
          externalTrackCache: nextCache,
          userPlaylists: [pl, ...prev.userPlaylists],
        };
      });
      pushToast(`Imported "${name}" (${tracks.length} tracks)`, 'success');
      return {
        id: `pl-imp-${Date.now()}`,
        name,
        description: '',
        artwork: tracks[0]?.artwork ?? '/assets/cover-chill-vibes.webp',
        creator: dataRef.current.profile.displayName,
        accentHex: '#a855f7',
        trackIds: tracks.map((t) => t.id),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        source: 'imported',
      };
    },
    [pushToast],
  );

  // Derived virtual playlists
  const regularMixPlaylist: Playlist = useMemo(
    () => ({
      id: 'pl-regular-mix',
      name: 'Your Regular Mix',
      description: data.regularMixReason || 'Auto-tuned to your plays, likes & moods.',
      artwork: '/assets/daily-mix-bg.webp',
      creator: 'SONARA',
      accentHex: '#a855f7',
      trackIds: data.regularMixTrackIds.filter((id) => trackMap.has(id)),
      createdAt: data.regularMixUpdatedAt || Date.now(),
      updatedAt: data.regularMixUpdatedAt || Date.now(),
      isSystem: true,
      isRegularMix: true,
      likesLabel: 'Made for you',
      source: 'mix',
    }),
    [data.regularMixReason, data.regularMixTrackIds, data.regularMixUpdatedAt, trackMap],
  );

  const likedPlaylist: Playlist = useMemo(
    () => ({
      id: 'pl-liked-songs',
      name: 'Liked Songs',
      description: 'Every song you tapped with a heart, stored locally & ad-free.',
      artwork: '/assets/cover-saanjh.webp',
      creator: data.profile.displayName || 'You',
      accentHex: '#9333ea',
      trackIds: data.likedTrackIds.filter((id) => trackMap.has(id)),
      createdAt: 0,
      updatedAt: Date.now(),
      isSystem: true,
      likesLabel: `${data.likedTrackIds.length} songs`,
      source: 'curated',
    }),
    [data.likedTrackIds, data.profile.displayName, trackMap],
  );

  const allPlaylists = useMemo(
    () => [regularMixPlaylist, likedPlaylist, ...data.userPlaylists, ...CURATED_PLAYLISTS],
    [data.userPlaylists, likedPlaylist, regularMixPlaylist],
  );

  const navigate = useCallback((screen: ScreenName, playlistId: string | null = null) => {
    setActiveScreen(screen);
    setActivePlaylistId(playlistId);
    if (screen !== 'settings') setSettingsSubPage(null);
    if (playlistId) {
      setData((prev) => ({
        ...prev,
        recentPlaylistIds: [playlistId, ...prev.recentPlaylistIds.filter((id) => id !== playlistId)].slice(0, 8),
      }));
    }
  }, []);

  const openSearchWithQuery = useCallback((q: string) => {
    setSearchQuery(q);
    setActiveScreen('search');
    setActivePlaylistId(null);
  }, []);

  // Settings updaters
  const setTheme = useCallback((theme: ThemeMode) => setData((p) => ({ ...p, theme })), []);
  const toggleTheme = useCallback(
    () => setData((p) => ({ ...p, theme: p.theme === 'dark' ? 'light' : 'dark' })),
    [],
  );
  const setLanguage = useCallback((language: LanguageCode) => setData((p) => ({ ...p, language })), []);
  const updateProfile = useCallback(
    (patch: Partial<UserProfile>) => setData((p) => ({ ...p, profile: { ...p.profile, ...patch } })),
    [],
  );
  const updatePlaybackSettings = useCallback(
    (patch: Partial<PlaybackSettings>) =>
      setData((p) => ({ ...p, playbackSettings: { ...p.playbackSettings, ...patch } })),
    [],
  );
  const updateNotificationSettings = useCallback(
    (patch: Partial<NotificationSettings>) =>
      setData((p) => ({ ...p, notificationSettings: { ...p.notificationSettings, ...patch } })),
    [],
  );
  const toggleFeatureFlag = useCallback(
    (key: keyof FeatureFlags) =>
      setData((p) => ({ ...p, featureFlags: { ...p.featureFlags, [key]: !p.featureFlags[key] } })),
    [],
  );

  const exportBackup = useCallback(() => exportBackupJson(dataRef.current), []);
  const importBackup = useCallback(
    (jsonText: string) => {
      const parsed = parseBackupJson(jsonText);
      if (!parsed) {
        pushToast('Invalid backup JSON file', 'error');
        return false;
      }
      setData(parsed);
      pushToast('Backup restored safely!', 'success');
      return true;
    },
    [pushToast],
  );

  const clearHistory = useCallback(() => {
    setData((prev) => ({
      ...prev,
      recentTrackIds: [],
      tasteSignals: {},
      moodAffinity: {},
      genreAffinity: {},
      regularMixSeed: prev.regularMixSeed + 1,
      regularMixTrackIds: [],
    }));
    pushToast('Listening history & taste signals cleared', 'info');
  }, [pushToast]);

  const resetAllData = useCallback(async () => {
    audioController.pause();
    clearPersistedData();
    await clearAllAudioBlobs();
    setData(createDefaultUserData());
    setFallbackState(null);
    pushToast('SONARA reset to fresh defaults', 'info');
  }, [pushToast]);

  const dismissSplash = useCallback(() => {
    setShowSplash(false);
    if (!dataRef.current.profile.hasSetName) {
      window.setTimeout(() => setNameModalOpen(true), 220);
    }
  }, []);

  // Global keyboard shortcuts (desktop convenience)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.code === 'Space') {
        e.preventDefault();
        togglePlayPause();
      } else if (e.code === 'ArrowRight' && e.shiftKey) {
        playNext(false);
      } else if (e.code === 'ArrowLeft' && e.shiftKey) {
        playPrev();
      } else if (e.key === 'Escape') {
        if (isNameModalOpen) setNameModalOpen(false);
        else if (isArtistModalOpen) setArtistModalOpen(false);
        else if (actionTrack) setActionTrack(null);
        else if (importModalTab) setImportModalTab(null);
        else if (isQueueOpen) setQueueOpen(false);
        else if (isFullPlayerOpen) setFullPlayerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [actionTrack, importModalTab, isArtistModalOpen, isFullPlayerOpen, isNameModalOpen, isQueueOpen, playNext, playPrev, togglePlayPause]);

  const value: SonaraContextValue = {
    data,
    t: TRANSLATIONS[data.language],
    allTracks,
    allPlaylists,
    regularMixPlaylist,
    likedPlaylist,
    currentTrack,
    activeAccentHex,
    playback,
    fallbackState,
    showSplash,
    dismissSplash,
    activeScreen,
    activePlaylistId,
    searchQuery,
    setSearchQuery,
    navigate,
    openSearchWithQuery,
    isFullPlayerOpen,
    setFullPlayerOpen,
    isQueueOpen,
    setQueueOpen,
    actionTrack,
    setActionTrack,
    importModalTab,
    setImportModalTab,
    isArtistModalOpen,
    setArtistModalOpen,
    isNameModalOpen,
    setNameModalOpen,
    settingsSubPage,
    setSettingsSubPage,
    canInstall,
    swUpdateReady,
    toasts,
    pushToast,
    dismissToast,
    playTrack,
    togglePlayPause,
    seekTo,
    playNext,
    playPrev,
    setVolume,
    toggleShuffle,
    cycleRepeat,
    dismissFallback: () => setFallbackState(null),
    playBuiltInFallback,
    playTrackNextInQueue,
    addToQueue,
    removeFromQueue,
    reorderQueue,
    clearQueue,
    saveQueueAsPlaylist,
    toggleLike,
    isLiked,
    createPlaylist,
    deletePlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    refreshRegularMix,
    saveRegularMixToLibrary,
    cacheExternalTrack,
    uploadLocalFiles,
    attachLocalAudioToTrack,
    deleteLocalTrack,
    submitArtistTrack,
    approveArtistSubmission,
    rejectArtistSubmission,
    deleteArtistSubmission,
    importExternalPlaylist,
    setTheme,
    toggleTheme,
    setLanguage,
    updateProfile,
    updatePlaybackSettings,
    updateNotificationSettings,
    toggleFeatureFlag,
    exportBackup,
    importBackup,
    clearHistory,
    resetAllData,
    getTrackById,
  };

  return <SonaraContext.Provider value={value}>{children}</SonaraContext.Provider>;
};

export function useSonara(): SonaraContextValue {
  const ctx = useContext(SonaraContext);
  if (!ctx) throw new Error('useSonara must be used within SonaraProvider');
  return ctx;
}
