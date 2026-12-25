export type WaveformVideoFormat = 'shorts' | 'landscape';

export interface WaveformVideoTrackInput {
  id: string;
  performerName: string;
  title: string;
  author: string;
  farsiCategory: string;
  scoreOverall?: number;
  coachFeedback: string;
  durationSeconds: number;
  audioUrl: string;
}

export interface GeneratedWaveformVideo {
  blob: Blob;
  url: string;
  fileName: string;
  mimeType: string;
  ext: 'mp4' | 'webm';
  format: WaveformVideoFormat;
  durationSeconds: number;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);

  if (lines.length === maxLines && words.length > 0) {
    const joined = lines.join(' ');
    if (joined.length < clean.length) {
      lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, -1)}…`;
    }
  }
  return lines.slice(0, maxLines);
}

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function loadCoverImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function pickSupportedVideoMime(): { mimeType: string; ext: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return { mimeType: 'video/webm', ext: 'webm' };
  }
  const candidates: Array<{ mime: string; ext: 'mp4' | 'webm' }> = [
    { mime: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mime)) {
      return { mimeType: c.mime, ext: c.ext };
    }
  }
  return { mimeType: 'video/webm', ext: 'webm' };
}

export async function generateWaveformVideo(options: {
  track: WaveformVideoTrackInput;
  format: WaveformVideoFormat;
  adminToken?: string | null;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}): Promise<GeneratedWaveformVideo> {
  const { track, format, adminToken, onProgress, signal } = options;

  if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') {
    throw new Error('مرورگر شما از تولید خودکار ویدیو پشتیبانی نمی‌کند.');
  }

  if (document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly
    }
  }

  if (signal?.aborted) {
    throw new DOMException('تولید ویدیو لغو شد.', 'AbortError');
  }

  onProgress?.(2);

  // 1. Fetch & decode audio
  const audioResponse = await fetch(track.audioUrl, {
    headers: adminToken ? { Authorization: `Bearer ${adminToken}` } : undefined,
    signal,
  });
  if (!audioResponse.ok) {
    throw new Error('دریافت فایل صوتی برای ساخت ویدیو ناموفق بود.');
  }
  const rawBuffer = await audioResponse.arrayBuffer();

  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    throw new Error('موتور صوتی مرورگر (Web Audio) در دسترس نیست.');
  }

  const audioCtx = new AudioCtx();
  let decodedBuffer: AudioBuffer;
  try {
    decodedBuffer = await audioCtx.decodeAudioData(rawBuffer.slice(0));
  } catch (err) {
    audioCtx.close().catch(() => {});
    throw new Error(
      err instanceof Error
        ? `رمزگشایی فایل صوتی برای ساخت ویدیو ناموفق بود: ${err.message}`
        : 'فایل صوتی قابل رمزگشایی نیست.'
    );
  }

  if (audioCtx.state === 'suspended') {
    await audioCtx.resume().catch(() => {});
  }

  const totalDuration = Math.max(1, decodedBuffer.duration || track.durationSeconds || 5);
  const coverImage = await loadCoverImage('/podcast-cover.jpg');

  if (signal?.aborted) {
    audioCtx.close().catch(() => {});
    throw new DOMException('تولید ویدیو لغو شد.', 'AbortError');
  }

  // 2. Prepare offscreen high-DPI canvas (Shorts 9:16 = 720x1280, Landscape 16:9 = 1280x720)
  const isShorts = format === 'shorts';
  const width = isShorts ? 720 : 1280;
  const height = isShorts ? 1280 : 720;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    audioCtx.close().catch(() => {});
    throw new Error('امکان ایجاد بوم رندر ویدیو وجود ندارد.');
  }

  // 3. Setup Audio graph: source -> analyser -> MediaStreamAudioDestinationNode
  const source = audioCtx.createBufferSource();
  source.buffer = decodedBuffer;

  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 256;
  analyser.smoothingTimeConstant = 0.78;

  const mediaDest = audioCtx.createMediaStreamDestination();
  source.connect(analyser);
  analyser.connect(mediaDest);

  const canvasStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...mediaDest.stream.getAudioTracks(),
  ]);

  const { mimeType, ext } = pickSupportedVideoMime();
  const recordedChunks: Blob[] = [];
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 4_500_000,
    audioBitsPerSecond: 128_000,
  });

  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) {
      recordedChunks.push(ev.data);
    }
  };

  const freqData = new Uint8Array(analyser.frequencyBinCount);
  const timeData = new Uint8Array(analyser.fftSize);
  const smoothedBars = new Float32Array(56);

  const renderFrame = (elapsedSec: number) => {
    analyser.getByteFrequencyData(freqData);
    analyser.getByteTimeDomainData(timeData);

    // Compute bass/overall amplitude for subtle reactive glow
    let energySum = 0;
    for (let i = 0; i < 24; i++) {
      energySum += freqData[i];
    }
    const avgEnergy = energySum / (24 * 255); // 0..1

    // Smooth spectrum bars
    const barCount = smoothedBars.length;
    for (let i = 0; i < barCount; i++) {
      const binIndex = Math.min(freqData.length - 1, Math.floor((i / barCount) * (freqData.length * 0.72)));
      const target = freqData[binIndex] / 255;
      smoothedBars[i] = smoothedBars[i] * 0.65 + target * 0.35;
    }

    // Background obsidian gradient
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#0B0910');
    bgGrad.addColorStop(0.5, '#171124');
    bgGrad.addColorStop(1, '#0D0B12');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Reactive violet & amber ambient radials
    const pulseRadius = (isShorts ? 340 : 380) + avgEnergy * 110;
    const glowX = isShorts ? width / 2 : width * 0.76;
    const glowY = isShorts ? 400 : height * 0.44;
    const violetGlow = ctx.createRadialGradient(glowX, glowY, 20, glowX, glowY, pulseRadius);
    violetGlow.addColorStop(0, `rgba(162, 56, 255, ${(0.24 + avgEnergy * 0.25).toFixed(3)})`);
    violetGlow.addColorStop(0.55, 'rgba(162, 56, 255, 0.08)');
    violetGlow.addColorStop(1, 'rgba(162, 56, 255, 0)');
    ctx.fillStyle = violetGlow;
    ctx.fillRect(0, 0, width, height);

    // Outer subtle border frame
    ctx.strokeStyle = 'rgba(200, 132, 255, 0.22)';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, 24, 24, width - 48, height - 48, 28);
    ctx.stroke();

    const progress = Math.min(1, Math.max(0, elapsedSec / totalDuration));

    if (isShorts) {
      // === SHORTS (720 x 1280 Vertical) ===
      ctx.direction = 'rtl';
      ctx.textAlign = 'center';

      ctx.fillStyle = '#C884FF';
      ctx.font = '700 22px Vazirmatn, sans-serif';
      ctx.fillText('رادیو منتخب نــوا · تنها نواست که می‌ماند', width / 2, 86);

      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.font = '600 17px monospace';
      ctx.direction = 'ltr';
      ctx.fillText('youtube.com/@studio_nava', width / 2, 118);

      // Centerpiece circular cover artwork with reactive ring
      const cx = width / 2;
      const cy = 350;
      const artRadius = 148 + avgEnergy * 8;

      ctx.beginPath();
      ctx.arc(cx, cy, artRadius + 16, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(200, 132, 255, ${(0.22 + avgEnergy * 0.45).toFixed(3)})`;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, artRadius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      if (coverImage) {
        ctx.drawImage(coverImage, cx - artRadius, cy - artRadius, artRadius * 2, artRadius * 2);
      } else {
        ctx.fillStyle = '#1D142B';
        ctx.fillRect(cx - artRadius, cy - artRadius, artRadius * 2, artRadius * 2);
      }
      ctx.restore();

      ctx.beginPath();
      ctx.arc(cx, cy, artRadius, 0, Math.PI * 2);
      ctx.strokeStyle = '#A238FF';
      ctx.lineWidth = 5;
      ctx.stroke();

      // Score pill badge floating cleanly at bottom edge of cover circle
      drawRoundedRect(ctx, cx - 105, cy + artRadius - 22, 210, 44, 22);
      ctx.fillStyle = '#14111A';
      ctx.fill();
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#34D399';
      ctx.font = '800 20px Vazirmatn, sans-serif';
      if (track.scoreOverall) ctx.fillText(`امتیاز هوش مصنوعی: ${track.scoreOverall}٪`, cx, cy + artRadius + 7);

      // Performer & Piece typography
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 34px Vazirmatn, sans-serif';
      const nameLines = wrapTextLines(ctx, track.performerName, width - 100, 1);
      ctx.fillText(nameLines[0] || track.performerName, cx, 595);

      ctx.fillStyle = '#C884FF';
      ctx.font = '700 25px Vazirmatn, sans-serif';
      const titleLines = wrapTextLines(ctx, track.title, width - 100, 2);
      titleLines.forEach((line, i) => {
        ctx.fillText(line, cx, 648 + i * 38);
      });

      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 20px Vazirmatn, sans-serif';
      ctx.fillText(`${track.farsiCategory} · ${track.author}`, cx, titleLines.length > 1 ? 732 : 700);

      // Live Reactive Symmetric Spectrum Bars
      const waveY = 855;
      const waveAreaW = width - 112;
      const step = waveAreaW / barCount;
      const barW = Math.max(4, step * 0.62);
      const startX = (width - waveAreaW) / 2;

      for (let i = 0; i < barCount; i++) {
        const amp = Math.max(0.08, smoothedBars[i]);
        const barH = 14 + amp * 138;
        const x = startX + i * step;
        const y = waveY - barH / 2;

        const barGrad = ctx.createLinearGradient(x, y, x, y + barH);
        barGrad.addColorStop(0, '#E9D5FF');
        barGrad.addColorStop(0.5, '#A238FF');
        barGrad.addColorStop(1, '#38BDF8');

        ctx.fillStyle = barGrad;
        drawRoundedRect(ctx, x, y, barW, barH, barW / 2);
        ctx.fill();
      }

      // Live Oscilloscope Ribbon across center
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < timeData.length; i++) {
        const x = startX + (i / (timeData.length - 1)) * waveAreaW;
        const v = (timeData[i] - 128) / 128;
        const y = waveY + v * 58;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Coach feedback quote card
      drawRoundedRect(ctx, 56, 975, width - 112, 132, 20);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '500 18px Vazirmatn, sans-serif';
      const feedbackLines = wrapTextLines(ctx, track.coachFeedback, width - 160, 2);
      feedbackLines.forEach((line, idx) => {
        ctx.fillText(line, cx, 1028 + idx * 34);
      });

      // Bottom Progress + Clock
      const progX = 64;
      const progW = width - 128;
      const progY = 1165;
      drawRoundedRect(ctx, progX, progY, progW, 8, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      drawRoundedRect(ctx, progX, progY, Math.max(8, progW * progress), 8, 4);
      ctx.fillStyle = '#A238FF';
      ctx.fill();

      ctx.direction = 'ltr';
      ctx.font = '700 17px monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText(formatClock(elapsedSec), progX, progY + 34);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#94A3B8';
      ctx.fillText(formatClock(totalDuration), progX + progW, progY + 34);

      ctx.textAlign = 'center';
      ctx.fillStyle = '#C884FF';
      ctx.font = '600 16px Vazirmatn, sans-serif';
      ctx.direction = 'rtl';
      ctx.fillText('صدای خودت را رایگان بسنج · استودیوی هوشمند نوا', cx, 1226);
    } else {
      // === LANDSCAPE (1280 x 720 Wide 16:9 for YouTube Video) ===
      // Right Column: Circular Cover Artwork + Score Seal + Brand Tag
      const artCx = width * 0.78;
      const artCy = height * 0.44;
      const artRadius = 152 + avgEnergy * 9;

      ctx.beginPath();
      ctx.arc(artCx, artCy, artRadius + 16, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(200, 132, 255, ${(0.22 + avgEnergy * 0.45).toFixed(3)})`;
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.save();
      ctx.beginPath();
      ctx.arc(artCx, artCy, artRadius, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
      if (coverImage) {
        ctx.drawImage(coverImage, artCx - artRadius, artCy - artRadius, artRadius * 2, artRadius * 2);
      } else {
        ctx.fillStyle = '#1D142B';
        ctx.fillRect(artCx - artRadius, artCy - artRadius, artRadius * 2, artRadius * 2);
      }
      ctx.restore();

      ctx.beginPath();
      ctx.arc(artCx, artCy, artRadius, 0, Math.PI * 2);
      ctx.strokeStyle = '#A238FF';
      ctx.lineWidth = 5;
      ctx.stroke();

      drawRoundedRect(ctx, artCx - 115, artCy + artRadius - 20, 230, 44, 22);
      ctx.fillStyle = '#14111A';
      ctx.fill();
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.direction = 'rtl';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#34D399';
      ctx.font = '800 20px Vazirmatn, sans-serif';
      if (track.scoreOverall) ctx.fillText(`امتیاز هوش مصنوعی: ${track.scoreOverall}٪`, artCx, artCy + artRadius + 9);

      ctx.fillStyle = '#C884FF';
      ctx.font = '700 20px Vazirmatn, sans-serif';
      ctx.fillText('رادیو نوا · تنها نواست که می‌ماند', artCx, 545);

      // Left Column: Editorial Info + Animated Waveform Spectrum
      const leftPad = 64;
      const rightColEdge = width * 0.56;
      const textRightX = rightColEdge;
      const textWidth = rightColEdge - leftPad;

      ctx.direction = 'rtl';
      ctx.textAlign = 'right';
      ctx.fillStyle = '#C884FF';
      ctx.font = '700 20px Vazirmatn, sans-serif';
      ctx.fillText(`${track.farsiCategory} · ${track.author}`, textRightX, 102);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 42px Vazirmatn, sans-serif';
      const nameLines = wrapTextLines(ctx, track.performerName, textWidth, 1);
      ctx.fillText(nameLines[0] || track.performerName, textRightX, 162);

      ctx.fillStyle = '#E2E8F0';
      ctx.font = '700 28px Vazirmatn, sans-serif';
      const titleLines = wrapTextLines(ctx, track.title, textWidth, 2);
      titleLines.forEach((line, idx) => {
        ctx.fillText(line, textRightX, 218 + idx * 40);
      });

      // Coach Review Box
      drawRoundedRect(ctx, leftPad, 290, textWidth, 108, 18);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#CBD5E1';
      ctx.font = '500 18px Vazirmatn, sans-serif';
      const fbLines = wrapTextLines(ctx, track.coachFeedback, textWidth - 40, 2);
      fbLines.forEach((line, idx) => {
        ctx.fillText(line, textRightX - 20, 332 + idx * 32);
      });

      // Animated Waveform Spectrum on Left Bottom
      const waveY = 515;
      const step = textWidth / barCount;
      const barW = Math.max(4, step * 0.62);

      for (let i = 0; i < barCount; i++) {
        const amp = Math.max(0.08, smoothedBars[i]);
        const barH = 14 + amp * 136;
        const x = leftPad + i * step;
        const y = waveY - barH / 2;

        const barGrad = ctx.createLinearGradient(x, y, x, y + barH);
        barGrad.addColorStop(0, '#E9D5FF');
        barGrad.addColorStop(0.5, '#A238FF');
        barGrad.addColorStop(1, '#38BDF8');

        ctx.fillStyle = barGrad;
        drawRoundedRect(ctx, x, y, barW, barH, barW / 2);
        ctx.fill();
      }

      ctx.beginPath();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < timeData.length; i++) {
        const x = leftPad + (i / (timeData.length - 1)) * textWidth;
        const v = (timeData[i] - 128) / 128;
        const y = waveY + v * 52;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Bottom Progress Track
      const progX = 64;
      const progW = width - 128;
      const progY = 636;
      drawRoundedRect(ctx, progX, progY, progW, 8, 4);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fill();
      drawRoundedRect(ctx, progX, progY, Math.max(8, progW * progress), 8, 4);
      ctx.fillStyle = '#A238FF';
      ctx.fill();

      ctx.direction = 'ltr';
      ctx.font = '700 16px monospace';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#CBD5E1';
      ctx.fillText(
        `${formatClock(elapsedSec)} / ${formatClock(totalDuration)}`,
        progX,
        progY + 30
      );
      ctx.textAlign = 'right';
      ctx.fillStyle = '#C884FF';
      ctx.fillText('youtube.com/@studio_nava · t.me/studonava', progX + progW, progY + 30);
    }
  };

  return new Promise<GeneratedWaveformVideo>((resolve, reject) => {
    let rafId = 0;
    let settled = false;
    const startAudioTime = audioCtx.currentTime;

    const cleanup = () => {
      if (rafId) cancelAnimationFrame(rafId);
      canvasStream.getTracks().forEach((t) => t.stop());
      mediaDest.stream.getTracks().forEach((t) => t.stop());
      try {
        source.stop();
      } catch {
        // Already stopped
      }
      source.disconnect();
      analyser.disconnect();
      audioCtx.close().catch(() => {});
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore
        }
      }
      cleanup();
      reject(new DOMException('تولید ویدیو توسط کاربر لغو شد.', 'AbortError'));
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    recorder.onerror = () => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener('abort', onAbort);
      cleanup();
      reject(new Error('خطا در ضبط فریم‌های ویدیو توسط مرورگر.'));
    };

    recorder.onstop = () => {
      signal?.removeEventListener('abort', onAbort);
      if (settled) return;
      settled = true;
      cleanup();
      const videoBlob = new Blob(recordedChunks, { type: mimeType });
      const url = URL.createObjectURL(videoBlob);
      const slug =
        track.performerName.replace(/[^\w\u0600-\u06FF-]+/g, '-').slice(0, 24) || 'nava';
      const suffix = format === 'shorts' ? 'shorts-9x16' : 'youtube-16x9';
      onProgress?.(100);
      resolve({
        blob: videoBlob,
        url,
        fileName: `nava-${slug}-${suffix}.${ext}`,
        mimeType,
        ext,
        format,
        durationSeconds: Math.round(totalDuration),
      });
    };

    const tick = () => {
      if (settled) return;
      const elapsed = Math.max(0, audioCtx.currentTime - startAudioTime);
      renderFrame(elapsed);
      onProgress?.(Math.min(99, Math.max(3, Math.round((elapsed / totalDuration) * 100))));
      rafId = requestAnimationFrame(tick);
    };

    source.onended = () => {
      if (settled) return;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore
        }
      }
    };

    renderFrame(0);
    recorder.start(250);
    source.start(0);
    tick();
  });
}
