import { AVATAR_SPRITE_URL, AvatarMeta } from '../../shared/avatars';
import { deriveReferralCode } from '../config/community';

export interface AvatarCardPayload {
  avatar: AvatarMeta;
  displayName: string;
  specialtyLabel?: string;
  xp?: number;
  currentStreak?: number;
  userId?: string | null;
}

export interface GeneratedAvatarCard {
  dataUrl: string;
  blob: Blob;
  fileName: string;
  shareUrl: string;
  caption: string;
  telegramUrl: string;
  whatsappUrl: string;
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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('بارگذاری تصویر چهره‌نگاره انجام نشد.'));
    img.src = src;
  });
}

export function buildAvatarShareMetadata(payload: AvatarCardPayload) {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://studionava.ir';
  const refCode = payload.userId ? deriveReferralCode(payload.userId) : '';
  const shareUrl = refCode
    ? `${origin}/?ref=${encodeURIComponent(refCode)}&utm_source=referral&utm_medium=avatar_card`
    : `${origin}/?utm_source=referral&utm_medium=avatar_card`;
  const caption = [
    `چهره‌نگاره پروفایل من در استودیوی رایگان «نوا»: ${payload.avatar.name}`,
    `${payload.avatar.subtitle}`,
    `تو هم بین ۱۶ چهره ادبی و هنری ایرانی و جهان انتخاب کن و فال حافظ صوتی و تمرین آواز رایگان امتحان کن:`,
  ].join('\n');

  const fullText = `${caption}\n${shareUrl}`;
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(caption)}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(fullText)}`;
  return { shareUrl, caption, fullText, telegramUrl, whatsappUrl };
}

export async function generateAvatarShareCard(
  payload: AvatarCardPayload
): Promise<GeneratedAvatarCard> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed even if font readiness check resolves late
    }
  }

  const sprite = await loadImage(AVATAR_SPRITE_URL);

  const width = 1080;
  const height = 1350;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('امکان ساخت کارت تصویری در این مرورگر وجود ندارد.');
  }

  // Deep Twilight Plum Background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#160F1C');
  bg.addColorStop(0.5, '#24172E');
  bg.addColorStop(1, '#120B18');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Soft Warm Ambient Glow behind Portrait
  const glow = ctx.createRadialGradient(width / 2, 470, 50, width / 2, 470, 440);
  glow.addColorStop(0, 'rgba(233, 190, 130, 0.24)');
  glow.addColorStop(0.5, 'rgba(184, 74, 105, 0.14)');
  glow.addColorStop(1, 'rgba(22, 15, 28, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer & Inner Ornamental Gold Frames
  drawRoundedRect(ctx, 44, 44, width - 88, height - 88, 36);
  ctx.strokeStyle = 'rgba(233, 190, 130, 0.32)';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawRoundedRect(ctx, 60, 60, width - 120, height - 120, 28);
  ctx.strokeStyle = 'rgba(240, 182, 194, 0.14)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Header Brand Pill
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.font = '700 28px Vazirmatn, sans-serif';
  ctx.fillStyle = '#E9BE82';
  ctx.fillText('چهره‌نگاره اختصاصی استودیو نوا', width / 2, 132);

  // Decorative top line
  ctx.strokeStyle = 'rgba(233, 190, 130, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 140, 162);
  ctx.lineTo(width / 2 + 140, 162);
  ctx.stroke();

  // Cropped Portrait Medallion (560x560)
  const frameSize = 560;
  const frameX = (width - frameSize) / 2;
  const frameY = 205;

  // Soft drop shadow behind medallion
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, frameX, frameY, frameSize, frameSize, 48);
  ctx.fillStyle = '#1D1229';
  ctx.fill();
  ctx.restore();

  // Clip and draw sprite tile
  const cellW = sprite.naturalWidth / 4;
  const cellH = sprite.naturalHeight / 4;
  const sx = payload.avatar.col * cellW;
  const sy = payload.avatar.row * cellH;

  ctx.save();
  drawRoundedRect(ctx, frameX, frameY, frameSize, frameSize, 48);
  ctx.clip();
  ctx.drawImage(sprite, sx, sy, cellW, cellH, frameX, frameY, frameSize, frameSize);
  ctx.restore();

  // Double Gold Frame around Portrait
  drawRoundedRect(ctx, frameX, frameY, frameSize, frameSize, 48);
  ctx.strokeStyle = 'rgba(233, 190, 130, 0.78)';
  ctx.lineWidth = 4;
  ctx.stroke();

  drawRoundedRect(ctx, frameX - 12, frameY - 12, frameSize + 24, frameSize + 24, 56);
  ctx.strokeStyle = 'rgba(233, 190, 130, 0.24)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Literary Icon Title & Subtitle
  ctx.textAlign = 'center';
  ctx.direction = 'rtl';
  ctx.font = '800 66px Vazirmatn, sans-serif';
  ctx.fillStyle = '#FAF3EA';
  ctx.fillText(payload.avatar.name, width / 2, 868);

  ctx.font = '500 32px Vazirmatn, sans-serif';
  ctx.fillStyle = '#E9BE82';
  ctx.fillText(payload.avatar.subtitle, width / 2, 922);

  // Ornamental Divider Diamond
  const divY = 968;
  ctx.strokeStyle = 'rgba(233, 190, 130, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 200, divY);
  ctx.lineTo(width / 2 - 22, divY);
  ctx.moveTo(width / 2 + 22, divY);
  ctx.lineTo(width / 2 + 200, divY);
  ctx.stroke();

  ctx.fillStyle = '#E9BE82';
  ctx.beginPath();
  ctx.moveTo(width / 2, divY - 8);
  ctx.lineTo(width / 2 + 8, divY);
  ctx.lineTo(width / 2, divY + 8);
  ctx.lineTo(width / 2 - 8, divY);
  ctx.closePath();
  ctx.fill();

  // User Info Card
  drawRoundedRect(ctx, 130, 1006, width - 260, 148, 28);
  ctx.fillStyle = 'rgba(22, 15, 28, 0.85)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const cleanName = payload.displayName.trim() || 'همراه نوا';
  ctx.font = '700 38px Vazirmatn, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  ctx.fillText(`پروفایل ${cleanName}`, width / 2, 1068);

  const metaParts: string[] = [];
  if (payload.specialtyLabel) metaParts.push(payload.specialtyLabel);
  if (typeof payload.currentStreak === 'number' && payload.currentStreak > 0) {
    metaParts.push(`${payload.currentStreak} روز استمرار`);
  }
  if (typeof payload.xp === 'number' && payload.xp > 0) {
    metaParts.push(`${payload.xp} امتیاز`);
  }
  const metaLine = metaParts.length > 0 ? metaParts.join('  •  ') : 'عضو استودیوی رایگان شعر، آواز و ساز';
  ctx.font = '500 24px Vazirmatn, sans-serif';
  ctx.fillStyle = '#C9B9C8';
  ctx.fillText(metaLine, width / 2, 1120);

  // Footer Branding
  ctx.font = '600 26px Vazirmatn, sans-serif';
  ctx.fillStyle = '#F0B6C2';
  ctx.fillText('نوا — خانه رایگان شعر، آواز و ساز', width / 2, 1218);

  ctx.direction = 'ltr';
  ctx.font = '600 28px Vazirmatn, sans-serif';
  ctx.fillStyle = '#E9BE82';
  ctx.fillText('studionava.ir', width / 2, 1262);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('تبدیل کارت تصویری ناموفق بود.'));
      },
      'image/png',
      1
    );
  });

  const dataUrl = canvas.toDataURL('image/png');
  const fileName = `nava-avatar-${payload.avatar.id}.png`;
  const { shareUrl, caption, telegramUrl, whatsappUrl } = buildAvatarShareMetadata(payload);

  return {
    dataUrl,
    blob,
    fileName,
    shareUrl,
    caption,
    telegramUrl,
    whatsappUrl,
  };
}
