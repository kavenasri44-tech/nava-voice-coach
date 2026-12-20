import React, { useState } from 'react';
import { X, Copy, Check, Share2, Send, MessageCircle, UserPlus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { XP_REWARDS } from '../../shared/streak';

interface ShareSiteModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId?: string | null;
  displayName?: string | null;
  alreadySharedToday?: boolean;
  onShared?: () => void;
}

export default function ShareSiteModal({
  isOpen,
  onClose,
  userId,
  displayName,
  alreadySharedToday = false,
  onShared,
}: ShareSiteModalProps) {
  const [copiedKey, setCopiedKey] = useState<'link' | 'text' | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://nava-voice-coach.kave-nasri44.workers.dev';
  const refCode = userId ? userId.slice(0, 8) : '';
  const shareUrl = refCode ? `${origin}/?ref=${encodeURIComponent(refCode)}` : origin;
  const senderPrefix = displayName ? `من (${displayName}) ` : 'من ';
  const shareMessage = `${senderPrefix}در استودیوی رایگان «نوا» روی آواز، دکلمه و ساز تمرین می‌کنم و از مربی هوشمند بازخورد می‌گیرم. تو هم با این لینک رایگان امتحان کن:`;
  const fullInviteText = `${shareMessage}\n${shareUrl}`;

  const telegramHref = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareMessage)}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(fullInviteText)}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareMessage)}&url=${encodeURIComponent(shareUrl)}`;

  const markCopiedAndReward = (key: 'link' | 'text') => {
    setCopiedKey(key);
    onShared?.();
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2400);
  };

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
    } catch {
      // Ignore clipboard permission errors
    }
    markCopiedAndReward('link');
  };

  const handleCopyMessage = async () => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(fullInviteText);
      }
    } catch {
      // Ignore clipboard permission errors
    }
    markCopiedAndReward('text');
  };

  const handleNativeShare = async () => {
    if (!navigator.share) {
      await handleCopyMessage();
      return;
    }
    try {
      await navigator.share({
        title: 'نوا · مربی رایگان آواز، بیان و ساز',
        text: shareMessage,
        url: shareUrl,
      });
      onShared?.();
    } catch {
      // User dismissed share sheet — do not award XP
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="share-nava-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#18161E] border border-white/15 rounded-2xl p-6 space-y-5 text-right shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
              <div className="space-y-1">
                <h2 id="share-nava-title" className="text-base font-extrabold text-white flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#C884FF] shrink-0" />
                  <span>اشتراک‌گذاری و معرفی نوا به دوستان</span>
                </h2>
                <p className="text-xs text-slate-400">
                  {alreadySharedToday
                    ? 'امتیاز اشتراک‌گذاری امروز شما ثبت شده است؛ هر زمان دوست داشتید لینک را بفرستید.'
                    : `با اشتراک‌گذاری لینک دعوت با دوستان، امروز ${XP_REWARDS.shareSite} امتیاز استمرار دریافت می‌کنید.`}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition shrink-0 cursor-pointer"
                aria-label="بستن پنجره اشتراک‌گذاری"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Link Box */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300">لینک دعوت اختصاصی</label>
              <div className="flex items-center gap-2 bg-[#0F0D13] border border-white/15 rounded-xl p-1.5">
                <input
                  type="text"
                  readOnly
                  dir="ltr"
                  value={shareUrl}
                  aria-label="لینک اشتراک‌گذاری سایت نوا"
                  className="flex-1 min-w-0 bg-transparent px-2.5 py-1.5 text-xs font-mono text-slate-200 outline-none"
                />
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="px-3.5 py-2 rounded-lg bg-[#A238FF] hover:bg-[#8E24F0] text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition"
                >
                  {copiedKey === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'link' ? 'کپی شد' : 'کپی لینک'}</span>
                </button>
              </div>
            </div>

            {/* Ready Invite Text */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300">متن آماده برای ارسال</span>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="text-[11px] font-semibold text-[#C884FF] hover:text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  {copiedKey === 'text' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'text' ? 'متن کپی شد' : 'کپی متن کامل'}</span>
                </button>
              </div>
              <div className="bg-[#0F0D13] border border-white/10 rounded-xl p-3 text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                {shareMessage}
              </div>
            </div>

            {/* Quick Social Links (safe <a> tags, no window.open) */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <a
                href={telegramHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onShared?.()}
                className="py-2.5 px-3 rounded-xl bg-[#229ED9]/15 hover:bg-[#229ED9]/25 border border-[#229ED9]/35 text-[#7AD3FF] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition"
              >
                <Send className="w-3.5 h-3.5 shrink-0" />
                <span>تلگرام</span>
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onShared?.()}
                className="py-2.5 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>واتساپ</span>
              </a>
              <a
                href={xHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onShared?.()}
                className="py-2.5 px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-slate-200 text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>ایکس</span>
              </a>
            </div>

            {/* Primary Native Share Action */}
            <button
              type="button"
              onClick={handleNativeShare}
              className="w-full py-3 px-4 rounded-full bg-[#A238FF] hover:bg-[#8E24F0] text-white text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span>اشتراک‌گذاری سریع در پیام‌رسان‌ها</span>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
