import React, { useMemo } from 'react';
import {
  BookmarkPlus,
  ChevronLeft,
  MoreHorizontal,
  Play,
  RefreshCw,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { TrackRow } from '../components/TrackRow';
import { useSonara } from '../store/useSonaraStore';
import { formatTotalDuration } from '../utils/format';

export const PlaylistDetailScreen: React.FC = () => {
  const {
    activePlaylistId,
    allPlaylists,
    allTracks,
    navigate,
    playTrack,
    toggleShuffle,
    refreshRegularMix,
    saveRegularMixToLibrary,
    deletePlaylist,
    t,
    pushToast,
  } = useSonara();

  const playlist = useMemo(
    () => allPlaylists.find((p) => p.id === activePlaylistId) ?? allPlaylists[0],
    [activePlaylistId, allPlaylists],
  );

  const tracks = useMemo(() => {
    if (!playlist) return [];
    return playlist.trackIds
      .map((id) => allTracks.find((tr) => tr.id === id))
      .filter((tr): tr is NonNullable<typeof tr> => Boolean(tr));
  }, [allTracks, playlist]);

  const totalDur = useMemo(
    () => formatTotalDuration(tracks.reduce((acc, tr) => acc + (tr.duration || 0), 0)),
    [tracks],
  );

  if (!playlist) {
    return (
      <div className="screen-container">
        <button className="icon-btn soft" onClick={() => navigate('library')}>
          <ChevronLeft size={20} />
        </button>
        <p style={{ marginTop: 20 }}>Playlist not found.</p>
      </div>
    );
  }

  return (
    <div className="screen-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <button
          className="icon-btn soft"
          onClick={() => navigate('library')}
          aria-label="Go back"
        >
          <ChevronLeft size={22} />
        </button>
        {!playlist.isSystem ? (
          <button
            className="icon-btn soft"
            onClick={() => deletePlaylist(playlist.id)}
            aria-label="Delete playlist"
            title="Delete playlist"
          >
            <Trash2 size={18} color="var(--danger-text)" />
          </button>
        ) : (
          <button
            className="icon-btn soft"
            onClick={() => pushToast(`${playlist.name} • ${tracks.length} tracks`, 'info')}
            aria-label="Playlist info"
          >
            <MoreHorizontal size={20} />
          </button>
        )}
      </div>

      <div className="detail-hero">
        <img src={playlist.artwork} alt={playlist.name} className="detail-cover" />
        <h1 className="detail-title">{playlist.name}</h1>
        <div className="detail-creator">by {playlist.creator}</div>
        <div className="detail-stats">
          {playlist.likesLabel ? `${playlist.likesLabel} • ` : ''}
          {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'} • {totalDur}
        </div>
        {playlist.description && <p className="detail-desc">{playlist.description}</p>}

        <div className="detail-controls">
          <button
            id="playlist-play-all"
            className="play-circle-accent"
            onClick={() => {
              if (tracks.length > 0) playTrack(tracks[0], tracks);
            }}
            aria-label={`Play ${playlist.name}`}
          >
            <Play size={24} fill="#ffffff" style={{ marginLeft: 3 }} />
          </button>

          <button
            className="icon-btn soft"
            style={{ width: 44, height: 44 }}
            onClick={() => {
              if (tracks.length === 0) return;
              toggleShuffle();
              const pick = tracks[Math.floor(Math.random() * tracks.length)];
              playTrack(pick, tracks);
            }}
            aria-label="Shuffle play"
            title="Shuffle play"
          >
            <Shuffle size={19} />
          </button>

          {playlist.isRegularMix && (
            <>
              <button id="regular-mix-refresh" className="pill-btn" onClick={refreshRegularMix}>
                <RefreshCw size={15} /> {t.refreshMix}
              </button>
              <button id="regular-mix-save" className="pill-btn primary" onClick={saveRegularMixToLibrary}>
                <BookmarkPlus size={15} /> {t.saveToLibrary}
              </button>
            </>
          )}
        </div>
      </div>

      <div className="track-list" style={{ marginTop: 8 }}>
        {tracks.length === 0 ? (
          <div className="error-card">
            <strong>This playlist is empty</strong>
            <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
              Tap the ••• menu on any song to save it here.
            </span>
          </div>
        ) : (
          tracks.map((tr) => (
            <TrackRow key={tr.id} track={tr} queueContext={tracks} showSource />
          ))
        )}
      </div>
    </div>
  );
};
