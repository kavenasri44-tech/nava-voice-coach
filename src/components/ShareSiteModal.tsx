import React, { useState } from 'react';
import { X, Copy, Check, Share2, Send, MessageCircle, UserPlus, Instagram } from 'lucide-react';
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, deriveReferralCode } from '../config/community';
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

type ShareTemplateId = 'group' | 'story' | 'channel';

const SHARE_TEMPLATE_TABS: readonly { id: ShareTemplateId; label: string }[] = [
  { id: 'group', label: 'گروه‌ها (نظرخواهی)' },
  { id: 'story', label: 'استوری کوتاه' },
  { id: 'channel', label: 'معرفی کانال' },
];

export default function ShareSiteModal({
  isOpen,
  onClose,
  userId,
  displayName,
  alreadySharedToday = false,
  onShared,
}: ShareSiteModalProps) {
  const [copiedKey, setCopiedKey] = useState<'link' | 'text' | null>(null);
  const [templateId, setTemplateId] = useState<ShareTemplateId>('group');

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://studionava.ir';
  const refCode = userId ? deriveReferralCode(userId) : '';
  const shareUrl = refCode
    ? `${origin}/?ref=${encodeURIComponent(refCode)}&utm_source=referral&utm_medium=share`
    : `${origin}/?utm_source=referral&utm_medium=share`;
  const senderPrefix = displayName ? `من (${displayName}) ` : '';

  const templateMessages: Record<ShareTemplateId, string> = {
    group: [
      `سلام دوستان 🌿`,
      `یک استودیوی رایگان فارسی به نام «نوا» برای تمرین آواز، دکلمه، ساز و فال حافظ صوتی ساخته شده که با چهره‌نگاره‌های اختصاصی مشاهیر (حافظ، مولانا، سهراب، فروغ، شاملو، بتهوون و...) همراه است.`,
      `اگر فرصتی داشتید یک بار امتحانش کنید و نظرتان را درباره کیفیت و امکاناتش بگویید:`,
    ].join('\n'),
    story: [
      `${senderPrefix}روی «نوا» فال حافظ صوتی می‌گیرم و تابلوی صدای خودم را می‌سازم ✨`,
      `بین ۱۶ چهره‌نگاره ادبی و هنری ایرانی و جهان هم می‌شود پروفایل ساخت؛ کاملاً رایگان:`,
    ].join('\n'),
    channel: [
      `🎙️ استودیوی رایگان «نوا» — خانه شعر، آواز و ساز`,
      `• فال حافظ صوتی با ۵۰ غزل و کارت استوری`,
      `• ارزیابی هوشمند آواز، دکلمه و ساز`,
      `• ۱۶ چهره‌نگاره اختصاصی حافظ، فروغ، سهراب، شاملو و...`,
      `• بدون نیاز به نصب و کاملاً رایگان:`,
    ].join('\n'),
  };

  const shareMessage = templateMessages[templateId];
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
            className="w-full max-w-md bg-[#17171B] border border-white/15 rounded-2xl p-6 space-y-5 text-right shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-4">
              <div className="space-y-1">
                <h2 id="share-nava-title" className="text-base font-extrabold text-white flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-[#FFD9A0] shrink-0" />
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
              <div className="flex items-center gap-2 bg-[#101013] border border-white/15 rounded-xl p-1.5">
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
                  className="px-3.5 py-2 rounded-lg bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition"
                >
                  {copiedKey === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'link' ? 'کپی شد' : 'کپی لینک'}</span>
                </button>
              </div>
            </div>

            {/* Ready Invite Texts */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-300">متن آماده برای انتشار</span>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="text-[11px] font-semibold text-[#FFD9A0] hover:text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  {copiedKey === 'text' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedKey === 'text' ? 'متن کپی شد' : 'کپی متن کامل'}</span>
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {SHARE_TEMPLATE_TABS.map((tab) => {
                  const active = templateId === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setTemplateId(tab.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                        active
                          ? 'bg-[#F5B544]/25 border-[#FFD08A]/70 text-white'
                          : 'bg-[#101013] border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
              <div className="bg-[#101013] border border-white/10 rounded-xl p-3 text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                {shareMessage}
              </div>
            </div>

            {/* Quick Social Links (safe <a> tags, no window.open) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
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
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleCopyMessage()}
                title={`متن دعوت کپی می‌شود؛ در اینستاگرام ${INSTAGRAM_HANDLE} منتشرش کنید`}
                className="py-2.5 px-3 rounded-xl bg-[#F5B544]/15 hover:bg-[#F5B544]/25 border border-[#F5B544]/35 text-[#FFD08A] text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap transition"
              >
                <Instagram className="w-3.5 h-3.5 shrink-0" />
                <span>اینستاگرام</span>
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
              className="w-full py-3 px-4 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition"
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
