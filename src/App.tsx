import React, { Component, Suspense, lazy, useState, useEffect, useRef, useCallback } from 'react';
import { Flame, Coffee, AlertCircle, Share2, Download, Megaphone, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import VoiceRecorder from './components/VoiceRecorder';
import PracticeTexts, {
  PracticeSectionFilter,
  getFilteredPracticeTexts,
  getSectionFilterLabel,
} from './components/PracticeTexts';
import type { UserPracticeStats } from './components/BrandShowcase';
import SponsorSpace from './components/SponsorSpace';
import AdBannerSlot from './components/AdBannerSlot';
import type { AuthSuccessPayload } from './components/AuthModal';
import PWAUpdateBanner from './components/PWAUpdateBanner';
import OfflineIndicator from './components/OfflineIndicator';
import StreakBar from './components/StreakBar';
import PoeticAtmosphere from './components/PoeticAtmosphere';
import PoeticVerseRibbon from './components/PoeticVerseRibbon';
import type { FunHubMode } from './components/FunAndPoetryHub';
import { AudioPlayerProvider, useAudioPlayer } from './context/AudioPlayerContext';
import GlobalAudioPlayer from './components/GlobalAudioPlayer';
import {
  AppHeader,
  AppNavTab,
  MobileBottomNav,
  NavigationSidebar,
} from './components/AppShellChrome';
import DiscoverySidebar from './components/DiscoverySidebar';
import { DiscoverView } from './components/SocialHomeView';
import RedesignedHome from './components/RedesignedHome';
import PublicArtistProfile from './components/PublicArtistProfile';
import CommunityComposerModal from './components/CommunityComposerModal';
import type { CommunityCategoryFilter, CommunityPost } from '../shared/community';

const AnalysisDashboard = lazy(() => import('./components/AnalysisDashboard'));
const VoiceCoachChat = lazy(() => import('./components/VoiceCoachChat'));
const WeeklyChallenge = lazy(() => import('./components/WeeklyChallenge'));
const VocalTherapyGym = lazy(() => import('./components/VocalTherapyGym'));
const RadioStation = lazy(() => import('./components/RadioStation'));
const KaraokeStudio = lazy(() => import('./components/KaraokeStudio'));
const InstrumentStudio = lazy(() => import('./components/InstrumentStudio'));
const AuthModal = lazy(() => import('./components/AuthModal'));
const UserProfilePanel = lazy(() => import('./components/UserProfilePanel'));
const AdminDashboard = lazy(() => import('./components/AdminDashboard'));
const ProgressReport = lazy(() => import('./components/ProgressReport'));
const LogoKitModal = lazy(() => import('./components/LogoKitModal'));
const ShareSiteModal = lazy(() => import('./components/ShareSiteModal'));
const FunAndPoetryHub = lazy(() => import('./components/FunAndPoetryHub'));
const CommunityHub = lazy(() => import('./components/CommunityHub'));
const LexiconPublicPage = lazy(() => import('./components/LexiconPublicPage'));

function parsePronunciationRoute(pathname: string): {
  isLexiconRoute: boolean;
  slug: string | null;
  viewMode: 'lexicon' | 'control-center';
} {
  if (pathname === '/control-center' || pathname === '/control-center/') {
    return { isLexiconRoute: true, slug: null, viewMode: 'control-center' };
  }
  if (pathname === '/pronunciation' || pathname === '/pronunciation/') {
    return { isLexiconRoute: true, slug: null, viewMode: 'lexicon' };
  }
  const m = pathname.match(/^\/pronunciation\/([^/]+)\/?$/);
  if (m) {
    try {
      return { isLexiconRoute: true, slug: decodeURIComponent(m[1]), viewMode: 'lexicon' };
    } catch {
      return { isLexiconRoute: true, slug: null, viewMode: 'lexicon' };
    }
  }
  return { isLexiconRoute: false, slug: null, viewMode: 'lexicon' };
}

function TabLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-[#16161A] border border-[#2A2A30] rounded-2xl p-8 sm:p-10 flex flex-col items-center justify-center gap-3 min-h-[220px]"
    >
      <div className="w-8 h-8 rounded-full border-2 border-[#F5B544]/30 border-t-[#F5B544] animate-spin" />
      <p className="text-xs text-[#B9B9C0]">در حال آماده‌سازی بخش...</p>
    </div>
  );
}

class RadioErrorBoundary extends Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  declare props: { children: React.ReactNode };
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: unknown) {
    console.error('Radio section failed to render:', error);
  }
  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div role="alert" className="bg-[#16161A] border border-rose-500/35 rounded-2xl p-6 sm:p-8 text-center space-y-3">
        <h2 className="text-base font-extrabold text-[#F5F5F2]">رادیو نوا بارگذاری نشد</h2>
        <p className="text-xs text-[#B9B9C0] leading-6">
          در نمایش بخش رادیو خطایی رخ داد. اتصال اینترنت را بررسی کنید و دوباره تلاش کنید؛ بقیه بخش‌های سایت در دسترس‌اند.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold cursor-pointer"
        >
          تلاش دوباره
        </button>
      </div>
    );
  }
}

function RadioLoadingFallback() {
  return (
    <div role="status" aria-live="polite" className="bg-[#16161A] border border-[#2A2A30] rounded-2xl p-6 space-y-4">
      <p className="text-xs text-[#B9B9C0]">در حال بارگذاری رادیو نوا...</p>
      <div className="animate-pulse space-y-3" aria-hidden="true">
        <div className="h-5 w-2/3 rounded-lg bg-[#2A2A30]/70" />
        <div className="h-4 w-1/2 rounded-lg bg-[#2A2A30]/50" />
        <div className="h-28 rounded-2xl bg-[#0A0A0C]/80 border border-[#2A2A30]/60" />
        <div className="h-10 w-44 rounded-xl bg-[#2A2A30]/60" />
      </div>
    </div>
  );
}

import {
  TELEGRAM_CHANNEL_URL,
  TELEGRAM_SUPPORT_HANDLE,
  TELEGRAM_SUPPORT_URL,
  YOUTUBE_CHANNEL_URL,
  INSTAGRAM_URL,
} from './config/community';
import { PracticeText, AnalysisResult, AnalysisHistoryEntry, UserProfile, RadioBroadcastTrack } from './types';
import { CORNER_WEEP_EXERCISES, PRACTICE_TEXTS } from './data';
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

type StudioTab = AppNavTab;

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
  const [lexiconRoute, setLexiconRoute] = useState<{
    isLexiconRoute: boolean;
    slug: string | null;
    viewMode: 'lexicon' | 'control-center';
  }>(() => {
    if (typeof window === 'undefined') return { isLexiconRoute: false, slug: null, viewMode: 'lexicon' };
    return parsePronunciationRoute(window.location.pathname);
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => setLexiconRoute(parsePronunciationRoute(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateLexiconPath = useCallback((path: string) => {
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', path);
      const qIdx = path.indexOf('?');
      const pathnameOnly = qIdx === -1 ? path : path.slice(0, qIdx);
      setLexiconRoute(parsePronunciationRoute(pathnameOnly));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  if (lexiconRoute.isLexiconRoute) {
    return (
      <Suspense fallback={<TabLoadingFallback />}>
        <LexiconPublicPage
          initialSlug={lexiconRoute.slug}
          viewMode={lexiconRoute.viewMode}
          onNavigatePath={navigateLexiconPath}
          onBackToStudio={() => navigateLexiconPath('/')}
        />
      </Suspense>
    );
  }

  return (
    <AudioPlayerProvider>
      <NavaAppShell />
    </AudioPlayerProvider>
  );
}

function NavaAppShell() {
  const { currentTrack, isPlaying, playTrack } = useAudioPlayer();
  const [activeTab, setActiveTab] = useState<StudioTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const path = window.location.pathname.replace(/\/+$/, '') || '/';
      const pathTabs: Record<string, StudioTab> = {
        '/hafez': 'fun',
        '/voice-card': 'fun',
        '/challenge': 'challenge',
        '/studio': 'practice',
        '/coaches': 'coach',
        '/radio': 'radio',
        '/community': 'community',
        '/discover': 'discover',
        '/karaoke': 'karaoke',
        '/voice-warmup': 'breath',
      };
      if (pathTabs[path]) return pathTabs[path];
      if (path.startsWith('/radio/episode/')) return 'radio';
      if (params.get('admin') === '1' || window.location.hash === '#admin') return 'admin';
      if (params.get('community') === '1' || window.location.hash === '#community') return 'community';
      if (params.get('fun')) return 'fun';
      if (params.get('station')) return 'radio';
      const tabParam = params.get('tab');
      if (
        tabParam &&
        ['home', 'discover', 'community', 'karaoke', 'challenge', 'practice', 'coach', 'radio', 'profile', 'instrument', 'breath', 'fun'].includes(tabParam)
      ) {
        return tabParam as StudioTab;
      }
    }
    return 'home';
  });
  const [funMode, setFunMode] = useState<FunHubMode>(() => {
    if (typeof window !== 'undefined') {
      const funParam = new URLSearchParams(window.location.search).get('fun');
      if (funParam === 'art' || funParam === 'vibe' || funParam === 'hafez') return funParam;
      const path = window.location.pathname.replace(/\/+$/, '');
      if (path === '/voice-card') return 'vibe';
      if (path === '/hafez') return 'hafez';
    }
    return 'hafez';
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
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>([]);
  const [loadingCommunity, setLoadingCommunity] = useState(true);
  const [radioTracks, setRadioTracks] = useState<RadioBroadcastTrack[]>([]);
  const [activeArtistId, setActiveArtistId] = useState<string | null>(null);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [discoverCategory, setDiscoverCategory] = useState<CommunityCategoryFilter>('all');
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

    fetch('/api/radio/tracks')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { tracks?: RadioBroadcastTrack[] } | null) => {
        if (Array.isArray(data?.tracks)) {
          setRadioTracks(data.tracks);
        }
      })
      .catch(() => {});

    try {
      const params = new URLSearchParams(window.location.search);
      const refParam = (params.get('ref') || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20);
      const utmSource = (params.get('utm_source') || '').trim().slice(0, 64);
      const utmMedium = (params.get('utm_medium') || '').trim().slice(0, 64);
      const utmCampaign = (params.get('utm_campaign') || '').trim().slice(0, 64);
      let storedAttr: { ref?: string; utmSource?: string; utmMedium?: string; utmCampaign?: string } = {};
      try {
        storedAttr = JSON.parse(localStorage.getItem('nava_growth_attr') || '{}') || {};
      } catch {
        storedAttr = {};
      }
      if (refParam && refParam.startsWith('NV-')) storedAttr.ref = refParam;
      if (utmSource) storedAttr.utmSource = utmSource;
      if (utmMedium) storedAttr.utmMedium = utmMedium;
      if (utmCampaign) storedAttr.utmCampaign = utmCampaign;
      localStorage.setItem('nava_growth_attr', JSON.stringify(storedAttr));

      if (!sessionStorage.getItem('nava_visit_tracked')) {
        sessionStorage.setItem('nava_visit_tracked', '1');
        const isReturning = Boolean(localStorage.getItem('nava_returning_visitor'));
        localStorage.setItem('nava_returning_visitor', '1');
        fetch('/api/growth/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            eventType: isReturning ? 'return' : 'visit',
            utmSource: storedAttr.utmSource || 'direct',
            utmMedium: storedAttr.utmMedium || 'none',
            utmCampaign: storedAttr.utmCampaign || 'organic',
            referralCode: storedAttr.ref || '',
            path: window.location.pathname + window.location.search.slice(0, 80),
          }),
        }).catch(() => {});
      }
    } catch {
      // Ignore storage or tracking errors
    }
  }, []);

  useEffect(() => {
    if (!authToken) return;
    let pendingRef = '';
    try {
      const parsed = JSON.parse(localStorage.getItem('nava_growth_attr') || '{}') as { ref?: string };
      pendingRef = typeof parsed?.ref === 'string' ? parsed.ref : '';
    } catch {
      pendingRef = '';
    }
    if (!pendingRef || !pendingRef.startsWith('NV-')) return;

    fetch('/api/growth/claim-referral', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ referralCode: pendingRef }),
    })
      .then(async (res) => {
        if (res.status === 200 || res.status === 201 || res.status === 400 || res.status === 404) {
          try {
            const parsed = JSON.parse(localStorage.getItem('nava_growth_attr') || '{}') as Record<string, string>;
            delete parsed.ref;
            localStorage.setItem('nava_growth_attr', JSON.stringify(parsed));
          } catch {
            // ignore
          }
        }
        if (res.status === 201) {
          const body = (await res.json().catch(() => ({}))) as { status?: string };
          if (body.status !== 'flagged_fraud') {
            showXpToast('دعوت شما با موفقیت ثبت شد! خوش آمدید به نوا.');
          }
        }
      })
      .catch(() => {});
  }, [authToken]);

  const refreshCommunityPosts = useCallback(async (token?: string | null) => {
    setLoadingCommunity(true);
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/community/posts?tab=all&category=all&limit=24', { headers });
      if (res.ok) {
        const data = (await res.json()) as { posts?: CommunityPost[] };
        if (Array.isArray(data.posts)) {
          setCommunityPosts(data.posts);
        }
      }
    } catch {
      // Non-fatal network error
    } finally {
      setLoadingCommunity(false);
    }
  }, []);

  useEffect(() => {
    refreshCommunityPosts(authToken);
  }, [authToken, refreshCommunityPosts]);

  const handleGlobalLikePost = async (post: CommunityPost) => {
    if (!authToken) {
      setIsAuthModalOpen(true);
      return;
    }
    try {
      const res = await fetch(`/api/community/posts/${encodeURIComponent(post.id)}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json()) as { liked?: boolean; likesCount?: number };
      if (res.ok && typeof data.liked === 'boolean') {
        setCommunityPosts((prev) =>
          prev.map((p) =>
            p.id === post.id
              ? {
                  ...p,
                  likedByMe: data.liked!,
                  likesCount: typeof data.likesCount === 'number' ? data.likesCount : p.likesCount,
                }
              : p
          )
        );
      }
    } catch {
      // Ignore transient error
    }
  };

  const handleGlobalFollowAuthor = async (authorId: string) => {
    if (!authToken) {
      setIsAuthModalOpen(true);
      return;
    }
    try {
      const res = await fetch(`/api/community/users/${encodeURIComponent(authorId)}/follow`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json()) as { following?: boolean };
      if (res.ok && typeof data.following === 'boolean') {
        setCommunityPosts((prev) =>
          prev.map((p) =>
            p.userId === authorId ? { ...p, followedByMe: data.following! } : p
          )
        );
      }
    } catch {
      // Ignore transient error
    }
  };

  const handleSharePost = async (post: CommunityPost) => {
    const shareUrl = `${window.location.origin}/?community=1`;
    const shareText = `اجرای «${post.title}» از ${post.author.displayName} را در نوا بشنو:`;
    try {
      if (navigator.share) {
        await navigator.share({ title: post.title, text: shareText, url: shareUrl });
        return;
      }
      await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      showXpToast('لینک اجرا در کلیپ‌بورد کپی شد.');
    } catch {
      // User dismissed share sheet
    }
  };

  const handleOpenPublish = () => {
    if (!authToken) {
      setIsAuthModalOpen(true);
      return;
    }
    setIsComposerOpen(true);
  };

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
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const showDiscoverySidebar = activeTab === 'discover' || activeTab === 'community';

  return (
    <div
      id="app-root"
      className={`relative min-h-screen bg-[#0A0A0C] text-[#F5F5F2] font-sans antialiased text-right selection:bg-[#F5B544]/35 ${
        activeTab === 'admin' ? 'pb-20 lg:pb-10' : 'pb-40 md:pb-28'
      }`}
    >
      <PoeticAtmosphere />

      <AppHeader
        activeTab={activeTab}
        currentUser={currentUser}
        streak={streakState}
        siteConfig={siteConfig}
        communityPosts={communityPosts}
        radioTracks={radioTracks}
        practiceTexts={PRACTICE_TEXTS}
        onNavigate={navigateToStudio}
        onPublish={handleOpenPublish}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        onSelectCoach={(coachId) => {
          setPreferredCoachId(coachId);
          navigateToStudio('coach');
        }}
        onSelectPracticeText={(txt) => {
          setSelectedText(txt);
          navigateToStudio('practice');
        }}
        onPlayTrack={(track) => playTrack(track)}
      />

      {/* 4-ZONE RESPONSIVE LAYOUT */}
      <div className="relative z-10 max-w-[1440px] mx-auto px-3 sm:px-4 lg:px-6 pt-5 flex items-start gap-5">
        {/* Right Navigation Sidebar (Desktop) */}
        <div className="hidden lg:block w-[228px] shrink-0">
          <NavigationSidebar
            activeTab={activeTab}
            onNavigate={navigateToStudio}
            onOpenShare={() => setIsShareModalOpen(true)}
          />
        </div>

        {/* Center Main Content */}
        <main className="flex-1 min-w-0 space-y-6">
          {activeTab === 'admin' ? (
            <Suspense fallback={<TabLoadingFallback />}>
              <AdminDashboard
                onBackToStudio={() => navigateToStudio('home')}
                onSiteConfigUpdated={setSiteConfig}
                onWeeklyContentPublished={setWeeklyContent}
              />
            </Suspense>
          ) : (
            <>
              {siteConfig.announcementEnabled && siteConfig.announcementText && (
                <div className="bg-[#16161A] border border-[#F5B544]/35 rounded-2xl px-4 py-3 flex items-center gap-2.5 text-xs text-[#F5F5F2]">
                  <Megaphone className="w-4 h-4 text-[#FFD08A] shrink-0" />
                  <span className="leading-relaxed">{siteConfig.announcementText}</span>
                </div>
              )}

              {/* WORKSPACE AREA */}
              <div id="studio-workspace" className="scroll-mt-20">
                <AnimatePresence mode="wait">
                  {activeTab === 'home' ? (
                    <motion.div
                      key="home-tab"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-6"
                    >
                      <RedesignedHome
                        communityPosts={communityPosts}
                        loadingPosts={loadingCommunity}
                        radioTracks={radioTracks}
                        featuredChallenge={featuredWeeklyChallenge}
                        weeklyTip={weeklyContent?.weeklyTip || ''}
                        currentUserId={currentUser?.id}
                        onNavigate={navigateToStudio}
                        onPublish={handleOpenPublish}
                        onOpenFun={(mode) => {
                          setFunMode(mode);
                          navigateToStudio('fun');
                        }}
                        onSelectCoach={(coachId) => {
                          setPreferredCoachId(coachId);
                          navigateToStudio('coach');
                        }}
                        onLikePost={handleGlobalLikePost}
                        onFollowAuthor={handleGlobalFollowAuthor}
                        onOpenArtist={setActiveArtistId}
                        onSharePost={handleSharePost}
                      />

                      <PoeticVerseRibbon
                        onPracticeVerse={(verseText) => {
                          setSelectedText(verseText);
                          navigateToStudio('practice');
                        }}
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
                    </motion.div>
                  ) : activeTab === 'discover' ? (
                    <motion.div
                      key={`discover-tab-${discoverCategory}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.2 }}
                    >
                      <DiscoverView
                        communityPosts={communityPosts}
                        radioTracks={radioTracks}
                        initialCategory={discoverCategory}
                        currentUserId={currentUser?.id}
                        onLikePost={handleGlobalLikePost}
                        onFollowAuthor={handleGlobalFollowAuthor}
                        onOpenArtist={setActiveArtistId}
                        onOpenCommunity={() => navigateToStudio('community')}
                        onSharePost={handleSharePost}
                        onPublish={handleOpenPublish}
                      />
                    </motion.div>
                  ) : activeTab === 'practice' ? (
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
                  <div className="bg-[#17171B]/90 backdrop-blur-sm border border-[#E8E8EA]/12 rounded-3xl p-5 relative overflow-hidden">
                    <h3 className="font-poem text-lg font-bold text-[#F5B544] mb-2.5 flex items-center gap-2">
                      <Coffee className="w-4 h-4 text-[#F5B544]" />
                      <span>مراقبتِ مهربانانه از حنجره</span>
                    </h3>
                    <p className="text-xs text-[#D9D9DE] leading-[1.9] text-right">
                      صدایت سازِ لطیفی‌ست؛ پیش از شروع خوانش یا آواز، یک لیوان آب ولرم یا دمنوش گرم بنوش تا نفست نرم‌تر و طنینِ صدایت دلنشین‌تر شود.
                    </p>
                  </div>

                  <div className="bg-[#17171B]/90 backdrop-blur-sm border border-[#E8E8EA]/12 rounded-3xl p-5">
                    <h3 className="font-poem text-lg font-bold text-[#F5F5F2] mb-4 flex items-center gap-2">
                      <Flame className="w-4 h-4 text-[#FFD9A0]" />
                      <span>آماده‌سازی آرامِ صدا</span>
                    </h3>
                    <div className="space-y-3">
                      {CORNER_WEEP_EXERCISES.map((item, idx) => (
                        <div key={idx} className="bg-[#101013]/80 border border-[#E8E8EA]/10 p-3.5 rounded-2xl hover:border-[#F5B544]/35 transition">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <h4 className="text-xs font-bold text-[#F5F5F2]">{item.title}</h4>
                            <span className="text-[11px] font-medium text-[#F5B544] tabular-nums shrink-0">
                              {item.duration}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#C2C2C9] leading-relaxed mt-1 text-right">{item.desc}</p>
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

                  <Suspense fallback={<TabLoadingFallback />}>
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
                  </Suspense>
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

              <Suspense fallback={null}>
                <ProgressReport
                  history={analysisHistory}
                  onClearHistory={handleClearHistory}
                />
              </Suspense>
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
              <Suspense fallback={<TabLoadingFallback />}>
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
              </Suspense>
            </motion.div>
          ) : activeTab === 'karaoke' ? (
            <motion.div
              key="karaoke-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <Suspense fallback={<TabLoadingFallback />}>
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
              </Suspense>
            </motion.div>
          ) : activeTab === 'coach' ? (
            <motion.div
              key="coach-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <Suspense fallback={<TabLoadingFallback />}>
                <VoiceCoachChat initialCoachId={preferredCoachId} />
              </Suspense>
            </motion.div>
          ) : activeTab === 'challenge' ? (
            <motion.div
              key="challenge-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <Suspense fallback={<TabLoadingFallback />}>
                <WeeklyChallenge
                  featuredChallenge={featuredWeeklyChallenge}
                  weeklyTip={weeklyContent?.weeklyTip || ''}
                  onSelectChallengeText={(text) => {
                    setSelectedText(text);
                    navigateToStudio('practice');
                  }}
                />
              </Suspense>
            </motion.div>
          ) : activeTab === 'fun' ? (
            <motion.div
              key="fun-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <Suspense fallback={<TabLoadingFallback />}>
                <FunAndPoetryHub
                  defaultName={currentUser?.displayName || ''}
                  initialMode={funMode}
                  onPracticeGhazal={(text) => {
                    setSelectedText(text);
                    navigateToStudio('practice');
                  }}
                  onShareBonus={() => recordStreakActivity('share_site')}
                />
              </Suspense>
            </motion.div>
          ) : activeTab === 'community' ? (
            <motion.div
              key="community-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
            >
              <Suspense fallback={<TabLoadingFallback />}>
                <CommunityHub
                  currentUser={currentUser}
                  authToken={authToken}
                  onRequireAuth={() => setIsAuthModalOpen(true)}
                  onPostsChanged={setCommunityPosts}
                />
              </Suspense>
            </motion.div>
          ) : activeTab === 'breath' ? (
            <motion.div
              key="breath-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
            >
              <Suspense fallback={<TabLoadingFallback />}>
                <VocalTherapyGym onBreathComplete={() => recordStreakActivity('breath')} />
              </Suspense>
            </motion.div>
          ) : activeTab === 'profile' ? (
            <motion.div
              key="profile-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
            >
              <Suspense fallback={<TabLoadingFallback />}>
                {currentUser && authToken ? (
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
                ) : (
                  <div className="space-y-6">
                    <div className="bg-[#16161A] border border-[#2A2A30] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-right">
                      <div className="space-y-1.5">
                        <h2 className="text-xl font-black text-[#F5F5F2]">کتابخانه شخصی و پروفایل هنری</h2>
                        <p className="text-xs text-[#B9B9C0] leading-relaxed max-w-xl">
                          برای همگام‌سازی تمرین‌ها، انتشار اجرا، انتخاب آواتار مشاهیر و داشتن صفحه هنری عمومی، وارد حساب نوا شوید.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsAuthModalOpen(true)}
                        className="px-5 py-2.5 rounded-full bg-[#F5B544] hover:bg-[#FFC766] text-[#0A0A0C] text-xs font-extrabold flex items-center gap-2 shrink-0 cursor-pointer"
                      >
                        <User className="w-4 h-4" />
                        <span>ورود / ثبت‌نام</span>
                      </button>
                    </div>
                    <ProgressReport history={analysisHistory} onClearHistory={handleClearHistory} />
                  </div>
                )}
              </Suspense>
            </motion.div>
          ) : (
            <motion.div
              key="radio-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.2 }}
            >
              <RadioErrorBoundary>
              <Suspense fallback={<RadioLoadingFallback />}>
                <RadioStation
                  authToken={authToken}
                  defaultSenderName={currentUser?.displayName || ''}
                  onRequireAuth={() => setIsAuthModalOpen(true)}
                />
              </Suspense>
              </RadioErrorBoundary>
            </motion.div>
          )}
                </AnimatePresence>
              </div>

              {/* PRIMARY HORIZONTAL AD BANNER SLOT */}
              <AdBannerSlot slotId="nava-ad-slot-leaderboard" variant="leaderboard" siteConfig={siteConfig} />

              {/* NON-INTRUSIVE AD / SPONSOR & SHARE GROWTH SECTION */}
              <SponsorSpace siteConfig={siteConfig} onOpenShare={() => setIsShareModalOpen(true)} />
            </>
          )}
        </main>

        {/* Left Discovery Sidebar (Desktop xl on social views) */}
        {showDiscoverySidebar && (
          <div className="hidden xl:block w-[290px] shrink-0">
            <DiscoverySidebar
              featuredChallenge={featuredWeeklyChallenge}
              weeklyTip={weeklyContent?.weeklyTip || ''}
              communityPosts={communityPosts}
              radioTracks={radioTracks}
              currentTrackId={currentTrack?.id}
              isPlaying={isPlaying}
              onStartChallenge={() => navigateToStudio('challenge')}
              onSelectCategory={(cat) => {
                setDiscoverCategory(cat);
                navigateToStudio('discover');
              }}
              onOpenArtist={setActiveArtistId}
              onOpenCommunity={() => navigateToStudio('community')}
              onOpenRadio={() => navigateToStudio('radio')}
              onPlayTrack={(track, q) => playTrack(track, q)}
            />
          </div>
        )}
      </div>

      {/* QUIET POETIC FOOTER */}
      <footer className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 border-t border-[#E8E8EA]/12 pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#C2C2C9]">
        <p className="font-poem text-base text-[#E8E8EA]">نوا · تنها نواست که می‌ماند — خانه رایگان شعر، آواز و ساز</p>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <a
            href={TELEGRAM_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#FFD08A] hover:text-[#F5F5F2] transition font-semibold"
          >
            کانال تلگرام نوا <span dir="ltr" className="font-mono">@studonava</span>
          </a>
          <span aria-hidden="true" className="text-[#E8E8EA]/25">·</span>
          <a
            href={sanitizeSafeUrl(siteConfig.youtubeChannelUrl, YOUTUBE_CHANNEL_URL) || YOUTUBE_CHANNEL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#FFD9A0] hover:text-[#F5F5F2] transition font-semibold"
          >
            کانال یوتیوب نوا
          </a>
          <span aria-hidden="true" className="text-[#E8E8EA]/25">·</span>
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#FFD08A] hover:text-[#F5F5F2] transition font-semibold"
          >
            اینستاگرام نوا
          </a>
          <span aria-hidden="true" className="text-[#E8E8EA]/25">·</span>
          <a
            href={sanitizeSafeUrl(siteConfig.adContactUrl, TELEGRAM_SUPPORT_URL) || TELEGRAM_SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#F5B544] hover:text-[#F5F5F2] transition font-semibold"
          >
            پشتیبانی تلگرام <span dir="ltr" className="font-mono">{siteConfig.adContactHandle || TELEGRAM_SUPPORT_HANDLE}</span>
          </a>
          <span aria-hidden="true" className="text-[#E8E8EA]/25">·</span>
          <button
            type="button"
            onClick={() => setIsShareModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-[#FFD08A] hover:text-[#F5F5F2] transition font-semibold cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>معرفی به دوستان</span>
          </button>
          <span aria-hidden="true" className="text-[#E8E8EA]/25">·</span>
          <button
            type="button"
            onClick={() => setIsLogoModalOpen(true)}
            className="inline-flex items-center gap-1.5 text-[#F5B544] hover:text-[#F5F5F2] transition font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>دانلود لوگو</span>
          </button>
          <span aria-hidden="true" className="text-[#E8E8EA]/25">·</span>
          <a href="/?admin=1" className="text-[#C2C2C9] hover:text-[#F5F5F2] transition font-semibold">
            ورود مدیریت
          </a>
        </div>
      </footer>

      <Suspense fallback={null}>
        {isAuthModalOpen && (
          <AuthModal
            isOpen={isAuthModalOpen}
            guestStreak={streakState}
            onClose={() => setIsAuthModalOpen(false)}
            onAuthSuccess={handleAuthSuccess}
          />
        )}
        {isShareModalOpen && (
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
        )}
        {isLogoModalOpen && (
          <LogoKitModal isOpen={isLogoModalOpen} onClose={() => setIsLogoModalOpen(false)} />
        )}
      </Suspense>
      <AnimatePresence>
        {xpToast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.18 }}
            role="status"
            aria-live="polite"
            className="fixed bottom-24 left-4 md:left-5 z-50 bg-[#16161A]/95 backdrop-blur-md border border-[#F5B544]/50 text-[#F5F5F2] text-xs font-bold px-4 py-3 rounded-2xl shadow-2xl flex items-center gap-2 max-w-xs"
          >
            <Flame className="w-4 h-4 text-[#FFD08A] shrink-0" />
            <span className="leading-relaxed">{xpToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Shell-level Artist Profile & Composer Modals */}
      <PublicArtistProfile
        artistId={activeArtistId}
        authToken={authToken}
        currentUserId={currentUser?.id}
        onClose={() => setActiveArtistId(null)}
        onRequireAuth={() => setIsAuthModalOpen(true)}
        onFollowChanged={(artistId, following) => {
          setCommunityPosts((prev) =>
            prev.map((p) =>
              p.userId === artistId ? { ...p, followedByMe: following } : p
            )
          );
        }}
      />

      {authToken && (
        <CommunityComposerModal
          isOpen={isComposerOpen}
          authToken={authToken}
          onClose={() => setIsComposerOpen(false)}
          onPublished={(newPost) => {
            setCommunityPosts((prev) => [newPost, ...prev]);
            showXpToast('اجرای شما با موفقیت در جامعه نوا منتشر شد.');
            setActiveTab('community');
          }}
        />
      )}

      {activeTab !== 'admin' && (
        <GlobalAudioPlayer radioTracks={radioTracks} onOpenRadio={() => navigateToStudio('radio')} />
      )}
      <MobileBottomNav
        activeTab={activeTab}
        onNavigate={navigateToStudio}
        onPublish={handleOpenPublish}
      />
      <PWAUpdateBanner />
      <OfflineIndicator />
    </div>
  );
}
