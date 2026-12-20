import React, { useState, useEffect, useRef } from 'react';
import { Mic, BookOpen, MessageSquare, Flame, Coffee, Trophy, Wind, Radio, AlertCircle, Music2, Download, SlidersHorizontal, User, ShieldCheck, Megaphone, Share2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import VoiceRecorder from './components/VoiceRecorder';
import AnalysisDashboard from './components/AnalysisDashboard';
import PracticeTexts, {
  PracticeSectionFilter,
  getFilteredPracticeTexts,
  getSectionFilterLabel,
} from './components/PracticeTexts';
import VoiceCoachChat from './components/VoiceCoachChat';
import WeeklyChallenge from './components/WeeklyChallenge';
import VocalTherapyGym from './components/VocalTherapyGym';
import RadioStation from './components/RadioStation';
import KaraokeStudio from './components/KaraokeStudio';
import InstrumentStudio from './components/InstrumentStudio';
import BrandShowcase, { UserPracticeStats } from './components/BrandShowcase';
import SponsorSpace from './components/SponsorSpace';
import AdBannerSlot from './components/AdBannerSlot';
import AuthModal, { AuthSuccessPayload } from './components/AuthModal';
import UserProfilePanel from './components/UserProfilePanel';
import AdminDashboard from './components/AdminDashboard';
import NavaLogo from './components/NavaLogo';
import PWAInstallButton from './components/PWAInstallButton';
import OfflineIndicator from './components/OfflineIndicator';
import ProgressReport from './components/ProgressReport';
import LogoKitModal from './components/LogoKitModal';
import StreakBar from './components/StreakBar';
import ShareSiteModal from './components/ShareSiteModal';
import {
  TELEGRAM_CHANNEL_URL,
  TELEGRAM_SUPPORT_HANDLE,
  TELEGRAM_SUPPORT_URL,
  YOUTUBE_CHANNEL_URL,
} from './config/community';
import { PracticeText, AnalysisResult, AnalysisHistoryEntry, UserProfile, RadioBroadcastTrack } from './types';
import { CORNER_WEEP_EXERCISES } from './data';
import { DEFAULT_SITE_CONFIG, sanitizeSafeUrl, SiteConfig } from '../shared/siteConfig';
import { DynamicPracticeItem, WeeklyContentBundle } from '../shared/adminAgent';
import {
  applyStreakActivity,
  createEmptyStreakState,
  getTodayDateKey,
  purchaseStreakFreeze,
  sanitizeStreakState,
  UserStreakState,
  XpActivityType,
} from '../shared/streak';

const STREAK_STORAGE_KEY = 'nava_streak_state';

function loadGuestStreak(): UserStreakState {
  try {
    const raw = localStorage.getItem(STREAK_STORAGE_KEY);
    if (!raw) return createEmptyStreakState();
    return sanitizeStreakState(JSON.parse(raw));
  } catch {
    return createEmptyStreakState();
  }
}

function saveGuestStreak(state: UserStreakState) {
  try {
    localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

function toPracticeText(item: DynamicPracticeItem): PracticeText {
  return {
    id: item.id,
    title: item.title,
    category: item.category,
    sectionGroup: item.sectionGroup,
    farsiCategory: item.farsiCategory,
    text: item.text,
    author: item.author,
    difficulty: item.difficulty,
    farsiDifficulty: item.farsiDifficulty,
    suggestedTempo: item.suggestedTempo,
    radioEligible: item.radioEligible,
    weekLabel: item.weekLabel,
    isWeeklyPick: item.isWeeklyPick ?? true,
  };
}

type StudioTab = 'practice' | 'instrument' | 'karaoke' | 'coach' | 'challenge' | 'breath' | 'radio' | 'profile' | 'admin';

const STATS_STORAGE_KEY = 'nava_user_stats';
const HISTORY_STORAGE_KEY = 'nava_analysis_history';
const GUEST_TRIAL_USED_KEY = 'nava_guest_trial_used';

function loadGuestTrialUsed(): boolean {
  try {
    return localStorage.getItem(GUEST_TRIAL_USED_KEY) === '1';
  } catch {
    return false;
  }
}

function loadAnalysisHistory(): AnalysisHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as AnalysisHistoryEntry[]) : [];
  } catch {
    return [];
  }
}

function loadUserStats(): UserPracticeStats {
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY);
    if (!raw) return { count: 0, bestScore: 0, lastScore: 0 };
    const parsed = JSON.parse(raw) as Partial<UserPracticeStats>;
    return {
      count: typeof parsed.count === 'number' ? parsed.count : 0,
      bestScore: typeof parsed.bestScore === 'number' ? parsed.bestScore : 0,
      lastScore: typeof parsed.lastScore === 'number' ? parsed.lastScore : 0,
    };
  } catch {
    return { count: 0, bestScore: 0, lastScore: 0 };
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('admin') === '1' || window.location.hash === '#admin') return 'admin';
      if (params.get('station')) return 'radio';
    }
    return 'practice';
  });
  const [selectedText, setSelectedText] = useState<PracticeText | null>(null);
  const [practiceSectionFilter, setPracticeSectionFilter] = useState<PracticeSectionFilter>('all');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [lastRecording, setLastRecording] = useState<{
    base64Audio: string;
    mimeType: string;
    durationSeconds: number;
  } | null>(null);
  const [userStats, setUserStats] = useState<UserPracticeStats>(loadUserStats);
  const [analysisHistory, setAnalysisHistory] = useState<AnalysisHistoryEntry[]>(loadAnalysisHistory);
  const [isLogoModalOpen, setIsLogoModalOpen] = useState(false);
  const [preferredCoachId, setPreferredCoachId] = useState<string | undefined>(undefined);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [userRadioTracks, setUserRadioTracks] = useState<RadioBroadcastTrack[]>([]);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [guestTrialUsed, setGuestTrialUsed] = useState<boolean>(loadGuestTrialUsed);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [weeklyContent, setWeeklyContent] = useState<WeeklyContentBundle | null>(null);
  const [streakState, setStreakState] = useState<UserStreakState>(loadGuestStreak);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isBuyingFreeze, setIsBuyingFreeze] = useState(false);
  const [xpToast, setXpToast] = useState<string | null>(null);
  const xpToastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showXpToast = (message: string) => {
    if (!message) return;
    setXpToast(message);
    if (xpToastTimerRef.current) clearTimeout(xpToastTimerRef.current);
    xpToastTimerRef.current = setTimeout(() => setXpToast(null), 3600);
  };

  useEffect(() => {
    return () => {
      if (xpToastTimerRef.current) clearTimeout(xpToastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    fetch('/api/site-config')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { config?: SiteConfig } | null) => {
        if (data?.config) {
          setSiteConfig(data.config);
        }
      })
      .catch(() => {});

    fetch('/api/content/active')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { weeklyContent?: WeeklyContentBundle | null } | null) => {
        if (data?.weeklyContent) {
          setWeeklyContent(data.weeklyContent);
        }
      })
      .catch(() => {});
  }, []);

  const weeklyPracticeItems: PracticeText[] = weeklyContent
    ? weeklyContent.sectionItems.map(toPracticeText)
    : [];
  const featuredWeeklyChallenge: PracticeText | null = weeklyContent?.featuredChallenge
    ? toPracticeText(weeklyContent.featuredChallenge)
    : null;

  const isAuthenticated = Boolean(currentUser && authToken);

  const recordStreakActivity = async (
    type: XpActivityType,
    opts?: { score?: number; isWeeklyChallenge?: boolean }
  ) => {
    if (authToken) {
      try {
        const res = await fetch('/api/auth/streak/event', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            type,
            score: opts?.score,
            isWeeklyChallenge: opts?.isWeeklyChallenge,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            streak?: UserStreakState;
            gainedXp?: number;
            message?: string;
          };
          if (data.streak) setStreakState(sanitizeStreakState(data.streak));
          if (data.gainedXp && data.gainedXp > 0 && data.message) {
            showXpToast(data.message);
          }
        }
      } catch {
        // Non-fatal network error
      }
      return;
    }

    setStreakState((prev) => {
      const result = applyStreakActivity(prev, {
        type,
        score: opts?.score,
        isWeeklyChallenge: opts?.isWeeklyChallenge,
      });
      saveGuestStreak(result.next);
      if (result.gainedXp > 0) {
        showXpToast(result.message);
      }
      return result.next;
    });
  };

  const handleBuyStreakFreeze = async () => {
    if (isBuyingFreeze) return;
    if (authToken) {
      setIsBuyingFreeze(true);
      try {
        const res = await fetch('/api/auth/streak/freeze', {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        const data = (await res.json()) as {
          streak?: UserStreakState;
          message?: string;
          error?: string;
        };
        if (res.ok && data.streak) {
          setStreakState(sanitizeStreakState(data.streak));
          showXpToast(data.message || 'محافظ استمرار فعال شد.');
        } else if (data.error) {
          showXpToast(data.error);
        }
      } catch {
        showXpToast('خطا در فعال‌سازی محافظ استمرار.');
      } finally {
        setIsBuyingFreeze(false);
      }
      return;
    }

    const bought = purchaseStreakFreeze(streakState);
    if (!bought.ok) {
      showXpToast(bought.error || 'امتیاز کافی ندارید.');
      return;
    }
    setStreakState(bought.next);
    saveGuestStreak(bought.next);
    showXpToast('یک محافظ استمرار (Streak Freeze) فعال شد.');
  };

  const markGuestTrialUsed = () => {
    setGuestTrialUsed(true);
    try {
      localStorage.setItem(GUEST_TRIAL_USED_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  const handleRecordingComplete = async (
    _audioBlob: Blob,
    base64Audio: string,
    mimeType: string,
    durationSeconds: number,
    overrideText?: PracticeText
  ) => {
    const targetText = overrideText ?? selectedText;
    if (overrideText) {
      setSelectedText(overrideText);
    }

    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysis(null);
    setLastRecording({ base64Audio, mimeType, durationSeconds });

    try {
      const response = await fetch('/api/analyze-audio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          base64Audio,
          mimeType,
          durationSeconds,
          practiceText: targetText,
          category: targetText ? targetText.category : 'voiceover',
        }),
      });

      if (!response.ok) {
        let serverError = 'سیستم ارزیابی با خطا مواجه شد. لطفاً اندازه صدای ضبط شده را کوتاه‌تر کرده و مجدداً امتحان کنید.';
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson?.error) serverError = errJson.error;
        } catch {
          // Use fallback error message
        }
        throw new Error(serverError);
      }

      const result = (await response.json()) as AnalysisResult;
      if (!isAuthenticated) {
        markGuestTrialUsed();
      }
      setAnalysis(result);
      if (typeof result.score_overall === 'number') {
        const entry: AnalysisHistoryEntry = {
          id: `hist-${Date.now()}`,
          date: new Date().toLocaleDateString('fa-IR'),
          title: targetText ? targetText.title : 'تمرین گفتار یا آواز آزاد',
          category: targetText ? targetText.category : 'voiceover',
          score_overall: result.score_overall,
          score_pitch: result.score_pitch,
          score_pacing: result.score_pacing,
          score_articulation: result.score_articulation,
          score_emotion: result.score_emotion,
          durationSeconds,
          radioQualified: Boolean(result.radioEligibilityToken),
        };
        setAnalysisHistory((prev) => {
          const next = [entry, ...prev].slice(0, 20);
          try {
            localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // Ignore storage quota issues
          }
          return next;
        });

        setUserStats((prev) => {
          const next: UserPracticeStats = {
            count: prev.count + 1,
            bestScore: Math.max(prev.bestScore, result.score_overall),
            lastScore: result.score_overall,
          };
          try {
            localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // Ignore storage quota issues
          }
          return next;
        });

        if (authToken) {
          fetch('/api/auth/history', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify(entry),
          }).catch(() => {});
        }

        const isWeekly = Boolean(
          targetText?.isWeeklyPick ||
            targetText?.id?.startsWith('challenge-') ||
            targetText?.id?.startsWith('weekly-challenge-')
        );
        recordStreakActivity('analysis', {
          score: result.score_overall,
          isWeeklyChallenge: isWeekly,
        });
      }
    } catch (err: unknown) {
      console.error('Analysis transmission error', err);
      const message = err instanceof Error ? err.message : 'خطا در برقراری ارتباط با سرور هوش مصنوعی.';
      setAnalysisError(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleClearHistory = () => {
    setAnalysisHistory([]);
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // Ignore
    }
    if (authToken) {
      fetch('/api/auth/history', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      }).catch(() => {});
    }
  };

  const handleAuthSuccess = (payload: AuthSuccessPayload) => {
    setAuthToken(payload.token);
    setCurrentUser(payload.user);
    setUserRadioTracks(payload.radioTracks);
    if (payload.streak) {
      setStreakState(sanitizeStreakState(payload.streak));
    }
    if (payload.history.length > 0) {
      setAnalysisHistory(payload.history);
      const best = Math.max(...payload.history.map((h) => h.score_overall));
      setUserStats({
        count: payload.history.length,
        bestScore: best,
        lastScore: payload.history[0].score_overall,
      });
    }
    setActiveTab('profile');
  };

  const handleRefreshAccount = async () => {
    if (!authToken) return;
    const res = await fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (res.status === 401) {
      setAuthToken(null);
      setCurrentUser(null);
      setUserRadioTracks([]);
      setStreakState(loadGuestStreak());
      setActiveTab('practice');
      return;
    }
    if (res.ok) {
      const data = (await res.json()) as {
        user: UserProfile;
        history: AnalysisHistoryEntry[];
        radioTracks: RadioBroadcastTrack[];
        streak?: UserStreakState;
      };
      setCurrentUser(data.user);
      setUserRadioTracks(Array.isArray(data.radioTracks) ? data.radioTracks : []);
      if (Array.isArray(data.history) && data.history.length > 0) {
        setAnalysisHistory(data.history);
      }
      if (data.streak) {
        setStreakState(sanitizeStreakState(data.streak));
      }
    }
  };

  const handleLogoutUser = () => {
    setAuthToken(null);
    setCurrentUser(null);
    setUserRadioTracks([]);
    setStreakState(loadGuestStreak());
    if (activeTab === 'profile') {
      setActiveTab('practice');
    }
  };

  const handleReset = () => {
    setAnalysis(null);
    setAnalysisError(null);
    setIsAnalyzing(false);
    setLastRecording(null);
  };

  const handleStepPracticeText = (direction: 'prev' | 'next' | 'random') => {
    const activePool =
      practiceSectionFilter === 'custom'
        ? getFilteredPracticeTexts('all', weeklyPracticeItems)
        : getFilteredPracticeTexts(practiceSectionFilter, weeklyPracticeItems);

    if (activePool.length === 0) return;

    if (practiceSectionFilter === 'custom') {
      setPracticeSectionFilter('all');
    }

    const currentIdx = selectedText ? activePool.findIndex((t) => t.id === selectedText.id) : -1;
    let nextIdx = 0;

    if (direction === 'next') {
      nextIdx = currentIdx >= 0 ? (currentIdx + 1) % activePool.length : 0;
    } else if (direction === 'prev') {
      nextIdx = currentIdx >= 0 ? (currentIdx - 1 + activePool.length) % activePool.length : activePool.length - 1;
    } else {
      if (activePool.length === 1) {
        nextIdx = 0;
      } else {
        do {
          nextIdx = Math.floor(Math.random() * activePool.length);
        } while (nextIdx === currentIdx);
      }
    }

    setSelectedText(activePool[nextIdx]);
  };

  const navigateToStudio = (tab: StudioTab) => {
    setActiveTab(tab);
    document.getElementById('studio-workspace')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div id="app-root" className="min-h-screen bg-[#0F0D13] text-white font-sans antialiased text-right selection:bg-[#A238FF]/30 pb-12">
      {/* CLEAN 3-ZONE TOP BAR */}
      <header className="border-b border-white/10 bg-[#0F0D13]/95 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#app-root"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-white hover:opacity-90 transition-opacity"
          >
            <NavaLogo size="sm" />
            <span className="text-lg font-black tracking-tight">نوا</span>
          </a>

          {/* Zone 2: Concise Navigation Links (6 clean links) */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <button
              type="button"
              onClick={() => navigateToStudio('practice')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'practice' ? 'text-white' : ''
              }`}
            >
              ضبط و سنجش
            </button>
            <button
              type="button"
              onClick={() => navigateToStudio('instrument')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'instrument' ? 'text-white' : ''
              }`}
            >
              ساز و موسیقی
            </button>
            <button
              type="button"
              onClick={() => navigateToStudio('karaoke')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'karaoke' ? 'text-white' : ''
              }`}
            >
              کارائوکه
            </button>
            <button
              type="button"
              onClick={() => navigateToStudio('coach')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'coach' ? 'text-white' : ''
              }`}
            >
              مربی هوشمند
            </button>
            <button
              type="button"
              onClick={() => navigateToStudio('breath')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'breath' ? 'text-white' : ''
              }`}
            >
              تنفس و تیونر
            </button>
            <button
              type="button"
              onClick={() => navigateToStudio('radio')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'radio' ? 'text-white' : ''
              }`}
            >
              رادیو +۹۰
            </button>
          </nav>

          {/* Zone 3: User Account, In-App PWA Install & Primary Free CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
            {currentUser ? (
              <button
                type="button"
                onClick={() => navigateToStudio('profile')}
                className={`px-3.5 py-2 rounded-full border text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === 'profile'
                    ? 'bg-[#A238FF]/20 border-[#A238FF] text-white'
                    : 'bg-[#18161E] border-white/15 hover:border-[#A238FF] text-slate-200'
                }`}
              >
                <User className="w-3.5 h-3.5 text-[#C884FF]" />
                <span className="max-w-[96px] truncate">{currentUser.displayName}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(true)}
                className="px-3.5 py-2 rounded-full bg-[#18161E] hover:bg-white/5 border border-white/15 text-xs font-bold text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-[#C884FF]" />
                <span>ورود / ثبت‌نام</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigateToStudio('practice')}
              className="px-4 sm:px-5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer bg-[#A238FF] hover:bg-[#8E24F0] text-white"
            >
              <Mic className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">شروع ضبط رایگان</span>
              <span className="sm:hidden">ضبط</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT WRAPPER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {activeTab === 'admin' ? (
          <AdminDashboard
            onBackToStudio={() => setActiveTab('practice')}
            onSiteConfigUpdated={setSiteConfig}
            onWeeklyContentPublished={setWeeklyContent}
          />
        ) : (
          <>
            {siteConfig.announcementEnabled && siteConfig.announcementText && (
              <div className="bg-[#18161E] border border-[#A238FF]/40 rounded-xl px-4 py-3 flex items-center gap-2.5 text-xs text-slate-200">
                <Megaphone className="w-4 h-4 text-[#C884FF] shrink-0" />
                <span className="leading-relaxed">{siteConfig.announcementText}</span>
              </div>
            )}

            {/* FOCUSED DEEZER-INSPIRED HERO & QUICK ENTRY */}
            <BrandShowcase
              onStartPractice={() => navigateToStudio('practice')}
              onNavigateTab={navigateToStudio}
              stats={userStats}
            />

            <StreakBar
              streak={streakState}
              isAuthenticated={isAuthenticated}
              onOpenProfileOrAuth={() => {
                if (isAuthenticated) {
                  navigateToStudio('profile');
                } else {
                  setIsAuthModalOpen(true);
                }
              }}
              onOpenShare={() => setIsShareModalOpen(true)}
              onBuyFreeze={handleBuyStreakFreeze}
              isBuyingFreeze={isBuyingFreeze}
            />

            {/* RESPONSIVE TAB WORKSPACE SELECTOR */}
            <div id="studio-workspace" className="scroll-mt-20 flex items-center justify-start md:justify-center border-b border-white/10 pb-4 overflow-x-auto scrollbar-thin">
          <div className="bg-[#18161E] border border-white/10 p-1.5 rounded-full flex items-center gap-1 text-xs font-semibold shrink-0">
            {(
              [
                { id: 'practice', label: 'ضبط و سنجش', icon: <BookOpen className="w-4 h-4" /> },
                { id: 'instrument', label: 'ساز و موسیقی', icon: <SlidersHorizontal className="w-4 h-4 text-sky-400" /> },
                { id: 'karaoke', label: 'استودیوی کارائوکه', icon: <Music2 className="w-4 h-4 text-[#C884FF]" /> },
                { id: 'coach', label: 'مربی هوشمند', icon: <MessageSquare className="w-4 h-4" /> },
                { id: 'breath', label: 'تنفس و تیونر آواز', icon: <Wind className="w-4 h-4 text-emerald-400" /> },
                { id: 'radio', label: 'رادیو نوا (+۹۰)', icon: <Radio className="w-4 h-4 text-rose-400" /> },
                { id: 'challenge', label: 'چالش هفتگی', icon: <Trophy className="w-4 h-4 text-amber-400" /> },
              ] as const
            ).map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`relative px-4 py-2 rounded-full transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive ? 'text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="studioActiveTab"
                      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#A238FF]"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-1.5">
                    {tab.icon}
                    <span>{tab.label}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* WORKSPACE AREA */}
        <AnimatePresence mode="wait">
          {activeTab === 'practice' ? (
            <motion.div
              key="practice-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* WARMUPS SECTION */}
                <div className="lg:col-span-1 space-y-6">
                  <div className="bg-[#18161E] border border-white/10 rounded-2xl p-5 relative overflow-hidden">
                    <h3 className="text-sm font-bold text-[#C884FF] mb-3 flex items-center gap-1.5">
                      <Coffee className="w-4 h-4 text-[#C884FF]" />
                      <span>قوانین بهداشت و سلامت حنجره:</span>
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed text-right">
                      تارهای صوتی فیبرهایی عضلانی و بسیار ظریف هستند. پیش از شروع ضبط در استودیو، حتماً از آب ولرم یا دمنوش ملایم استفاده کنید و از نوشیدن مایعات خیلی سرد یا خیلی داغ پرهیز نمایید.
                    </p>
                  </div>

                  <div className="bg-[#18161E] border border-white/10 rounded-2xl p-5">
                    <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                      <Flame className="w-4 h-4 text-[#C884FF]" />
                      <span>ورزش‌های اولیه گرم‌کردن حنجره:</span>
                    </h3>
                    <div className="space-y-3">
                      {CORNER_WEEP_EXERCISES.map((item, idx) => (
                        <div key={idx} className="bg-[#0F0D13] border border-white/10 p-3.5 rounded-xl hover:border-white/20 transition">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <h4 className="text-xs font-bold text-white">{item.title}</h4>
                            <span className="text-[11px] font-medium text-[#C884FF] tabular-nums shrink-0">
                              {item.duration}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed mt-1 text-right">{item.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* RECORDER PANEL */}
                <div className="lg:col-span-2 space-y-6">
                  <VoiceRecorder
                    onRecordingComplete={handleRecordingComplete}
                    onReset={handleReset}
                    selectedText={selectedText}
                    sectionLabel={getSectionFilterLabel(practiceSectionFilter)}
                    onStepText={handleStepPracticeText}
                    onClearText={() => setSelectedText(null)}
                    isAuthenticated={isAuthenticated}
                    guestTrialUsed={guestTrialUsed}
                    onRequireAuth={() => setIsAuthModalOpen(true)}
                  />

                  <AnimatePresence mode="wait">
                    {isAnalyzing && (
                      <motion.div
                        key="loading-analysis"
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                      >
                        <AnalysisDashboard
                          analysis={{} as AnalysisResult}
                          isLoading={true}
                          onRetake={handleReset}
                        />
                      </motion.div>
                    )}

                    {analysis && !isAnalyzing && (
                      <motion.div
                        key="ready-analysis"
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                      >
                        <AnalysisDashboard
                          analysis={analysis}
                          isLoading={false}
                          selectedText={selectedText}
                          recording={lastRecording}
                          defaultPerformerName={currentUser?.displayName}
                          userToken={authToken}
                          onRadioSubmitted={(track) => setUserRadioTracks((prev) => [track, ...prev])}
                          onRetake={handleReset}
                          onOpenRadio={() => navigateToStudio('radio')}
                        />
                      </motion.div>
                    )}

                    {analysisError && !isAnalyzing && (
                      <motion.div
                        key="error-analysis"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="bg-rose-500/10 border border-rose-500/25 rounded-xl p-5 text-rose-300 text-xs text-right leading-relaxed flex items-center gap-2 justify-center"
                      >
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                        <span>{analysisError}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <PracticeTexts
                selectedText={selectedText}
                sectionFilter={practiceSectionFilter}
                onSectionFilterChange={setPracticeSectionFilter}
                onSelect={setSelectedText}
                onStepText={handleStepPracticeText}
                extraTexts={weeklyPracticeItems}
              />

              <ProgressReport
                history={analysisHistory}
                onClearHistory={handleClearHistory}
              />
            </motion.div>
          ) : activeTab === 'instrument' ? (
            <motion.div
              key="instrument-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
            >
              <InstrumentStudio
                onRecordingComplete={(blob, base64, mimeType, duration, piece) => {
                  recordStreakActivity('instrument');
                  handleRecordingComplete(blob, base64, mimeType, duration, piece);
                }}
                onReset={handleReset}
                onOpenCoach={() => {
                  setPreferredCoachId('coach-4');
                  navigateToStudio('coach');
                }}
                isAuthenticated={isAuthenticated}
                guestTrialUsed={guestTrialUsed}
                onRequireAuth={() => setIsAuthModalOpen(true)}
              />

              <AnimatePresence mode="wait">
                {isAnalyzing && (
                  <motion.div
                    key="loading-instrument-analysis"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                  >
                    <AnalysisDashboard
                      analysis={{} as AnalysisResult}
                      isLoading={true}
                      selectedText={selectedText}
                      onRetake={handleReset}
                    />
                  </motion.div>
                )}

                {analysis && !isAnalyzing && (
                  <motion.div
                    key="ready-instrument-analysis"
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -15 }}
                  >
                    <AnalysisDashboard
                      analysis={analysis}
                      isLoading={false}
                      selectedText={selectedText}
                      recording={lastRecording}
                      defaultPerformerName={currentUser?.displayName}
                      userToken={authToken}
                      onRadioSubmitted={(track) => setUserRadioTracks((prev) => [track, ...prev])}
                      onRetake={handleReset}
                      onOpenRadio={() => navigateToStudio('radio')}
                    />
                  </motion.div>
                )}

                {analysisError && !isAnalyzing && (
                  <motion.div
                    key="error-instrument-analysis"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="bg-rose-500/10 border border-rose-500/25 rounded-xl p-5 text-rose-300 text-xs text-right leading-relaxed flex items-center gap-2 justify-center"
                  >
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{analysisError}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <ProgressReport
                history={analysisHistory}
                onClearHistory={handleClearHistory}
              />
            </motion.div>
          ) : activeTab === 'karaoke' ? (
            <motion.div
              key="karaoke-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <KaraokeStudio
                selectedText={selectedText}
                onRecordingComplete={(blob, base64, mimeType, duration, piece) => {
                  recordStreakActivity('karaoke');
                  navigateToStudio('practice');
                  handleRecordingComplete(blob, base64, mimeType, duration, piece);
                }}
                isAuthenticated={isAuthenticated}
                guestTrialUsed={guestTrialUsed}
                onRequireAuth={() => setIsAuthModalOpen(true)}
              />
            </motion.div>
          ) : activeTab === 'coach' ? (
            <motion.div
              key="coach-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <VoiceCoachChat initialCoachId={preferredCoachId} />
            </motion.div>
          ) : activeTab === 'challenge' ? (
            <motion.div
              key="challenge-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <WeeklyChallenge
                featuredChallenge={featuredWeeklyChallenge}
                weeklyTip={weeklyContent?.weeklyTip || ''}
                onSelectChallengeText={(text) => {
                  setSelectedText(text);
                  navigateToStudio('practice');
                }}
              />
            </motion.div>
          ) : activeTab === 'breath' ? (
            <motion.div
              key="breath-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <VocalTherapyGym onBreathComplete={() => recordStreakActivity('breath')} />
            </motion.div>
          ) : activeTab === 'profile' && currentUser && authToken ? (
            <motion.div
              key="profile-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <UserProfilePanel
                user={currentUser}
                token={authToken}
                history={analysisHistory}
                radioTracks={userRadioTracks}
                streak={streakState}
                onBuyFreeze={handleBuyStreakFreeze}
                isBuyingFreeze={isBuyingFreeze}
                onOpenShare={() => setIsShareModalOpen(true)}
                onProfileUpdated={setCurrentUser}
                onRefreshAccount={handleRefreshAccount}
                onClearHistory={handleClearHistory}
                onLogout={handleLogoutUser}
                onOpenRadio={() => navigateToStudio('radio')}
              />
            </motion.div>
          ) : (
            <motion.div
              key="radio-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <RadioStation />
            </motion.div>
          )}
        </AnimatePresence>

        {/* PRIMARY HORIZONTAL AD BANNER SLOT */}
        <AdBannerSlot slotId="nava-ad-slot-leaderboard" variant="leaderboard" siteConfig={siteConfig} />

        {/* NON-INTRUSIVE AD / SPONSOR & SHARE GROWTH SECTION */}
        <SponsorSpace siteConfig={siteConfig} onOpenShare={() => setIsShareModalOpen(true)} />
          </>
        )}
      </main>

      {/* QUIET FOOTER */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
        <p>نوا · تنها نواست که می‌ماند — مربی رایگان آواز، بیان و ساز</p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <a
            href={TELEGRAM_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#7AD3FF] hover:text-white transition font-semibold"
          >
            کانال تلگرام نوا
          </a>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <a
            href={sanitizeSafeUrl(siteConfig.youtubeChannelUrl, YOUTUBE_CHANNEL_URL) || YOUTUBE_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-rose-400 hover:text-white transition font-semibold"
          >
            کانال یوتیوب نوا
          </a>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <a
            href={sanitizeSafeUrl(siteConfig.adContactUrl, TELEGRAM_SUPPORT_URL) || TELEGRAM_SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="font-mono text-[#C884FF] hover:text-white transition"
          >
            {siteConfig.adContactHandle || TELEGRAM_SUPPORT_HANDLE}
          </a>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <button
            type="button"
            onClick={() => setIsShareModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-emerald-400 hover:text-white transition font-semibold cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>معرفی به دوستان</span>
          </button>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <button
            type="button"
            onClick={() => setIsLogoModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-[#C884FF] hover:text-white transition font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>دانلود لوگو</span>
          </button>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <button
            type="button"
            onClick={() => {
              setActiveTab('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`inline-flex items-center gap-1.5 transition font-semibold cursor-pointer ${
              activeTab === 'admin' ? 'text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-[#C884FF]" />
            <span>پنل مدیریت</span>
          </button>
        </div>
      </footer>

      <AuthModal
        isOpen={isAuthModalOpen}
        guestStreak={streakState}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={handleAuthSuccess}
      />
      <ShareSiteModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        userId={currentUser?.id}
        displayName={currentUser?.displayName}
        alreadySharedToday={
          streakState.daily.dateKey === getTodayDateKey() && streakState.daily.shareDone
        }
        onShared={() => recordStreakActivity('share_site')}
      />
      <LogoKitModal isOpen={isLogoModalOpen} onClose={() => setIsLogoModalOpen(false)} />
      <AnimatePresence>
        {xpToast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-5 left-5 z-50 bg-[#18161E] border border-[#A238FF]/50 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-2xl flex items-center gap-2 max-w-xs"
          >
            <Flame className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="leading-relaxed">{xpToast}</span>
          </motion.div>
        )}
      </AnimatePresence>
      <OfflineIndicator />
    </div>
  );
}
