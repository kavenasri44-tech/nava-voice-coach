import React, { useEffect, useState } from 'react';
import { X, Download, Send, Share2, Loader2, Check } from 'lucide-react';
import {
  generateRadioGraphicCard,
  GeneratedRadioCard,
  RadioCardPayload,
} from '../utils/radioCardGenerator';
import { TELEGRAM_CHANNEL_URL } from '../config/community';

interface RadioCardModalProps {
  payload: RadioCardPayload | null;
  onClose: () => void;
}

export default function RadioCardModal({ payload, onClose }: RadioCardModalProps) {
  const [card, setCard] = useState<GeneratedRadioCard | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sharedOk, setSharedOk] = useState(false);

  useEffect(() => {
    if (!payload) {
      setCard(null);
      return;
    }

    let cancelled = false;
    setIsGenerating(true);
    setError(null);
    setSharedOk(false);

    generateRadioGraphicCard(payload)
      .then((res) => {
        if (!cancelled) setCard(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'خطا در ساخت کارت گرافیکی.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsGenerating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [payload]);

  if (!payload) return null;

  const canShareFiles = (() => {
    if (!card || typeof navigator === 'undefined' || !navigator.canShare) return false;
    try {
      const file = new File([card.blob], card.fileName, { type: 'image/png' });
      return navigator.canShare({ files: [file] });
    } catch {
      return false;
    }
  })();

  const handleNativeFileShare = async () => {
    if (!card) return;
    try {
      const file = new File([card.blob], card.fileName, { type: 'image/png' });
      if (navigator.share) {
        await navigator.share({
          title: `رادیو نوا - ${payload.title}`,
          text: `${card.caption}\n${card.shareUrl}`,
          files: [file],
        });
        setSharedOk(true);
      }
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="کارت گرافیکی اشتراک‌گذاری رادیو نوا"
    >
      <div className="bg-[#17171B] border border-white/15 rounded-2xl max-w-md w-full p-5 space-y-4 text-right shadow-2xl max-h-[92vh] overflow-y-auto scrollbar-thin">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <h4 className="text-sm font-bold text-white">کارت گرافیکی پخش در رادیو نوا</h4>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer"
            aria-label="بستن"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isGenerating ? (
          <div className="h-80 flex flex-col items-center justify-center gap-3 text-xs text-slate-300">
            <Loader2 className="w-6 h-6 animate-spin text-[#FFD9A0]" />
            <span>در حال طراحی کارت گرافیکی با کیفیت بالا...</span>
          </div>
        ) : error ? (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            {error}
          </div>
        ) : card ? (
          <>
            <div className="rounded-xl overflow-hidden border border-white/10 bg-[#101013]">
              <img
                src={card.dataUrl}
                alt={`کارت رادیو نوا - ${payload.performerName}`}
                className="w-full h-auto block"
              />
            </div>

            <div className="space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={card.dataUrl}
                  download={card.fileName}
                  className="px-4 py-2.5 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold flex items-center justify-center gap-2 transition whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>دانلود تصویر کارت</span>
                </a>

                <a
                  href={card.telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 rounded-full bg-[#229ED9] hover:bg-[#1D8EC4] text-white text-xs font-bold flex items-center justify-center gap-2 transition whitespace-nowrap shrink-0"
                >
                  <Send className="w-4 h-4" />
                  <span>ارسال در تلگرام</span>
                </a>
              </div>

              {canShareFiles && (
                <button
                  type="button"
                  onClick={handleNativeFileShare}
                  className="w-full px-4 py-2.5 rounded-full bg-[#101013] hover:bg-white/5 border border-white/15 text-slate-200 text-xs font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  {sharedOk ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-300">کارت آماده اشتراک‌گذاری شد</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-4 h-4 text-[#FFD9A0]" />
                      <span>ارسال مستقیم تصویر کارت (تلگرام / اینستاگرام)</span>
                    </>
                  )}
                </button>
              )}

              <a
                href={TELEGRAM_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full px-4 py-2.5 rounded-full bg-[#229ED9]/15 hover:bg-[#229ED9]/25 border border-[#229ED9]/40 text-[#7AD3FF] text-xs font-bold flex items-center justify-center gap-2 transition"
              >
                <Send className="w-3.5 h-3.5" />
                <span>عضویت در کانال رسمی تلگرام رادیو نوا</span>
              </a>

              <p className="text-[11px] text-slate-400 text-center leading-relaxed">
                در کامپیوتر ابتدا «دانلود تصویر کارت» را بزنید و همزمان با «ارسال در تلگرام» لینک شنیدن را بفرستید؛ در موبایل دکمه سوم تصویر و متن را یکجا ارسال می‌کند.
              </p>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
