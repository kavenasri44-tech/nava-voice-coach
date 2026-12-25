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
          className="lg:col-span-8 bg-[#221729]/88 backdrop-blur-sm border border-[#F3E6DA]/12 rounded-3xl p-6 flex flex-col justify-between gap-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 text-right">
              <div className="w-11 h-11 rounded-2xl bg-[#B84A69]/18 border border-[#E2859B]/30 text-[#F0B6C2] flex items-center justify-center shrink-0">
                <Megaphone className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[11px] text-[#B9A7B8]">
                  <span className="font-semibold text-[#E9BE82]">جایگاه همراهان و اسپانسر نوا</span>
                  <span aria-hidden="true">·</span>
                  <span>حمایت از هنر</span>
                </div>
                <h3 className="text-sm font-bold text-[#FAF3EA] leading-relaxed">{sponsorTitle}</h3>
                <p className="text-xs text-[#B9A7B8] leading-relaxed">
                  تمام امکانات استودیوی نوا رایگان است و با مهرِ حامیان حوزه موسیقی و ادبیات سرپا می‌ماند.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-col items-stretch gap-2 shrink-0 self-start sm:self-center">
              <a
                href={contactUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-full bg-gradient-to-l from-[#B84A69] to-[#B65678] hover:from-[#E2859B] hover:to-[#B84A69] text-[#FAF3EA] text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>رزرو تبلیغ — پشتیبانی تلگرام <span dir="ltr" className="font-mono">{contactHandle}</span></span>
              </a>
              <button
                type="button"
                onClick={() => setShowSponsorInfo((prev) => !prev)}
                className="px-4 py-1.5 rounded-full border border-[#F3E6DA]/15 hover:border-[#E9BE82]/55 bg-[#160F1C]/80 text-[11px] font-semibold text-[#D8CAD6] transition whitespace-nowrap cursor-pointer"
              >
                {showSponsorInfo ? 'بستن مشخصات فنی' : 'مشخصات جایگاه بنر'}
              </button>
            </div>
          </div>

          {showSponsorInfo && (
            <div className="bg-[#160F1C]/85 border border-[#E9BE82]/25 rounded-2xl p-4 text-xs text-[#D8CAD6] leading-relaxed space-y-2 text-right">
              <div className="flex items-center gap-1.5 text-[#E9BE82] font-bold">
                <Mic2 className="w-4 h-4" />
                <span>آماده اتصال به شبکه تبلیغات یا بنر اسپانسر مستقیم:</span>
              </div>
              <p className="text-[#B9A7B8]">
                جایگاه‌های <span className="font-mono text-[#FAF3EA]">nava-ad-slot-leaderboard</span> و{' '}
                <span className="font-mono text-[#FAF3EA]">nava-ad-slot-banner</span> برای درج اسکریپت تبلیغاتی یا بنر مستقیم از پنل مدیریت آماده هستند. برای هماهنگی با پشتیبانی تلگرام به{' '}
                <a
                  href={contactUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  dir="ltr"
                  className="font-mono text-[#E9BE82] hover:underline"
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
        } bg-gradient-to-br from-[#281A30]/92 to-[#311C2E]/92 border border-[#E9BE82]/25 rounded-3xl p-6 flex flex-col justify-between gap-4 text-right`}
      >
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E9BE82]">
            <Sparkles className="w-4 h-4" />
            <span>همه‌چیز رایگان برای همه</span>
          </div>
          <h3 className="font-poem text-xl font-bold text-[#FAF3EA]">محفل نوا در شبکه‌های اجتماعی</h3>
          <p className="text-xs text-[#D8CAD6] leading-relaxed">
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
              className="py-2.5 px-3 rounded-full bg-gradient-to-l from-[#B84A69] to-[#D66BA6] hover:opacity-90 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap"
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
              className="py-2 px-3 rounded-full bg-gradient-to-l from-[#B84A69] to-[#B65678] hover:from-[#E2859B] hover:to-[#B84A69] text-[#FAF3EA] text-[11px] font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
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
              className="py-2 px-3 rounded-full bg-[#160F1C]/80 hover:bg-[#33243B] border border-[#F3E6DA]/15 text-[#ECE1E8] text-[11px] font-semibold transition flex items-center justify-center gap-1 whitespace-nowrap"
            >
              <span dir="ltr" className="font-mono text-[#E9BE82]">
                {contactHandle}
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

