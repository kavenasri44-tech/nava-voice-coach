import React, { useState } from 'react';
import { Megaphone, Send } from 'lucide-react';
import { TELEGRAM_SUPPORT_HANDLE, TELEGRAM_SUPPORT_URL } from '../config/community';
import { DEFAULT_SITE_CONFIG, sanitizeSafeUrl, SiteConfig } from '../../shared/siteConfig';

interface AdBannerSlotProps {
  slotId?: string;
  variant?: 'leaderboard' | 'compact';
  siteConfig?: SiteConfig;
}

export default function AdBannerSlot({
  slotId = 'nava-ad-slot-leaderboard',
  variant = 'leaderboard',
  siteConfig = DEFAULT_SITE_CONFIG,
}: AdBannerSlotProps) {
  const [imageError, setImageError] = useState(false);

  if (!siteConfig.adBannerEnabled) {
    return null;
  }

  const isCompact = variant === 'compact';
  const contactHandle = siteConfig.adContactHandle || TELEGRAM_SUPPORT_HANDLE;
  const contactUrl = sanitizeSafeUrl(siteConfig.adContactUrl, TELEGRAM_SUPPORT_URL) || TELEGRAM_SUPPORT_URL;
  const bannerImage = !imageError ? sanitizeSafeUrl(siteConfig.adImageUrl, '') : '';
  const bannerText = siteConfig.adLeaderboardText || DEFAULT_SITE_CONFIG.adLeaderboardText;

  return (
    <aside
      id={slotId}
      aria-label="جایگاه بنر تبلیغاتی نوا"
      className={`bg-gradient-to-l from-[#18161E] via-[#1C1628] to-[#18161E] border border-dashed border-[#A238FF]/45 rounded-2xl ${
        isCompact ? 'p-4' : 'px-5 py-4 sm:px-6'
      } flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
    >
      <div className="flex items-center gap-3.5 text-right min-w-0">
        {bannerImage ? (
          <img
            src={bannerImage}
            alt="بنر تبلیغاتی حامی نوا"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="w-16 h-12 rounded-xl object-cover border border-white/15 shrink-0"
          />
        ) : (
          <div className="w-10 h-10 rounded-xl bg-[#A238FF]/15 border border-[#A238FF]/30 text-[#C884FF] flex items-center justify-center shrink-0">
            <Megaphone className="w-5 h-5" />
          </div>
        )}
        <div className="space-y-0.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
            <span className="font-bold text-[#C884FF]">جایگاه ویژه تبلیغات نوا</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{isCompact ? 'INLINE AD' : '728×90'}</span>
          </div>
          <p className="text-xs sm:text-sm font-bold text-white leading-relaxed">{bannerText}</p>
        </div>
      </div>

      <a
        href={contactUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="px-5 py-2.5 rounded-full bg-[#A238FF] hover:bg-[#8E24F0] text-white text-xs font-bold transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-center"
      >
        <Send className="w-3.5 h-3.5" />
        <span>تماس در تلگرام</span>
        <span dir="ltr" className="font-mono text-[11px]">
          {contactHandle}
        </span>
      </a>
    </aside>
  );
}

