import { TELEGRAM_CHANNEL_URL, TELEGRAM_SUPPORT_HANDLE } from '../config/community';

export interface RadioCardPayload {
  id?: string;
  performerName: string;
  title: string;
  author: string;
  farsiCategory: string;
  scoreOverall: number;
}

export interface GeneratedRadioCard {
  dataUrl: string;
  blob: Blob;
  fileName: string;
  shareUrl: string;
  telegramUrl: string;
  caption: string;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

export function buildShareMetadata(payload: RadioCardPayload) {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://nava-voice-coach.kave-nasri44.workers.dev';
  const shareUrl = payload.id ? `${origin}/?station=${encodeURIComponent(payload.id)}` : origin;
  const caption = [
    `🎙️ اثر برگزیده در رادیو نوا (+۹۰)`,
    `👤 اجرا: ${payload.performerName}`,
    `📜 قطعه: ${payload.title} (${payload.author})`,
    `⭐ امتیاز هوشمند صدا: ${payload.scoreOverall}%`,
    `📢 کانال رسمی تلگرام نوا: ${TELEGRAM_CHANNEL_URL}`,
    `🎧 شنیدن آنلاین در رادیو نوا:`,
  ].join('\n');

  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(caption)}`;
  return { shareUrl, caption, telegramUrl };
}

export async function generateRadioGraphicCard(
  payload: RadioCardPayload
): Promise<GeneratedRadioCard> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness check resolves late
    }
  }

  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('امکان تولید کارت گرافیکی در این مرورگر وجود ندارد.');
  }

  // Background Obsidian Velvet Gradient
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#0F0D13');
  bg.addColorStop(0.55, '#191326');
  bg.addColorStop(1, '#0B0910');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle Ambient Radial Glow
  const glow = ctx.createRadialGradient(width / 2, 340, 40, width / 2, 340, 480);
  glow.addColorStop(0, 'rgba(162, 56, 255, 0.28)');
  glow.addColorStop(1, 'rgba(162, 56, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer Frame Border
  ctx.strokeStyle = 'rgba(200, 132, 255, 0.28)';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, 48, 48, width - 96, height - 96, 44);
  ctx.stroke();

  // Inner Card Header Tag
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';

  ctx.fillStyle = '#C884FF';
  ctx.font = '700 30px Vazirmatn, sans-serif';
  ctx.fillText('رادیو منتخب نــوا · تالار آثار برگزیده', width / 2, 138);

  // Score Circular Seal
  const centerX = width / 2;
  const centerY = 355;
  const radius = 132;

  ctx.beginPath();
  ctx.arc(centerX, centerY, radius + 16, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(200, 132, 255, 0.25)';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#18161E';
  ctx.fill();
  ctx.strokeStyle = '#A238FF';
  ctx.lineWidth = 10;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 84px Vazirmatn, sans-serif';
  ctx.fillText(`${payload.scoreOverall}%`, centerX, centerY + 18);

  ctx.fillStyle = '#10B981';
  ctx.font = '700 24px Vazirmatn, sans-serif';
  ctx.fillText('تایید شده (+۹۰)', centerX, centerY + 66);

  // Acoustic Waveform Strip
  const bars = [26, 48, 76, 42, 94, 62, 108, 72, 92, 48, 84, 58, 96, 44, 70, 38, 60, 30];
  const barW = 14;
  const gap = 16;
  const totalWaveW = bars.length * (barW + gap) - gap;
  const startX = (width - totalWaveW) / 2;
  const waveCenterY = 580;

  bars.forEach((h, i) => {
    const x = startX + i * (barW + gap);
    const y = waveCenterY - h / 2;
    ctx.fillStyle = i % 2 === 0 ? '#A238FF' : '#C884FF';
    drawRoundedRect(ctx, x, y, barW, h, 7);
    ctx.fill();
  });

  // Artist / Performer Name Box
  ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, 100, 680, width - 200, 185, 28);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 26px Vazirmatn, sans-serif';
  ctx.fillText('هنرمند و اجراکننده:', centerX, 740);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 50px Vazirmatn, sans-serif';
  const nameLines = wrapTextLines(ctx, payload.performerName, width - 260, 1);
  ctx.fillText(nameLines[0] || payload.performerName, centerX, 816);

  // Piece Title & Poet
  ctx.fillStyle = '#C884FF';
  ctx.font = '700 40px Vazirmatn, sans-serif';
  const titleLines = wrapTextLines(ctx, payload.title, width - 180, 2);
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, centerX, 958 + idx * 56);
  });

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 28px Vazirmatn, sans-serif';
  ctx.fillText(`${payload.author} · ${payload.farsiCategory}`, centerX, 1085);

  // Divider + Footer
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, 1165);
  ctx.lineTo(width - 120, 1165);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px Vazirmatn, sans-serif';
  ctx.fillText('پخش همگانی در رادیو نوا · با صدایت زندگی کن', centerX, 1225);

  const { shareUrl, caption, telegramUrl } = buildShareMetadata(payload);
  ctx.direction = 'ltr';
  ctx.fillStyle = '#C884FF';
  ctx.font = '600 22px monospace';
  ctx.fillText(`Telegram: ${TELEGRAM_SUPPORT_HANDLE} · t.me/+0MZoMlulyj8zZGM0`, centerX, 1265);
  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 20px monospace';
  ctx.fillText(shareUrl.replace(/^https?:\/\//, ''), centerX, 1296);

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('خطا در ذخیره فایل تصویر.'));
    }, 'image/png');
  });

  const safeSlug = payload.performerName.replace(/[^\w\u0600-\u06FF-]+/g, '-').slice(0, 28) || 'nava';
  return {
    dataUrl,
    blob,
    fileName: `nava-radio-${safeSlug}.png`,
    shareUrl,
    telegramUrl,
    caption,
  };
}
