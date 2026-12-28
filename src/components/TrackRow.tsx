import React from 'react';
import { Heart, MoreVertical } from 'lucide-react';
import { useSonara } from '../store/useSonaraStore';
import type { Track } from '../types';
import { formatTime, sourceLabel } from '../utils/format';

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

    const handlePlay = () => {
      playTrack(track, queueContext);
      onAfterPlay?.();
    };

    return (
      <div className={`track-row ${isActive ? 'active' : ''}`}>
        <button
          className="track-row-main"
          onClick={handlePlay}
          aria-label={`Play ${track.title} by ${track.artist}`}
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
              {showSource && track.sourceType !== 'builtin-synth' && (
                <span className="source-badge">{sourceLabel(track.sourceType)}</span>
              )}
            </div>
          </div>
          {isActive && (
            <div className={`eq-mini ${playback.isPlaying ? 'playing' : ''}`} aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
          )}
          {showDuration && !isActive && <span className="track-dur">{formatTime(track.duration)}</span>}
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
