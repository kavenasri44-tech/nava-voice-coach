import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Download,
  Share2,
  Copy,
  Check,
  Send,
  MessageCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { AvatarMeta } from '../../shared/avatars';
import {
  GeneratedAvatarCard,
  generateAvatarShareCard,
} from '../utils/avatarCardGenerator';

interface AvatarShareModalProps {
  avatar: AvatarMeta | null;
  displayName: string;
  specialtyLabel?: string;
  xp?: number;
  currentStreak?: number;
  userId?: string | null;
  onClose: () => void;
  onShared?: () => void;
}

export default function AvatarShareModal({
  avatar,
  displayName,
  specialtyLabel,
  xp,
  currentStreak,
  userId,
  onClose,
  onShared,
}: AvatarShareModalProps) {
  const [card, setCard] = useState<GeneratedAvatarCard | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!avatar) {
      setCard(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setIsLoading(true);
    setError(null);

    generateAvatarShareCard({
      avatar,
      displayName,
      specialtyLabel,
      xp,
      currentStreak,
      userId,
    })
      .then((result) => {
        if (!cancelled) setCard(result);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'ساخت کارت اشتراک‌گذاری انجام نشد.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [avatar, displayName, specialtyLabel, xp, currentStreak, userId]);

  const handleDownload = () => {
    if (!card) return;
    const link = document.createElement('a');
    link.href = card.dataUrl;
    link.download = card.fileName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    onShared?.();
  };

  const handleCopyText = async () => {
    if (!card) return;
    try {
      await navigator.clipboard?.writeText(`${card.caption}\n${card.shareUrl}`);
    } catch {
      // Ignore clipboard permission errors
    }
    setCopied(true);
    onShared?.();
    setTimeout(() => setCopied(false), 2400);
  };

  const handleNativeShare = async () => {
    if (!card) return;
    if (!navigator.share) {
      handleDownload();
      return;
    }
    try {
      const file = new File([card.blob], card.fileName, { type: 'image/png' });
      const navWithFiles = navigator as Navigator & {
        canShare?: (data: ShareData) => boolean;
      };
      if (navWithFiles.canShare?.({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: `چهره‌نگاره ${avatar?.name ?? ''} در نوا`,
          text: `${card.caption}\n${card.shareUrl}`,
        });
      } else {
        await navigator.share({
          title: `چهره‌نگاره ${avatar?.name ?? ''} در نوا`,
          text: card.caption,
          url: card.shareUrl,
        });
      }
      onShared?.();
    } catch {
      // User dismissed native share sheet
    }
  };

  return (
    <AnimatePresence>
      {avatar && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="avatar-share-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#17171B] border border-white/15 rounded-2xl p-5 sm:p-6 space-y-4 text-right shadow-2xl max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div className="space-y-0.5">
                <h2
                  id="avatar-share-title"
                  className="text-base font-extrabold text-white flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-[#F5B544] shrink-0" />
                  <span>کارت اشتراک‌گذاری {avatar.name}</span>
                </h2>
                <p className="text-[11px] text-slate-400">
                  مناسب استوری، تلگرام و واتساپ با لینک مستقیم دعوت
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن پنجره"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="w-full aspect-[4/5] max-w-[300px] mx-auto rounded-2xl overflow-hidden bg-[#101013] border border-[#F5B544]/25 flex items-center justify-center">
              {isLoading ? (
                <div className="flex flex-col items-center gap-2 text-xs text-slate-400">
                  <Loader2 className="w-6 h-6 animate-spin text-[#F5B544]" />
                  <span>در حال ساخت کارت هنری...</span>
                </div>
              ) : error ? (
                <div className="p-4 text-center text-xs text-rose-300 leading-relaxed">
                  {error}
                </div>
              ) : card ? (
                <img
                  src={card.dataUrl}
                  alt={`کارت اشتراک‌گذاری چهره ${avatar.name}`}
                  className="w-full h-full object-contain"
                />
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!card}
                onClick={handleNativeShare}
                className="py-2.5 px-3 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] disabled:opacity-50 text-[#0A0A0C] text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>اشتراک‌گذاری سریع</span>
              </button>
              <button
                type="button"
                disabled={!card}
                onClick={handleDownload}
                className="py-2.5 px-3 rounded-xl bg-[#101013] hover:bg-white/10 disabled:opacity-50 border border-[#F5B544]/40 text-[#F5B544] text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 shrink-0" />
                <span>دانلود برای استوری</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={!card}
                onClick={handleCopyText}
                className="py-2 px-2.5 rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-50 border border-white/10 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1 transition cursor-pointer whitespace-nowrap"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'کپی شد' : 'کپی متن'}</span>
              </button>
              <a
                href={card?.telegramUrl || '#'}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onShared?.()}
                className={`py-2 px-2.5 rounded-xl bg-[#229ED9]/15 hover:bg-[#229ED9]/25 border border-[#229ED9]/35 text-[#7AD3FF] text-xs font-bold flex items-center justify-center gap-1 transition whitespace-nowrap ${
                  !card ? 'pointer-events-none opacity-50' : ''
                }`}
              >
                <Send className="w-3.5 h-3.5 shrink-0" />
                <span>تلگرام</span>
              </a>
              <a
                href={card?.whatsappUrl || '#'}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => onShared?.()}
                className={`py-2 px-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1 transition whitespace-nowrap ${
                  !card ? 'pointer-events-none opacity-50' : ''
                }`}
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>واتساپ</span>
              </a>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
