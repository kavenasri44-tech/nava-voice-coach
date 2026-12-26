import React, { useEffect } from 'react';
import { RefreshCw, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useRegisterSW } from 'virtual:pwa-register/react';

export default function PWAUpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      const checkForUpdates = () => {
        if (document.visibilityState === 'visible') {
          registration.update().catch(() => {});
        }
      };
      const intervalId = window.setInterval(checkForUpdates, 30 * 60 * 1000);
      document.addEventListener('visibilitychange', checkForUpdates);
      window.addEventListener('beforeunload', () => {
        window.clearInterval(intervalId);
        document.removeEventListener('visibilitychange', checkForUpdates);
      });
    },
  });

  useEffect(() => {
    if (!needRefresh) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setNeedRefresh(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [needRefresh, setNeedRefresh]);

  return (
    <AnimatePresence>
      {needRefresh && (
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.97 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#17171B]/95 backdrop-blur-md border border-[#F5B544]/50 text-[#F5F5F2] rounded-2xl px-4 py-3 shadow-2xl shadow-black/40 flex items-center gap-3 max-w-sm"
        >
          <RefreshCw className="w-4 h-4 text-[#F5B544] shrink-0" />
          <div className="text-right min-w-0">
            <p className="text-xs font-bold leading-snug">نسخه جدید نوا آماده است</p>
            <p className="text-[11px] text-[#C9B9C8] leading-snug">
              برای دریافت تازه‌ترین تغییرات به‌روزرسانی کنید.
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateServiceWorker(true)}
            className="px-3.5 py-1.5 rounded-full bg-gradient-to-l from-[#F5B544] to-[#C9852A] hover:from-[#F5B544] hover:to-[#F5B544] text-[#F5F5F2] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition"
          >
            به‌روزرسانی
          </button>
          <button
            type="button"
            onClick={() => setNeedRefresh(false)}
            aria-label="بستن اعلان به‌روزرسانی"
            className="p-1 text-[#C2C2C9] hover:text-[#F5F5F2] rounded-full transition cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
