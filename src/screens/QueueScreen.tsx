import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  Download,
  GripVertical,
  Trash2,
  X,
} from 'lucide-react';
import { useSonara } from '../store/useSonaraStore';

export const QueueScreen: React.FC = () => {
  const {
    data,
    t,
    currentTrack,
    playback,
    getTrackById,
    setQueueOpen,
    playTrack,
    reorderQueue,
    removeFromQueue,
    clearQueue,
    saveQueueAsPlaylist,
  } = useSonara();

  const [dragIndex, setDragIndex] = useState<number | null>(null);

  const queueItems = useMemo(
    () =>
      data.queueTrackIds
        .map((id, idx) => ({ track: getTrackById(id), queueIndex: idx }))
        .filter((item): item is { track: NonNullable<typeof item.track>; queueIndex: number } =>
          Boolean(item.track),
        ),
    [data.queueTrackIds, getTrackById],
  );

  return (
    <div className="queue-overlay" role="dialog" aria-modal="true" aria-label="Playback Queue">
      <div className="queue-inner">
        <div className="queue-header">
          <button
            id="queue-close-btn"
            className="icon-btn soft"
            onClick={() => setQueueOpen(false)}
            aria-label="Close queue"
          >
            <ChevronDown size={22} />
          </button>
          <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem' }}>
            {t.queue} ({queueItems.length})
          </strong>
          <button
            className="icon-btn soft"
            onClick={clearQueue}
            aria-label={t.clearQueue}
            title={t.clearQueue}
          >
            <Trash2 size={18} />
          </button>
        </div>

        <div className="queue-scroll">
          {queueItems.length === 0 ? (
            <div className="error-card">
              <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                {t.emptyQueue}
              </span>
            </div>
          ) : (
            queueItems.map(({ track, queueIndex }, visualIdx) => {
              const isCurrent = currentTrack?.id === track.id;
              return (
                <div
                  key={`${track.id}-${queueIndex}`}
                  className={`queue-item ${isCurrent ? 'current' : ''} ${dragIndex === queueIndex ? 'dragging' : ''}`}
                  draggable
                  onDragStart={() => setDragIndex(queueIndex)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== queueIndex) {
                      reorderQueue(dragIndex, queueIndex);
                    }
                    setDragIndex(null);
                  }}
                  onDragEnd={() => setDragIndex(null)}
                >
                  <GripVertical size={16} color="var(--text-muted)" aria-hidden="true" style={{ flexShrink: 0 }} />
                  <button
                    style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left' }}
                    onClick={() => playTrack(track)}
                  >
                    <img
                      src={track.artwork}
                      alt={track.title}
                      style={{ width: 44, height: 44, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                    />
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="track-title" style={{ fontSize: '0.9rem' }}>{track.title}</div>
                      <div className="track-artist" style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {track.artist}
                      </div>
                    </div>
                  </button>

                  {isCurrent && (
                    <div className={`eq-mini ${playback.isPlaying ? 'playing' : ''}`} aria-hidden="true">
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <button
                      className="icon-btn"
                      style={{ width: 30, height: 30 }}
                      disabled={visualIdx === 0}
                      onClick={() => reorderQueue(queueIndex, queueItems[visualIdx - 1].queueIndex)}
                      aria-label={`Move ${track.title} up`}
                    >
                      <ArrowUp size={14} />
                    </button>
                    <button
                      className="icon-btn"
                      style={{ width: 30, height: 30 }}
                      disabled={visualIdx === queueItems.length - 1}
                      onClick={() => reorderQueue(queueIndex, queueItems[visualIdx + 1].queueIndex)}
                      aria-label={`Move ${track.title} down`}
                    >
                      <ArrowDown size={14} />
                    </button>
                    <button
                      className="icon-btn"
                      style={{ width: 30, height: 30 }}
                      onClick={() => removeFromQueue(queueIndex)}
                      aria-label={`Remove ${track.title} from queue`}
                    >
                      <X size={15} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="queue-save-bar">
          <button
            id="queue-save-btn"
            className="pill-btn primary"
            onClick={() => saveQueueAsPlaylist()}
          >
            <Download size={17} /> {t.saveQueue}
          </button>
        </div>
      </div>
    </div>
  );
};
