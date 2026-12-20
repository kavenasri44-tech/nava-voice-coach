import React, { useEffect, useRef, useState } from 'react';

export type WaveformMode = 'hybrid' | 'ribbon' | 'bars';

interface LiveWaveformCanvasProps {
  analyser: AnalyserNode | null;
  isRecording: boolean;
  mode: WaveformMode;
  onLevelChange?: (level: { rms: number; peak: number; clipping: boolean }) => void;
}

const BAR_COUNT = 52;
const HISTORY_LEN = 90;

function mapLogBins(
  freqData: Uint8Array,
  targetCount: number,
  sampleRate: number,
  fftSize: number
): Float32Array {
  const out = new Float32Array(targetCount);
  const nyquist = sampleRate / 2;
  // Focus on human vocal & musical fundamental/harmonic range (70Hz - 6500Hz)
  const minFreq = 70;
  const maxFreq = Math.min(6500, nyquist);
  const binCount = freqData.length;

  for (let i = 0; i < targetCount; i++) {
    const t0 = i / targetCount;
    const t1 = (i + 1) / targetCount;
    const f0 = minFreq * Math.pow(maxFreq / minFreq, t0);
    const f1 = minFreq * Math.pow(maxFreq / minFreq, t1);
    let b0 = Math.floor((f0 / nyquist) * binCount);
    let b1 = Math.ceil((f1 / nyquist) * binCount);
    if (b0 < 1) b0 = 1;
    if (b1 <= b0) b1 = b0 + 1;
    if (b1 > binCount) b1 = binCount;

    let sum = 0;
    let count = 0;
    for (let b = b0; b < b1; b++) {
      sum += freqData[b];
      count++;
    }
    const raw = count > 0 ? sum / (count * 255) : 0;
    // Slight vocal brightness lift for upper harmonics
    const tilt = 1 + t0 * 0.45;
    // Prevent tiny noise floor jitter
    const gated = raw < 0.03 ? 0 : (raw - 0.03) / 0.97;
    out[i] = Math.min(1, Math.pow(gated, 0.85) * tilt);
  }
  void fftSize;
  return out;
}

function drawSmoothCurve(
  ctx: CanvasRenderingContext2D,
  points: Array<{ x: number; y: number }>
) {
  if (points.length < 2) return;
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length - 1; i++) {
    const midX = (points[i].x + points[i + 1].x) * 0.5;
    const midY = (points[i].y + points[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);
}

export default function LiveWaveformCanvas({
  analyser,
  isRecording,
  mode,
  onLevelChange,
}: LiveWaveformCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef<WaveformMode>(mode);
  const onLevelChangeRef = useRef(onLevelChange);
  const [size, setSize] = useState({ width: 520, height: 136 });

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    onLevelChangeRef.current = onLevelChange;
  }, [onLevelChange]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setSize({ width: Math.round(rect.width), height: Math.round(rect.height) });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!isRecording || !analyser) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.round(size.width * dpr));
    canvas.height = Math.max(1, Math.round(size.height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const width = size.width;
    const height = size.height;
    const midY = height / 2;

    const freqData = new Uint8Array(analyser.frequencyBinCount);
    const timeData = new Uint8Array(analyser.fftSize);

    const smoothBars = new Float32Array(BAR_COUNT);
    const peakCaps = new Float32Array(BAR_COUNT);
    const capVel = new Float32Array(BAR_COUNT);
    const rmsHistory = new Float32Array(HISTORY_LEN);

    let smoothRms = 0;
    let phase = 0;
    let lastTs = performance.now();
    let lastLevelEmit = 0;
    let rafId = 0;

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      analyser.getByteFrequencyData(freqData);
      analyser.getByteTimeDomainData(timeData);

      // Compute real RMS & frame peak from time-domain signal
      let sumSq = 0;
      let framePeak = 0;
      for (let i = 0; i < timeData.length; i++) {
        const centered = (timeData[i] - 128) / 128;
        const abs = Math.abs(centered);
        sumSq += centered * centered;
        if (abs > framePeak) framePeak = abs;
      }
      const rawRms = Math.sqrt(sumSq / timeData.length);
      const attackRate = 1 - Math.exp(-dt * 24);
      const releaseRate = 1 - Math.exp(-dt * 7);
      smoothRms += (rawRms - smoothRms) * (rawRms > smoothRms ? attackRate : releaseRate);

      // Shift envelope history smoothly
      for (let i = 0; i < HISTORY_LEN - 1; i++) {
        rmsHistory[i] = rmsHistory[i + 1];
      }
      rmsHistory[HISTORY_LEN - 1] = Math.min(1, smoothRms * 2.2);

      // Emit throttled UI level feedback (~12fps) to avoid React re-render overhead
      if (now - lastLevelEmit > 85 && onLevelChangeRef.current) {
        lastLevelEmit = now;
        onLevelChangeRef.current({
          rms: Math.min(1, smoothRms * 2.4),
          peak: Math.min(255, Math.round(framePeak * 255)),
          clipping: framePeak >= 0.94,
        });
      }

      if (!prefersReducedMotion) {
        phase += dt * (2.6 + smoothRms * 9.5);
      }

      const mapped = mapLogBins(
        freqData,
        BAR_COUNT,
        analyser.context.sampleRate || 48000,
        analyser.fftSize
      );

      for (let i = 0; i < BAR_COUNT; i++) {
        const target = mapped[i];
        const k = target > smoothBars[i] ? attackRate : releaseRate;
        smoothBars[i] += (target - smoothBars[i]) * k;

        if (smoothBars[i] >= peakCaps[i]) {
          peakCaps[i] = smoothBars[i];
          capVel[i] = 0;
        } else {
          capVel[i] += dt * 0.95;
          peakCaps[i] = Math.max(smoothBars[i], peakCaps[i] - capVel[i] * dt * 1.4);
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Subtle center reference line
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.stroke();
      ctx.restore();

      // Soft reactive ambient core glow driven by real RMS energy
      const glowRadius = Math.max(width * 0.25, width * (0.28 + smoothRms * 0.45));
      const glowGrad = ctx.createRadialGradient(
        width / 2,
        midY,
        4,
        width / 2,
        midY,
        glowRadius
      );
      const isHot = framePeak >= 0.94;
      glowGrad.addColorStop(
        0,
        isHot
          ? `rgba(244, 63, 94, ${0.12 + smoothRms * 0.24})`
          : `rgba(162, 56, 255, ${0.08 + smoothRms * 0.28})`
      );
      glowGrad.addColorStop(0.55, `rgba(56, 189, 248, ${0.03 + smoothRms * 0.08})`);
      glowGrad.addColorStop(1, 'rgba(15, 13, 19, 0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(0, 0, width, height);

      const activeMode = modeRef.current;

      // 1) Symmetric center-mirrored spectrum bars with peak-hold caps
      if (activeMode === 'bars' || activeMode === 'hybrid') {
        const barAlpha = activeMode === 'hybrid' ? 0.55 : 0.95;
        const sidePad = 14;
        const usableW = Math.max(10, width - sidePad * 2);
        const step = usableW / BAR_COUNT;
        const barW = Math.max(2, step * 0.58);
        const halfMax = height * (activeMode === 'hybrid' ? 0.36 : 0.42);
        const centerIdx = (BAR_COUNT - 1) / 2;

        ctx.save();
        ctx.globalAlpha = barAlpha;

        for (let i = 0; i < BAR_COUNT; i++) {
          // Mirror from center outwards for a balanced vocal studio stage
          const distFromCenter = Math.abs(i - centerIdx) / centerIdx;
          const srcIdx = Math.min(BAR_COUNT - 1, Math.floor(distFromCenter * (BAR_COUNT - 1)));
          const amp = smoothBars[srcIdx];
          const cap = peakCaps[srcIdx];
          const hHalf = Math.max(2, amp * halfMax);
          const x = sidePad + i * step + (step - barW) * 0.5;

          const grad = ctx.createLinearGradient(0, midY - hHalf, 0, midY + hHalf);
          if (isHot && amp > 0.72) {
            grad.addColorStop(0, '#FB7185');
            grad.addColorStop(0.5, '#C884FF');
            grad.addColorStop(1, '#FB7185');
          } else {
            grad.addColorStop(0, '#38BDF8');
            grad.addColorStop(0.32, '#C884FF');
            grad.addColorStop(0.5, '#FFFFFF');
            grad.addColorStop(0.68, '#A238FF');
            grad.addColorStop(1, '#38BDF8');
          }

          ctx.fillStyle = grad;
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(x, midY - hHalf, barW, hHalf * 2, barW / 2);
          } else {
            ctx.rect(x, midY - hHalf, barW, hHalf * 2);
          }
          ctx.fill();

          // Floating peak-hold caps in 'bars' mode
          if (activeMode === 'bars' && cap > 0.06) {
            const capOffset = Math.max(hHalf + 3, cap * halfMax + 2);
            ctx.fillStyle = cap > 0.85 ? '#FB7185' : 'rgba(233, 213, 255, 0.9)';
            ctx.fillRect(x, midY - capOffset, barW, 2);
            ctx.fillRect(x, midY + capOffset - 2, barW, 2);
          }
        }
        ctx.restore();
      }

      // 2) Flowing dual-layer harmonic wave ribbon (real time-domain + RMS envelope)
      if (activeMode === 'ribbon' || activeMode === 'hybrid') {
        const samples = 64;
        const stepX = width / (samples - 1);
        const upperPts: Array<{ x: number; y: number }> = [];
        const lowerPts: Array<{ x: number; y: number }> = [];
        const corePts: Array<{ x: number; y: number }> = [];

        const stride = Math.max(1, Math.floor(timeData.length / samples));
        const maxAmp = height * (activeMode === 'ribbon' ? 0.42 : 0.36);

        for (let i = 0; i < samples; i++) {
          const u = i / (samples - 1);
          // Smooth Hann window tapers cleanly to edges
          const windowEnv = Math.sin(Math.PI * u);
          const rawSample = (timeData[Math.min(timeData.length - 1, i * stride)] - 128) / 128;
          const harmonic =
            Math.sin(u * Math.PI * 5 + phase) * 0.32 +
            Math.sin(u * Math.PI * 9 - phase * 0.7) * 0.16;
          const env = (Math.abs(rawSample) * 0.65 + smoothRms * 1.45) * windowEnv;

          const x = i * stepX;
          const upperY = midY - Math.max(1.5, (env * 1.2 + Math.abs(harmonic) * smoothRms * 0.4) * maxAmp);
          const lowerY = midY + Math.max(1.5, (env * 1.2 + Math.abs(harmonic) * smoothRms * 0.4) * maxAmp);
          const coreY = midY + (rawSample * 0.9 + harmonic * smoothRms * 0.55) * windowEnv * maxAmp;

          upperPts.push({ x, y: upperY });
          lowerPts.push({ x, y: lowerY });
          corePts.push({ x, y: coreY });
        }

        // Translucent ribbon body between upper & lower envelopes
        ctx.save();
        const bodyGrad = ctx.createLinearGradient(0, 0, width, 0);
        bodyGrad.addColorStop(0, 'rgba(56, 189, 248, 0.04)');
        bodyGrad.addColorStop(0.28, 'rgba(162, 56, 255, 0.28)');
        bodyGrad.addColorStop(0.5, isHot ? 'rgba(251, 113, 133, 0.38)' : 'rgba(200, 132, 255, 0.36)');
        bodyGrad.addColorStop(0.72, 'rgba(56, 189, 248, 0.28)');
        bodyGrad.addColorStop(1, 'rgba(162, 56, 255, 0.04)');

        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        drawSmoothCurve(ctx, upperPts);
        for (let i = lowerPts.length - 1; i >= 0; i--) {
          ctx.lineTo(lowerPts[i].x, lowerPts[i].y);
        }
        ctx.closePath();
        ctx.fill();

        // Crisp glowing upper/lower crest strokes
        const strokeGrad = ctx.createLinearGradient(0, 0, width, 0);
        strokeGrad.addColorStop(0, 'rgba(56, 189, 248, 0.2)');
        strokeGrad.addColorStop(0.3, '#C884FF');
        strokeGrad.addColorStop(0.5, '#FFFFFF');
        strokeGrad.addColorStop(0.7, '#38BDF8');
        strokeGrad.addColorStop(1, 'rgba(162, 56, 255, 0.2)');

        ctx.strokeStyle = strokeGrad;
        ctx.lineWidth = activeMode === 'ribbon' ? 2.2 : 1.75;
        ctx.shadowColor = isHot ? 'rgba(251, 113, 133, 0.6)' : 'rgba(162, 56, 255, 0.55)';
        ctx.shadowBlur = 10;

        ctx.beginPath();
        drawSmoothCurve(ctx, corePts);
        ctx.stroke();

        ctx.shadowBlur = 0;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.6;
        ctx.beginPath();
        drawSmoothCurve(ctx, upperPts);
        ctx.stroke();
        ctx.beginPath();
        drawSmoothCurve(ctx, lowerPts);
        ctx.stroke();
        ctx.restore();
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [isRecording, analyser, size.width, size.height]);

  return (
    <div ref={containerRef} className="w-full h-full relative">
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
}
