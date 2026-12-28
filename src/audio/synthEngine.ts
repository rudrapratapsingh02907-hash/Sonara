import type { SynthPreset } from '../types';

const SCALE_INTERVALS: Record<SynthPreset['scale'], number[]> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  pentatonic: [0, 2, 4, 7, 9, 12, 14],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
};

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Lightweight, zero-download Web Audio API musical synthesizer.
 * Generates warm chord progressions, sub bass, atmospheric pads, soft melodies,
 * and genre-tuned percussion grooves — works 100% offline with zero network errors.
 */
export class SynthAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private preset: SynthPreset | null = null;
  private timerId: number | null = null;
  private playing = false;
  private duration = 210;
  private elapsedAtAnchor = 0;
  private ctxTimeAtAnchor = 0;
  private stepIndex = 0;
  private volume = 0.85;
  private endedCallback: (() => void) | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 0.6;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.78;
      this.masterGain.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.createNoiseBuffer();
    }
    return this.ctx;
  }

  private createNoiseBuffer(): void {
    if (!this.ctx) return;
    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 0.4;
    const buffer = this.ctx.createBuffer(1, len, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  public onEnded(cb: () => void): void {
    this.endedCallback = cb;
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.volume * 0.6, this.ctx.currentTime, 0.04);
    }
  }

  public getCurrentTime(): number {
    if (!this.playing || !this.ctx) return this.elapsedAtAnchor;
    const delta = Math.max(0, this.ctx.currentTime - this.ctxTimeAtAnchor);
    return Math.min(this.duration, this.elapsedAtAnchor + delta);
  }

  public getFrequencyData(target: Uint8Array<ArrayBuffer>): boolean {
    if (!this.analyser || !this.playing) return false;
    this.analyser.getByteFrequencyData(target);
    return true;
  }

  public isPlaying(): boolean {
    return this.playing;
  }

  public start(preset: SynthPreset, startSeconds: number, duration: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    this.stopTimer();
    this.preset = preset;
    this.duration = Math.max(10, duration);
    this.elapsedAtAnchor = Math.max(0, Math.min(startSeconds, this.duration - 0.5));
    this.ctxTimeAtAnchor = ctx.currentTime;
    const beatDur = 60 / Math.max(55, Math.min(145, preset.bpm));
    const eighthDur = beatDur / 2;
    this.stepIndex = Math.floor(this.elapsedAtAnchor / eighthDur);
    this.playing = true;

    // Trigger immediate warm chord so playback feels instantaneous
    this.triggerStep(this.stepIndex, ctx.currentTime + 0.02, eighthDur, preset);
    this.stepIndex += 1;

    this.timerId = window.setInterval(() => {
      if (!this.playing || !this.ctx || !this.preset) return;
      const nowTime = this.getCurrentTime();
      if (nowTime >= this.duration) {
        this.pause();
        this.elapsedAtAnchor = this.duration;
        this.endedCallback?.();
        return;
      }
      this.triggerStep(this.stepIndex, this.ctx.currentTime + 0.03, eighthDur, this.preset);
      this.stepIndex += 1;
    }, Math.round(eighthDur * 1000));
  }

  public pause(): void {
    if (this.playing && this.ctx) {
      this.elapsedAtAnchor = this.getCurrentTime();
    }
    this.playing = false;
    this.stopTimer();
  }

  public seek(seconds: number): void {
    const clamped = Math.max(0, Math.min(seconds, this.duration));
    this.elapsedAtAnchor = clamped;
    if (this.ctx) {
      this.ctxTimeAtAnchor = this.ctx.currentTime;
    }
    if (this.preset) {
      const eighthDur = 60 / Math.max(55, Math.min(145, this.preset.bpm)) / 2;
      this.stepIndex = Math.floor(clamped / eighthDur);
    }
  }

  public stop(): void {
    this.pause();
    this.elapsedAtAnchor = 0;
    this.stepIndex = 0;
  }

  private stopTimer(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private triggerStep(step: number, when: number, stepDur: number, preset: SynthPreset): void {
    if (!this.ctx || !this.masterGain) return;
    const scale = SCALE_INTERVALS[preset.scale];
    const barStep = step % 8; // 8 eighth notes per bar
    const chordIdx = Math.floor(step / 8) % preset.chordProgression.length;
    const degree = preset.chordProgression[chordIdx];

    const degreeMidi = (d: number, octaveShift = 0): number => {
      const wrapped = ((d % scale.length) + scale.length) % scale.length;
      const oct = Math.floor(d / scale.length) + octaveShift;
      return preset.rootMidi + scale[wrapped] + oct * 12;
    };

    const cutoffBase = 480 + preset.warmth * 2400;

    // 1. Lush chord pad at start of each bar
    if (barStep === 0) {
      const chordNotes = [
        degreeMidi(degree, 0),
        degreeMidi(degree + 2, 0),
        degreeMidi(degree + 4, 0),
        degreeMidi(degree + 6, 0),
      ];
      const padLen = stepDur * 8.1;
      this.playWarmChord(chordNotes, when, padLen, cutoffBase, preset.style === 'edm' ? 0.14 : 0.11);
      // Deep sub-bass fundamental
      this.playBass(degreeMidi(degree, -1), when, stepDur * 7.2, preset.style === 'edm' ? 0.24 : 0.19);
    }

    // 2. Electric piano / pluck pulse for movement
    if (preset.style === 'edm') {
      if (barStep % 2 === 0 || barStep === 7) {
        this.playPluck(degreeMidi(degree + (barStep % 4), 1), when, stepDur * 0.9, cutoffBase * 1.4, 0.11);
      }
      if (barStep % 4 === 2) {
        this.playBass(degreeMidi(degree, -1), when, stepDur * 1.8, 0.2);
      }
    } else if (preset.style === 'acoustic' || preset.style === 'bollywood') {
      const pattern = [0, 2, 4, 2, 1, 3, 4, 2];
      if (barStep !== 3 && barStep !== 6) {
        this.playPluck(
          degreeMidi(degree + pattern[barStep], 1),
          when,
          stepDur * 1.9,
          cutoffBase * 1.25,
          0.095,
        );
      }
    } else if (preset.style === 'lofi' || preset.style === 'hiphop') {
      if (barStep === 2 || barStep === 5) {
        const note = degreeMidi(degree + (step % 3 === 0 ? 4 : 2), 1);
        this.playPluck(note, when, stepDur * 2.1, cutoffBase * 0.9, 0.08);
      }
    } else {
      // ambient / focus / podcast subtle chime
      if (barStep === 4 && Math.floor(step / 8) % 2 === 0) {
        this.playPluck(degreeMidi(degree + 4, 1), when, stepDur * 3.5, cutoffBase * 0.85, 0.055);
      }
    }

    // 3. Soft percussion groove
    if (preset.groove > 0.25) {
      if (preset.style === 'edm') {
        if (barStep % 2 === 0) this.playKick(when, 0.28 * preset.groove);
        if (barStep % 2 === 1) this.playHat(when, 0.055 * preset.groove);
        if (barStep === 2 || barStep === 6) this.playSnare(when, 0.1 * preset.groove);
      } else if (preset.style === 'hiphop') {
        if (barStep === 0 || barStep === 3 || barStep === 5) this.playKick(when, 0.24 * preset.groove);
        if (barStep === 2 || barStep === 6) this.playSnare(when, 0.11 * preset.groove);
        this.playHat(when, 0.032 * preset.groove);
      } else {
        // gentle lo-fi / bollywood / acoustic pulse
        if (barStep === 0 || barStep === 5) this.playKick(when, 0.14 * preset.groove);
        if (barStep === 4) this.playSnare(when, 0.05 * preset.groove);
        if (barStep % 2 === 1) this.playHat(when, 0.022 * preset.groove);
      }
    }
  }

  private playWarmChord(notes: number[], when: number, dur: number, cutoff: number, amp: number): void {
    if (!this.ctx || !this.masterGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff * 0.65, when);
    filter.frequency.exponentialRampToValueAtTime(cutoff, when + dur * 0.35);
    filter.frequency.exponentialRampToValueAtTime(cutoff * 0.55, when + dur);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(amp / notes.length, when + 0.18);
    env.gain.setValueAtTime(amp / notes.length * 0.78, when + dur * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    filter.connect(env);
    env.connect(this.masterGain);

    notes.forEach((midi, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      osc.type = i % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(midiToFreq(midi), when);
      osc.detune.setValueAtTime((i - 1.5) * 4.5, when);
      osc.connect(filter);
      osc.start(when);
      osc.stop(when + dur + 0.05);
    });
  }

  private playBass(midi: number, when: number, dur: number, amp: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(midiToFreq(midi), when);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(amp, when + 0.05);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(when);
    osc.stop(when + dur + 0.04);
  }

  private playPluck(midi: number, when: number, dur: number, cutoff: number, amp: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(midiToFreq(midi), when);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(6000, cutoff), when);
    filter.frequency.exponentialRampToValueAtTime(320, when + dur);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(amp, when + 0.018);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    osc.start(when);
    osc.stop(when + dur + 0.04);
  }

  private playKick(when: number, amp: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.frequency.setValueAtTime(128, when);
    osc.frequency.exponentialRampToValueAtTime(42, when + 0.14);
    env.gain.setValueAtTime(amp, when);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 0.19);
    osc.connect(env);
    env.connect(this.masterGain);
    osc.start(when);
    osc.stop(when + 0.21);
  }

  private playSnare(when: number, amp: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 0.8;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(amp, when);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 0.11);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(when);
    src.stop(when + 0.13);
  }

  private playHat(when: number, amp: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6200;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(amp, when);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 0.045);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.masterGain);
    src.start(when);
    src.stop(when + 0.06);
  }
}
