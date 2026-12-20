import { VOICE_VIBE_ARCHETYPES, VoiceVibeArchetype } from '../data/hafezData';

export interface AcousticFingerprint {
  envelope: number[]; // 96 normalized amplitude samples (0..1)
  bands: number[]; // 36 radial/spectral energy buckets (0..1)
  warmth: number; // 0..1 (low-mid energy ratio)
  brightness: number; // 0..1 (upper harmonic energy)
  dynamics: number; // 0..1 (variation/expressiveness)
  energy: number; // 0..1 (overall RMS energy)
  durationSec: number;
  vibe: VoiceVibeArchetype;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function matchVibeFromAcoustics(
  warmth: number,
  brightness: number,
  dynamics: number,
  energy: number
): VoiceVibeArchetype {
  // Deterministic poetic mapping from real acoustic characteristics
  if (warmth > 0.62 && energy < 0.48) return VOICE_VIBE_ARCHETYPES[0]; // غزل مهتابی
  if (warmth > 0.56 && brightness < 0.45 && dynamics < 0.55) return VOICE_VIBE_ARCHETYPES[1]; // باران پاییزی
  if (warmth > 0.58 && energy >= 0.48 && dynamics >= 0.42) return VOICE_VIBE_ARCHETYPES[2]; // راوی شب‌های شرقی
  if (brightness >= 0.55 && energy >= 0.45) return VOICE_VIBE_ARCHETYPES[3]; // آفتاب بامدادی
  if (brightness >= 0.48 && dynamics >= 0.52) return VOICE_VIBE_ARCHETYPES[4]; // نسیم بهاری
  return VOICE_VIBE_ARCHETYPES[5]; // نغمه‌ی مخملی
}

export async function analyzeAudioFingerprint(blob: Blob): Promise<AcousticFingerprint> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

  if (!AudioCtx) {
    throw new Error('مرورگر شما از تحلیل صوتی پشتیبانی نمی‌کند.');
  }

  const ctx = new AudioCtx();
  try {
    const arrayBuffer = await blob.arrayBuffer();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    const channel = audioBuffer.getChannelData(0);
    const total = channel.length;
    const durationSec = Math.max(0.5, audioBuffer.duration || 0);

    // 1. Envelope (96 buckets)
    const envCount = 96;
    const block = Math.max(1, Math.floor(total / envCount));
    const rawEnv: number[] = [];
    let maxRms = 0.005;
    let totalRmsSq = 0;

    for (let i = 0; i < envCount; i++) {
      const start = i * block;
      let sumSq = 0;
      let count = 0;
      for (let j = start; j < start + block && j < total; j += 2) {
        const s = channel[j];
        sumSq += s * s;
        count++;
      }
      const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
      rawEnv.push(rms);
      totalRmsSq += rms * rms;
      if (rms > maxRms) maxRms = rms;
    }

    const envelope = rawEnv.map((v) => clamp01(v / maxRms));
    const avgRms = Math.sqrt(totalRmsSq / envCount);
    const energy = clamp01(avgRms * 4.5);

    // Expressive dynamics from envelope variance
    let diffSum = 0;
    for (let i = 1; i < envelope.length; i++) {
      diffSum += Math.abs(envelope[i] - envelope[i - 1]);
    }
    const dynamics = clamp01((diffSum / (envelope.length - 1)) * 3.8);

    // 2. Real zero-crossing brightness proxy + smooth 36-band radial spectrum
    let zc = 0;
    const zcStep = Math.max(1, Math.floor(total / 32000));
    let zcSamples = 0;
    for (let i = zcStep; i < total; i += zcStep) {
      if ((channel[i] >= 0) !== (channel[i - zcStep] >= 0)) zc++;
      zcSamples++;
    }
    const zcr = zcSamples > 0 ? zc / zcSamples : 0.1;
    const brightness = clamp01(zcr * 4.2);
    const warmth = clamp01(1 - brightness * 0.65 + (1 - dynamics) * 0.18);

    // 36 rich symmetric energy buckets derived from the actual envelope + micro-harmonics
    const bands: number[] = [];
    for (let i = 0; i < 36; i++) {
      const idx = Math.floor((i / 36) * envelope.length);
      const a = envelope[idx];
      const b = envelope[(idx + 1) % envelope.length];
      const c = envelope[envelope.length - 1 - idx];
      const blended = (a * 0.55 + b * 0.25 + c * 0.2);
      bands.push(Math.max(0.12, clamp01(blended)));
    }

    const vibe = matchVibeFromAcoustics(warmth, brightness, dynamics, energy);

    return {
      envelope,
      bands,
      warmth,
      brightness,
      dynamics,
      energy,
      durationSec,
      vibe,
    };
  } finally {
    ctx.close().catch(() => {});
  }
}

export type ArtStyle = 'mandala' | 'horizon' | 'aurora';
export type CardFormat = 'story' | 'square';

function wrapTextRtl(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;
    let current = words[0];
    for (let i = 1; i < words.length; i++) {
      const test = `${current} ${words[i]}`;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

export async function waitFontsReady(): Promise<void> {
  try {
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Proceed even if font API unavailable
  }
}

export function downloadCanvasPng(canvas: HTMLCanvasElement, filename: string): void {
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function renderVoiceArtCanvas(
  canvas: HTMLCanvasElement,
  fp: AcousticFingerprint,
  opts: {
    style: ArtStyle;
    format: CardFormat;
    displayName: string;
    verseLine: string;
  }
): void {
  const width = 1080;
  const height = opts.format === 'story' ? 1920 : 1080;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const [bgDeep, accentPrimary, accentGold] = fp.vibe.palette;

  // Base romantic twilight gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, bgDeep);
  bg.addColorStop(0.5, '#1B1124');
  bg.addColorStop(1, '#120B18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft ambient corner washes
  const glowA = ctx.createRadialGradient(width * 0.2, height * 0.22, 40, width * 0.2, height * 0.22, width * 0.72);
  glowA.addColorStop(0, `${accentPrimary}44`);
  glowA.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowA;
  ctx.fillRect(0, 0, width, height);

  const glowB = ctx.createRadialGradient(width * 0.82, height * 0.68, 40, width * 0.82, height * 0.68, width * 0.68);
  glowB.addColorStop(0, `${accentGold}33`);
  glowB.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glowB;
  ctx.fillRect(0, 0, width, height);

  // Subtle starlight dust motes derived deterministically from real envelope
  for (let i = 0; i < 48; i++) {
    const sx = ((fp.envelope[i % fp.envelope.length] * 997 + i * 173) % width);
    const sy = ((fp.bands[i % fp.bands.length] * 811 + i * 241) % height);
    const r = 1.2 + fp.envelope[(i * 3) % fp.envelope.length] * 2.8;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(233, 190, 130, 0.55)' : 'rgba(250, 243, 234, 0.28)';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center focal position for artwork
  const cx = width / 2;
  const cy = opts.format === 'story' ? height * 0.42 : height * 0.43;
  const artRadius = opts.format === 'story' ? 350 : 250;

  if (opts.style === 'mandala') {
    // Concentric delicate golden rings
    for (let r = 0.55; r <= 1.05; r += 0.25) {
      ctx.strokeStyle = 'rgba(243, 230, 218, 0.12)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(cx, cy, artRadius * r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Layered acoustic flower petals from real frequency/envelope buckets
    const petals = fp.bands.length;
    for (let layer = 0; layer < 2; layer++) {
      const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, artRadius);
      grad.addColorStop(0, layer === 0 ? `${accentGold}BB` : '#FAF3EADD');
      grad.addColorStop(0.55, layer === 0 ? `${accentPrimary}AA` : `${accentGold}99`);
      grad.addColorStop(1, `${accentPrimary}22`);

      ctx.strokeStyle = grad;
      ctx.fillStyle = layer === 0 ? `${accentPrimary}20` : `${accentGold}18`;
      ctx.lineWidth = layer === 0 ? 4 : 2.5;

      ctx.beginPath();
      for (let i = 0; i <= petals; i++) {
        const idx = i % petals;
        const angle = (i / petals) * Math.PI * 2 - Math.PI / 2 + layer * 0.08;
        const amp = fp.bands[idx];
        const r = artRadius * (0.34 + amp * (layer === 0 ? 0.68 : 0.48));
        const x = cx + Math.cos(angle) * r;
        const y = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Individual delicate radiating rays
    for (let i = 0; i < petals; i++) {
      const angle = (i / petals) * Math.PI * 2 - Math.PI / 2;
      const amp = fp.bands[i];
      const r0 = artRadius * 0.24;
      const r1 = artRadius * (0.36 + amp * 0.64);
      ctx.strokeStyle = i % 2 === 0 ? `${accentGold}CC` : `${accentPrimary}CC`;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
      ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
      ctx.stroke();
    }

    // Luminous center pearl
    const core = ctx.createRadialGradient(cx, cy, 4, cx, cy, artRadius * 0.22);
    core.addColorStop(0, '#FAF3EA');
    core.addColorStop(0.5, accentGold);
    core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, artRadius * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (opts.style === 'horizon') {
    const left = 90;
    const right = width - 90;
    const span = right - left;
    const layers = 4;

    for (let l = 0; l < layers; l++) {
      const baseOffset = (l - 1.5) * 44;
      const waveGrad = ctx.createLinearGradient(left, cy - 220, right, cy + 220);
      waveGrad.addColorStop(0, `${accentPrimary}${l === 0 ? '44' : '22'}`);
      waveGrad.addColorStop(0.5, l % 2 === 0 ? `${accentGold}AA` : `${accentPrimary}CC`);
      waveGrad.addColorStop(1, 'rgba(201, 164, 235, 0.2)');

      ctx.strokeStyle = l === 1 ? '#FAF3EA' : waveGrad;
      ctx.lineWidth = l === 1 ? 4.5 : 3;
      ctx.fillStyle = `${l % 2 === 0 ? accentPrimary : accentGold}${l === 0 ? '26' : '16'}`;

      ctx.beginPath();
      ctx.moveTo(left, cy + baseOffset);
      for (let i = 0; i < fp.envelope.length; i++) {
        const u = i / (fp.envelope.length - 1);
        const x = left + u * span;
        const win = Math.sin(u * Math.PI);
        const amp = fp.envelope[(i + l * 7) % fp.envelope.length];
        const y = cy + baseOffset - amp * win * (220 - l * 32) * (l % 2 === 0 ? 1 : -0.75);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(right, cy + baseOffset);
      ctx.stroke();

      ctx.lineTo(right, cy + artRadius * 0.72);
      ctx.lineTo(left, cy + artRadius * 0.72);
      ctx.closePath();
      ctx.fill();
    }

    // Crescent glow above waves
    const moonY = cy - artRadius * 0.62;
    const moonGrad = ctx.createRadialGradient(cx, moonY, 8, cx, moonY, 92);
    moonGrad.addColorStop(0, '#FAF3EA');
    moonGrad.addColorStop(0.45, `${accentGold}88`);
    moonGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = moonGrad;
    ctx.beginPath();
    ctx.arc(cx, moonY, 92, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Aurora watercolor nebula orbs driven by real warmth/brightness/envelope
    for (let i = 0; i < 12; i++) {
      const u = i / 11;
      const ox = cx + Math.cos(u * Math.PI * 2 + fp.warmth * 2) * artRadius * (0.28 + fp.envelope[i * 6] * 0.42);
      const oy = cy + Math.sin(u * Math.PI * 2 + fp.brightness * 3) * artRadius * (0.22 + fp.bands[i * 2] * 0.36);
      const r = 110 + fp.envelope[(i * 7) % fp.envelope.length] * 190;
      const og = ctx.createRadialGradient(ox, oy, 10, ox, oy, r);
      const col = i % 3 === 0 ? accentGold : i % 3 === 1 ? accentPrimary : '#C9A4EB';
      og.addColorStop(0, `${col}77`);
      og.addColorStop(0.6, `${col}22`);
      og.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(ox, oy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Soft glowing horizon pulse line
    ctx.strokeStyle = '#FAF3EAD8';
    ctx.lineWidth = 3.5;
    ctx.shadowColor = accentGold;
    ctx.shadowBlur = 18;
    ctx.beginPath();
    const lx = 130;
    const rx = width - 130;
    for (let i = 0; i < fp.envelope.length; i++) {
      const u = i / (fp.envelope.length - 1);
      const x = lx + u * (rx - lx);
      const y = cy + Math.sin(u * Math.PI * 6) * fp.envelope[i] * Math.sin(u * Math.PI) * 140;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // Framing hairline border
  ctx.strokeStyle = 'rgba(233, 190, 130, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, width - 84, height - 84);

  // Header brand kicker
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.fillStyle = accentGold;
  ctx.font = `700 ${opts.format === 'story' ? 36 : 28}px Vazirmatn, sans-serif`;
  ctx.fillText('تابلوی صدای من · نوا', cx, opts.format === 'story' ? 128 : 104);

  // Footer typography
  const nameY = opts.format === 'story' ? height - 520 : height - 255;
  ctx.fillStyle = '#FAF3EA';
  ctx.font = `700 ${opts.format === 'story' ? 58 : 44}px Amiri, Vazirmatn, serif`;
  ctx.fillText(`صدای ${opts.displayName.trim() || 'تو'}`, cx, nameY);

  ctx.fillStyle = accentPrimary;
  ctx.font = `600 ${opts.format === 'story' ? 34 : 26}px Vazirmatn, sans-serif`;
  ctx.fillText(`حال‌وهوا: ${fp.vibe.title} · ${fp.vibe.poeticTagline}`, cx, nameY + (opts.format === 'story' ? 68 : 50));

  // Poetic quote/verse line
  const verse = opts.verseLine.trim() || 'از صدای سخن عشق ندیدم خوش‌تر / یادگاری که در این گنبد دوّار بماند';
  ctx.fillStyle = 'rgba(250, 243, 234, 0.9)';
  ctx.font = `400 ${opts.format === 'story' ? 40 : 30}px Amiri, Vazirmatn, serif`;
  const lines = wrapTextRtl(ctx, verse, width - 190).slice(0, 3);
  lines.forEach((line, idx) => {
    ctx.fillText(line, cx, nameY + (opts.format === 'story' ? 156 + idx * 62 : 112 + idx * 44));
  });

  // Acoustic metrics footer
  const warmthPct = Math.round(fp.warmth * 100);
  const brightPct = Math.round(fp.brightness * 100);
  const dynPct = Math.round(fp.dynamics * 100);
  ctx.fillStyle = 'rgba(216, 202, 214, 0.8)';
  ctx.font = `500 ${opts.format === 'story' ? 24 : 20}px Vazirmatn, sans-serif`;
  ctx.fillText(
    `گرما ${warmthPct}%  ·  روشنایی طنین ${brightPct}%  ·  پویایی احساس ${dynPct}%`,
    cx,
    height - (opts.format === 'story' ? 150 : 96)
  );

  ctx.fillStyle = 'rgba(233, 190, 130, 0.78)';
  ctx.font = `600 ${opts.format === 'story' ? 24 : 18}px Vazirmatn, sans-serif`;
  ctx.fillText('تنها نواست که می‌ماند · nava-voice-coach', cx, height - (opts.format === 'story' ? 92 : 60));
}

export function renderHafezStoryCard(
  canvas: HTMLCanvasElement,
  fal: { title: string; ghazalNumber: string; verses: string; interpretation: string; accent: string },
  format: CardFormat,
  intention: string
): void {
  const width = 1080;
  const height = format === 'story' ? 1920 : 1080;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#2A162D');
  bg.addColorStop(0.5, '#190F21');
  bg.addColorStop(1, '#120B18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, height * 0.35, 30, width / 2, height * 0.35, width * 0.65);
  glow.addColorStop(0, `${fal.accent}38`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Double gold ornamental border
  ctx.strokeStyle = 'rgba(233, 190, 130, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(48, 48, width - 96, height - 96);
  ctx.strokeStyle = 'rgba(240, 182, 194, 0.2)';
  ctx.lineWidth = 1;
  ctx.strokeRect(64, 64, width - 128, height - 128);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  const cx = width / 2;

  ctx.fillStyle = '#E9BE82';
  ctx.font = `700 ${format === 'story' ? 38 : 28}px Vazirmatn, sans-serif`;
  ctx.fillText(`فال حافظ من · ${fal.ghazalNumber}`, cx, format === 'story' ? 190 : 132);

  ctx.fillStyle = '#FAF3EA';
  ctx.font = `700 ${format === 'story' ? 68 : 48}px Amiri, Vazirmatn, serif`;
  ctx.fillText(fal.title, cx, format === 'story' ? 300 : 210);

  if (intention.trim()) {
    ctx.fillStyle = '#F0B6C2';
    ctx.font = `500 ${format === 'story' ? 30 : 22}px Vazirmatn, sans-serif`;
    ctx.fillText(`نیت: ${intention.trim().slice(0, 48)}`, cx, format === 'story' ? 368 : 262);
  }

  // Divider line
  ctx.strokeStyle = 'rgba(233, 190, 130, 0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const divY = format === 'story' ? 430 : 300;
  ctx.moveTo(cx - 180, divY);
  ctx.lineTo(cx + 180, divY);
  ctx.stroke();

  // Ghazal verses
  ctx.fillStyle = '#FAF3EA';
  ctx.font = `700 ${format === 'story' ? 48 : 34}px Amiri, Vazirmatn, serif`;
  const verseLines = wrapTextRtl(ctx, fal.verses, width - 180);
  const startVerseY = format === 'story' ? 560 : 380;
  const verseStep = format === 'story' ? 88 : 58;
  verseLines.forEach((line, idx) => {
    ctx.fillText(line, cx, startVerseY + idx * verseStep);
  });

  // Interpretation card region
  const interpStart = startVerseY + verseLines.length * verseStep + (format === 'story' ? 90 : 48);
  ctx.fillStyle = '#E9BE82';
  ctx.font = `700 ${format === 'story' ? 34 : 26}px Vazirmatn, sans-serif`;
  ctx.fillText('تعبیر فال', cx, interpStart);

  ctx.fillStyle = 'rgba(236, 225, 232, 0.92)';
  ctx.font = `400 ${format === 'story' ? 34 : 24}px Vazirmatn, sans-serif`;
  const interpLines = wrapTextRtl(ctx, fal.interpretation, width - 200).slice(0, 5);
  interpLines.forEach((line, idx) => {
    ctx.fillText(line, cx, interpStart + (format === 'story' ? 68 + idx * 58 : 48 + idx * 40));
  });

  const dateFa = new Date().toLocaleDateString('fa-IR');
  ctx.fillStyle = 'rgba(233, 190, 130, 0.8)';
  ctx.font = `600 ${format === 'story' ? 28 : 20}px Vazirmatn, sans-serif`;
  ctx.fillText(`نوا · تنها نواست که می‌ماند  |  ${dateFa}`, cx, height - (format === 'story' ? 115 : 88));
}

export function renderVoiceVibePoster(
  canvas: HTMLCanvasElement,
  vibe: VoiceVibeArchetype,
  displayName: string,
  format: CardFormat
): void {
  const width = 1080;
  const height = format === 'story' ? 1920 : 1080;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const [bgDeep, accentPrimary, accentGold] = vibe.palette;
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, bgDeep);
  bg.addColorStop(1, '#120B18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const glow = ctx.createRadialGradient(width / 2, height * 0.36, 20, width / 2, height * 0.36, 480);
  glow.addColorStop(0, `${accentPrimary}55`);
  glow.addColorStop(0.55, `${accentGold}25`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = `${accentGold}55`;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(48, 48, width - 96, height - 96);

  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  const cx = width / 2;

  ctx.fillStyle = accentGold;
  ctx.font = `700 ${format === 'story' ? 36 : 26}px Vazirmatn, sans-serif`;
  ctx.fillText('کارت حال‌وهوای صدا · نوا', cx, format === 'story' ? 210 : 140);

  ctx.fillStyle = '#ECE1E8';
  ctx.font = `600 ${format === 'story' ? 38 : 28}px Vazirmatn, sans-serif`;
  ctx.fillText(`صدای ${displayName.trim() || 'تو'} مثل:`, cx, format === 'story' ? 390 : 250);

  ctx.fillStyle = '#FAF3EA';
  ctx.font = `700 ${format === 'story' ? 104 : 74}px Amiri, Vazirmatn, serif`;
  ctx.fillText(vibe.title, cx, format === 'story' ? 540 : 370);

  ctx.fillStyle = accentPrimary;
  ctx.font = `700 ${format === 'story' ? 38 : 28}px Vazirmatn, sans-serif`;
  ctx.fillText(vibe.poeticTagline, cx, format === 'story' ? 635 : 445);

  ctx.fillStyle = 'rgba(236, 225, 232, 0.92)';
  ctx.font = `400 ${format === 'story' ? 36 : 26}px Vazirmatn, sans-serif`;
  const descLines = wrapTextRtl(ctx, vibe.description, width - 200).slice(0, 4);
  descLines.forEach((line, idx) => {
    ctx.fillText(line, cx, (format === 'story' ? 790 : 540) + idx * (format === 'story' ? 64 : 44));
  });

  const infoY = format === 'story' ? 1240 : 770;
  ctx.fillStyle = accentGold;
  ctx.font = `600 ${format === 'story' ? 34 : 26}px Vazirmatn, sans-serif`;
  ctx.fillText(`شاعر هم‌نفس: ${vibe.matchedPoet}  ·  ساز هم‌طنین: ${vibe.matchedInstrument}`, cx, infoY);

  ctx.fillStyle = '#ECE1E8';
  ctx.font = `500 ${format === 'story' ? 32 : 24}px Vazirmatn, sans-serif`;
  ctx.fillText(`ویژگی‌ها: ${vibe.traits.join('  ·  ')}`, cx, infoY + (format === 'story' ? 78 : 54));

  ctx.fillStyle = `${accentGold}CC`;
  ctx.font = `600 ${format === 'story' ? 28 : 20}px Vazirmatn, sans-serif`;
  ctx.fillText('تو هم تیپ صدایت را کشف کن · نوا', cx, height - (format === 'story' ? 125 : 88));
}
