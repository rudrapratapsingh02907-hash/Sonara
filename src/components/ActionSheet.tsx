import React, { useState } from 'react';
import {
  Heart,
  ListEnd,
  ListPlus,
  ListStart,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useSonara } from '../store/useSonaraStore';
import { formatTime, sourceLabel } from '../utils/format';

export const ActionSheet: React.FC = () => {
  const {
    actionTrack,
    setActionTrack,
    isLiked,
    toggleLike,
    playTrackNextInQueue,
    addToQueue,
    data,
    addTrackToPlaylist,
    playTrack,
    deleteLocalTrack,
  } = useSonara();
  const [showPlaylistPicker, setShowPlaylistPicker] = useState(false);

  if (!actionTrack) return null;

  const close = () => {
    setShowPlaylistPicker(false);
    setActionTrack(null);
  };

  const liked = isLiked(actionTrack.id);

  return (
    <div className="modal-backdrop" onClick={close} role="dialog" aria-modal="true" aria-label="Track options">
      <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
            <img
              src={actionTrack.artwork}
              alt={actionTrack.title}
              style={{ width: 48, height: 48, borderRadius: 12, objectFit: 'cover' }}
            />
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: '0.96rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {actionTrack.title}
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', gap: 6, alignItems: 'center' }}>
                <span>{actionTrack.artist}</span>
                <span className="source-badge">{sourceLabel(actionTrack.sourceType)}</span>
              </div>
            </div>
          </div>
          <button className="icon-btn" onClick={close} aria-label="Close options">
            <X size={20} />
          </button>
        </div>

        {showPlaylistPicker ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 6 }}>
              Choose a playlist
            </div>
            {data.userPlaylists.length === 0 ? (
              <div style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', padding: 12 }}>
                No custom playlists yet. Create one from Library (+).
              </div>
            ) : (
              data.userPlaylists.map((pl) => (
                <button
                  key={pl.id}
                  className="sheet-action-btn"
                  onClick={() => {
                    addTrackToPlaylist(pl.id, actionTrack);
                    close();
                  }}
                >
                  <ListPlus size={18} color="var(--song-accent)" />
                  <span>{pl.name}</span>
                  <span style={{ marginLeft: 'auto', fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    {pl.trackIds.length} songs
                  </span>
                </button>
              ))
            )}
            <button className="pill-btn" style={{ marginTop: 10 }} onClick={() => setShowPlaylistPicker(false)}>
              Back
            </button>
          </div>
        ) : (
          <div>
            <button
              className="sheet-action-btn"
              onClick={() => {
                toggleLike(actionTrack.id, actionTrack);
                close();
              }}
            >
              <Heart
                size={19}
                color={liked ? 'var(--song-accent)' : 'currentColor'}
                fill={liked ? 'var(--song-accent)' : 'none'}
              />
              <span>{liked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}</span>
            </button>

            <button
              className="sheet-action-btn"
              onClick={() => {
                playTrackNextInQueue(actionTrack);
                close();
              }}
            >
              <ListStart size={19} />
              <span>Play Next</span>
            </button>

            <button
              className="sheet-action-btn"
              onClick={() => {
                addToQueue(actionTrack);
                close();
              }}
            >
              <ListEnd size={19} />
              <span>Add to Queue</span>
            </button>

            <button className="sheet-action-btn" onClick={() => setShowPlaylistPicker(true)}>
              <ListPlus size={19} />
              <span>Add to Playlist</span>
            </button>

            {actionTrack.sourceType !== 'builtin-synth' && (
              <button
                className="sheet-action-btn"
                onClick={() => {
                  playTrack(actionTrack, undefined, true);
                  close();
                }}
              >
                <Sparkles size={19} color="var(--song-accent)" />
                <span>Play Offline Ambient Preview</span>
              </button>
            )}

            {actionTrack.sourceType === 'local-file' && (
              <button
                className="sheet-action-btn"
                style={{ color: 'var(--danger-text)' }}
                onClick={() => {
                  void deleteLocalTrack(actionTrack.id);
                  close();
                }}
              >
                <Trash2 size={19} />
                <span>Delete Local Audio File</span>
              </button>
            )}

            <div
              style={{
                marginTop: 10,
                paddingTop: 10,
                borderTop: '1px solid var(--border-subtle)',
                fontSize: '0.78rem',
                color: 'var(--text-muted)',
                display: 'flex',
                justifyContent: 'space-between',
              }}
            >
              <span>Album: {actionTrack.album || 'Single'}</span>
              <span>{formatTime(actionTrack.duration)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
