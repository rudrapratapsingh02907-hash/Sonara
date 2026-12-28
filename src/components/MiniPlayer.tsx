import React from 'react';
import { Loader2, Pause, Play, SkipForward } from 'lucide-react';
import { useSonara } from '../store/useSonaraStore';

export const MiniPlayer: React.FC = () => {
  const { currentTrack, playback, togglePlayPause, playNext, setFullPlayerOpen } = useSonara();
  if (!currentTrack) return null;

  const pct =
    playback.duration > 0 ? Math.max(0, Math.min(100, (playback.currentTime / playback.duration) * 100)) : 0;

  return (
    <div className="mini-player" role="region" aria-label="Mini audio player">
      <button
        id="mini-player-open"
        className="mini-main"
        onClick={() => setFullPlayerOpen(true)}
        aria-label={`Open player for ${currentTrack.title}`}
      >
        <img
          src={currentTrack.artwork}
          alt={currentTrack.title}
          className="mini-art"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).src = '/assets/cover-saanjh.webp';
          }}
        />
        <div className="mini-text">
          <span className="mini-title">{currentTrack.title}</span>
          <span className="mini-artist">
            {currentTrack.artist}
            {playback.usingSynthFallback ? ' • Ambient Fallback' : ''}
          </span>
        </div>
      </button>

      <button
        id="mini-player-play"
        className="icon-btn"
        onClick={togglePlayPause}
        aria-label={playback.isPlaying ? 'Pause' : 'Play'}
      >
        {playback.isBuffering ? (
          <Loader2 size={20} className="spin" />
        ) : playback.isPlaying ? (
          <Pause size={21} fill="currentColor" />
        ) : (
          <Play size={21} fill="currentColor" />
        )}
      </button>

      <button
        id="mini-player-next"
        className="icon-btn"
        onClick={() => playNext(false)}
        aria-label="Next track"
      >
        <SkipForward size={18} />
      </button>

      <div className="mini-progress-track" aria-hidden="true">
        <div className="mini-progress-fill" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};
