import React from 'react';
import { Megaphone, Send } from 'lucide-react';
import { TELEGRAM_SUPPORT_HANDLE, TELEGRAM_SUPPORT_URL } from '../config/community';

interface AdBannerSlotProps {
  slotId?: string;
  variant?: 'leaderboard' | 'compact';
}

export default function AdBannerSlot({
  slotId = 'nava-ad-slot-leaderboard',
  variant = 'leaderboard',
}: AdBannerSlotProps) {
  const isCompact = variant === 'compact';

  return (
    <aside
      id={slotId}
      aria-label="جایگاه بنر تبلیغاتی نوا"
      className={`bg-gradient-to-l from-[#18161E] via-[#1C1628] to-[#18161E] border border-dashed border-[#A238FF]/45 rounded-2xl ${
        isCompact ? 'p-4' : 'px-5 py-4 sm:px-6'
      } flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
    >
      <div className="flex items-center gap-3.5 text-right">
        <div className="w-10 h-10 rounded-xl bg-[#A238FF]/15 border border-[#A238FF]/30 text-[#C884FF] flex items-center justify-center shrink-0">
          <Megaphone className="w-5 h-5" />
        </div>
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-[#C884FF]">جایگاه ویژه تبلیغات نوا</span>
            <span className="text-[10px] font-mono text-slate-500">AD BANNER · {isCompact ? 'INLINE' : '728×90'}</span>
          </div>
          <p className="text-xs sm:text-sm font-bold text-white leading-relaxed">
            برای درج تبلیغات آموزشگاه‌ها، تجهیزات صدا و ساز با آیدی تلگرام{' '}
            <span dir="ltr" className="font-mono text-[#C884FF]">
              {TELEGRAM_SUPPORT_HANDLE}
            </span>{' '}
            تماس بگیرید.
          </p>
        </div>
      </div>

      <a
        href={TELEGRAM_SUPPORT_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="px-5 py-2.5 rounded-full bg-[#A238FF] hover:bg-[#8E24F0] text-white text-xs font-bold transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-center"
      >
        <Send className="w-3.5 h-3.5" />
        <span>تماس در تلگرام</span>
        <span dir="ltr" className="font-mono text-[11px]">
          {TELEGRAM_SUPPORT_HANDLE}
        </span>
      </a>
    </aside>
  );
}
