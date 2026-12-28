import React, { useMemo } from 'react';
import {
  FileAudio,
  Heart,
  Link2,
  ListMusic,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { CURATED_PLAYLISTS } from '../data/catalog';
import { useSonara } from '../store/useSonaraStore';
import { formatTotalDuration, isTrackPlayable } from '../utils/format';

export const PlaylistsScreen: React.FC = () => {
  const {
    data,
    t,
    allTracks,
    likedPlaylist,
    regularMixPlaylist,
    navigate,
    playTrack,
    deletePlaylist,
    setImportModalTab,
  } = useSonara();

  const getTracksFor = (ids: string[]) =>
    ids.map((id) => allTracks.find((tr) => tr.id === id)).filter((tr): tr is NonNullable<typeof tr> => Boolean(tr));

  const likedDur = useMemo(
    () => formatTotalDuration(getTracksFor(likedPlaylist.trackIds).reduce((s, tr) => s + (tr.duration || 0), 0)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allTracks, likedPlaylist.trackIds],
  );

  const playPlaylist = (ids: string[]) => {
    const tracks = getTracksFor(ids).filter(isTrackPlayable);
    if (tracks.length > 0) playTrack(tracks[0], tracks);
  };

  return (
    <div className="screen-container">
      <div className="library-header">
        <h1 className="page-title">{t.playlists}</h1>
        <button
          id="playlists-create-btn"
          className="pill-btn primary"
          style={{ padding: '8px 14px', fontSize: '0.84rem' }}
          onClick={() => setImportModalTab('playlist')}
        >
          <Plus size={16} /> New
        </button>
      </div>

      {/* Quick actions */}
      <div className="chips-row no-scrollbar" style={{ marginBottom: 18 }}>
        {data.featureFlags.enableLocalAudioUpload && (
          <button className="chip" onClick={() => setImportModalTab('local')}>
            <FileAudio size={13} style={{ marginRight: 5, verticalAlign: -2 }} />
            Import Local Audio
          </button>
        )}
        {data.featureFlags.enablePlaylistImporter && (
          <button className="chip" onClick={() => setImportModalTab('importer')}>
            <Link2 size={13} style={{ marginRight: 5, verticalAlign: -2 }} />
            Paste Tracklist
          </button>
        )}
      </div>

      {/* Featured Smart Collections */}
      <section style={{ marginBottom: 24 }}>
        <div className="section-header">
          <h2 className="section-title">Smart Collections</h2>
        </div>
        <div className="library-list" style={{ marginTop: 0 }}>
          <div className="library-row" style={{ paddingRight: 8 }}>
            <button
              style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, textAlign: 'left' }}
              onClick={() => navigate('playlist', regularMixPlaylist.id)}
            >
              <div className="library-thumb mix">
                <Sparkles size={24} color="#ffffff" />
              </div>
              <div className="library-meta">
                <span className="library-title">{t.regularMixTitle}</span>
                <span className="library-sub">
                  {regularMixPlaylist.trackIds.length} tracks • {data.regularMixReason}
                </span>
              </div>
            </button>
            <button
              className="icon-btn soft"
              onClick={() => playPlaylist(regularMixPlaylist.trackIds)}
              aria-label="Play Your Regular Mix"
            >
              <Play size={17} fill="currentColor" style={{ marginLeft: 1 }} />
            </button>
          </div>

          <div className="library-row" style={{ paddingRight: 8 }}>
            <button
              style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, textAlign: 'left' }}
              onClick={() => navigate('playlist', likedPlaylist.id)}
            >
              <div className="library-thumb liked">
                <Heart size={24} fill="#ffffff" color="#ffffff" />
              </div>
              <div className="library-meta">
                <span className="library-title">{t.likedSongs}</span>
                <span className="library-sub">
                  {likedPlaylist.trackIds.length} songs • {likedDur}
                </span>
              </div>
            </button>
            <button
              className="icon-btn soft"
              onClick={() => playPlaylist(likedPlaylist.trackIds)}
              aria-label="Play Liked Songs"
            >
              <Play size={17} fill="currentColor" style={{ marginLeft: 1 }} />
            </button>
          </div>
        </div>
      </section>

      {/* Your Playlists */}
      <section style={{ marginBottom: 24 }}>
        <div className="section-header">
          <h2 className="section-title">Your Playlists</h2>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {data.userPlaylists.length}
          </span>
        </div>
        {data.userPlaylists.length === 0 ? (
          <div className="error-card">
            <ListMusic size={26} color="var(--text-muted)" />
            <strong>No custom playlists yet</strong>
            <button className="pill-btn primary" onClick={() => setImportModalTab('playlist')}>
              <Plus size={15} /> Create Playlist
            </button>
          </div>
        ) : (
          <div className="library-list" style={{ marginTop: 0 }}>
            {data.userPlaylists.map((pl) => {
              const tracks = getTracksFor(pl.trackIds);
              const unavailCount = tracks.filter((tr) => !isTrackPlayable(tr)).length;
              return (
                <div key={pl.id} className="library-row" style={{ paddingRight: 4 }}>
                  <button
                    style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, textAlign: 'left' }}
                    onClick={() => navigate('playlist', pl.id)}
                  >
                    <img src={pl.artwork} alt={pl.name} className="library-thumb" loading="lazy" />
                    <div className="library-meta">
                      <span className="library-title">{pl.name}</span>
                      <span className="library-sub">
                        {pl.trackIds.length} {pl.trackIds.length === 1 ? 'track' : 'tracks'}
                        {unavailCount > 0 ? ` • ${unavailCount} unavailable` : ''}
                        {pl.source === 'imported' ? ' • Imported' : pl.source === 'saved-queue' ? ' • Saved Queue' : ''}
                      </span>
                    </div>
                  </button>
                  <button
                    className="icon-btn"
                    onClick={() => playPlaylist(pl.trackIds)}
                    aria-label={`Play ${pl.name}`}
                  >
                    <Play size={16} fill="currentColor" />
                  </button>
                  <button
                    className="icon-btn"
                    onClick={() => deletePlaylist(pl.id)}
                    aria-label={`Delete ${pl.name}`}
                  >
                    <Trash2 size={16} color="var(--text-muted)" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Curated Audio Collections */}
      <section>
        <div className="section-header">
          <h2 className="section-title">Curated Audio</h2>
        </div>
        <div className="horizontal-cards no-scrollbar">
          {CURATED_PLAYLISTS.map((pl) => (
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
    </div>
  );
};
