import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  ChevronRight,
  Download,
  Globe,
  Moon,
  Pencil,
  Play,
  RefreshCw,
  Search,
  Sun,
} from 'lucide-react';
import { TrackRow } from '../components/TrackRow';
import { CURATED_PLAYLISTS } from '../data/catalog';
import { fetchAudiusTrending } from '../services/audioProviders';
import { triggerPwaInstall } from '../services/pwaInstall';
import { useSonara } from '../store/useSonaraStore';
import type { CategoryChip, Track } from '../types';

export const HomeScreen: React.FC = () => {
  const {
    data,
    t,
    allTracks,
    allPlaylists,
    regularMixPlaylist,
    navigate,
    playTrack,
    refreshRegularMix,
    toggleTheme,
    canInstall,
    pushToast,
    setNameModalOpen,
  } = useSonara();

  const [chip, setChip] = useState<CategoryChip>('playlists');
  const [showAllTrending, setShowAllTrending] = useState(false);
  const [liveFullTracks, setLiveFullTracks] = useState<Track[]>([]);

  useEffect(() => {
    if (!data.playbackSettings.enableOnlineSearch || !data.playbackSettings.enableAudius || !data.featureFlags.enableAudiusProvider) {
      return;
    }
    const ctrl = new AbortController();
    void fetchAudiusTrending(8, ctrl.signal).then((tracks) => {
      if (!ctrl.signal.aborted && tracks.length > 0) {
        setLiveFullTracks(tracks);
      }
    });
    return () => ctrl.abort();
  }, [data.featureFlags.enableAudiusProvider, data.playbackSettings.enableAudius, data.playbackSettings.enableOnlineSearch]);

  const greeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return t.greetingMorning;
    if (h < 17) return t.greetingAfternoon;
    return t.greetingEvening;
  }, [t.greetingAfternoon, t.greetingEvening, t.greetingMorning]);

  const firstName = (data.profile.displayName || 'Listener').split(' ')[0];

  const recentPlaylists = useMemo(() => {
    const list = data.recentPlaylistIds
      .map((id) => allPlaylists.find((p) => p.id === id))
      .filter((p): p is (typeof allPlaylists)[number] => p !== undefined && !p.isRegularMix);
    const seen = new Set(list.map((p) => p.id));
    for (const p of CURATED_PLAYLISTS) {
      if (!seen.has(p.id) && p.id !== 'pl-podcasts') list.push(p);
    }
    return list.slice(0, 6);
  }, [allPlaylists, data.recentPlaylistIds]);

  const uniqueArtists = useMemo(() => {
    const map = new Map<string, { name: string; artwork: string }>();
    for (const tr of allTracks) {
      if (tr.kind === 'song' && !map.has(tr.artist)) {
        map.set(tr.artist, { name: tr.artist, artwork: tr.artwork });
      }
    }
    return Array.from(map.values()).slice(0, 8);
  }, [allTracks]);

  const uniqueAlbums = useMemo(() => {
    const map = new Map<string, { name: string; artist: string; artwork: string; trackId: string }>();
    for (const tr of allTracks) {
      if (tr.kind === 'song' && !map.has(tr.album)) {
        map.set(tr.album, { name: tr.album, artist: tr.artist, artwork: tr.artwork, trackId: tr.id });
      }
    }
    return Array.from(map.values()).slice(0, 8);
  }, [allTracks]);

  const podcastTracks = useMemo(
    () => allTracks.filter((tr) => tr.kind === 'podcast'),
    [allTracks],
  );

  const trendingTracks = useMemo(() => {
    const songs = allTracks.filter((tr) => tr.kind === 'song');
    return showAllTrending ? songs : songs.slice(0, 5);
  }, [allTracks, showAllTrending]);

  const mixTracks = useMemo(
    () =>
      regularMixPlaylist.trackIds
        .map((id) => allTracks.find((tr) => tr.id === id))
        .filter((tr): tr is NonNullable<typeof tr> => Boolean(tr)),
    [allTracks, regularMixPlaylist.trackIds],
  );

  const handleInstall = async () => {
    const result = await triggerPwaInstall();
    if (result === 'accepted') {
      pushToast('SONARA installed!', 'success');
    } else if (result === 'unavailable') {
      navigate('settings');
      pushToast('Open browser menu → Add to Home Screen to install', 'info');
    }
  };

  return (
    <div className="screen-container">
      {/* Header */}
      <header className="home-header">
        <div>
          <div className="home-greeting-sub">{greeting}</div>
          <button
            id="home-edit-name-btn"
            type="button"
            onClick={() => setNameModalOpen(true)}
            aria-label="Edit your display name"
            title="Tap to change your name"
            style={{ textAlign: 'left', display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            <h1 className="home-greeting-name" style={{ margin: 0 }}>
              {firstName}
            </h1>
            <Pencil size={15} color="var(--text-muted)" aria-hidden="true" />
          </button>
        </div>
        <div className="home-header-actions">
          <button
            id="home-theme-toggle"
            className="icon-btn soft"
            onClick={toggleTheme}
            aria-label={`Switch to ${data.theme === 'dark' ? 'light' : 'dark'} theme`}
            title={`Switch to ${data.theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            {data.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            className="icon-btn soft"
            onClick={() => pushToast('Zero ads, zero trackers. Enjoy your session!', 'info')}
            aria-label="Notifications"
          >
            <Bell size={18} />
          </button>
          <button
            className="avatar-btn"
            onClick={() => navigate('settings')}
            aria-label="Open profile and settings"
          >
            {data.profile.avatarEmoji}
          </button>
        </div>
      </header>

      {/* Optional PWA Install Card */}
      {canInstall && data.featureFlags.enableInstallPrompt && (
        <div className="install-banner">
          <div className="install-banner-copy">
            <strong>Install SONARA</strong>
            <span>Fast, offline-ready & ad-free on your home screen.</span>
          </div>
          <button id="home-install-btn" className="pill-btn primary" onClick={() => void handleInstall()}>
            <Download size={15} /> {t.installApp}
          </button>
        </div>
      )}

      {/* Search Bar Trigger */}
      <button
        id="home-search-trigger"
        className="search-pill home-search-trigger"
        onClick={() => navigate('search')}
        aria-label={t.searchPlaceholder}
      >
        <Search size={18} color="var(--text-muted)" />
        <span style={{ fontSize: '0.93rem', color: 'var(--text-muted)' }}>{t.searchPlaceholder}</span>
      </button>

      {/* Category Chips */}
      <div className="chips-row no-scrollbar home-chips" role="tablist" aria-label="Home categories">
        {(['playlists', 'artists', 'albums', 'podcasts'] as CategoryChip[]).map((c) => (
          <button
            key={c}
            role="tab"
            aria-selected={chip === c}
            className={`chip ${chip === c ? 'active' : ''}`}
            onClick={() => setChip(c)}
          >
            {t[c]}
          </button>
        ))}
      </div>

      {/* Featured Daily / Regular Mix Hero Card */}
      <section
        className="mix-hero-card"
        onClick={() => navigate('playlist', regularMixPlaylist.id)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') navigate('playlist', regularMixPlaylist.id);
        }}
        aria-label="Open Your Regular Mix"
      >
        <img src="/assets/daily-mix-bg.webp" alt="" className="mix-hero-bg" />
        <div className="mix-hero-overlay" />
        <div className="mix-hero-copy">
          <span className="mix-hero-kicker">Daily Mix • Ad-Free</span>
          <div className="mix-hero-title">{t.regularMixTitle}</div>
          <div className="mix-hero-sub">{data.regularMixReason || t.regularMixSubtitle}</div>
        </div>
        <div className="mix-hero-actions" onClick={(e) => e.stopPropagation()}>
          <button
            id="mix-hero-refresh"
            className="icon-btn"
            style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', width: 38, height: 38 }}
            onClick={refreshRegularMix}
            aria-label={t.refreshMix}
            title={t.refreshMix}
          >
            <RefreshCw size={16} />
          </button>
          <button
            id="mix-hero-play"
            className="mix-hero-play"
            onClick={() => {
              if (mixTracks.length > 0) playTrack(mixTracks[0], mixTracks);
            }}
            aria-label="Play Your Regular Mix"
          >
            <Play size={22} fill="currentColor" style={{ marginLeft: 2 }} />
          </button>
        </div>
      </section>

      {/* Dynamic Section based on Category Chip */}
      {chip === 'playlists' && (
        <section>
          <div className="section-header">
            <h2 className="section-title">
              {t.recentlyPlayed} <ChevronRight size={18} color="var(--text-muted)" />
            </h2>
          </div>
          <div className="horizontal-cards no-scrollbar">
            {recentPlaylists.map((pl) => (
              <button
                key={pl.id}
                className="cover-card"
                onClick={() => navigate('playlist', pl.id)}
              >
                <div className="cover-card-media">
                  <img src={pl.artwork} alt={pl.name} loading="lazy" decoding="async" />
                  <div className="cover-card-scrim" />
                  <div className="cover-card-overlay-text">
                    <span className="cover-card-title">{pl.name}</span>
                    <span className="cover-card-sub">{pl.trackIds.length} tracks</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {chip === 'artists' && (
        <section style={{ marginBottom: 24 }}>
          <div className="section-header">
            <h2 className="section-title">{t.artists}</h2>
          </div>
          <div className="horizontal-cards no-scrollbar" style={{ gridAutoColumns: 'minmax(112px, 124px)' }}>
            {uniqueArtists.map((a) => (
              <button
                key={a.name}
                className="artist-circle-card"
                onClick={() => {
                  const songs = allTracks.filter((tr) => tr.artist === a.name);
                  if (songs.length > 0) playTrack(songs[0], songs);
                }}
              >
                <img src={a.artwork} alt={a.name} loading="lazy" decoding="async" />
                <span className="artist-circle-name">{a.name}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {chip === 'albums' && (
        <section>
          <div className="section-header">
            <h2 className="section-title">{t.albums}</h2>
          </div>
          <div className="horizontal-cards no-scrollbar">
            {uniqueAlbums.map((al) => (
              <button
                key={al.name}
                className="cover-card"
                onClick={() => {
                  const songs = allTracks.filter((tr) => tr.album === al.name);
                  if (songs.length > 0) playTrack(songs[0], songs);
                }}
              >
                <div className="cover-card-media">
                  <img src={al.artwork} alt={al.name} loading="lazy" decoding="async" />
                  <div className="cover-card-scrim" />
                  <div className="cover-card-overlay-text">
                    <span className="cover-card-title">{al.name}</span>
                    <span className="cover-card-sub">{al.artist}</span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {chip === 'podcasts' && (
        <section style={{ marginBottom: 24 }}>
          <div className="section-header">
            <h2 className="section-title">{t.podcasts}</h2>
          </div>
          <div className="track-list">
            {podcastTracks.map((tr) => (
              <TrackRow key={tr.id} track={tr} queueContext={podcastTracks} />
            ))}
          </div>
        </section>
      )}

      {/* Trending Now */}
      <section>
        <div className="section-header">
          <h2 className="section-title">
            {t.trendingNow} <ChevronRight size={18} color="var(--text-muted)" />
          </h2>
          <button className="see-all-btn" onClick={() => setShowAllTrending((v) => !v)}>
            {showAllTrending ? 'Show less' : t.seeAll}
          </button>
        </div>
        <div className="track-list">
          {trendingTracks.map((tr) => (
            <TrackRow key={tr.id} track={tr} queueContext={trendingTracks} showSource />
          ))}
        </div>
      </section>

      {/* Live Full-Length Open Streams (Audius) */}
      {liveFullTracks.length > 0 && (
        <section style={{ marginTop: 26 }}>
          <div className="section-header">
            <h2 className="section-title">
              <Globe size={16} color="var(--song-accent)" /> Live Full-Length Tracks
            </h2>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Audius Open</span>
          </div>
          <div className="track-list">
            {liveFullTracks.map((tr) => (
              <TrackRow key={tr.id} track={tr} queueContext={liveFullTracks} showSource />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
