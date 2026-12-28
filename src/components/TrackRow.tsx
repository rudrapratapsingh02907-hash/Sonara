import React from 'react';
import { Heart, MoreVertical } from 'lucide-react';
import { useSonara } from '../store/useSonaraStore';
import type { Track } from '../types';
import { formatTime, isTrackPlayable, sourceLabel } from '../utils/format';

interface TrackRowProps {
  track: Track;
  queueContext?: Track[];
  showSource?: boolean;
  showDuration?: boolean;
  onAfterPlay?: () => void;
}

export const TrackRow: React.FC<TrackRowProps> = React.memo(
  ({ track, queueContext, showSource = false, showDuration = true, onAfterPlay }) => {
    const { currentTrack, playback, playTrack, isLiked, toggleLike, setActionTrack } = useSonara();
    const isActive = currentTrack?.id === track.id;
    const liked = isLiked(track.id);
    const playable = isTrackPlayable(track);
    const badgeText = sourceLabel(track.sourceType, track.availability);

    const handlePlay = () => {
      playTrack(track, queueContext);
      if (playable) onAfterPlay?.();
    };

    const badgeStyle: React.CSSProperties | undefined = !playable
      ? { background: 'var(--warn-bg)', color: 'var(--warn-text)' }
      : track.sourceType === 'licensed-indie'
        ? { background: 'var(--success-bg)', color: 'var(--success-text)' }
        : track.sourceType === 'local-file'
          ? { background: 'rgba(245, 158, 11, 0.18)', color: 'var(--warn-text)' }
          : undefined;

    return (
      <div
        className={`track-row ${isActive && playable ? 'active' : ''}`}
        style={!playable ? { opacity: 0.72 } : undefined}
      >
        <button
          className="track-row-main"
          onClick={handlePlay}
          aria-label={
            playable
              ? `Play ${track.title} by ${track.artist}`
              : `${track.title} by ${track.artist} — unavailable`
          }
        >
          <img
            src={track.artwork}
            alt={track.title}
            className="track-thumb"
            loading="lazy"
            decoding="async"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = '/assets/cover-saanjh.webp';
            }}
          />
          <div className="track-meta">
            <div className="track-title">{track.title}</div>
            <div className="track-sub-line">
              <span className="track-artist">{track.artist}</span>
              {(showSource || !playable || track.sourceType === 'licensed-indie') && (
                <span className="source-badge" style={badgeStyle}>
                  {badgeText}
                </span>
              )}
            </div>
          </div>
          {isActive && playable && (
            <div className={`eq-mini ${playback.isPlaying ? 'playing' : ''}`} aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
          )}
          {showDuration && !(isActive && playable) && (
            <span className="track-dur">{playable && track.duration > 0 ? formatTime(track.duration) : '--:--'}</span>
          )}
        </button>

        <div className="track-row-actions">
          <button
            className="icon-btn"
            style={{ width: 34, height: 34 }}
            onClick={() => toggleLike(track.id, track)}
            aria-label={liked ? `Unlike ${track.title}` : `Like ${track.title}`}
          >
            <Heart
              size={17}
              color={liked ? 'var(--song-accent)' : 'var(--text-muted)'}
              fill={liked ? 'var(--song-accent)' : 'none'}
            />
          </button>
          <button
            className="icon-btn"
            style={{ width: 34, height: 34 }}
            onClick={() => setActionTrack(track)}
            aria-label={`More options for ${track.title}`}
          >
            <MoreVertical size={17} color="var(--text-muted)" />
          </button>
        </div>
      </div>
    );
  },
);
