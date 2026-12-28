import { getAudioBlob } from '../storage/db';
import type { SynthPreset, Track } from '../types';
import { SynthAudioEngine } from './synthEngine';

export interface PlaybackSnapshot {
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  usingSynthFallback: boolean;
}

export interface ControllerCallbacks {
  onSnapshot: (snap: PlaybackSnapshot) => void;
  onTrackEnded: () => void;
  onStreamError: (track: Track, reason: string, startedFallback: boolean) => void;
}

const DEFAULT_FALLBACK_PRESET: SynthPreset = {
  bpm: 78,
  rootMidi: 57,
  scale: 'pentatonic',
  chordProgression: [0, 3, 4, 2],
  style: 'ambient',
  warmth: 0.58,
  groove: 0.28,
};

/**
 * Single unified audio playback engine bridging:
 *  - HTML5 Audio for online CORS previews/streams & IndexedDB local MP3/audio files
 *  - SynthAudioEngine for instant offline built-in tracks & graceful fallbacks
 */
class AudioPlaybackController {
  private htmlAudio: HTMLAudioElement;
  private synth = new SynthAudioEngine();
  private activeMode: 'html' | 'synth' = 'synth';
  private activeTrack: Track | null = null;
  private activeObjectUrl: string | null = null;
  private callbacks: ControllerCallbacks | null = null;
  private progressTimer: number | null = null;
  private bufferTimeout: number | null = null;
  private isBuffering = false;
  private usingSynthFallback = false;
  private volume = 0.85;
  private fallbackToAmbient = true;

  constructor() {
    this.htmlAudio = new Audio();
    this.htmlAudio.preload = 'metadata';
    this.htmlAudio.crossOrigin = 'anonymous';
    this.htmlAudio.volume = this.volume;

    this.htmlAudio.addEventListener('playing', () => {
      this.clearBufferTimeout();
      this.isBuffering = false;
      this.emitSnapshot();
    });
    this.htmlAudio.addEventListener('waiting', () => {
      if (this.activeMode === 'html') {
        this.isBuffering = true;
        this.emitSnapshot();
      }
    });
    this.htmlAudio.addEventListener('canplay', () => {
      this.clearBufferTimeout();
      this.isBuffering = false;
      this.emitSnapshot();
    });
    this.htmlAudio.addEventListener('timeupdate', () => {
      if (this.activeMode === 'html') {
        this.emitSnapshot();
      }
    });
    this.htmlAudio.addEventListener('ended', () => {
      if (this.activeMode === 'html') {
        this.callbacks?.onTrackEnded();
      }
    });
    this.htmlAudio.addEventListener('error', () => {
      if (this.activeMode === 'html' && this.activeTrack) {
        this.handleHtmlFailure(this.activeTrack, 'This audio stream is unavailable, blocked, or DRM-protected in your browser.');
      }
    });

    this.synth.onEnded(() => {
      if (this.activeMode === 'synth') {
        this.callbacks?.onTrackEnded();
      }
    });
  }

  public init(callbacks: ControllerCallbacks): void {
    this.callbacks = callbacks;
    this.startProgressLoop();
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    this.htmlAudio.volume = this.volume;
    this.synth.setVolume(this.volume);
  }

  public setFallbackToAmbient(enabled: boolean): void {
    this.fallbackToAmbient = enabled;
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (this.activeMode === 'synth' && this.synth.isPlaying()) {
      return this.synth.getFrequencyData(target);
    }
    return false;
  }

  public isSynthActive(): boolean {
    return this.activeMode === 'synth';
  }

  public async loadAndPlay(track: Track, startOffset = 0, forceSynth = false): Promise<void> {
    this.stopCurrent();
    this.activeTrack = track;
    this.usingSynthFallback = false;
    this.isBuffering = false;
    this.updateMediaSession(track);

    if (forceSynth || track.sourceType === 'builtin-synth') {
      this.activeMode = 'synth';
      this.synth.setVolume(this.volume);
      this.synth.start(track.synthPreset ?? DEFAULT_FALLBACK_PRESET, startOffset, track.duration);
      this.emitSnapshot();
      return;
    }

    if (track.sourceType === 'metadata-only') {
      this.handleHtmlFailure(
        track,
        'Imported metadata only — no playable stream matched yet. Play built-in ambient preview or try another track.',
      );
      return;
    }

    if (track.sourceType === 'local-file' && track.localBlobKey) {
      this.isBuffering = true;
      this.emitSnapshot();
      const blob = await getAudioBlob(track.localBlobKey);
      if (!blob) {
        this.handleHtmlFailure(track, 'Local audio file was removed from device storage.');
        return;
      }
      const url = URL.createObjectURL(blob);
      this.activeObjectUrl = url;
      this.activeMode = 'html';
      this.htmlAudio.crossOrigin = null;
      this.htmlAudio.src = url;
      this.htmlAudio.currentTime = startOffset;
      await this.tryPlayHtml(track);
      return;
    }

    if (track.streamUrl) {
      this.isBuffering = true;
      this.activeMode = 'html';
      this.emitSnapshot();
      // Remove crossOrigin on external stream URLs to maximize playback compatibility
      this.htmlAudio.removeAttribute('crossorigin');
      this.htmlAudio.src = track.streamUrl;
      this.htmlAudio.currentTime = startOffset;
      this.startBufferTimeout(track);
      await this.tryPlayHtml(track);
      return;
    }

    this.handleHtmlFailure(track, 'No playable audio source is available for this track.');
  }

  public async resume(): Promise<void> {
    if (!this.activeTrack) return;
    if (this.activeMode === 'synth') {
      this.synth.start(
        this.activeTrack.synthPreset ?? DEFAULT_FALLBACK_PRESET,
        this.synth.getCurrentTime(),
        this.activeTrack.duration,
      );
      this.emitSnapshot();
      return;
    }
    try {
      await this.htmlAudio.play();
      this.emitSnapshot();
    } catch {
      this.handleHtmlFailure(this.activeTrack, 'Playback blocked by browser autoplay or stream error.');
    }
  }

  public pause(): void {
    this.clearBufferTimeout();
    this.isBuffering = false;
    if (this.activeMode === 'synth') {
      this.synth.pause();
    } else {
      this.htmlAudio.pause();
    }
    this.emitSnapshot();
  }

  public seek(seconds: number): void {
    if (!this.activeTrack) return;
    if (this.activeMode === 'synth') {
      this.synth.seek(seconds);
    } else if (!Number.isNaN(this.htmlAudio.duration) && Number.isFinite(this.htmlAudio.duration)) {
      this.htmlAudio.currentTime = Math.max(0, Math.min(seconds, this.htmlAudio.duration));
    }
    this.emitSnapshot();
  }

  public getCurrentTime(): number {
    if (this.activeMode === 'synth') return this.synth.getCurrentTime();
    return Number.isFinite(this.htmlAudio.currentTime) ? this.htmlAudio.currentTime : 0;
  }

  public getDuration(): number {
    if (this.activeMode === 'synth') return this.activeTrack?.duration ?? 0;
    const d = this.htmlAudio.duration;
    if (Number.isFinite(d) && d > 0) return d;
    return this.activeTrack?.duration ?? 0;
  }

  public isPlaying(): boolean {
    if (this.activeMode === 'synth') return this.synth.isPlaying();
    return !this.htmlAudio.paused && !this.htmlAudio.ended;
  }

  private async tryPlayHtml(track: Track): Promise<void> {
    try {
      await this.htmlAudio.play();
      this.clearBufferTimeout();
      this.isBuffering = false;
      this.emitSnapshot();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('abort')) return;
      this.handleHtmlFailure(track, 'Stream could not start (CORS, network, or DRM restriction).');
    }
  }

  private handleHtmlFailure(track: Track, reason: string): void {
    this.clearBufferTimeout();
    this.isBuffering = false;
    this.htmlAudio.pause();

    if (this.fallbackToAmbient) {
      this.activeMode = 'synth';
      this.usingSynthFallback = true;
      this.synth.setVolume(this.volume * 0.72);
      this.synth.start(track.synthPreset ?? DEFAULT_FALLBACK_PRESET, 0, Math.max(60, track.duration || 120));
      this.callbacks?.onStreamError(track, reason, true);
    } else {
      this.callbacks?.onStreamError(track, reason, false);
    }
    this.emitSnapshot();
  }

  private startBufferTimeout(track: Track): void {
    this.clearBufferTimeout();
    this.bufferTimeout = window.setTimeout(() => {
      if (this.activeMode === 'html' && this.isBuffering && this.activeTrack?.id === track.id) {
        this.handleHtmlFailure(track, 'External stream timed out after 8 seconds.');
      }
    }, 8000);
  }

  private clearBufferTimeout(): void {
    if (this.bufferTimeout !== null) {
      window.clearTimeout(this.bufferTimeout);
      this.bufferTimeout = null;
    }
  }

  private stopCurrent(): void {
    this.clearBufferTimeout();
    this.synth.stop();
    this.htmlAudio.pause();
    this.htmlAudio.removeAttribute('src');
    if (this.activeObjectUrl) {
      URL.revokeObjectURL(this.activeObjectUrl);
      this.activeObjectUrl = null;
    }
  }

  private startProgressLoop(): void {
    if (this.progressTimer !== null) return;
    this.progressTimer = window.setInterval(() => {
      if (this.activeMode === 'synth' && this.synth.isPlaying()) {
        this.emitSnapshot();
      }
    }, 250);
  }

  private emitSnapshot(): void {
    this.callbacks?.onSnapshot({
      isPlaying: this.isPlaying(),
      isBuffering: this.isBuffering,
      currentTime: this.getCurrentTime(),
      duration: this.getDuration(),
      usingSynthFallback: this.usingSynthFallback,
    });
  }

  private updateMediaSession(track: Track): void {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: track.album || 'SONARA',
        artwork: [{ src: track.artwork, sizes: '512x512', type: 'image/webp' }],
      });
    } catch {
      // ignore unsupported MediaMetadata format
    }
  }
}

export const audioController = new AudioPlaybackController();
