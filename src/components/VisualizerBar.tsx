import React, { useEffect, useRef } from 'react';
import { audioController } from '../audio/audioController';

interface VisualizerBarProps {
  isPlaying: boolean;
  accentHex: string;
  enabled: boolean;
}

/**
 * Lightweight 60fps canvas frequency visualizer.
 * Automatically pauses its animation loop when playback stops OR when the tab is hidden (`document.hidden`).
 */
export const VisualizerBar: React.FC<VisualizerBarProps> = ({ isPlaying, accentHex, enabled }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const bars = 28;
    const freqBuffer = new Uint8Array(new ArrayBuffer(32));
    const smooth = new Float32Array(bars);
    let rafId: number | null = null;
    let phase = 0;

    const drawStatic = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const gap = 3;
      const bw = Math.max(2, (w - gap * (bars - 1)) / bars);
      ctx.fillStyle = `${accentHex}55`;
      for (let i = 0; i < bars; i += 1) {
        const bh = 4 + Math.sin(i * 0.4) * 2;
        const x = i * (bw + gap);
        const y = (h - bh) / 2;
        ctx.beginPath();
        ctx.roundRect(x, y, bw, bh, 3);
        ctx.fill();
      }
    };

    const tick = () => {
      if (document.hidden || !isPlaying) {
        rafId = null;
        return;
      }
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const hasLive = audioController.getFrequencyData(freqBuffer);
      phase += 0.08;
      const gap = 3;
      const bw = Math.max(2, (w - gap * (bars - 1)) / bars);
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, '#9333ea');
      grad.addColorStop(0.5, accentHex);
      grad.addColorStop(1, '#d8b4fe');
      ctx.fillStyle = grad;

      for (let i = 0; i < bars; i += 1) {
        const target = hasLive
          ? Math.max(0.14, (freqBuffer[i % freqBuffer.length] ?? 0) / 255)
          : 0.18 + Math.abs(Math.sin(phase + i * 0.35)) * 0.55 * Math.sin((i / bars) * Math.PI);
        smooth[i] += (target - smooth[i]) * 0.25;
        const bh = Math.max(4, smooth[i] * (h - 4));
        const x = i * (bw + gap);
        const y = (h - bh) / 2;
        ctx.beginPath();
        ctx.roundRect(x, y, bw, bh, 3);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const handleVisChange = () => {
      if (document.hidden) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
      } else if (isPlaying && rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    if (isPlaying && !document.hidden) {
      rafId = window.requestAnimationFrame(tick);
    } else {
      drawStatic();
    }

    document.addEventListener('visibilitychange', handleVisChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisChange);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [accentHex, enabled, isPlaying]);

  if (!enabled) return null;

  return (
    <div className="visualizer-wrap" aria-hidden="true">
      <canvas ref={canvasRef} width={360} height={36} style={{ width: '100%', height: '100%' }} />
    </div>
  );
};
