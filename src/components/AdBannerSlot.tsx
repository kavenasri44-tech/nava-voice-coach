import React, { useState } from 'react';
import { RadioTower, Send } from 'lucide-react';
import {
  TELEGRAM_CHANNEL_HANDLE,
  TELEGRAM_CHANNEL_URL,
  TELEGRAM_SUPPORT_HANDLE,
  TELEGRAM_SUPPORT_URL,
} from '../config/community';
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
  const supportHandle = siteConfig.adContactHandle || TELEGRAM_SUPPORT_HANDLE;
  const supportUrl = sanitizeSafeUrl(siteConfig.adContactUrl, TELEGRAM_SUPPORT_URL) || TELEGRAM_SUPPORT_URL;
  const bannerImage = !imageError ? sanitizeSafeUrl(siteConfig.adImageUrl, '') : '';
  const bannerText = siteConfig.adLeaderboardText || DEFAULT_SITE_CONFIG.adLeaderboardText;

  // With a real sponsor banner, show it; otherwise this is a genuine
  // invitation card for the site's own channel, not an empty ad placeholder.
  if (bannerImage) {
    return (
      <aside
        id={slotId}
        aria-label="بنر حامی نوا"
        className={`bg-gradient-to-l from-[#17171B] via-[#1C1628] to-[#17171B] border border-[#F5B544]/35 rounded-2xl ${
          isCompact ? 'p-4' : 'px-5 py-4 sm:px-6'
        } flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
      >
        <div className="flex items-center gap-3.5 text-right min-w-0">
          <img
            src={bannerImage}
            alt="بنر تبلیغاتی حامی نوا"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="w-16 h-12 rounded-xl object-cover border border-white/15 shrink-0"
          />
          <div className="space-y-0.5 min-w-0">
            <p className="text-[11px] font-bold text-[#FFD9A0]">حامی نوا</p>
            <p className="text-xs sm:text-sm font-bold text-white leading-relaxed">{bannerText}</p>
          </div>
        </div>
        <a
          href={supportUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="px-5 py-2.5 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          <Send className="w-3.5 h-3.5" />
          <span>پشتیبانی تلگرام</span>
          <span dir="ltr" className="font-mono text-[11px]">
            {supportHandle}
          </span>
        </a>
      </aside>
    );
  }

  return (
    <aside
      id={slotId}
      aria-label="دعوت به کانال تلگرام و رادیو نوا"
      className={`bg-gradient-to-l from-[#17171B] via-[#1C1628] to-[#17171B] border border-[#229ED9]/30 rounded-2xl ${
        isCompact ? 'p-4' : 'px-5 py-4 sm:px-6'
      } flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
    >
      <div className="flex items-center gap-3.5 text-right min-w-0">
        <div className="w-10 h-10 rounded-xl bg-[#229ED9]/15 border border-[#229ED9]/35 text-[#7AD3FF] flex items-center justify-center shrink-0">
          <RadioTower className="w-5 h-5" />
        </div>
        <div className="space-y-0.5 min-w-0">
          <p className="text-[11px] font-bold text-[#7AD3FF]">هر روز با شعر، آواز و ساز</p>
          <p className="text-xs sm:text-sm font-bold text-white leading-relaxed">
            به کانال تلگرام نوا بپیوندید و رادیوی ۲۴ساعته را از دست ندهید.
          </p>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            برای درج تبلیغ آموزشگاه‌ها و تجهیزات موسیقی، با پشتیبانی تلگرام{' '}
            <a
              href={supportUrl}
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="font-mono text-[#F5B544] hover:underline"
            >
              {supportHandle}
            </a>{' '}
            در تماس باشید.
          </p>
        </div>
      </div>

      <a
        href={TELEGRAM_CHANNEL_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="px-5 py-2.5 rounded-full bg-[#229ED9] hover:bg-[#1B8AC2] text-white text-xs font-bold transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-center"
      >
        <Send className="w-3.5 h-3.5" />
        <span>کانال تلگرام نوا</span>
        <span dir="ltr" className="font-mono text-[11px]">
          {TELEGRAM_CHANNEL_HANDLE}
        </span>
      </a>
    </aside>
  );
}
