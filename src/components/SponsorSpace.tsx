import React, { useState } from 'react';
import { Megaphone, Share2, Check, Mic2, Sparkles, Send, Youtube } from 'lucide-react';
import {
  TELEGRAM_CHANNEL_URL,
  TELEGRAM_SUPPORT_HANDLE,
  TELEGRAM_SUPPORT_URL,
  YOUTUBE_CHANNEL_URL,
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
          className="lg:col-span-8 bg-[#18161E] border border-white/10 rounded-2xl p-6 flex flex-col justify-between gap-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 text-right">
              <div className="w-11 h-11 rounded-xl bg-[#A238FF]/15 border border-[#A238FF]/30 text-[#C884FF] flex items-center justify-center shrink-0">
                <Megaphone className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-[11px] text-slate-400">
                  <span className="font-semibold text-[#C884FF]">جایگاه تبلیغات و اسپانسر نوا</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">SPONSORED BANNER</span>
                </div>
                <h3 className="text-sm font-bold text-white leading-relaxed">{sponsorTitle}</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  تمام امکانات استودیوی نوا رایگان است و هزینه‌های آن از طریق این جایگاه تبلیغاتی و حامیان حوزه موسیقی و صدا تامین می‌شود.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap sm:flex-col items-stretch gap-2 shrink-0 self-start sm:self-center">
              <a
                href={contactUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-full bg-[#A238FF] hover:bg-[#8E24F0] text-white text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>رزرو تبلیغ ({contactHandle})</span>
              </a>
              <button
                type="button"
                onClick={() => setShowSponsorInfo((prev) => !prev)}
                className="px-4 py-1.5 rounded-full border border-white/15 hover:border-[#A238FF] bg-[#0F0D13] text-[11px] font-semibold text-slate-300 transition whitespace-nowrap cursor-pointer"
              >
                {showSponsorInfo ? 'بستن مشخصات فنی' : 'مشخصات جایگاه بنر'}
              </button>
            </div>
          </div>

          {showSponsorInfo && (
            <div className="bg-[#0F0D13] border border-[#A238FF]/30 rounded-xl p-4 text-xs text-slate-300 leading-relaxed space-y-2 text-right">
              <div className="flex items-center gap-1.5 text-[#C884FF] font-bold">
                <Mic2 className="w-4 h-4" />
                <span>آماده اتصال به شبکه تبلیغات یا بنر اسپانسر مستقیم:</span>
              </div>
              <p className="text-slate-400">
                جایگاه‌های <span className="font-mono text-white">nava-ad-slot-leaderboard</span> و{' '}
                <span className="font-mono text-white">nava-ad-slot-banner</span> برای درج اسکریپت تبلیغاتی یا بنر مستقیم از پنل مدیریت آماده هستند. برای هماهنگی در تلگرام به{' '}
                <a
                  href={contactUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  dir="ltr"
                  className="font-mono text-[#C884FF] hover:underline"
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
        } bg-gradient-to-br from-[#18161E] to-[#1D1528] border border-[#A238FF]/30 rounded-2xl p-6 flex flex-col justify-between gap-4 text-right`}
      >
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C884FF]">
            <Sparkles className="w-4 h-4" />
            <span>همه‌چیز رایگان برای همه</span>
          </div>
          <h3 className="text-sm font-bold text-white">جامعه تلگرام و معرفی نوا به دوستان</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            آثار برتر (+۹۰) در رادیو و کانال تلگرام معرفی می‌شوند. به جمع اعضای «نوا» بپیوندید.
          </p>
        </div>

        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <a
              href={TELEGRAM_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 rounded-full bg-[#229ED9] hover:bg-[#1D8EC4] text-white text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              <span>کانال تلگرام نوا</span>
            </a>

            <a
              href={youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-3 rounded-full bg-rose-600/90 hover:bg-rose-500 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Youtube className="w-4 h-4" />
              <span>پادکست یوتیوب</span>
            </a>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleInviteFriends}
              className="py-2 px-3 rounded-full bg-[#A238FF] hover:bg-[#8E24F0] text-white text-[11px] font-bold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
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
              className="py-2 px-3 rounded-full bg-[#0F0D13] hover:bg-white/5 border border-white/15 text-slate-200 text-[11px] font-semibold transition flex items-center justify-center gap-1 whitespace-nowrap"
            >
              <span dir="ltr" className="font-mono text-[#C884FF]">
                {contactHandle}
              </span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

