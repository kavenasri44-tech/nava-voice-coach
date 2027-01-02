import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, Share, PlusSquare, WifiOff, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useRegisterSW } from 'virtual:pwa-register/react';
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export default function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="px-4 py-2 rounded-full border border-white/20 hover:border-[#B84A69] bg-[#221729] text-xs font-bold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
      >
        <Download className="w-3.5 h-3.5 text-[#F0B6C2]" />
        <span>نصب اپلیکیشن</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="px-4 py-2 rounded-full border border-white/20 hover:border-[#B84A69] bg-[#221729] text-xs font-bold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-[#F0B6C2]" />
          <span>نصب در آیفون</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#221729] border border-white/15 p-6 text-right space-y-4 shadow-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">نصب اپلیکیشن نوا در آیفون و آیپد</h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
                  aria-label="بستن"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
                <div className="flex items-center gap-2.5 bg-[#160F1C] border border-white/10 p-3 rounded-xl">
                  <Share className="w-4 h-4 text-[#F0B6C2] shrink-0" />
                  <span>۱. در نوار پایین مرورگر Safari روی دکمه <strong>Share</strong> بزنید.</span>
                </div>
                <div className="flex items-center gap-2.5 bg-[#160F1C] border border-white/10 p-3 rounded-xl">
                  <PlusSquare className="w-4 h-4 text-[#F0B6C2] shrink-0" />
                  <span>۲. به پایین اسکرول کرده و گزینه <strong>Add to Home Screen</strong> را بزنید.</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2.5 rounded-full bg-[#B84A69] hover:bg-[#A03A58] text-white text-xs font-bold transition cursor-pointer"
              >
                متوجه شدم
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-full bg-[#221729] border border-amber-500/40 px-4 py-2 text-xs font-semibold text-amber-300 shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>حالت آفلاین — تمرین تنفس و متون در دسترس هستند</span>
    </div>
  );
}

export function PWAUpdateBanner() {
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
          className="fixed bottom-5 right-5 z-50 bg-[#221729]/95 backdrop-blur-md border border-[#E9BE82]/50 text-[#FAF3EA] rounded-2xl px-4 py-3 shadow-2xl shadow-black/40 flex items-center gap-3 max-w-sm"
        >
          <RefreshCw className="w-4 h-4 text-[#E9BE82] shrink-0" />
          <div className="text-right min-w-0">
            <p className="text-xs font-bold leading-snug">نسخه جدید نوا آماده است</p>
            <p className="text-[11px] text-[#C9B9C8] leading-snug">
              برای دریافت تازه‌ترین تغییرات به‌روزرسانی کنید.
            </p>
          </div>
          <button
            type="button"
            onClick={() => updateServiceWorker(true)}
            className="px-3.5 py-1.5 rounded-full bg-gradient-to-l from-[#B84A69] to-[#9E3B59] hover:from-[#CF627F] hover:to-[#B84A69] text-[#FAF3EA] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition"
          >
            به‌روزرسانی
          </button>
          <button
            type="button"
            onClick={() => setNeedRefresh(false)}
            aria-label="بستن اعلان به‌روزرسانی"
            className="p-1 text-[#B9A7B8] hover:text-[#FAF3EA] rounded-full transition cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

