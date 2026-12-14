import React, { useState } from 'react';
import { X, Download, Check, Image as ImageIcon } from 'lucide-react';
import NavaLogo from './NavaLogo';

interface LogoKitModalProps {
  isOpen: boolean;
  onClose: () => void;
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
  if (ctx.roundRect) {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
  ctx.closePath();
}

function generateTelegramLogoPng(withTitle: boolean): string {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Deep studio radial background (looks great when Telegram crops into a circle)
  ctx.fillStyle = '#0F0D13';
  ctx.fillRect(0, 0, size, size);

  const glow = ctx.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, 480);
  glow.addColorStop(0, 'rgba(162, 56, 255, 0.34)');
  glow.addColorStop(0.55, 'rgba(162, 56, 255, 0.08)');
  glow.addColorStop(1, 'rgba(15, 13, 19, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Subtle decorative ring inside Telegram circle safe area
  ctx.strokeStyle = 'rgba(200, 132, 255, 0.22)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 438, 0, Math.PI * 2);
  ctx.stroke();

  // Signature 5-bar acoustic wave icon (centered cleanly)
  const scale = withTitle ? 1.48 : 1.72;
  const offsetY = withTitle ? 110 : 178;
  const bars = [
    { x: 104, y: 164, w: 46, h: 148, color: '#A238FF' },
    { x: 168, y: 114, w: 46, h: 248, color: '#C884FF' },
    { x: 233, y: 156, w: 46, h: 242, color: '#FFFFFF' },
    { x: 298, y: 114, w: 46, h: 248, color: '#C884FF' },
    { x: 362, y: 164, w: 46, h: 148, color: '#A238FF' },
  ];

  bars.forEach((b) => {
    const cx = (b.x - 256) * scale + size / 2;
    const cy = (b.y - 256) * scale + size / 2 - (withTitle ? 85 : 0);
    const bw = b.w * scale;
    const bh = b.h * scale;
    ctx.fillStyle = b.color;
    drawRoundedRect(ctx, cx, cy, bw, bh, bw / 2);
    ctx.fill();
  });

  if (withTitle) {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 124px Vazirmatn, Tahoma, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('نوا', size / 2, size / 2 + 235);

    ctx.fillStyle = '#C884FF';
    ctx.font = '600 36px Vazirmatn, Tahoma, sans-serif';
    ctx.fillText('رادیو و استودیوی صدا', size / 2, size / 2 + 328);
  }

  void offsetY;
  return canvas.toDataURL('image/png');
}

export default function LogoKitModal({ isOpen, onClose }: LogoKitModalProps) {
  const [downloadedId, setDownloadedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const triggerDownload = (href: string, filename: string, id: string) => {
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setDownloadedId(id);
    setTimeout(() => setDownloadedId((prev) => (prev === id ? null : prev)), 2200);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="دانلود لوگوی رسمی نوا"
    >
      <div className="bg-[#18161E] border border-white/15 rounded-2xl max-w-lg w-full p-6 space-y-5 text-right shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <NavaLogo size="md" />
            <div>
              <h3 className="text-sm font-bold text-white">دانلود لوگوی رسمی «نوا»</h3>
              <p className="text-[11px] text-slate-400">
                آماده برای پروفایل کانال تلگرام، اینستاگرام، بنر و فایل وکتور
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
            aria-label="بستن"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          {/* Option 1: 1024x1024 Telegram Avatar with Title */}
          <div className="bg-[#0F0D13] border border-[#A238FF]/35 rounded-xl p-4 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-white flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#C884FF]" />
                <span>پروفایل تلگرام با نام «نوا» (۱۰۲۴×۱۰۲۴ PNG)</span>
              </div>
              <p className="text-[11px] text-slate-400">
                طراحی‌شده مخصوص برش دایره‌ای پروفایل کانال تلگرام و شبکه‌های اجتماعی
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  generateTelegramLogoPng(true),
                  'nava-telegram-channel-avatar.png',
                  'tg-titled'
                )
              }
              className="px-4 py-2 rounded-full bg-[#A238FF] hover:bg-[#8E24F0] text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition"
            >
              {downloadedId === 'tg-titled' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>دانلود شد</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>دانلود PNG</span>
                </>
              )}
            </button>
          </div>

          {/* Option 2: 1024x1024 Clean Icon Only */}
          <div className="bg-[#0F0D13] border border-white/10 rounded-xl p-4 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-white">نشان موج صوتی خالص (۱۰۲۴×۱۰۲۴ PNG)</div>
              <p className="text-[11px] text-slate-400">لوگوی مینیمال بدون نوشته برای آواتار و کاور</p>
            </div>
            <button
              type="button"
              onClick={() =>
                triggerDownload(
                  generateTelegramLogoPng(false),
                  'nava-logo-icon-1024.png',
                  'tg-icon'
                )
              }
              className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition"
            >
              {downloadedId === 'tg-icon' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>دانلود شد</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>دانلود PNG</span>
                </>
              )}
            </button>
          </div>

          {/* Option 3: Original SVG Vector */}
          <div className="bg-[#0F0D13] border border-white/10 rounded-xl p-4 flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-white">نسخه وکتور اصلی سایت (SVG)</div>
              <p className="text-[11px] text-slate-400">کیفیت بی‌نهایت برای چاپ، بنر و نرم‌افزارهای گرافیکی</p>
            </div>
            <button
              type="button"
              onClick={() => triggerDownload('/icon.svg', 'nava-logo-vector.svg', 'svg')}
              className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/15 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition"
            >
              {downloadedId === 'svg' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>دانلود شد</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  <span>دانلود SVG</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
