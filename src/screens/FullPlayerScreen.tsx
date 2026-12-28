import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Heart,
  ListMusic,
  Loader2,
  MoreHorizontal,
  Pause,
  Play,
  Radio,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  Waves,
} from 'lucide-react';
import { VisualizerBar } from '../components/VisualizerBar';
import { useSonara } from '../store/useSonaraStore';
import { formatTime, sourceLabel } from '../utils/format';

export const FullPlayerScreen: React.FC = () => {
  const {
    currentTrack,
    playback,
    fallbackState,
    activeAccentHex,
    data,
    t,
    setFullPlayerOpen,
    setQueueOpen,
    setActionTrack,
    togglePlayPause,
    seekTo,
    playNext,
    playPrev,
    setVolume,
    toggleShuffle,
    cycleRepeat,
    isLiked,
    toggleLike,
    playBuiltInFallback,
    dismissFallback,
  } = useSonara();

  const [showLyrics, setShowLyrics] = useState(false);

  const lyrics = currentTrack?.lyrics ?? [];
  const activeLyricIndex = useMemo(() => {
    if (lyrics.length === 0) return -1;
    let idx = 0;
    for (let i = 0; i < lyrics.length; i += 1) {
      if (playback.currentTime >= lyrics[i].time) idx = i;
    }
    return idx;
  }, [lyrics, playback.currentTime]);

  if (!currentTrack) return null;

  const liked = isLiked(currentTrack.id);
  const progressPct =
    playback.duration > 0 ? Math.min(100, (playback.currentTime / playback.duration) * 100) : 0;

  return (
    <div className="full-player" role="dialog" aria-modal="true" aria-label="Full music player">
      <div className="full-player-glow" />

      <div className="fp-inner">
        {/* Top Bar */}
        <div className="fp-topbar">
          <button
            id="fp-close-btn"
            className="icon-btn soft"
            onClick={() => setFullPlayerOpen(false)}
            aria-label="Close full player"
          >
            <ChevronDown size={24} />
          </button>
          <div className="fp-topbar-center">
            <span style={{ fontSize: '0.7rem', letterSpacing: '0.09em', textTransform: 'uppercase', color: 'var(--text-muted)', fontWeight: 700 }}>
              {t.nowPlaying}
            </span>
            <span className="source-badge">
              {playback.usingSynthFallback
                ? 'Ambient Preview'
                : sourceLabel(currentTrack.sourceType, currentTrack.availability)}
            </span>
          </div>
          <button
            className="icon-btn soft"
            onClick={() => setActionTrack(currentTrack)}
            aria-label="Track options"
          >
            <MoreHorizontal size={20} />
          </button>
        </div>

        {/* Left Column: Artwork & Lyrics Overlay */}
        <div className="fp-col-left">
          <div className={`fp-art-wrap ${playback.isPlaying ? '' : 'paused'}`}>
            <img
              src={currentTrack.artwork}
              alt={currentTrack.title}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/assets/cover-saanjh.webp';
              }}
            />
            {showLyrics && data.featureFlags.enableLyricsPanel && (
              <div className="fp-lyrics-overlay" role="region" aria-label="Lyrics">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                  <span style={{ fontSize: '0.76rem', textTransform: 'uppercase', letterSpacing: '0.08em', color: '#d8b4fe', fontWeight: 700 }}>
                    {t.lyrics}
                  </span>
                  <button
                    className="fallback-btn"
                    onClick={() => setShowLyrics(false)}
                    style={{ color: '#fff' }}
                  >
                    Cover
                  </button>
                </div>
                {lyrics.length > 0 ? (
                  lyrics.map((line, i) => (
                    <button
                      key={`${line.time}-${i}`}
                      type="button"
                      className={`lyric-line ${i === activeLyricIndex ? 'active' : ''}`}
                      style={{ textAlign: 'left' }}
                      onClick={() => seekTo(line.time)}
                    >
                      {line.text}
                    </button>
                  ))
                ) : (
                  <p style={{ fontSize: '0.92rem', color: 'rgba(243,232,255,0.75)', lineHeight: 1.6 }}>
                    No synced lyrics bundled for this track. Sit back and feel every frequency.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Info, Scrubber, Controls, Visualizer, Lyrics Toggle */}
        <div className="fp-col-right" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="fp-meta-row">
            <div className="fp-title-wrap">
              <div className="fp-title">{currentTrack.title}</div>
              <div className="fp-artist">{currentTrack.artist}</div>
            </div>
            <button
              id="fp-like-btn"
              className="icon-btn soft"
              onClick={() => toggleLike(currentTrack.id, currentTrack)}
              aria-label={liked ? 'Unlike track' : 'Like track'}
            >
              <Heart
                size={21}
                color={liked ? 'var(--song-accent)' : 'var(--text-primary)'}
                fill={liked ? 'var(--song-accent)' : 'none'}
              />
            </button>
          </div>

          {/* Clean non-crashing stream fallback notice */}
          {fallbackState && fallbackState.trackId === currentTrack.id && (
            <div className="fallback-banner" role="alert">
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  {fallbackState.reason}{' '}
                  {fallbackState.isUsingSynthFallback && 'Playing offline ambient fallback instead.'}
                </span>
              </div>
              <div className="fallback-actions">
                <button className="fallback-btn" onClick={() => playNext(false)}>
                  Play Next Playable
                </button>
                <button className="fallback-btn" onClick={playBuiltInFallback}>
                  Switch to Saanjh (Offline)
                </button>
                <button className="fallback-btn" onClick={dismissFallback}>
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {/* Scrubber */}
          <div className="scrubber-wrap">
            <input
              id="fp-scrubber"
              type="range"
              min={0}
              max={Math.max(1, playback.duration)}
              step={0.5}
              value={Math.min(playback.currentTime, Math.max(1, playback.duration))}
              onChange={(e) => seekTo(Number(e.target.value))}
              className="scrubber-range"
              aria-label="Seek track position"
              style={{
                background: `linear-gradient(90deg, var(--song-accent) ${progressPct}%, rgba(168,85,247,0.22) ${progressPct}%)`,
              }}
            />
            <div className="scrubber-times">
              <span>{formatTime(playback.currentTime)}</span>
              <span>{formatTime(playback.duration)}</span>
            </div>
          </div>

          {/* Transport Controls */}
          <div className="fp-transport">
            <button
              className="icon-btn"
              onClick={toggleShuffle}
              aria-label={`Shuffle ${data.shuffle ? 'on' : 'off'}`}
              style={{ color: data.shuffle ? 'var(--song-accent)' : 'var(--text-secondary)' }}
            >
              <Shuffle size={20} />
            </button>

            <button className="icon-btn" onClick={playPrev} aria-label="Previous track">
              <SkipBack size={26} fill="currentColor" />
            </button>

            <button
              id="fp-play-btn"
              className="fp-play-big"
              onClick={togglePlayPause}
              aria-label={playback.isPlaying ? 'Pause' : 'Play'}
            >
              {playback.isBuffering ? (
                <Loader2 size={30} className="spin" />
              ) : playback.isPlaying ? (
                <Pause size={30} fill="currentColor" />
              ) : (
                <Play size={30} fill="currentColor" style={{ marginLeft: 3 }} />
              )}
            </button>

            <button className="icon-btn" onClick={() => playNext(false)} aria-label="Next track">
              <SkipForward size={26} fill="currentColor" />
            </button>

            <button
              className="icon-btn"
              onClick={cycleRepeat}
              aria-label={`Repeat ${data.repeat}`}
              style={{ color: data.repeat !== 'off' ? 'var(--song-accent)' : 'var(--text-secondary)' }}
            >
              {data.repeat === 'one' ? <Repeat1 size={20} /> : <Repeat size={20} />}
            </button>
          </div>

          {/* Subtle Audio Visualizer (auto-pauses on hidden tab!) */}
          <VisualizerBar
            isPlaying={playback.isPlaying}
            accentHex={activeAccentHex}
            enabled={data.playbackSettings.showVisualizer && data.featureFlags.enableVisualizer}
          />

          {/* Lyrics Toggle Card */}
          {data.featureFlags.enableLyricsPanel && (
            <button
              id="fp-lyrics-toggle"
              className="fp-lyrics-pill"
              onClick={() => setShowLyrics((v) => !v)}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <Waves size={18} color="var(--song-accent)" />
                <span>{showLyrics ? 'Hide Lyrics' : t.lyrics}</span>
              </span>
              <ChevronRight size={18} color="var(--text-muted)" />
            </button>
          )}

          {/* Volume Slider + Queue Drawer Trigger */}
          <div className="fp-bottom-row">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: 140 }}>
              <Volume2 size={17} color="var(--text-muted)" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={data.volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                className="scrubber-range"
                aria-label="Volume"
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                className="icon-btn soft"
                onClick={() => setActionTrack(currentTrack)}
                aria-label="Audio source info"
                title={sourceLabel(currentTrack.sourceType)}
              >
                <Radio size={18} />
              </button>
              <button
                id="fp-open-queue"
                className="icon-btn soft"
                onClick={() => setQueueOpen(true)}
                aria-label="Open queue"
                title="Open queue"
              >
                <ListMusic size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
