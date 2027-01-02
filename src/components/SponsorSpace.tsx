import React, { useState } from 'react';
import { Megaphone, Share2, Check, Mic2, Sparkles, Send, Youtube, Instagram } from 'lucide-react';
import {
  TELEGRAM_CHANNEL_URL,
  TELEGRAM_SUPPORT_HANDLE,
  TELEGRAM_SUPPORT_URL,
  YOUTUBE_CHANNEL_URL,
  INSTAGRAM_URL,
} from '../config/community';
import { DEFAULT_SITE_CONFIG, sanitizeSafeUrl, SiteConfig } from '../../shared/siteConfig';

interface SponsorSpaceProps {
  siteConfig?: SiteConfig;
  onOpenShare?: () => void;
}

export default function SponsorSpace({ siteConfig = DEFAULT_SITE_CONFIG, onOpenShare }: SponsorSpaceProps) {
  const [linkCopied, setLinkCopied] = useState(false);
  const [showSponsorInfo, setShowSponsorInfo] = useState(false);

  const contactHandle = siteConfig.adContactHandle || TELEGRAM_SUPPORT_HANDLE;
  const contactUrl = sanitizeSafeUrl(siteConfig.adContactUrl, TELEGRAM_SUPPORT_URL) || TELEGRAM_SUPPORT_URL;
  const youtubeUrl = sanitizeSafeUrl(siteConfig.youtubeChannelUrl, YOUTUBE_CHANNEL_URL) || YOUTUBE_CHANNEL_URL;
  const sponsorTitle = siteConfig.adSponsorTitle || DEFAULT_SITE_CONFIG.adSponsorTitle;

  const handleInviteFriends = async () => {
    if (onOpenShare) {
      onOpenShare();
      return;
    }
    const shareUrl = window.location.origin;
    const shareText = 'استودیوی رایگان سنجش و پرورش صدا و آواز «نوا» — صدات رو ضبط کن و از مربی هوشمند بازخورد دقیق بگیر:';

    try {
      if (navigator.share) {
        await navigator.share({
          title: 'نوا · مربی هوشمند صدا و آواز',
          text: shareText,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${shareText}\n${shareUrl}`);
      }
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2500);
    } catch {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(shareUrl).catch(() => {});
      }
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2500);
    }
  };

  return (
    <section aria-label="حمایت و همکاری تبلیغاتی" className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-4">
      {/* SPONSOR / AD NETWORK SLOT */}
      {siteConfig.adBannerEnabled && (
        <div
          id="nava-ad-slot-banner"
          className="lg:col-span-8 bg-[#17171B]/88 backdrop-blur-sm border border-[#E8E8EA]/12 rounded-3xl p-6 flex flex-col justify-between gap-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 text-right">
              <div className="w-11 h-11 rounded-2xl bg-[#F5B544]/18 border border-[#FFD08A]/30 text-[#FFD9A0] flex items-center justify-center shrink-0">
                <Megaphone className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[11px] text-[#C2C2C9]">
                  <span className="font-semibold text-[#F5B544]">جایگاه همراهان و اسپانسر نوا</span>
                  <span aria-hidden="true">·</span>
                  <span>حمایت از هنر</span>
                </div>
                <h3 className="text-sm font-bold text-[#F5F5F2] leading-relaxed">{sponsorTitle}</h3>
                <p className="text-xs text-[#C2C2C9] leading-relaxed">
                  تمام امکانات استودیوی نوا رایگان است و با مهرِ حامیان حوزه موسیقی و ادبیات سرپا می‌ماند.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-col items-stretch gap-2 shrink-0 self-start sm:self-center">
              <a
                href={contactUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-full bg-gradient-to-l from-[#F5B544] to-[#E8A33D] hover:from-[#FFD08A] hover:to-[#F5B544] text-[#F5F5F2] text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>رزرو تبلیغ — پشتیبانی تلگرام <span dir="ltr" className="font-mono">{contactHandle}</span></span>
              </a>
              <button
                type="button"
                onClick={() => setShowSponsorInfo((prev) => !prev)}
                className="px-4 py-1.5 rounded-full border border-[#E8E8EA]/15 hover:border-[#F5B544]/55 bg-[#101013]/80 text-[11px] font-semibold text-[#D9D9DE] transition whitespace-nowrap cursor-pointer"
              >
                {showSponsorInfo ? 'بستن مشخصات فنی' : 'مشخصات جایگاه بنر'}
              </button>
            </div>
          </div>

          {showSponsorInfo && (
            <div className="bg-[#101013]/85 border border-[#F5B544]/25 rounded-2xl p-4 text-xs text-[#D9D9DE] leading-relaxed space-y-2 text-right">
              <div className="flex items-center gap-1.5 text-[#F5B544] font-bold">
                <Mic2 className="w-4 h-4" />
                <span>آماده اتصال به شبکه تبلیغات یا بنر اسپانسر مستقیم:</span>
              </div>
              <p className="text-[#C2C2C9]">
                جایگاه‌های <span className="font-mono text-[#F5F5F2]">nava-ad-slot-leaderboard</span> و{' '}
                <span className="font-mono text-[#F5F5F2]">nava-ad-slot-banner</span> برای درج اسکریپت تبلیغاتی یا بنر مستقیم از پنل مدیریت آماده هستند. برای هماهنگی با پشتیبانی تلگرام به{' '}
                <a
                  href={contactUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  dir="ltr"
                  className="font-mono text-[#F5B544] hover:underline"
                >
                  {contactHandle}
                </a>{' '}
                پیام دهید.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ORGANIC GROWTH / SHARE CARD */}
      <div
        className={`${
          siteConfig.adBannerEnabled ? 'lg:col-span-4' : 'lg:col-span-12'
        } bg-gradient-to-br from-[#281A30]/92 to-[#311C2E]/92 border border-[#F5B544]/25 rounded-3xl p-6 flex flex-col justify-between gap-4 text-right`}
      >
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F5B544]">
            <Sparkles className="w-4 h-4" />
            <span>همه‌چیز رایگان برای همه</span>
          </div>
          <h3 className="font-poem text-xl font-bold text-[#F5F5F2]">محفل نوا در شبکه‌های اجتماعی</h3>
          <p className="text-xs text-[#D9D9DE] leading-relaxed">
            آثار برتر (+۹۰) در رادیو، تلگرام، اینستاگرام و یوتیوب نوا منتشر می‌شوند. به جمع صمیمی «نوا» بپیوند.
          </p>
        </div>

        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <a
              href={TELEGRAM_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 rounded-full bg-[#229ED9]/90 hover:bg-[#229ED9] text-white text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>کانال تلگرام نوا</span>
            </a>

            <a
              href={INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 rounded-full bg-gradient-to-l from-[#F5B544] to-[#F5B544] hover:opacity-90 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Instagram className="w-4 h-4" />
              <span>اینستاگرام نوا</span>
            </a>

            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 rounded-full bg-rose-600/85 hover:bg-rose-500 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Youtube className="w-4 h-4" />
              <span>پادکست یوتیوب</span>
            </a>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleInviteFriends}
              className="py-2 px-3 rounded-full bg-gradient-to-l from-[#F5B544] to-[#E8A33D] hover:from-[#FFD08A] hover:to-[#F5B544] text-[#F5F5F2] text-[11px] font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {linkCopied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>کپی شد</span>
                </>
              ) : (
                <>
                  <Share2 className="w-3.5 h-3.5" />
                  <span>اشتراک سایت</span>
                </>
              )}
            </button>

            <a
              href={contactUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2 px-3 rounded-full bg-[#101013]/80 hover:bg-[#26262C] border border-[#E8E8EA]/15 text-[#E8E8EA] text-[11px] font-semibold transition flex items-center justify-center gap-1 whitespace-nowrap"
            >
              <span dir="ltr" className="font-mono text-[#F5B544]">
                {contactHandle}
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

