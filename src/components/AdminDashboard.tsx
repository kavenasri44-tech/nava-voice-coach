import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard,
  Radio,
  Users,
  Megaphone,
  ShieldCheck,
  RefreshCw,
  LogOut,
  Lock,
  Loader2,
  Search,
  Volume2,
  CheckCircle2,
  Trash2,
  Smartphone,
  MonitorPlay,
  Download,
  Video,
  X,
  Rss,
  Check,
  ArrowRight,
  Save,
  Sparkles,
  Copy,
  Send,
  FileText,
  ShieldAlert,
} from 'lucide-react';
import { RadioBroadcastTrack, UserSpecialty } from '../types';
import { DEFAULT_SITE_CONFIG, SiteConfig } from '../../shared/siteConfig';
import {
  AdminAgentState,
  AgentCopyrightRisk,
  AgentModerationRecommendation,
  AgentWeeklyReport,
  EMPTY_AGENT_STATE,
  TrackAgentReview,
  WeeklyContentBundle,
} from '../../shared/adminAgent';
import { PODCAST_RSS_PATH } from '../config/community';
import {
  generateWaveformVideo,
  GeneratedWaveformVideo,
  WaveformVideoFormat,
} from '../utils/waveformVideoGenerator';

import AdminCommunityPanel from './AdminCommunityPanel';
import RadioStudioAdmin from './RadioStudioAdmin';
import NavaAiManagerPanel from './NavaAiManagerPanel';

type AdminSection = 'overview' | 'ai-manager' | 'agent' | 'radio' | 'radio-studio' | 'community' | 'users' | 'settings';

interface AdminStats {
  totalUsers: number;
  totalAnalyses: number;
  totalTracks: number;
  pendingTracks: number;
  approvedTracks: number;
  totalLikes: number;
  avgScoreOverall: number;
  rssCompatibleCount: number;
}

interface AdminUserRow {
  id: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  specialty: UserSpecialty;
  favoriteInstrument: string;
  bio: string;
  createdAt: string;
  updatedAt: string;
  practiceCount: number;
  bestScore: number;
  trackCount: number;
}

interface AdminTrackRow extends RadioBroadcastTrack {
  mimeType?: string;
  byteSize?: number;
}

interface AdminDashboardProps {
  onBackToStudio: () => void;
  onSiteConfigUpdated: (config: SiteConfig) => void;
  onWeeklyContentPublished?: (content: WeeklyContentBundle) => void;
}

function formatDuration(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

function formatSpecialty(s: UserSpecialty): string {
  if (s === 'singing') return 'آواز';
  if (s === 'voiceover') return 'گویندگی و دکلمه';
  if (s === 'instrument') return 'نوازندگی ساز';
  return 'عمومی';
}

function formatPersianDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('fa-IR');
  } catch {
    return '—';
  }
}

function formatAgentRecommendation(rec: AgentModerationRecommendation): {
  label: string;
  colorClass: string;
} {
  if (rec === 'approve') return { label: 'تایید پیشنهادی', colorClass: 'text-emerald-400' };
  if (rec === 'reject') return { label: 'رد پیشنهادی', colorClass: 'text-rose-400' };
  return { label: 'نیازمند بررسی', colorClass: 'text-amber-300' };
}

function formatCopyrightRisk(risk: AgentCopyrightRisk): {
  label: string;
  colorClass: string;
} {
  if (risk === 'low') return { label: 'ریسک کپی‌رایت کم', colorClass: 'text-emerald-400' };
  if (risk === 'high') return { label: 'ریسک کپی‌رایت بالا', colorClass: 'text-rose-400' };
  return { label: 'ریسک کپی‌رایت متوسط', colorClass: 'text-amber-300' };
}

export default function AdminDashboard({
  onBackToStudio,
  onSiteConfigUpdated,
  onWeeklyContentPublished,
}: AdminDashboardProps) {
  const [section, setSection] = useState<AdminSection>('overview');
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<{
    needsBootstrap: boolean;
    usingEnvOverride: boolean;
    authenticated: boolean;
  } | null>(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    totalAnalyses: 0,
    totalTracks: 0,
    pendingTracks: 0,
    approvedTracks: 0,
    totalLikes: 0,
    avgScoreOverall: 0,
    rssCompatibleCount: 0,
  });
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [tracks, setTracks] = useState<AdminTrackRow[]>([]);
  const [siteForm, setSiteForm] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [savingSettings, setSavingSettings] = useState(false);

  // Filters & inline confirms
  const [trackFilter, setTrackFilter] = useState<'all' | 'pending' | 'approved'>('all');
  const [trackQuery, setTrackQuery] = useState('');
  const [userQuery, setUserQuery] = useState('');
  const [userSpecialtyFilter, setUserSpecialtyFilter] = useState<'all' | UserSpecialty>('all');
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);
  const [confirmDeleteTrackId, setConfirmDeleteTrackId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Audio preview & RSS copy
  const [audioPreview, setAudioPreview] = useState<{ id: string; url: string } | null>(null);
  const audioPreviewUrlRef = useRef<string | null>(null);
  const [rssCopied, setRssCopied] = useState(false);

  // AI Admin Agent state
  const [agentState, setAgentState] = useState<AdminAgentState>(EMPTY_AGENT_STATE);
  const [activeContent, setActiveContent] = useState<WeeklyContentBundle | null>(null);
  const [telegramConfigured, setTelegramConfigured] = useState(false);
  const [reviewingTrackId, setReviewingTrackId] = useState<string | null>(null);
  const [generatingWeekly, setGeneratingWeekly] = useState(false);
  const [publishingWeekly, setPublishingWeekly] = useState(false);
  const [postingTelegramKey, setPostingTelegramKey] = useState<string | null>(null);
  const [generatingReport, setGeneratingReport] = useState(false);
  const [applyWeeklyAnnouncement, setApplyWeeklyAnnouncement] = useState(true);
  const [postWeeklyToTelegram, setPostWeeklyToTelegram] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Waveform Video Generator
  const [generatingVideo, setGeneratingVideo] = useState<{
    trackId: string;
    format: WaveformVideoFormat;
    progress: number;
    title: string;
  } | null>(null);
  const [generatedVideo, setGeneratedVideo] = useState<{
    trackId: string;
    title: string;
    data: GeneratedWaveformVideo;
  } | null>(null);
  const videoAbortRef = useRef<AbortController | null>(null);
  const generatedVideoUrlRef = useRef<string | null>(null);

  const clearAudioPreview = () => {
    if (audioPreviewUrlRef.current) {
      URL.revokeObjectURL(audioPreviewUrlRef.current);
      audioPreviewUrlRef.current = null;
    }
    setAudioPreview(null);
  };

  const clearGeneratedVideo = () => {
    if (generatedVideoUrlRef.current) {
      URL.revokeObjectURL(generatedVideoUrlRef.current);
      generatedVideoUrlRef.current = null;
    }
    setGeneratedVideo(null);
  };

  const cancelVideoGeneration = () => {
    if (videoAbortRef.current) {
      videoAbortRef.current.abort();
      videoAbortRef.current = null;
    }
    setGeneratingVideo(null);
  };

  useEffect(() => {
    return () => {
      clearAudioPreview();
      cancelVideoGeneration();
      clearGeneratedVideo();
    };
  }, []);

  const fetchStatus = async (tokenOverride?: string | null) => {
    const activeToken = tokenOverride !== undefined ? tokenOverride : adminToken;
    try {
      const res = await fetch('/api/radio/admin/status', {
        headers: activeToken ? { Authorization: `Bearer ${activeToken}` } : undefined,
      });
      if (res.ok) {
        const data = (await res.json()) as {
          needsBootstrap: boolean;
          usingEnvOverride: boolean;
          authenticated: boolean;
        };
        setAdminStatus(data);
        if (data.authenticated && activeToken) {
          await fetchOverview(activeToken);
        } else if (!data.authenticated && activeToken) {
          setAdminToken(null);
        }
      }
    } catch {
      setError('خطا در بررسی وضعیت ورود مدیریت.');
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const fetchOverview = async (token: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        return;
      }
      const data = (await res.json()) as {
        stats?: AdminStats;
        users?: AdminUserRow[];
        tracks?: AdminTrackRow[];
        siteConfig?: SiteConfig;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'خطا در دریافت اطلاعات پنل مدیریت.');
      }
      if (data.stats) setStats(data.stats);
      setUsers(Array.isArray(data.users) ? data.users : []);
      setTracks(Array.isArray(data.tracks) ? data.tracks : []);
      if (data.siteConfig) {
        setSiteForm(data.siteConfig);
      }
      try {
        const agentRes = await fetch('/api/admin/agent/state', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (agentRes.ok) {
          const agentData = (await agentRes.json()) as {
            agentState?: AdminAgentState;
            activeContent?: WeeklyContentBundle | null;
            telegramConfigured?: boolean;
          };
          if (agentData.agentState) setAgentState(agentData.agentState);
          setActiveContent(agentData.activeContent ?? null);
          setTelegramConfigured(Boolean(agentData.telegramConfigured));
        }
      } catch {
        // Keep existing agent state on transient failure
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در بارگذاری اطلاعات.');
    } finally {
      setLoading(false);
    }
  };

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim().length < 8) {
      setError('رمز عبور مدیریت باید حداقل ۸ کاراکتر باشد.');
      return;
    }
    if (password.trim() !== confirmPassword.trim()) {
      setError('رمز عبور و تکرار آن یکسان نیستند.');
      return;
    }
    setAuthLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/radio/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: password.trim() }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'خطا در ثبت رمز عبور مدیر.');
      }
      setAdminToken(data.token);
      setPassword('');
      setConfirmPassword('');
      await fetchStatus(data.token);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت رمز مدیر.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('لطفاً رمز عبور مدیر را وارد کنید.');
      return;
    }
    setAuthLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/radio/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: password.trim() }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'رمز عبور مدیریت نادرست است.');
      }
      setAdminToken(data.token);
      setPassword('');
      await fetchStatus(data.token);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در ورود به پنل مدیریت.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = () => {
    cancelVideoGeneration();
    clearGeneratedVideo();
    clearAudioPreview();
    setAdminToken(null);
    setUsers([]);
    setTracks([]);
    setAgentState(EMPTY_AGENT_STATE);
    setActiveContent(null);
    setNotice(null);
    fetchStatus(null);
  };

  const handlePreviewTrack = async (item: AdminTrackRow) => {
    if (!adminToken) return;
    if (audioPreview?.id === item.id) {
      clearAudioPreview();
      return;
    }
    setBusyId(item.id);
    setError(null);
    try {
      const res = await fetch(item.audioUrl, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) throw new Error('بارگذاری فایل صوتی ناموفق بود.');
      const blob = await res.blob();
      clearAudioPreview();
      const url = URL.createObjectURL(blob);
      audioPreviewUrlRef.current = url;
      setAudioPreview({ id: item.id, url });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در پخش صوت.');
    } finally {
      setBusyId(null);
    }
  };

  const handleApproveTrack = async (id: string) => {
    if (!adminToken) return;
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/radio/admin/tracks/${encodeURIComponent(id)}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'خطا در تایید اثر.');
      setNotice('اثر با موفقیت تایید و در رادیو و فید پادکست منتشر شد.');
      await fetchOverview(adminToken);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در تایید اثر.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteTrack = async (id: string) => {
    if (!adminToken) return;
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/radio/admin/tracks/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'خطا در حذف اثر.');
      if (audioPreview?.id === id) clearAudioPreview();
      if (generatingVideo?.trackId === id) cancelVideoGeneration();
      if (generatedVideo?.trackId === id) clearGeneratedVideo();
      setConfirmDeleteTrackId(null);
      setNotice('اثر انتخاب‌شده با موفقیت حذف شد.');
      await fetchOverview(adminToken);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در حذف اثر.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (!adminToken) return;
    setBusyId(id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error || 'خطا در حذف کاربر.');
      setConfirmDeleteUserId(null);
      setNotice('حساب کاربری و سوابق تمرینی آن حذف شد.');
      await fetchOverview(adminToken);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در حذف کاربر.');
    } finally {
      setBusyId(null);
    }
  };

  const handleGenerateVideo = async (item: AdminTrackRow, format: WaveformVideoFormat) => {
    if (!adminToken) return;
    cancelVideoGeneration();
    clearGeneratedVideo();
    setError(null);

    const controller = new AbortController();
    videoAbortRef.current = controller;
    const label = `${item.performerName} — ${item.title}`;
    setGeneratingVideo({ trackId: item.id, format, progress: 1, title: label });

    try {
      const result = await generateWaveformVideo({
        track: item,
        format,
        adminToken,
        signal: controller.signal,
        onProgress: (percent) => {
          setGeneratingVideo((prev) =>
            prev && prev.trackId === item.id ? { ...prev, progress: percent } : prev
          );
        },
      });
      if (controller.signal.aborted) {
        URL.revokeObjectURL(result.url);
        return;
      }
      generatedVideoUrlRef.current = result.url;
      setGeneratedVideo({ trackId: item.id, title: label, data: result });
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setError(err instanceof Error ? err.message : 'تولید خودکار ویدیوی موج صوتی ناموفق بود.');
    } finally {
      if (videoAbortRef.current === controller) videoAbortRef.current = null;
      setGeneratingVideo((prev) => (prev?.trackId === item.id ? null : prev));
    }
  };

  const handleSaveSiteConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    setSavingSettings(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/site-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(siteForm),
      });
      const data = (await res.json()) as { config?: SiteConfig; error?: string };
      if (!res.ok || !data.config) {
        throw new Error(data.error || 'خطا در ذخیره تنظیمات سایت.');
      }
      setSiteForm(data.config);
      onSiteConfigUpdated(data.config);
      setNotice('تنظیمات تبلیغات، اطلاعیه و لینک‌ها ذخیره و روی سایت اعمال شد.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در ذخیره تنظیمات.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleCopyText = (key: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const handleAgentReviewTrack = async (trackId: string) => {
    if (!adminToken) return;
    setReviewingTrackId(trackId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/agent/review-track/${encodeURIComponent(trackId)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as {
        review?: TrackAgentReview;
        agentState?: AdminAgentState;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'بررسی هوشمند اثر ناموفق بود.');
      if (data.agentState) {
        setAgentState(data.agentState);
      } else if (data.review) {
        setAgentState((prev) => ({
          ...prev,
          reviews: { ...prev.reviews, [trackId]: data.review! },
        }));
      }
      setNotice('پیش‌بررسی هوشمند، ریسک کپی‌رایت و متن‌های یوتیوب و تلگرام آماده شد.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در بررسی هوشمند اثر.');
    } finally {
      setReviewingTrackId(null);
    }
  };

  const handleGenerateWeeklyDraft = async () => {
    if (!adminToken) return;
    setGeneratingWeekly(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/agent/generate-weekly', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as {
        draft?: WeeklyContentBundle;
        agentState?: AdminAgentState;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'تولید پیش‌نویس هفته جدید ناموفق بود.');
      if (data.agentState) {
        setAgentState(data.agentState);
      } else if (data.draft) {
        setAgentState((prev) => ({ ...prev, weeklyDraft: data.draft! }));
      }
      setNotice('پیش‌نویس هفته جدید با اشعار تاییدشده آماده بررسی و انتشار است.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در تولید پیش‌نویس هفتگی.');
    } finally {
      setGeneratingWeekly(false);
    }
  };

  const handlePublishWeeklyDraft = async () => {
    if (!adminToken || !agentState.weeklyDraft) return;
    setPublishingWeekly(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/agent/publish-weekly', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          applyAnnouncement: applyWeeklyAnnouncement,
          postToTelegram: postWeeklyToTelegram,
        }),
      });
      const data = (await res.json()) as {
        activeContent?: WeeklyContentBundle;
        agentState?: AdminAgentState;
        siteConfig?: SiteConfig;
        telegram?: { sent?: boolean; message?: string };
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'انتشار محتوای هفتگی ناموفق بود.');
      if (data.activeContent) {
        setActiveContent(data.activeContent);
        onWeeklyContentPublished?.(data.activeContent);
      }
      if (data.agentState) setAgentState(data.agentState);
      if (data.siteConfig) {
        setSiteForm(data.siteConfig);
        onSiteConfigUpdated(data.siteConfig);
      }
      const tgNote = data.telegram?.message ? ` (${data.telegram.message})` : '';
      setNotice(`محتوای هفته جدید روی سایت منتشر شد${tgNote}.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در انتشار محتوای هفتگی.');
    } finally {
      setPublishingWeekly(false);
    }
  };

  const handlePostToTelegram = async (trackId: string, caption: string) => {
    if (!adminToken) return;
    setPostingTelegramKey(trackId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/agent/post-telegram', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ trackId, caption }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'ارسال به کانال تلگرام ناموفق بود.');
      setNotice(data.message || 'پست با موفقیت در کانال تلگرام منتشر شد.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در ارسال به تلگرام.');
    } finally {
      setPostingTelegramKey(null);
    }
  };

  const handleGenerateWeeklyReport = async () => {
    if (!adminToken) return;
    setGeneratingReport(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/agent/weekly-report', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as {
        report?: AgentWeeklyReport;
        agentState?: AdminAgentState;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'تولید گزارش مدیریتی ناموفق بود.');
      if (data.agentState) {
        setAgentState(data.agentState);
      } else if (data.report) {
        setAgentState((prev) => ({ ...prev, lastReport: data.report! }));
      }
      setNotice('گزارش مدیریتی هفته بر اساس آمار واقعی سایت آماده شد.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در تولید گزارش هفته.');
    } finally {
      setGeneratingReport(false);
    }
  };

  const filteredTracks = useMemo(() => {
    const q = trackQuery.trim().toLowerCase();
    return tracks.filter((t) => {
      const status = t.status === 'pending' ? 'pending' : 'approved';
      if (trackFilter !== 'all' && status !== trackFilter) return false;
      if (!q) return true;
      return (
        t.performerName.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.farsiCategory.toLowerCase().includes(q)
      );
    });
  }, [tracks, trackFilter, trackQuery]);

  const filteredUsers = useMemo(() => {
    const q = userQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (userSpecialtyFilter !== 'all' && u.specialty !== userSpecialtyFilter) return false;
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        (u.email && u.email.toLowerCase().includes(q)) ||
        (u.phone && u.phone.toLowerCase().includes(q)) ||
        (u.favoriteInstrument && u.favoriteInstrument.toLowerCase().includes(q))
      );
    });
  }, [users, userQuery, userSpecialtyFilter]);

  const sectionTitle =
    section === 'overview'
      ? 'نمای کلی و آمار'
      : section === 'ai-manager'
        ? 'مدیر هوشمند نوا'
        : section === 'agent'
          ? 'ایجنت هوشمند ادمین'
          : section === 'radio'
            ? 'صف رادیو و ویدیو'
            : section === 'radio-studio'
              ? 'استودیو رادیو هوشمند'
              : section === 'community'
                ? 'مدیریت انجمن و گزارش‌ها'
                : section === 'users'
                  ? 'کاربران ثبت‌نام‌شده'
                  : 'تبلیغات و تنظیمات سایت';

  if (!adminToken) {
    return (
      <section className="max-w-lg mx-auto py-8">
        <div className="bg-[#17171B] border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6 text-right">
          <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#F5B544]/15 border border-[#F5B544]/30 text-[#FFD9A0] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-white">ورود به پنل مدیریتی نوا</h2>
                <p className="text-xs text-slate-400">مدیریت کاربران، آثار رادیو، ویدیوی موج صوتی و تبلیغات</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBackToStudio}
              className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-slate-300 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              بازگشت
            </button>
          </div>

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          {adminStatus?.needsBootstrap ? (
            <form onSubmit={handleBootstrap} className="space-y-4">
              <p className="text-xs text-slate-300 leading-relaxed">
                هنوز رمز عبور مدیریتی تنظیم نشده است. یک رمز عبور امن (حداقل ۸ کاراکتر) برای دسترسی به پنل مدیریت انتخاب کنید:
              </p>
              <div className="space-y-3">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="رمز عبور مدیر (۸+ کاراکتر)"
                  className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="تکرار رمز عبور مدیر"
                  className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {authLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                <span>ثبت رمز و ورود به پنل مدیریت</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-300">رمز عبور مدیر سیستم</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="رمز عبور ادمین را وارد کنید..."
                  className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 px-4 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {authLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                <span>ورود به پنل مدیریتی</span>
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  const navItems: Array<{ id: AdminSection; label: string; icon: React.ReactNode; count?: number }> = [
    { id: 'overview', label: 'نمای کلی', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'ai-manager', label: 'مدیر هوشمند نوا', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'agent', label: 'ایجنت هوشمند', icon: <Sparkles className="w-4 h-4" />, count: agentState.weeklyDraft ? 1 : undefined },
    { id: 'radio', label: 'رادیو و ویدیو', icon: <Radio className="w-4 h-4" />, count: stats.pendingTracks },
    { id: 'radio-studio', label: 'استودیو رادیو هوشمند', icon: <Sparkles className="w-4 h-4" /> },
    { id: 'community', label: 'انجمن و گزارش‌ها', icon: <ShieldAlert className="w-4 h-4" /> },
    { id: 'users', label: 'کاربران', icon: <Users className="w-4 h-4" />, count: stats.totalUsers },
    { id: 'settings', label: 'تبلیغات و تنظیمات', icon: <Megaphone className="w-4 h-4" /> },
  ];

  return (
    <section className="space-y-4 text-right" aria-label="پنل مدیریتی نوا">
      {/* Contextual Top Bar */}
      <div className="bg-[#17171B] border border-white/10 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <button
            type="button"
            onClick={onBackToStudio}
            className="hover:text-white transition flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>استودیو نوا</span>
          </button>
          <span aria-hidden="true">/</span>
          <span className="text-slate-300 whitespace-nowrap">پنل مدیریتی</span>
          <span aria-hidden="true">/</span>
          <span className="font-bold text-white whitespace-nowrap">{sectionTitle}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => fetchOverview(adminToken)}
            disabled={loading}
            className="px-3.5 py-2 rounded-lg bg-[#101013] border border-white/10 hover:border-white/25 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>بروزرسانی</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3.5 py-2 rounded-lg bg-rose-500/15 hover:bg-rose-600 border border-rose-500/30 text-xs font-bold text-rose-300 hover:text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>خروج مدیر</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace: 256px Sidebar + Content Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-3 bg-[#17171B] border border-white/10 rounded-2xl p-2 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#F5B544] text-[#0A0A0C]'
                    : 'text-slate-300 hover:text-[#0A0A0C] hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-2">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`tabular-nums text-[11px] font-mono ${
                      active ? 'text-white/90' : 'text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        <div className="lg:col-span-9 space-y-5 min-w-0">
          {error && (
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl px-4 py-3 text-xs text-rose-300 flex items-center justify-between gap-2">
              <span>{error}</span>
              <button type="button" onClick={() => setError(null)} className="text-rose-200 hover:text-white cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {notice && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-3 text-xs text-emerald-300 flex items-center justify-between gap-2">
              <span>{notice}</span>
              <button type="button" onClick={() => setNotice(null)} className="text-emerald-200 hover:text-white cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* OVERVIEW SECTION */}
          {section === 'overview' && (
            <div className="space-y-5">
              {/* 4-column single-elevation KPI strip */}
              <div className="bg-[#17171B] border border-white/10 rounded-2xl grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-white/10">
                <div className="p-5 space-y-1">
                  <div className="text-xs text-slate-400">کاربران ثبت‌نام‌شده</div>
                  <div className="text-2xl font-black text-white tabular-nums">{stats.totalUsers}</div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {stats.totalAnalyses} ارزیابی ثبت‌شده
                  </div>
                </div>
                <div className="p-5 space-y-1">
                  <div className="text-xs text-slate-400">صف تایید رادیو</div>
                  <div className="text-2xl font-black text-amber-300 tabular-nums">{stats.pendingTracks}</div>
                  <div className="text-[11px] text-slate-500">آثار در انتظار بررسی</div>
                </div>
                <div className="p-5 space-y-1">
                  <div className="text-xs text-slate-400">پخش زنده رادیو و پادکست</div>
                  <div className="text-2xl font-black text-emerald-400 tabular-nums">{stats.approvedTracks}</div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    {stats.rssCompatibleCount} اثر در فید یوتیوب
                  </div>
                </div>
                <div className="p-5 space-y-1">
                  <div className="text-xs text-slate-400">پسند و میانگین امتیاز</div>
                  <div className="text-2xl font-black text-[#FFD9A0] tabular-nums">{stats.totalLikes}</div>
                  <div className="text-[11px] text-slate-500 tabular-nums">
                    میانگین کیفیت {stats.avgScoreOverall}٪
                  </div>
                </div>
              </div>

              {/* YouTube Podcast RSS Status Panel */}
              <div className="bg-[#17171B] border border-white/10 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="min-w-0 space-y-1">
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <Rss className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>فید خودکار پادکست یوتیوب (RSS)</span>
                  </div>
                  <p className="text-xs text-slate-400">
                    هر اثری که در بخش رادیو تایید کنید، به‌صورت خودکار وارد فید یوتیوب می‌شود.
                  </p>
                  <div dir="ltr" className="text-xs font-mono text-[#FFD9A0] truncate">
                    {typeof window !== 'undefined' ? `${window.location.origin}${PODCAST_RSS_PATH}` : PODCAST_RSS_PATH}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const fullUrl =
                        typeof window !== 'undefined'
                          ? `${window.location.origin}${PODCAST_RSS_PATH}`
                          : PODCAST_RSS_PATH;
                      navigator.clipboard?.writeText(fullUrl).catch(() => {});
                      setRssCopied(true);
                      setTimeout(() => setRssCopied(false), 2500);
                    }}
                    className="px-4 py-2 rounded-lg bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    {rssCopied ? <Check className="w-3.5 h-3.5" /> : <Rss className="w-3.5 h-3.5" />}
                    <span>{rssCopied ? 'کپی شد' : 'کپی لینک RSS'}</span>
                  </button>
                  <a
                    href={PODCAST_RSS_PATH}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3.5 py-2 rounded-lg bg-[#101013] border border-white/15 text-xs font-semibold text-slate-300 hover:text-white whitespace-nowrap"
                  >
                    مشاهده XML
                  </a>
                </div>
              </div>

              {/* Quick Pending Action Summary */}
              <div className="bg-[#17171B] border border-white/10 rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white">وضعیت صف بررسی رادیو</h3>
                  <button
                    type="button"
                    onClick={() => setSection('radio')}
                    className="text-xs font-semibold text-[#FFD9A0] hover:text-white whitespace-nowrap cursor-pointer"
                  >
                    مدیریت کامل صف و ویدیو ←
                  </button>
                </div>
                {stats.pendingTracks === 0 ? (
                  <p className="text-xs text-slate-400">
                    در حال حاضر همه آثار ارسالی بررسی شده‌اند و صف انتظار خالی است.
                  </p>
                ) : (
                  <p className="text-xs text-amber-300 tabular-nums">
                    {stats.pendingTracks} اثر جدید (+۹۰) منتظر شنیدن، تایید یا ساخت ویدیوی موج صوتی هستند.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* AI ADMIN AGENT SECTION */}
          {section === 'agent' && (
            <div className="space-y-5">
              {/* Card 1: Radio Queue Pre-Screening & Copyright Check */}
              <div className="bg-[#17171B] border border-white/10 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-3.5">
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <ShieldAlert className="w-4 h-4 text-[#FFD9A0] shrink-0" />
                      <span>پیش‌بررسی هوشمند صف رادیو و کپی‌رایت</span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      بررسی ریسک کپی‌رایت برای پادکست یوتیوب، خلاصه کیفیت و تولید خودکار عنوان یوتیوب و کپشن تلگرام. تایید نهایی با شماست.
                    </p>
                  </div>
                  {!telegramConfigured && (
                    <span className="text-[11px] text-amber-300 shrink-0">
                      ارسال مستقیم تلگرام غیرفعال (متغیرهای ربات ثبت نشده)
                    </span>
                  )}
                </div>

                {tracks.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    هنوز اثری در صف رادیو نوا ثبت نشده است.
                  </p>
                ) : (
                  <div className="divide-y divide-white/10">
                    {tracks.slice(0, 12).map((item) => {
                      const review = agentState.reviews[item.id];
                      const isPending = item.status === 'pending';
                      const isReviewing = reviewingTrackId === item.id;
                      const recMeta = review ? formatAgentRecommendation(review.recommendation) : null;
                      const riskMeta = review ? formatCopyrightRisk(review.copyrightRisk) : null;
                      const tgFullText = review
                        ? [review.telegramCaption, review.hashtags.join(' ')].filter(Boolean).join('\n\n')
                        : '';

                      return (
                        <div key={item.id} className="py-4 space-y-3">
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-bold text-white">{item.performerName}</span>
                                <span className="text-slate-500">—</span>
                                <span className="text-slate-200">{item.title}</span>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 tabular-nums">
                                <span className={isPending ? 'text-amber-300 font-semibold' : 'text-emerald-400 font-semibold'}>
                                  {isPending ? 'در انتظار تایید' : 'منتشرشده'}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>امتیاز {item.scoreOverall}٪</span>
                                <span aria-hidden="true">·</span>
                                <span>{formatDuration(item.durationSeconds)}</span>
                                <span aria-hidden="true">·</span>
                                <span>{item.farsiCategory}</span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleAgentReviewTrack(item.id)}
                                disabled={isReviewing || busyId === item.id}
                                className="px-3 py-1.5 rounded-lg bg-[#F5B544]/15 hover:bg-[#F5B544]/30 disabled:opacity-50 border border-[#F5B544]/40 text-xs font-bold text-[#FFE3B3] flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                {isReviewing ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Sparkles className="w-3.5 h-3.5 text-[#FFD9A0]" />
                                )}
                                <span>{review ? 'بررسی مجدد' : 'بررسی با ایجنت'}</span>
                              </button>

                              {isPending && (
                                <button
                                  type="button"
                                  onClick={() => handleApproveTrack(item.id)}
                                  disabled={busyId === item.id}
                                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>تایید و انتشار</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {review && recMeta && riskMeta && (
                            <div className="bg-[#101013] border border-white/10 rounded-xl p-4 space-y-3 text-xs">
                              <div className="flex flex-wrap items-center gap-3">
                                <span className={`font-bold ${recMeta.colorClass}`}>{recMeta.label}</span>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span className={`font-semibold ${riskMeta.colorClass}`}>{riskMeta.label}</span>
                                <span aria-hidden="true" className="text-slate-600">·</span>
                                <span className="text-slate-400">
                                  {review.audioInspected ? 'صدا مستقیم شنیده شد' : 'بررسی بر اساس مشخصات متنی'}
                                </span>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] leading-relaxed">
                                <div className="space-y-1">
                                  <div className="font-bold text-slate-200">ارزیابی کیفیت</div>
                                  <p className="text-slate-400">{review.qualitySummary}</p>
                                </div>
                                <div className="space-y-1">
                                  <div className="font-bold text-slate-200">دلیل ریسک کپی‌رایت</div>
                                  <p className="text-slate-400">{review.copyrightReason}</p>
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-white/10 pt-3">
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-slate-200">عنوان و توضیحات یوتیوب</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleCopyText(
                                          `yt-${item.id}`,
                                          `${review.suggestedTitle}\n\n${review.youtubeDescription}\n\n${review.hashtags.join(' ')}`
                                        )
                                      }
                                      className="text-[11px] text-[#FFD9A0] hover:text-white flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      {copiedKey === `yt-${item.id}` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                      <span>{copiedKey === `yt-${item.id}` ? 'کپی شد' : 'کپی'}</span>
                                    </button>
                                  </div>
                                  <div className="text-[11px] font-semibold text-white">{review.suggestedTitle}</div>
                                  <p className="text-[11px] text-slate-400 whitespace-pre-line leading-relaxed">
                                    {review.youtubeDescription}
                                  </p>
                                </div>

                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-slate-200">کپشن تلگرام</span>
                                    <div className="flex items-center gap-2 shrink-0">
                                      <button
                                        type="button"
                                        onClick={() => handleCopyText(`tg-${item.id}`, tgFullText)}
                                        className="text-[11px] text-[#FFD9A0] hover:text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
                                      >
                                        {copiedKey === `tg-${item.id}` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                                        <span>{copiedKey === `tg-${item.id}` ? 'کپی شد' : 'کپی'}</span>
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handlePostToTelegram(item.id, tgFullText)}
                                        disabled={!telegramConfigured || postingTelegramKey === item.id}
                                        className="px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                                      >
                                        {postingTelegramKey === item.id ? (
                                          <Loader2 className="w-3 h-3 animate-spin" />
                                        ) : (
                                          <Send className="w-3 h-3" />
                                        )}
                                        <span>ارسال به تلگرام</span>
                                      </button>
                                    </div>
                                  </div>
                                  <p className="text-[11px] text-slate-400 whitespace-pre-line leading-relaxed">
                                    {review.telegramCaption}
                                  </p>
                                  <div className="text-[11px] text-sky-300/90">{review.hashtags.join(' ')}</div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Card 2: Weekly Verified Content & Poem Rotation */}
              <div className="bg-[#17171B] border border-white/10 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#FFD9A0] shrink-0" />
                      <span>چرخاندن هفتگی محتوا و اشعار تاییدشده</span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      انتخاب اشعار اصیل از بانک ادبی تاییدشده برای ۴ بخش (آواز، دکلمه، حماسه، گویندگی) به‌همراه نکته و اطلاعیه هفته.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateWeeklyDraft}
                    disabled={generatingWeekly}
                    className="px-4 py-2 rounded-lg bg-[#F5B544] hover:bg-[#D99A2B] disabled:opacity-50 text-[#0A0A0C] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {generatingWeekly ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>تولید پیش‌نویس هفته جدید</span>
                  </button>
                </div>

                <div className="bg-[#101013] border border-white/10 rounded-xl p-4 space-y-2 text-xs">
                  <div className="font-bold text-slate-200">محتوای فعال فعلی روی سایت</div>
                  {activeContent ? (
                    <div className="space-y-1.5 text-[11px] text-slate-300">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[#FFD9A0] font-bold">{activeContent.weekLabel}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span>چالش ویژه: {activeContent.featuredChallenge.title}</span>
                      </div>
                      <div className="text-slate-400">
                        آثار فعال:{' '}
                        {activeContent.sectionItems.map((i) => i.title).join(' · ')}
                      </div>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      هنوز بسته هفتگی توسط ایجنت منتشر نشده است؛ سایت اکنون متون پیش‌فرض را نمایش می‌دهد.
                    </p>
                  )}
                </div>

                {agentState.weeklyDraft && (
                  <div className="bg-[#101013] border border-[#F5B544]/35 rounded-xl p-4 space-y-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2.5">
                      <div className="font-bold text-white">
                        پیش‌نویس آماده انتشار: <span className="text-[#FFD9A0]">{agentState.weeklyDraft.weekLabel}</span>
                      </div>
                      <span className="text-[11px] text-emerald-400 font-semibold">
                        چالش منتخب: {agentState.weeklyDraft.featuredChallenge.title}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px]">
                      <div className="space-y-1">
                        <div className="font-bold text-slate-200">متن اطلاعیه بالای سایت</div>
                        <p className="text-slate-400 leading-relaxed">{agentState.weeklyDraft.announcementText}</p>
                      </div>
                      <div className="space-y-1">
                        <div className="font-bold text-slate-200">نکته آموزشی مربی این هفته</div>
                        <p className="text-slate-400 leading-relaxed">{agentState.weeklyDraft.weeklyTip}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-white/10 pt-3">
                      {agentState.weeklyDraft.sectionItems.map((item) => (
                        <div key={item.id} className="bg-[#17171B] border border-white/10 rounded-lg p-3 space-y-1.5">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-bold text-[#FFD9A0]">{item.farsiCategory}</span>
                            <span className="text-slate-400">{item.farsiDifficulty}</span>
                          </div>
                          <div className="font-bold text-white text-xs">{item.title}</div>
                          <div className="text-[11px] text-slate-400">اثر: {item.author}</div>
                          <p className="text-[11px] text-slate-300 leading-relaxed line-clamp-2 whitespace-pre-line">
                            {item.text}
                          </p>
                          <div className="text-[10px] text-slate-500 pt-1">{item.suggestedTempo}</div>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/10 pt-3">
                      <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-300">
                        <label className="flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={applyWeeklyAnnouncement}
                            onChange={(e) => setApplyWeeklyAnnouncement(e.target.checked)}
                            className="accent-[#F5B544]"
                          />
                          <span>اعمال اطلاعیه در نوار بالای سایت</span>
                        </label>
                        <label className={`flex items-center gap-1.5 ${telegramConfigured ? 'cursor-pointer' : 'opacity-50'}`}>
                          <input
                            type="checkbox"
                            checked={postWeeklyToTelegram && telegramConfigured}
                            disabled={!telegramConfigured}
                            onChange={(e) => setPostWeeklyToTelegram(e.target.checked)}
                            className="accent-[#F5B544]"
                          />
                          <span>انتشار در کانال تلگرام</span>
                        </label>
                      </div>

                      <button
                        type="button"
                        onClick={handlePublishWeeklyDraft}
                        disabled={publishingWeekly}
                        className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {publishingWeekly ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        <span>تایید و انتشار روی سایت</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Card 3: AI Weekly Executive Report */}
              <div className="bg-[#17171B] border border-white/10 rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3.5">
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#FFD9A0] shrink-0" />
                      <span>گزارش مدیریتی هفته</span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      جمع‌بندی واقعی آمار کاربران، صف رادیو و پیشنهاد عملیاتی برای هفته آینده.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateWeeklyReport}
                    disabled={generatingReport}
                    className="px-4 py-2 rounded-lg bg-[#101013] border border-white/15 hover:border-[#F5B544] disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {generatingReport ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FileText className="w-3.5 h-3.5 text-[#FFD9A0]" />
                    )}
                    <span>تولید گزارش هوشمند</span>
                  </button>
                </div>

                {agentState.lastReport ? (
                  <div className="bg-[#101013] border border-white/10 rounded-xl p-4 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-bold text-white">{agentState.lastReport.headline}</h4>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {formatPersianDate(agentState.lastReport.generatedAt)}
                      </span>
                    </div>
                    <p className="text-slate-300 leading-relaxed whitespace-pre-line">
                      {agentState.lastReport.summary}
                    </p>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-white/10 pt-3">
                      <div className="space-y-1.5">
                        <div className="font-bold text-emerald-400">نکات کلیدی</div>
                        <ul className="space-y-1 text-[11px] text-slate-300 list-disc pr-4">
                          {agentState.lastReport.highlights.map((h, i) => (
                            <li key={i}>{h}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-1.5">
                        <div className="font-bold text-amber-300">اقدام‌های پیشنهادی</div>
                        <ul className="space-y-1 text-[11px] text-slate-300 list-disc pr-4">
                          {agentState.lastReport.actionItems.map((a, i) => (
                            <li key={i}>{a}</li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="border-t border-white/10 pt-3 text-[11px] text-slate-300">
                      <span className="font-bold text-[#FFD9A0]">پیشنهاد هفته آینده: </span>
                      {agentState.lastReport.nextWeekIdea}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    هنوز گزارشی تولید نشده است. برای دریافت تحلیل آمار فعلی روی «تولید گزارش هوشمند» بزنید.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* RADIO & WAVEFORM VIDEO SECTION */}
          {section === 'radio' && (
            <div className="bg-[#17171B] border border-white/10 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-[#101013] rounded-lg border border-white/10 self-start">
                  {(
                    [
                      { id: 'all', label: `همه (${tracks.length})` },
                      { id: 'pending', label: `در انتظار (${stats.pendingTracks})` },
                      { id: 'approved', label: `روی آنتن (${stats.approvedTracks})` },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTrackFilter(f.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                        trackFilter === f.id
                          ? 'bg-[#F5B544] text-[#0A0A0C]'
                          : 'text-slate-400 hover:text-[#0A0A0C]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                <div className="relative flex-1 sm:max-w-xs">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={trackQuery}
                    onChange={(e) => setTrackQuery(e.target.value)}
                    placeholder="جستجوی هنرمند، اثر یا سبک..."
                    className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-lg pr-9 pl-3 py-2 text-xs text-white outline-none"
                  />
                </div>
              </div>

              {generatingVideo && (
                <div className="bg-[#101013] border border-[#F5B544]/45 rounded-xl p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Loader2 className="w-4 h-4 text-[#FFD9A0] animate-spin shrink-0" />
                      <span className="text-xs font-bold text-white truncate">
                        در حال رندر{' '}
                        {generatingVideo.format === 'shorts' ? 'شورتس ۹:۱۶' : 'ویدیوی ۱۶:۹'}:{' '}
                        {generatingVideo.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-bold text-[#FFD9A0] tabular-nums">
                        {generatingVideo.progress}٪
                      </span>
                      <button
                        type="button"
                        onClick={cancelVideoGeneration}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-500/30 text-[11px] font-bold text-rose-300 hover:text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        <span>لغو</span>
                      </button>
                    </div>
                  </div>
                  <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-l from-[#F5B544] to-sky-400 transition-all duration-200"
                      style={{ width: `${Math.max(3, generatingVideo.progress)}%` }}
                    />
                  </div>
                </div>
              )}

              {generatedVideo && !generatingVideo && (
                <div className="bg-[#101013] border border-emerald-500/40 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                        <Video className="w-4 h-4 shrink-0" />
                        <span>
                          ویدیوی{' '}
                          {generatedVideo.data.format === 'shorts'
                            ? 'شورتس عمودی (۹:۱۶)'
                            : 'افقی یوتیوب (۱۶:۹)'}{' '}
                          آماده دانلود است
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 truncate tabular-nums">
                        {generatedVideo.title} · {generatedVideo.data.ext.toUpperCase()} ·{' '}
                        {(generatedVideo.data.blob.size / (1024 * 1024)).toFixed(2)} مگابایت
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={generatedVideo.data.url}
                        download={generatedVideo.data.fileName}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>دانلود ویدیو</span>
                      </a>
                      <button
                        type="button"
                        onClick={clearGeneratedVideo}
                        className="p-1.5 rounded-lg bg-[#17171B] border border-white/15 text-slate-400 hover:text-white cursor-pointer"
                        title="بستن پیش‌نمایش"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-center bg-[#08070B] rounded-lg p-2 border border-white/10">
                    <video
                      src={generatedVideo.data.url}
                      controls
                      playsInline
                      className={
                        generatedVideo.data.format === 'shorts'
                          ? 'max-h-[340px] w-auto rounded'
                          : 'w-full max-w-xl rounded'
                      }
                    />
                  </div>
                </div>
              )}

              {loading && tracks.length === 0 ? (
                <div className="space-y-2">
                  {[1, 2, 3].map((row) => (
                    <div key={row} className="h-14 rounded-xl bg-white/5 animate-pulse" />
                  ))}
                </div>
              ) : filteredTracks.length === 0 ? (
                <div className="py-10 text-center space-y-1 border-t border-white/10">
                  <p className="text-xs font-bold text-white">اثری مطابق فیلتر یافت نشد.</p>
                  <p className="text-xs text-slate-400">
                    آثار کاربران پس از کسب امتیاز بالای ۹۰ در اینجا برای بررسی و تولید ویدیو نمایش داده می‌شوند.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-white/10 border-t border-white/10">
                  {filteredTracks.map((item) => {
                    const isPending = item.status === 'pending';
                    return (
                      <div key={item.id} className="py-3.5 space-y-2.5">
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-bold text-white">{item.performerName}</span>
                              <span className="text-slate-500">—</span>
                              <span className="text-slate-200">{item.title}</span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400 tabular-nums">
                              <span className={isPending ? 'text-amber-300 font-semibold' : 'text-emerald-400 font-semibold'}>
                                {isPending ? 'در انتظار تایید' : 'منتشرشده'}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{item.farsiCategory}</span>
                              <span aria-hidden="true">·</span>
                              <span>امتیاز {item.scoreOverall}٪</span>
                              <span aria-hidden="true">·</span>
                              <span>{formatDuration(item.durationSeconds)}</span>
                              <span aria-hidden="true">·</span>
                              <span>{item.likes} پسند</span>
                              <span aria-hidden="true">·</span>
                              <span>{formatPersianDate(item.createdAt)}</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handlePreviewTrack(item)}
                              disabled={busyId === item.id}
                              className="px-3 py-1.5 rounded-lg bg-[#101013] border border-white/15 text-[11px] font-semibold text-slate-200 hover:text-white flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5 text-[#FFD9A0]" />
                              <span>{audioPreview?.id === item.id ? 'بستن صدا' : 'شنیدن'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleGenerateVideo(item, 'shorts')}
                              disabled={Boolean(generatingVideo) || busyId === item.id}
                              className="px-3 py-1.5 rounded-lg bg-[#F5B544]/15 hover:bg-[#F5B544]/30 disabled:opacity-45 border border-[#F5B544]/40 text-[11px] font-bold text-[#FFE3B3] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Smartphone className="w-3.5 h-3.5 text-[#FFD9A0]" />
                              <span>شورتس ۹:۱۶</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleGenerateVideo(item, 'landscape')}
                              disabled={Boolean(generatingVideo) || busyId === item.id}
                              className="px-3 py-1.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/30 disabled:opacity-45 border border-sky-400/35 text-[11px] font-bold text-sky-200 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <MonitorPlay className="w-3.5 h-3.5 text-sky-300" />
                              <span>ویدیو ۱۶:۹</span>
                            </button>

                            {isPending && (
                              <button
                                type="button"
                                onClick={() => handleApproveTrack(item.id)}
                                disabled={busyId === item.id}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>تایید</span>
                              </button>
                            )}

                            {confirmDeleteTrackId === item.id ? (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteTrack(item.id)}
                                  disabled={busyId === item.id}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold whitespace-nowrap cursor-pointer"
                                >
                                  حذف قطعی
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteTrackId(null)}
                                  className="px-2 py-1.5 rounded-lg bg-[#101013] border border-white/15 text-[11px] text-slate-300 whitespace-nowrap cursor-pointer"
                                >
                                  انصراف
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteTrackId(item.id)}
                                disabled={busyId === item.id}
                                className="px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-600 border border-rose-500/25 text-rose-300 hover:text-white text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>حذف</span>
                              </button>
                            )}
                          </div>
                        </div>

                        {audioPreview?.id === item.id && (
                          <audio src={audioPreview.url} controls autoPlay className="w-full h-9" />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* USERS MANAGEMENT TABLE */}
          {section === 'users' && (
            <div className="bg-[#17171B] border border-white/10 rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-[#101013] rounded-lg border border-white/10 self-start overflow-x-auto">
                  {(
                    [
                      { id: 'all', label: 'همه گرایش‌ها' },
                      { id: 'singing', label: 'آواز' },
                      { id: 'voiceover', label: 'گویندگی' },
                      { id: 'instrument', label: 'ساز' },
                    ] as const
                  ).map((sp) => (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => setUserSpecialtyFilter(sp.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap cursor-pointer transition ${
                        userSpecialtyFilter === sp.id
                          ? 'bg-[#F5B544] text-[#0A0A0C]'
                          : 'text-slate-400 hover:text-[#0A0A0C]'
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>

                <div className="relative flex-1 sm:max-w-xs">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    placeholder="جستجوی نام، ایمیل یا موبایل..."
                    className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-lg pr-9 pl-3 py-2 text-xs text-white outline-none"
                  />
                </div>
              </div>

              {loading && users.length === 0 ? (
                <div className="space-y-2">
                  {[1, 2, 3, 4].map((row) => (
                    <div key={row} className="h-11 rounded-xl bg-white/5 animate-pulse" />
                  ))}
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="py-10 text-center space-y-1 border-t border-white/10">
                  <p className="text-xs font-bold text-white">کاربری یافت نشد.</p>
                  <p className="text-xs text-slate-400">
                    پس از ثبت‌نام کاربران با ایمیل یا شماره موبایل، اطلاعات پروفایل آن‌ها در این جدول ثبت می‌شود.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto border-t border-white/10">
                  <table className="w-full text-right text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-white/10 text-slate-400">
                        <th className="py-3 px-3 font-semibold whitespace-nowrap">نام هنری</th>
                        <th className="py-3 px-3 font-semibold whitespace-nowrap">ایمیل / تماس</th>
                        <th className="py-3 px-3 font-semibold whitespace-nowrap">گرایش</th>
                        <th className="py-3 px-3 font-semibold whitespace-nowrap">تمرین</th>
                        <th className="py-3 px-3 font-semibold whitespace-nowrap">بهترین امتیاز</th>
                        <th className="py-3 px-3 font-semibold whitespace-nowrap">عضویت</th>
                        <th className="py-3 px-3 font-semibold whitespace-nowrap">عملیات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 px-3 font-bold text-white whitespace-nowrap">
                            <div>{u.displayName}</div>
                            {u.favoriteInstrument && (
                              <div className="text-[11px] font-normal text-slate-400">{u.favoriteInstrument}</div>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-300 font-mono text-[11px]" dir="ltr">
                            <div>{u.email || '—'}</div>
                            {u.phone && <div className="text-slate-400">{u.phone}</div>}
                          </td>
                          <td className="py-3 px-3 text-slate-300 whitespace-nowrap">
                            {formatSpecialty(u.specialty)}
                          </td>
                          <td className="py-3 px-3 text-slate-200 tabular-nums whitespace-nowrap">
                            {u.practiceCount}
                          </td>
                          <td className="py-3 px-3 font-bold text-[#FFD9A0] tabular-nums whitespace-nowrap">
                            {u.bestScore > 0 ? `${u.bestScore}٪` : '—'}
                          </td>
                          <td className="py-3 px-3 text-slate-400 tabular-nums whitespace-nowrap">
                            {formatPersianDate(u.createdAt)}
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            {confirmDeleteUserId === u.id ? (
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(u.id)}
                                  disabled={busyId === u.id}
                                  className="px-2.5 py-1 rounded-md bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  تایید حذف
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteUserId(null)}
                                  className="px-2 py-1 rounded-md bg-[#101013] border border-white/15 text-[11px] text-slate-300 cursor-pointer"
                                >
                                  لغو
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteUserId(u.id)}
                                disabled={busyId === u.id}
                                className="px-2.5 py-1 rounded-md bg-rose-500/10 hover:bg-rose-600 border border-rose-500/25 text-rose-300 hover:text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>حذف</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ADS & SITE SETTINGS SECTION */}
          {section === 'settings' && (
            <form
              onSubmit={handleSaveSiteConfig}
              className="bg-[#17171B] border border-white/10 rounded-2xl p-6 space-y-5"
            >
              <div className="border-b border-white/10 pb-3">
                <h3 className="text-sm font-bold text-white">مدیریت تبلیغات، اطلاعیه و لینک‌های سایت</h3>
                <p className="text-xs text-slate-400 mt-1">
                  تغییرات این بخش بلافاصله در بنرهای تبلیغاتی استودیو و بخش اسپانسر اعمال می‌شوند.
                </p>
              </div>

              <div className="space-y-4">
                <label className="flex items-center justify-between gap-3 py-2 border-b border-white/10 cursor-pointer">
                  <div>
                    <div className="text-xs font-bold text-white">نمایش جایگاه‌های بنر تبلیغاتی</div>
                    <div className="text-[11px] text-slate-400">
                      فعال یا غیرفعال کردن بنر افقی و کارت اسپانسر در کل سایت
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={siteForm.adBannerEnabled}
                    onChange={(e) =>
                      setSiteForm((prev) => ({ ...prev, adBannerEnabled: e.target.checked }))
                    }
                    className="w-4 h-4 accent-[#F5B544]"
                  />
                </label>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    متن بنر تبلیغاتی اصلی (لیدربرد ۷۲۸×۹۰)
                  </label>
                  <input
                    type="text"
                    value={siteForm.adLeaderboardText}
                    onChange={(e) =>
                      setSiteForm((prev) => ({ ...prev, adLeaderboardText: e.target.value }))
                    }
                    className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-300">
                    عنوان کارت اسپانسر پایین صفحه
                  </label>
                  <input
                    type="text"
                    value={siteForm.adSponsorTitle}
                    onChange={(e) =>
                      setSiteForm((prev) => ({ ...prev, adSponsorTitle: e.target.value }))
                    }
                    className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-300">آیدی پشتیبانی تلگرام (تبلیغات)</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={siteForm.adContactHandle}
                      onChange={(e) =>
                        setSiteForm((prev) => ({ ...prev, adContactHandle: e.target.value }))
                      }
                      placeholder="@studionavaa"
                      className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl px-3.5 py-2.5 text-xs text-white font-mono outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-300">لینک پشتیبانی تلگرام (تبلیغات)</label>
                    <input
                      type="url"
                      dir="ltr"
                      value={siteForm.adContactUrl}
                      onChange={(e) =>
                        setSiteForm((prev) => ({ ...prev, adContactUrl: e.target.value }))
                      }
                      placeholder="https://t.me/studionavaa"
                      className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl px-3.5 py-2.5 text-xs text-white font-mono outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-300">
                      آدرس تصویر اختصاصی بنر تبلیغ (اختیاری)
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      value={siteForm.adImageUrl}
                      onChange={(e) =>
                        setSiteForm((prev) => ({ ...prev, adImageUrl: e.target.value }))
                      }
                      placeholder="https://example.com/banner.jpg"
                      className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl px-3.5 py-2.5 text-xs text-white font-mono outline-none"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-300">لینک کانال یوتیوب</label>
                    <input
                      type="url"
                      dir="ltr"
                      value={siteForm.youtubeChannelUrl}
                      onChange={(e) =>
                        setSiteForm((prev) => ({ ...prev, youtubeChannelUrl: e.target.value }))
                      }
                      placeholder="https://www.youtube.com/@studio_nava"
                      className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl px-3.5 py-2.5 text-xs text-white font-mono outline-none"
                    />
                  </div>
                </div>

                <div className="border-t border-white/10 pt-4 space-y-3">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <div className="text-xs font-bold text-white">نمایش نوار اطلاع‌رسانی بالای استودیو</div>
                      <div className="text-[11px] text-slate-400">
                        مناسب برای اعلام مسابقه هفتگی، نگهداری سایت یا اطلاعیه جدید به کاربران
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={siteForm.announcementEnabled}
                      onChange={(e) =>
                        setSiteForm((prev) => ({ ...prev, announcementEnabled: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#F5B544]"
                    />
                  </label>
                  <input
                    type="text"
                    value={siteForm.announcementText}
                    onChange={(e) =>
                      setSiteForm((prev) => ({ ...prev, announcementText: e.target.value }))
                    }
                    placeholder="متن اطلاعیه بالای صفحه را اینجا بنویسید..."
                    className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="px-5 py-2.5 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  {savingSettings ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                  <span>ذخیره تنظیمات سایت</span>
                </button>
              </div>
            </form>
          )}

          {section === 'ai-manager' && <NavaAiManagerPanel adminToken={adminToken} />}

          {section === 'radio-studio' && <RadioStudioAdmin adminToken={adminToken} />}

          {section === 'community' && <AdminCommunityPanel adminToken={adminToken} />}
        </div>
      </div>
    </section>
  );
}
