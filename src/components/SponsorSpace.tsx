import React, { useState } from 'react';
import { Megaphone, Share2, Check, Mic2, Sparkles } from 'lucide-react';

export default function SponsorSpace() {
  const [linkCopied, setLinkCopied] = useState(false);
  const [showSponsorInfo, setShowSponsorInfo] = useState(false);

  const handleInviteFriends = async () => {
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
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-[#C884FF]">حامی استودیوی رایگان نوا</span>
                <span className="text-[11px] text-slate-500 font-mono">SPONSORED SLOT</span>
              </div>
              <h3 className="text-sm font-bold text-white">
                جایگاه ویژه معرفی تجهیزات صدا، میکروفون و آموزشگاه‌های موسیقی و گویندگی
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                تمام امکانات «نوا» برای رشد جامعه گویندگان و خوانندگان به‌صورت ۱۰۰٪ رایگان ارائه می‌شود و از طریق اسپانسرهای حوزه صدا و شبکه تبلیغات پشتیبانی می‌گردد.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowSponsorInfo((prev) => !prev)}
            className="px-5 py-2.5 rounded-full border border-white/15 hover:border-[#A238FF] bg-[#0F0D13] text-xs font-bold text-white transition whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center"
          >
            {showSponsorInfo ? 'بستن جزئیات' : 'سفارش تبلیغ و اسپانسر'}
          </button>
        </div>

        {showSponsorInfo && (
          <div className="bg-[#0F0D13] border border-[#A238FF]/30 rounded-xl p-4 text-xs text-slate-300 leading-relaxed space-y-2 text-right">
            <div className="flex items-center gap-1.5 text-[#C884FF] font-bold">
              <Mic2 className="w-4 h-4" />
              <span>آماده اتصال به یکتانت، گوگل ادسنس یا اسپانسر مستقیم:</span>
            </div>
            <p className="text-slate-400">
              این کادر با شناسه <span className="font-mono text-white">nava-ad-slot-banner</span> برای قرارگیری اسکریپت بنر همسان (یکتانت / مدیااد / AdSense) یا بنر اسپانسرهای فروشگاه تجهیزات استودیویی طراحی شده است.
            </p>
          </div>
        )}
      </div>

      {/* ORGANIC GROWTH / SHARE CARD */}
      <div className="lg:col-span-4 bg-gradient-to-br from-[#18161E] to-[#1D1528] border border-[#A238FF]/30 rounded-2xl p-6 flex flex-col justify-between gap-4 text-right">
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C884FF]">
            <Sparkles className="w-4 h-4" />
            <span>همه‌چیز رایگان برای همه</span>
          </div>
          <h3 className="text-sm font-bold text-white">معرفی نوا به دوستان و همکاران</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            اگر تمرین با نوا برایتان مفید بود، لینک استودیو را با دوستان علاقه‌مند به آواز، پادکست و گویندگی به اشتراک بگذارید.
          </p>
        </div>

        <button
          type="button"
          onClick={handleInviteFriends}
          className="w-full py-2.5 px-4 rounded-full bg-[#A238FF] hover:bg-[#8E24F0] text-white text-xs font-bold transition flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          {linkCopied ? (
            <>
              <Check className="w-4 h-4" />
              <span>لینک دعوت کپی شد</span>
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4" />
              <span>اشتراک‌گذاری لینک سایت</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}
