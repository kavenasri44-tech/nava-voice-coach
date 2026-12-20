import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  Disc,
  RadioTower,
  Award,
  Heart,
  Share2,
  Shuffle,
  Check,
  RefreshCw,
  Mic,
  Star,
  Image as ImageIcon,
  Send,
  ShieldCheck,
  Trash2,
  CheckCircle2,
  Lock,
  LogOut,
  Loader2,
  Volume2,
  Youtube,
  Rss,
  Video,
  Smartphone,
  MonitorPlay,
  Download,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { RadioBroadcastTrack } from '../types';
import SectionWatermark from './SectionWatermark';
import RadioCardModal from './RadioCardModal';
import { buildShareMetadata, RadioCardPayload } from '../utils/radioCardGenerator';
import {
  generateWaveformVideo,
  GeneratedWaveformVideo,
  WaveformVideoFormat,
} from '../utils/waveformVideoGenerator';
import {
  TELEGRAM_CHANNEL_URL,
  TELEGRAM_SUPPORT_HANDLE,
  TELEGRAM_SUPPORT_URL,
  YOUTUBE_CHANNEL_URL,
  PODCAST_RSS_PATH,
} from '../config/community';

interface CuratedReferenceTrack {
  id: string;
  frequency: string;
  title: string;
  vocalist: string;
  farsiCategory: string;
  poemAuthor: string;
  duration: string;
  likes: number;
  coachReview: string;
  ambientFreq: number;
}

interface UnifiedStationItem {
  id: string;
  kind: 'broadcast' | 'reference';
  frequency: string;
  title: string;
  vocalist: string;
  farsiCategory: string;
  poemAuthor: string;
  duration: string;
  likes: number;
  coachReview: string;
  scoreOverall?: number;
  audioUrl?: string;
  ambientFreq?: number;
}

const CURATED_TRACKS: CuratedReferenceTrack[] = [
  {
    id: 'radio-1',
    frequency: '۹۲.۴ FM',
    title: 'آواز ابوعطا - غزل حافظ شیرازی',
    vocalist: 'مریم یکتاپور (اصفهان)',
    farsiCategory: 'آواز سنتی اصیل',
    poemAuthor: 'حافظ شیرازی',
    duration: '۳:۱۵',
    likes: 412,
    coachReview:
      'تحریرهای غلت و چکشی فوق‌العاده در پرده بالا. اوج نفس‌گیری بیست ثانیه‌ای در بیت تخلص، الگوی دقیق آواز دشتی است.',
    ambientFreq: 330,
  },
  {
    id: 'radio-2',
    frequency: '۹۸.۸ FM',
    title: 'دکلمه «داروگ» نیما یوشیج',
    vocalist: 'پیمان حسینی',
    farsiCategory: 'کلام معاصر',
    poemAuthor: 'نیما یوشیج',
    duration: '۲:۴۰',
    likes: 389,
    coachReview:
      'رعایت عالی فاصله‌اندازی کلمات و آکسان‌گذاری. سکوت‌های میانی حس انتظار باران را به خوبی منتقل کرده است.',
    ambientFreq: 196,
  },
  {
    id: 'radio-3',
    frequency: '۱۰۴.۲ FM',
    title: 'شاهنامه‌خوانی - رستم و سهراب',
    vocalist: 'استاد علی‌اکبر زارعی (خراسان)',
    farsiCategory: 'خوانش نقالی غرا',
    poemAuthor: 'ابوالقاسم فردوسی',
    duration: '۵:۱۰',
    likes: 567,
    coachReview:
      'بهره‌گیری هوشمند از رزونانس سینه و تغییر بم به اوج برای القای فضای حماسی و روایت‌پردازی.',
    ambientFreq: 147,
  },
  {
    id: 'radio-4',
    frequency: '۱۰۷.۰ FM',
    title: 'تصنیف «مرغ سحر» در گام دشتی',
    vocalist: 'گروه هنرجویان رها',
    farsiCategory: 'تصنیف‌خوانی هم‌سرایی',
    poemAuthor: 'ملک‌الشعرای بهار',
    duration: '۳:۵۰',
    likes: 620,
    coachReview:
      'هماهنگی فرکانسی دقیق هم‌سرایی و تنظیم یکدست رزونانس سر در بندهای اوج.',
    ambientFreq: 294,
  },
];

const EQ_BAR_PATTERN = [28, 52, 74, 42, 88, 60, 96, 54, 78, 36, 66, 92, 48, 70, 40, 84, 58, 34];

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export default function RadioStation() {
  const [broadcastTracks, setBroadcastTracks] = useState<RadioBroadcastTrack[]>([]);
  const [isLoadingTracks, setIsLoadingTracks] = useState(true);
  const [dbConfigured, setDbConfigured] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isTuning, setIsTuning] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [likesCount, setLikesCount] = useState<Record<string, number>>({});
  const [hasLiked, setHasLiked] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedFilter, setFeedFilter] = useState<'all' | 'poetry' | 'singing' | 'instrument'>('all');
  const [feedSort, setFeedSort] = useState<'newest' | 'popular'>('newest');
  const [cardPayload, setCardPayload] = useState<RadioCardPayload | null>(null);

  // Admin moderation drawer state (token held strictly in React state memory)
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(false);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<{
    needsBootstrap: boolean;
    usingEnvOverride: boolean;
    authenticated: boolean;
  } | null>(null);
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState<string | null>(null);
  const [adminTracks, setAdminTracks] = useState<RadioBroadcastTrack[]>([]);
  const [adminBusyTrackId, setAdminBusyTrackId] = useState<string | null>(null);
  const [adminPreview, setAdminPreview] = useState<{ id: string; url: string } | null>(null);
  const [rssCopied, setRssCopied] = useState(false);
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

  const realAudioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const activeNodesRef = useRef<{ stop: () => void; disconnect: () => void }[]>([]);
  const tuneTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const adminPreviewUrlRef = useRef<string | null>(null);
  const videoAbortRef = useRef<AbortController | null>(null);
  const generatedVideoUrlRef = useRef<string | null>(null);

  const fetchBroadcastQueue = async () => {
    setIsLoadingTracks(true);
    try {
      const res = await fetch('/api/radio/tracks');
      if (res.ok) {
        const data = (await res.json()) as {
          configured?: boolean;
          tracks?: RadioBroadcastTrack[];
        };
        setDbConfigured(data.configured !== false);
        const list = Array.isArray(data.tracks) ? data.tracks : [];
        setBroadcastTracks(list);

        if (typeof window !== 'undefined') {
          const params = new URLSearchParams(window.location.search);
          const targetId = params.get('track') || params.get('station');
          if (targetId) {
            const foundIdx = list.findIndex((t) => t.id === targetId);
            if (foundIdx !== -1) {
              setCurrentIdx(foundIdx);
            } else {
              const refIdx = CURATED_TRACKS.findIndex((t) => t.id === targetId);
              if (refIdx !== -1) setCurrentIdx(list.length + refIdx);
            }
          }
        }
      }
    } catch {
      // Keep fallback curated list if offline
    } finally {
      setIsLoadingTracks(false);
    }
  };

  useEffect(() => {
    fetchBroadcastQueue();
  }, []);

  useEffect(() => {
    return () => {
      if (adminPreviewUrlRef.current) {
        URL.revokeObjectURL(adminPreviewUrlRef.current);
      }
      if (videoAbortRef.current) {
        videoAbortRef.current.abort();
      }
      if (generatedVideoUrlRef.current) {
        URL.revokeObjectURL(generatedVideoUrlRef.current);
      }
    };
  }, []);

  const loadAdminStatus = async (tokenOverride?: string | null) => {
    setAdminError(null);
    const activeTok = tokenOverride !== undefined ? tokenOverride : adminToken;
    try {
      const res = await fetch('/api/radio/admin/status', {
        headers: activeTok ? { Authorization: `Bearer ${activeTok}` } : undefined,
      });
      if (res.ok) {
        const st = (await res.json()) as {
          needsBootstrap: boolean;
          usingEnvOverride: boolean;
          authenticated: boolean;
        };
        setAdminStatus(st);
        if (st.authenticated && activeTok) {
          await fetchAdminTracks(activeTok);
        } else if (!st.authenticated && activeTok) {
          setAdminToken(null);
        }
      }
    } catch {
      setAdminError('خطا در بررسی وضعیت پنل مدیریت.');
    }
  };

  const fetchAdminTracks = async (token: string) => {
    setAdminLoading(true);
    setAdminError(null);
    try {
      const res = await fetch('/api/radio/admin/tracks', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setAdminToken(null);
        setAdminTracks([]);
        return;
      }
      const data = (await res.json()) as { tracks?: RadioBroadcastTrack[]; error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'خطا در دریافت لیست آثار.');
      }
      setAdminTracks(Array.isArray(data.tracks) ? data.tracks : []);
    } catch (err: unknown) {
      setAdminError(err instanceof Error ? err.message : 'خطا در دریافت لیست مدیریت.');
    } finally {
      setAdminLoading(false);
    }
  };

  const handleToggleAdminPanel = () => {
    const nextOpen = !isAdminPanelOpen;
    setIsAdminPanelOpen(nextOpen);
    if (nextOpen) {
      loadAdminStatus();
    }
  };

  const handleAdminBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPassword.trim().length < 8) {
      setAdminError('رمز عبور مدیریت باید حداقل ۸ کاراکتر باشد.');
      return;
    }
    if (adminPassword.trim() !== adminConfirmPassword.trim()) {
      setAdminError('رمز عبور و تکرار آن یکسان نیستند.');
      return;
    }
    setAdminLoading(true);
    setAdminError(null);
    try {
      const res = await fetch('/api/radio/admin/bootstrap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword.trim() }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'خطا در ثبت رمز اولیه مدیر.');
      }
      setAdminToken(data.token);
      setAdminPassword('');
      setAdminConfirmPassword('');
      await loadAdminStatus(data.token);
    } catch (err: unknown) {
      setAdminError(err instanceof Error ? err.message : 'خطا در تنظیم رمز مدیر.');
    } finally {
      setAdminLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminPassword.trim()) {
      setAdminError('لطفاً رمز عبور مدیر را وارد کنید.');
      return;
    }
    setAdminLoading(true);
    setAdminError(null);
    try {
      const res = await fetch('/api/radio/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassword.trim() }),
      });
      const data = (await res.json()) as { token?: string; error?: string };
      if (!res.ok || !data.token) {
        throw new Error(data.error || 'رمز عبور نادرست است.');
      }
      setAdminToken(data.token);
      setAdminPassword('');
      await loadAdminStatus(data.token);
    } catch (err: unknown) {
      setAdminError(err instanceof Error ? err.message : 'خطا در ورود مدیر.');
    } finally {
      setAdminLoading(false);
    }
  };

  const clearGeneratedVideo = () => {
    if (generatedVideoUrlRef.current) {
      URL.revokeObjectURL(generatedVideoUrlRef.current);
      generatedVideoUrlRef.current = null;
    }
    setGeneratedVideo(null);
  };

  const handleCancelVideoGeneration = () => {
    if (videoAbortRef.current) {
      videoAbortRef.current.abort();
      videoAbortRef.current = null;
    }
    setGeneratingVideo(null);
  };

  const handleAdminLogout = () => {
    handleCancelVideoGeneration();
    clearGeneratedVideo();
    setAdminToken(null);
    setAdminTracks([]);
    if (adminPreviewUrlRef.current) {
      URL.revokeObjectURL(adminPreviewUrlRef.current);
      adminPreviewUrlRef.current = null;
    }
    setAdminPreview(null);
    loadAdminStatus(null);
  };

  const handleAdminPreviewTrack = async (trackItem: RadioBroadcastTrack) => {
    if (!adminToken) return;
    if (adminPreview?.id === trackItem.id) {
      if (adminPreviewUrlRef.current) {
        URL.revokeObjectURL(adminPreviewUrlRef.current);
        adminPreviewUrlRef.current = null;
      }
      setAdminPreview(null);
      return;
    }

    setAdminBusyTrackId(trackItem.id);
    setAdminError(null);
    try {
      const res = await fetch(trackItem.audioUrl, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) {
        throw new Error('بارگذاری فایل صوتی برای شنیدن ناموفق بود.');
      }
      const blob = await res.blob();
      if (adminPreviewUrlRef.current) {
        URL.revokeObjectURL(adminPreviewUrlRef.current);
      }
      const url = URL.createObjectURL(blob);
      adminPreviewUrlRef.current = url;
      setAdminPreview({ id: trackItem.id, url });
    } catch (err: unknown) {
      setAdminError(err instanceof Error ? err.message : 'خطا در بارگذاری صوت.');
    } finally {
      setAdminBusyTrackId(null);
    }
  };

  const handleAdminApproveTrack = async (id: string) => {
    if (!adminToken) return;
    setAdminBusyTrackId(id);
    setAdminError(null);
    try {
      const res = await fetch(`/api/radio/admin/tracks/${encodeURIComponent(id)}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'خطا در تایید اثر.');
      }
      await Promise.all([fetchAdminTracks(adminToken), fetchBroadcastQueue()]);
    } catch (err: unknown) {
      setAdminError(err instanceof Error ? err.message : 'خطا در تایید اثر.');
    } finally {
      setAdminBusyTrackId(null);
    }
  };

  const handleAdminDeleteTrack = async (id: string) => {
    if (!adminToken) return;
    setAdminBusyTrackId(id);
    setAdminError(null);
    try {
      const res = await fetch(`/api/radio/admin/tracks/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'خطا در حذف اثر.');
      }
      if (adminPreview?.id === id) {
        if (adminPreviewUrlRef.current) {
          URL.revokeObjectURL(adminPreviewUrlRef.current);
          adminPreviewUrlRef.current = null;
        }
        setAdminPreview(null);
      }
      if (generatingVideo?.trackId === id) {
        handleCancelVideoGeneration();
      }
      if (generatedVideo?.trackId === id) {
        clearGeneratedVideo();
      }
      await Promise.all([fetchAdminTracks(adminToken), fetchBroadcastQueue()]);
    } catch (err: unknown) {
      setAdminError(err instanceof Error ? err.message : 'خطا در حذف اثر.');
    } finally {
      setAdminBusyTrackId(null);
    }
  };

  const handleGenerateTrackVideo = async (
    item: RadioBroadcastTrack,
    format: WaveformVideoFormat
  ) => {
    if (!adminToken) return;
    if (videoAbortRef.current) {
      videoAbortRef.current.abort();
    }
    clearGeneratedVideo();
    setAdminError(null);

    const controller = new AbortController();
    videoAbortRef.current = controller;
    const label = `${item.performerName} — ${item.title}`;
    setGeneratingVideo({
      trackId: item.id,
      format,
      progress: 1,
      title: label,
    });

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
      setGeneratedVideo({
        trackId: item.id,
        title: label,
        data: result,
      });
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setAdminError(
        err instanceof Error ? err.message : 'تولید خودکار ویدیوی موج صوتی با خطا مواجه شد.'
      );
    } finally {
      if (videoAbortRef.current === controller) {
        videoAbortRef.current = null;
      }
      setGeneratingVideo((prev) => (prev?.trackId === item.id ? null : prev));
    }
  };

  const isInstrumentTrack = (t: RadioBroadcastTrack) => {
    if (t.category === 'instrument') return true;
    const cat = t.farsiCategory || '';
    return /نوازندگی|تار|سنتور|پیانو|گیتار|ویولن|کمانچه|نی|دف|تمبک|ساز/.test(cat);
  };

  const filteredBroadcasts = broadcastTracks
    .filter((t) => {
      if (feedFilter === 'all') return true;
      const isInst = isInstrumentTrack(t);
      if (feedFilter === 'instrument') return isInst;
      if (isInst) return false;
      const cat = t.farsiCategory || '';
      const isSinging = cat.includes('آواز') || cat.includes('تصنیف');
      return feedFilter === 'singing' ? isSinging : !isSinging;
    })
    .slice()
    .sort((a, b) => {
      if (feedSort === 'popular') {
        const likesA = likesCount[a.id] ?? a.likes;
        const likesB = likesCount[b.id] ?? b.likes;
        if (likesB !== likesA) return likesB - likesA;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  const allStations: UnifiedStationItem[] = [
    ...filteredBroadcasts.map((t, idx) => ({
      id: t.id,
      kind: 'broadcast' as const,
      frequency: `نوبت #${idx + 1}`,
      title: t.title,
      vocalist: t.performerName,
      farsiCategory: t.farsiCategory,
      poemAuthor: t.author,
      duration: formatSeconds(t.durationSeconds),
      likes: t.likes,
      coachReview: t.coachFeedback,
      scoreOverall: t.scoreOverall,
      audioUrl: t.audioUrl,
    })),
    ...CURATED_TRACKS.map((t) => ({
      id: t.id,
      kind: 'reference' as const,
      frequency: t.frequency,
      title: t.title,
      vocalist: t.vocalist,
      farsiCategory: t.farsiCategory,
      poemAuthor: t.poemAuthor,
      duration: t.duration,
      likes: t.likes,
      coachReview: t.coachReview,
      ambientFreq: t.ambientFreq,
    })),
  ];

  const safeIdx = currentIdx < allStations.length ? currentIdx : 0;
  const track = allStations[safeIdx];

  const getAudioContext = (): AudioContext | null => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new AudioCtx();
      }
      if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume().catch(() => {});
      }
      return audioContextRef.current;
    } catch {
      return null;
    }
  };

  const stopAmbientSynth = () => {
    activeNodesRef.current.forEach((node) => {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    });
    activeNodesRef.current = [];
  };

  const stopRealAudio = () => {
    if (realAudioRef.current) {
      realAudioRef.current.pause();
    }
  };

  const startAmbientSynth = (freq: number) => {
    stopAmbientSynth();
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(680, now);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.exponentialRampToValueAtTime(0.035, now + 0.6);

      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      const oscRoot = ctx.createOscillator();
      oscRoot.type = 'sine';
      oscRoot.frequency.setValueAtTime(freq, now);

      const oscFifth = ctx.createOscillator();
      oscFifth.type = 'triangle';
      oscFifth.frequency.setValueAtTime(freq * 1.5, now);

      const fifthGain = ctx.createGain();
      fifthGain.gain.setValueAtTime(0.35, now);

      oscRoot.connect(filter);
      oscFifth.connect(fifthGain);
      fifthGain.connect(filter);

      oscRoot.start(now);
      oscFifth.start(now);

      activeNodesRef.current = [oscRoot, oscFifth];
    } catch {
      // Browser blocked autoplay before user interaction
    }
  };

  useEffect(() => {
    setAudioProgress(0);
    stopAmbientSynth();
    stopRealAudio();

    if (!isPlaying || !track) return;

    if (track.kind === 'broadcast' && track.audioUrl && realAudioRef.current) {
      realAudioRef.current.src = track.audioUrl;
      realAudioRef.current.currentTime = 0;
      realAudioRef.current.play().catch(() => {
        setIsPlaying(false);
      });
    } else if (track.kind === 'reference') {
      startAmbientSynth(track.ambientFreq ?? 220);
    }

    return () => {
      stopAmbientSynth();
      stopRealAudio();
    };
  }, [isPlaying, safeIdx, track?.id]);

  useEffect(() => {
    return () => {
      stopAmbientSynth();
      stopRealAudio();
      if (tuneTimeoutRef.current) clearTimeout(tuneTimeoutRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, []);

  const togglePlay = () => {
    if (track?.kind === 'reference') {
      getAudioContext();
    }
    setIsPlaying((prev) => !prev);
  };

  const selectStation = (idx: number, autoPlay = true) => {
    if (tuneTimeoutRef.current) clearTimeout(tuneTimeoutRef.current);
    setCurrentIdx(idx);
    setIsTuning(false);
    setIsPlaying(autoPlay);
  };

  const handleRandomTune = () => {
    if (tuneTimeoutRef.current) clearTimeout(tuneTimeoutRef.current);
    setIsTuning(true);
    setIsPlaying(false);

    const ctx = getAudioContext();
    if (ctx) {
      try {
        const bufferSize = Math.floor(ctx.sampleRate * 0.35);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const gain = ctx.createGain();
        gain.gain.value = 0.025;
        noise.connect(gain);
        gain.connect(ctx.destination);
        noise.start();
      } catch {
        // Ignore
      }
    }

    tuneTimeoutRef.current = setTimeout(() => {
      let nextIdx = safeIdx;
      while (nextIdx === safeIdx && allStations.length > 1) {
        nextIdx = Math.floor(Math.random() * allStations.length);
      }
      setCurrentIdx(nextIdx);
      setIsTuning(false);
      setIsPlaying(true);
    }, 750);
  };

  const handleNextTrack = () => {
    if (tuneTimeoutRef.current) clearTimeout(tuneTimeoutRef.current);
    setIsTuning(true);
    setIsPlaying(false);
    tuneTimeoutRef.current = setTimeout(() => {
      setCurrentIdx((prevIdx) => (prevIdx + 1) % allStations.length);
      setIsTuning(false);
      setIsPlaying(true);
    }, 450);
  };

  const handleLike = async (item: UnifiedStationItem) => {
    if (hasLiked[item.id]) return;

    setHasLiked((prev) => ({ ...prev, [item.id]: true }));
    setLikesCount((prev) => ({ ...prev, [item.id]: (likesCount[item.id] ?? item.likes) + 1 }));

    if (item.kind === 'broadcast') {
      try {
        const res = await fetch(`/api/radio/like/${encodeURIComponent(item.id)}`, {
          method: 'POST',
        });
        if (res.ok) {
          const data = (await res.json()) as { likes?: number };
          if (typeof data.likes === 'number') {
            setLikesCount((prev) => ({ ...prev, [item.id]: data.likes as number }));
          }
        }
      } catch {
        // Keep optimistic count
      }
    }
  };

  const handleShare = async (trackId: string) => {
    const shareUrl = `${window.location.origin}/?station=${trackId}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `رادیو نوا - ${track.title}`,
          text: `${track.title} با اجرای ${track.vocalist}`,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setCopiedId(trackId);
      setTimeout(() => setCopiedId((prev) => (prev === trackId ? null : prev)), 2500);
    } catch {
      setCopiedId(trackId);
      setTimeout(() => setCopiedId((prev) => (prev === trackId ? null : prev)), 2500);
    }
  };

  const openGraphicCardForTrack = (item: UnifiedStationItem) => {
    setCardPayload({
      id: item.id,
      performerName: item.vocalist,
      title: item.title,
      author: item.poemAuthor,
      farsiCategory: item.farsiCategory,
      scoreOverall: item.scoreOverall ?? 95,
    });
  };

  const activeLikes = likesCount[track.id] ?? track.likes;
  const activeHasLiked = hasLiked[track.id] ?? false;
  const activeTelegramHref = buildShareMetadata({
    id: track.id,
    performerName: track.vocalist,
    title: track.title,
    author: track.poemAuthor,
    farsiCategory: track.farsiCategory,
    scoreOverall: track.scoreOverall ?? 95,
  }).telegramUrl;

  return (
    <div id="nava-radio-station-workspace" className="space-y-6">
      <RadioCardModal payload={cardPayload} onClose={() => setCardPayload(null)} />

      <audio
        ref={realAudioRef}
        className="hidden"
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration && Number.isFinite(el.duration)) {
            setAudioProgress((el.currentTime / el.duration) * 100);
          }
        }}
        onEnded={() => {
          setAudioProgress(0);
          if (allStations.length > 1) {
            handleNextTrack();
          } else {
            setIsPlaying(false);
          }
        }}
        onError={() => setIsPlaying(false)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: Curated Audio Console */}
        <div className="lg:col-span-6 bg-[#221729] border border-white/10 rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden">
          <SectionWatermark variant="radio" />

          <div className="relative z-10 space-y-4 text-right">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#F0B6C2] flex items-center gap-1.5">
                <RadioTower className="w-4 h-4" />
                <span>
                  {track.kind === 'broadcast'
                    ? 'پخش زنده صدای برگزیده کاربران (+۹۰)'
                    : 'تالار شنیداری و ایستگاه مرجع'}
                </span>
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                NAVA BROADCAST FM
              </span>
            </div>

            <div className="space-y-2.5">
              <h3 className="text-base font-extrabold text-white">رادیو منتخب نوا</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                هر اجرای شعر، آواز یا تک‌نوازی ساز که امتیاز ۹۰+ بگیرد، پس از بررسی و تایید مدیر رادیو با نام هنرمند روی آنتن رادیو نوا قرار می‌گیرد.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <a
                  href={TELEGRAM_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#229ED9]/15 hover:bg-[#229ED9]/25 border border-[#229ED9]/40 text-[#7AD3FF] text-[11px] font-bold transition"
                >
                  <Send className="w-3 h-3" />
                  <span>کانال رسمی تلگرام نوا</span>
                </a>
                <a
                  href={YOUTUBE_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-[11px] font-bold transition"
                >
                  <Youtube className="w-3.5 h-3.5" />
                  <span>پادکست یوتیوب نوا</span>
                </a>
                <a
                  href={TELEGRAM_SUPPORT_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#160F1C] hover:bg-white/5 border border-white/10 text-slate-300 hover:text-white text-[11px] font-semibold transition"
                >
                  <span>ارتباط با مدیریت:</span>
                  <span dir="ltr" className="font-mono text-[#F0B6C2]">{TELEGRAM_SUPPORT_HANDLE}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Tuner Display Card */}
          <div className="relative z-10 my-7 bg-[#160F1C] border border-white/10 rounded-xl p-5 text-center space-y-4 overflow-hidden">
            <div className="absolute inset-x-0 bottom-0 h-12 opacity-25 flex items-end justify-center gap-1.5 px-6 pointer-events-none">
              {EQ_BAR_PATTERN.map((barHeight, i) => (
                <motion.div
                  key={i}
                  animate={
                    isPlaying
                      ? {
                          scaleY: [
                            0.25,
                            barHeight / 100,
                            Math.max(0.25, (barHeight / 100) * 0.45),
                            barHeight / 100,
                          ],
                        }
                      : { scaleY: 0.18 }
                  }
                  transition={
                    isPlaying
                      ? {
                          duration: 0.9 + (i % 4) * 0.2,
                          repeat: Infinity,
                          ease: 'easeInOut',
                          delay: i * 0.05,
                        }
                      : { duration: 0.25 }
                  }
                  className="w-1 h-full bg-[#B84A69] rounded-t origin-bottom"
                />
              ))}
            </div>

            <div className="flex items-center justify-between font-mono text-[10px] text-slate-500 px-2">
              <span>{track.kind === 'broadcast' ? 'USER RECORDING' : 'REFERENCE TONE'}</span>
              <span>{track.scoreOverall ? `SCORE: ${track.scoreOverall}%` : 'STUDIO ARCHIVE'}</span>
            </div>

            <div className="space-y-1 relative z-10 py-2">
              <AnimatePresence mode="wait">
                <motion.div
                  key={track.id + String(isTuning)}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.25 }}
                >
                  {isTuning ? (
                    <span className="text-3xl font-black text-slate-500 font-mono tracking-wider italic">
                      TUNING...
                    </span>
                  ) : (
                    <span className="text-3xl sm:text-4xl font-black text-[#F0B6C2] font-mono tracking-wide block">
                      {track.frequency}
                    </span>
                  )}
                </motion.div>
              </AnimatePresence>

              <p className="text-xs font-bold text-slate-200 truncate tracking-wide mt-1 h-4">
                {!isTuning ? `${track.title} (${track.vocalist})` : 'جستجوی موج صوتی...'}
              </p>
            </div>

            <div className="border-t border-b border-white/10 py-1.5 relative select-none">
              <div className="h-1.5 bg-white/10 rounded-full relative overflow-hidden">
                {track.kind === 'broadcast' ? (
                  <div
                    className="h-full bg-[#B84A69] transition-all duration-150"
                    style={{ width: `${audioProgress}%` }}
                  />
                ) : (
                  <motion.div
                    animate={{
                      left: isTuning
                        ? '50%'
                        : `${((safeIdx + 1) / Math.max(allStations.length, 1)) * 85}%`,
                    }}
                    transition={{ type: 'spring', damping: 18 }}
                    className="absolute top-0 w-2 h-full bg-[#B84A69] rounded-full"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Control Deck */}
          <div className="relative z-10 space-y-3">
            <div className="flex items-center justify-center gap-4">
              <button
                type="button"
                onClick={handleRandomTune}
                disabled={isTuning}
                className="px-3.5 py-2.5 bg-[#160F1C] hover:bg-white/5 border border-white/10 rounded-full transition text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                title="انتخاب موج تصادفی"
              >
                <Shuffle className={`w-4 h-4 ${isTuning ? 'animate-spin text-[#F0B6C2]' : ''}`} />
                <span className="text-xs font-semibold">ایستگاه تصادفی</span>
              </button>

              <button
                type="button"
                onClick={togglePlay}
                disabled={isTuning}
                className={`p-4 rounded-full transition flex items-center justify-center cursor-pointer ${
                  isPlaying
                    ? 'bg-rose-600 hover:bg-rose-500 text-white'
                    : 'bg-[#B84A69] hover:bg-[#A03A58] text-white'
                }`}
                title={isPlaying ? 'توقف پخش' : 'پخش اثر'}
              >
                {isPlaying ? (
                  <Pause className="w-5 h-5 fill-white stroke-none" />
                ) : (
                  <Play className="w-5 h-5 fill-white stroke-none" />
                )}
              </button>

              <button
                type="button"
                onClick={handleNextTrack}
                disabled={isTuning}
                className="p-3 bg-[#160F1C] hover:bg-white/5 border border-white/10 rounded-full transition text-slate-200 cursor-pointer"
                title="اثر بعدی"
              >
                <SkipForward className="w-4 h-4" />
              </button>
            </div>

            <p className="text-[11px] text-slate-400 text-center leading-normal">
              {track.kind === 'broadcast'
                ? 'در حال پخش صدای واقعی ضبط‌شده توسط هنرجوی برگزیده (دارای امتیاز بالای ۹۰).'
                : 'ایستگاه آرشیو مرجع — برای تست گوش، آکورد گام را پخش می‌کند. آثار بالای ۹۰ کاربران با صدای واقعی در لیست نوبت پخش می‌نشینند.'}
            </p>
          </div>
        </div>

        {/* RIGHT: Track Details & Coach Feedback */}
        <div className="lg:col-span-6 bg-[#221729] border border-white/10 rounded-2xl p-6 flex flex-col justify-between">
          <div className="space-y-5 text-right">
            <div className="border-b border-white/10 pb-4 flex items-start justify-between gap-3">
              <div>
                <span className="text-xs text-slate-400">مشخصات اجرایی اثر</span>
                <h4 className="text-sm font-bold text-white mt-1 flex items-center gap-2 justify-start">
                  <Disc className={`w-4 h-4 text-[#F0B6C2] ${isPlaying ? 'animate-spin' : ''}`} />
                  <span>{track.title}</span>
                </h4>
              </div>
              {track.scoreOverall && (
                <span className="text-xs font-bold text-[#F0B6C2] tabular-nums shrink-0">
                  امتیاز {track.scoreOverall}%
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#160F1C] p-3.5 rounded-xl border border-white/10">
                <span className="text-[11px] text-slate-400 block">اجراکننده / هنرمند:</span>
                <span className="font-bold text-white mt-1 block">{track.vocalist}</span>
              </div>
              <div className="bg-[#160F1C] p-3.5 rounded-xl border border-white/10">
                <span className="text-[11px] text-slate-400 block">ژانر طنین:</span>
                <span className="font-bold text-[#F0B6C2] mt-1 block">{track.farsiCategory}</span>
              </div>
              <div className="bg-[#160F1C] p-3.5 rounded-xl border border-white/10">
                <span className="text-[11px] text-slate-400 block">اثر مرجع:</span>
                <span className="font-bold text-white mt-1 block">{track.poemAuthor}</span>
              </div>
              <div className="bg-[#160F1C] p-3.5 rounded-xl border border-white/10">
                <span className="text-[11px] text-slate-400 block">نوع پخش:</span>
                <span className="font-bold text-white mt-1 block">
                  {track.kind === 'broadcast' ? 'صدای واقعی کاربر' : 'فرکانس مرجع'}
                </span>
              </div>
            </div>

            <div className="bg-[#B84A69]/10 border border-[#B84A69]/25 p-4 rounded-xl space-y-2">
              <div className="flex items-center gap-2 justify-start">
                <Award className="w-4 h-4 text-[#F0B6C2]" />
                <span className="text-xs font-bold text-[#F0B6C2]">تحلیل فنی مربی هوشمند</span>
              </div>
              <p className="text-xs text-slate-200 leading-loose text-right line-clamp-4">
                {track.coachReview}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 pt-4 text-xs font-semibold">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleLike(track)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full transition border cursor-pointer ${
                    activeHasLiked
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                      : 'bg-[#160F1C] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <Heart className={`w-3.5 h-3.5 ${activeHasLiked ? 'fill-rose-500 stroke-none' : ''}`} />
                  <span className="tabular-nums">{activeLikes} پسند</span>
                </button>

                <button
                  type="button"
                  onClick={() => openGraphicCardForTrack(track)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#B84A69]/15 border border-[#B84A69]/40 text-[#F0B6C2] hover:text-white transition cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>کارت گرافیکی</span>
                </button>

                <a
                  href={activeTelegramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#229ED9]/15 border border-[#229ED9]/40 text-[#5CC2F2] hover:text-white transition"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>تلگرام</span>
                </a>

                <button
                  type="button"
                  onClick={() => handleShare(track.id)}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#160F1C] border border-white/10 text-slate-300 hover:border-white/25 transition cursor-pointer"
                >
                  {copiedId === track.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">کپی شد</span>
                    </>
                  ) : (
                    <>
                      <Share2 className="w-3.5 h-3.5" />
                      <span>لینک</span>
                    </>
                  )}
                </button>
              </div>

              <span className="text-xs text-slate-400 font-mono tabular-nums">{track.duration}</span>
            </div>
          </div>
        </div>
      </div>

      {/* PUBLIC SOCIAL AUDIO FEED (REAL USER RECORDINGS +90) */}
      <div className="bg-[#221729] border border-white/10 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="text-right">
            <h4 className="text-base font-bold text-white flex items-center gap-2">
              <Mic className="w-4 h-4 text-[#F0B6C2]" />
              <span>تالار اجتماعی رادیو نوا (آثار +۹۰ کاربران)</span>
            </h4>
            <p className="text-xs text-slate-400 mt-1">
              بشنوید، پسند کنید و کارت گرافیکی آثار برگزیده را در تلگرام و شبکه‌های اجتماعی به اشتراک بگذارید.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap bg-[#160F1C] p-1 rounded-full border border-white/10 text-[11px] font-semibold gap-1">
              <button
                type="button"
                onClick={() => setFeedFilter('all')}
                className={`px-3 py-1 rounded-full cursor-pointer transition ${
                  feedFilter === 'all' ? 'bg-[#B84A69] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                همه
              </button>
              <button
                type="button"
                onClick={() => setFeedFilter('poetry')}
                className={`px-3 py-1 rounded-full cursor-pointer transition ${
                  feedFilter === 'poetry' ? 'bg-[#B84A69] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                شعر و دکلمه
              </button>
              <button
                type="button"
                onClick={() => setFeedFilter('singing')}
                className={`px-3 py-1 rounded-full cursor-pointer transition ${
                  feedFilter === 'singing' ? 'bg-[#B84A69] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                آواز و تصنیف
              </button>
              <button
                type="button"
                onClick={() => setFeedFilter('instrument')}
                className={`px-3 py-1 rounded-full cursor-pointer transition ${
                  feedFilter === 'instrument' ? 'bg-[#B84A69] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                نوازندگی ساز
              </button>
            </div>

            <div className="flex bg-[#160F1C] p-1 rounded-full border border-white/10 text-[11px] font-semibold gap-1">
              <button
                type="button"
                onClick={() => setFeedSort('newest')}
                className={`px-3 py-1 rounded-full cursor-pointer transition ${
                  feedSort === 'newest' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                جدیدترین
              </button>
              <button
                type="button"
                onClick={() => setFeedSort('popular')}
                className={`px-3 py-1 rounded-full cursor-pointer transition ${
                  feedSort === 'popular' ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                محبوب‌ترین
              </button>
            </div>

            <button
              type="button"
              onClick={fetchBroadcastQueue}
              disabled={isLoadingTracks}
              className="px-3.5 py-2 rounded-full bg-[#160F1C] hover:bg-white/5 border border-white/10 text-xs font-semibold text-slate-300 flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingTracks ? 'animate-spin text-[#F0B6C2]' : ''}`} />
              <span>بروزرسانی</span>
            </button>

            <button
              type="button"
              onClick={handleToggleAdminPanel}
              className={`px-3.5 py-2 rounded-full border text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                isAdminPanelOpen
                  ? 'bg-[#B84A69] border-[#B84A69] text-white'
                  : 'bg-[#160F1C] border-white/15 text-[#F0B6C2] hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>تایید ادمین</span>
            </button>
          </div>
        </div>

        {/* ADMIN MODERATION CONSOLE */}
        {isAdminPanelOpen && (
          <div className="bg-[#160F1C] border border-[#B84A69]/45 rounded-2xl p-5 space-y-4 text-right">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h5 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#F0B6C2]" />
                  <span>پنل تایید و نظارت مدیر رادیو نوا</span>
                </h5>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  آثار ارسالی کاربران (+۹۰) ابتدا اینجا با صدا شنیده و سپس برای پخش عمومی تایید یا حذف می‌شوند.
                </p>
              </div>
              {adminToken && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fetchAdminTracks(adminToken)}
                    disabled={adminLoading}
                    className="px-3 py-1.5 rounded-full bg-[#221729] border border-white/10 text-[11px] font-semibold text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${adminLoading ? 'animate-spin' : ''}`} />
                    <span>بروزرسانی صف</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleAdminLogout}
                    className="px-3 py-1.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-[11px] font-bold text-rose-300 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" />
                    <span>خروج</span>
                  </button>
                </div>
              )}
            </div>

            {adminError && (
              <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 text-xs text-rose-300">
                {adminError}
              </div>
            )}

            {!adminToken ? (
              adminStatus?.needsBootstrap ? (
                <form onSubmit={handleAdminBootstrap} className="space-y-3 max-w-md">
                  <div className="text-xs text-slate-300 leading-relaxed">
                    هنوز رمز عبور مدیریت رادیو تنظیم نشده است. یک رمز امن (حداقل ۸ کاراکتر) برای پنل ادمین تعیین کنید:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="password"
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      placeholder="رمز عبور ادمین (۸+ کاراکتر)"
                      className="bg-[#221729] border border-white/15 focus:border-[#B84A69] rounded-xl px-3.5 py-2 text-xs text-white outline-none"
                    />
                    <input
                      type="password"
                      value={adminConfirmPassword}
                      onChange={(e) => setAdminConfirmPassword(e.target.value)}
                      placeholder="تکرار رمز عبور ادمین"
                      className="bg-[#221729] border border-white/15 focus:border-[#B84A69] rounded-xl px-3.5 py-2 text-xs text-white outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={adminLoading}
                    className="px-5 py-2 rounded-full bg-[#B84A69] hover:bg-[#A03A58] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    {adminLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>ثبت رمز و ورود به پنل ادمین</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleAdminLogin} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 max-w-md">
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="رمز عبور ادمین رادیو..."
                    className="flex-1 bg-[#221729] border border-white/15 focus:border-[#B84A69] rounded-full px-4 py-2 text-xs text-white outline-none"
                  />
                  <button
                    type="submit"
                    disabled={adminLoading}
                    className="px-5 py-2 rounded-full bg-[#B84A69] hover:bg-[#A03A58] text-white text-xs font-bold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {adminLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                    <span>ورود مدیر</span>
                  </button>
                </form>
              )
            ) : (
              <div className="space-y-4">
                <div className="bg-[#221729] border border-white/10 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1 text-right">
                    <div className="text-xs font-bold text-white flex items-center gap-1.5">
                      <Rss className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>فید خودکار پادکست یوتیوب (RSS)</span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      این لینک را یک‌بار در بخش YouTube Studio &gt; New podcast &gt; Submit RSS feed ثبت کنید:
                    </p>
                    <div dir="ltr" className="text-[11px] font-mono text-[#F0B6C2] truncate">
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
                      className="px-3.5 py-2 rounded-full bg-[#B84A69] hover:bg-[#A03A58] text-white text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      {rssCopied ? <Check className="w-3.5 h-3.5" /> : <Rss className="w-3.5 h-3.5" />}
                      <span>{rssCopied ? 'لینک RSS کپی شد' : 'کپی لینک RSS'}</span>
                    </button>
                    <a
                      href={PODCAST_RSS_PATH}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 rounded-full bg-[#160F1C] border border-white/15 text-[11px] font-semibold text-slate-300 hover:text-white whitespace-nowrap"
                    >
                      مشاهده XML
                    </a>
                  </div>
                </div>

                {/* Waveform Video Generator Status & Output */}
                {generatingVideo && (
                  <div className="bg-[#221729] border border-[#B84A69]/45 rounded-xl p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <Loader2 className="w-4 h-4 text-[#F0B6C2] animate-spin shrink-0" />
                        <span className="text-xs font-bold text-white truncate">
                          در حال رندر{' '}
                          {generatingVideo.format === 'shorts'
                            ? 'ویدیوی شورتس (۹:۱۶)'
                            : 'ویدیوی یوتیوب (۱۶:۹)'}
                          : {generatingVideo.title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-bold text-[#F0B6C2] tabular-nums">
                          {generatingVideo.progress}٪
                        </span>
                        <button
                          type="button"
                          onClick={handleCancelVideoGeneration}
                          className="px-2.5 py-1 rounded-full bg-rose-500/15 border border-rose-500/30 text-[11px] font-bold text-rose-300 hover:text-white flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                          <span>لغو</span>
                        </button>
                      </div>
                    </div>
                    <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-l from-[#B84A69] to-sky-400 transition-all duration-200"
                        style={{ width: `${Math.max(3, generatingVideo.progress)}%` }}
                      />
                    </div>
                    <p className="text-[11px] text-slate-400">
                      لطفاً تا پایان رندر زنده موج صوتی (معادل مدت فایل صوتی) این تب را نبندید.
                    </p>
                  </div>
                )}

                {generatedVideo && !generatingVideo && (
                  <div className="bg-[#221729] border border-emerald-500/40 rounded-xl p-4 space-y-3">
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
                        <div className="text-[11px] text-slate-300 truncate">
                          {generatedVideo.title} · فرمت{' '}
                          <span className="uppercase font-mono">{generatedVideo.data.ext}</span> ·{' '}
                          {(generatedVideo.data.blob.size / (1024 * 1024)).toFixed(2)} مگابایت
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <a
                          href={generatedVideo.data.url}
                          download={generatedVideo.data.fileName}
                          className="px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>دانلود ویدیو ({generatedVideo.data.ext.toUpperCase()})</span>
                        </a>
                        <button
                          type="button"
                          onClick={clearGeneratedVideo}
                          className="p-1.5 rounded-full bg-[#160F1C] border border-white/15 text-slate-400 hover:text-white cursor-pointer"
                          title="بستن پیش‌نمایش"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="flex justify-center bg-[#0B0910] rounded-xl p-2 border border-white/10">
                      <video
                        src={generatedVideo.data.url}
                        controls
                        playsInline
                        className={
                          generatedVideo.data.format === 'shorts'
                            ? 'max-h-[340px] w-auto rounded-lg'
                            : 'w-full max-w-xl rounded-lg'
                        }
                      />
                    </div>
                  </div>
                )}

                {(() => {
                  const pendingList = adminTracks.filter((t) => t.status === 'pending');
                  const liveList = adminTracks.filter((t) => t.status !== 'pending');
                  return (
                    <>
                      <div className="space-y-2.5">
                        <div className="text-xs font-bold text-amber-300 flex items-center justify-between">
                          <span>صف در انتظار تایید ({pendingList.length})</span>
                        </div>
                        {pendingList.length === 0 ? (
                          <div className="bg-[#221729] border border-white/10 rounded-xl p-3 text-xs text-slate-400">
                            در حال حاضر اثر جدیدی در صف انتظار نیست.
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {pendingList.map((item) => (
                              <div
                                key={item.id}
                                className="bg-[#221729] border border-amber-500/35 rounded-xl p-3.5 space-y-2.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-white">
                                      {item.performerName} — {item.title}
                                    </div>
                                    <div className="text-[11px] text-slate-400 mt-0.5">
                                      {item.farsiCategory} · امتیاز {item.scoreOverall}% · {formatSeconds(item.durationSeconds)}
                                    </div>
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => handleAdminPreviewTrack(item)}
                                      disabled={adminBusyTrackId === item.id}
                                      className="px-3 py-1.5 rounded-full bg-[#160F1C] border border-white/15 text-[11px] font-semibold text-slate-200 hover:text-white flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      <Volume2 className="w-3.5 h-3.5 text-[#F0B6C2]" />
                                      <span>{adminPreview?.id === item.id ? 'بستن پخش' : 'شنیدن اثر'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleGenerateTrackVideo(item, 'shorts')}
                                      disabled={Boolean(generatingVideo) || adminBusyTrackId === item.id}
                                      className="px-3 py-1.5 rounded-full bg-[#B84A69]/15 hover:bg-[#B84A69]/30 disabled:opacity-45 border border-[#B84A69]/40 text-[11px] font-bold text-[#E9D5FF] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                                      title="ساخت خودکار ویدیوی عمودی ۹:۱۶ برای YouTube Shorts و اینستاگرام"
                                    >
                                      <Smartphone className="w-3.5 h-3.5 text-[#F0B6C2]" />
                                      <span>شورتس ۹:۱۶</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleGenerateTrackVideo(item, 'landscape')}
                                      disabled={Boolean(generatingVideo) || adminBusyTrackId === item.id}
                                      className="px-3 py-1.5 rounded-full bg-sky-500/15 hover:bg-sky-500/30 disabled:opacity-45 border border-sky-400/35 text-[11px] font-bold text-sky-200 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                                      title="ساخت خودکار ویدیوی افقی ۱۶:۹ برای کانال یوتیوب"
                                    >
                                      <MonitorPlay className="w-3.5 h-3.5 text-sky-300" />
                                      <span>ویدیو ۱۶:۹</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleAdminApproveTrack(item.id)}
                                      disabled={adminBusyTrackId === item.id}
                                      className="px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      <CheckCircle2 className="w-3.5 h-3.5" />
                                      <span>تایید و انتشار</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleAdminDeleteTrack(item.id)}
                                      disabled={adminBusyTrackId === item.id}
                                      className="px-3 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-600 border border-rose-500/30 text-rose-300 hover:text-white text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      <span>رد و حذف</span>
                                    </button>
                                  </div>
                                </div>
                                {adminPreview?.id === item.id && (
                                  <audio src={adminPreview.url} controls autoPlay className="w-full h-9" />
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {liveList.length > 0 && (
                        <div className="space-y-2 border-t border-white/10 pt-3">
                          <div className="text-xs font-bold text-slate-300">
                            آثار تاییدشده روی آنتن ({liveList.length})
                          </div>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                            {liveList.map((item) => (
                              <div
                                key={item.id}
                                className="bg-[#221729] border border-white/10 rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0 flex-1">
                                  <div className="font-bold text-white truncate">{item.performerName}</div>
                                  <div className="text-[11px] text-slate-400 truncate">
                                    {item.title} ({item.scoreOverall}%)
                                  </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleGenerateTrackVideo(item, 'shorts')}
                                    disabled={Boolean(generatingVideo) || adminBusyTrackId === item.id}
                                    className="px-2.5 py-1 rounded-full bg-[#B84A69]/15 hover:bg-[#B84A69]/30 disabled:opacity-45 border border-[#B84A69]/35 text-[11px] font-semibold text-[#E9D5FF] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                                    title="تولید ویدیوی شورتس ۹:۱۶"
                                  >
                                    <Smartphone className="w-3 h-3 text-[#F0B6C2]" />
                                    <span>شورتس</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleGenerateTrackVideo(item, 'landscape')}
                                    disabled={Boolean(generatingVideo) || adminBusyTrackId === item.id}
                                    className="px-2.5 py-1 rounded-full bg-sky-500/15 hover:bg-sky-500/30 disabled:opacity-45 border border-sky-400/35 text-[11px] font-semibold text-sky-200 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                                    title="تولید ویدیوی افقی ۱۶:۹"
                                  >
                                    <MonitorPlay className="w-3 h-3 text-sky-300" />
                                    <span>۱۶:۹</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleAdminDeleteTrack(item.id)}
                                    disabled={adminBusyTrackId === item.id}
                                    className="px-2.5 py-1 rounded-full bg-rose-500/10 hover:bg-rose-600 border border-rose-500/25 text-rose-300 hover:text-white text-[11px] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                                    title="حذف از رادیو"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                    <span>حذف</span>
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        )}

        {!dbConfigured ? (
          <div className="bg-[#160F1C] border border-amber-500/30 rounded-xl p-4 text-xs text-amber-200 leading-relaxed text-right">
            صف پخش همگانی آماده است و پس از اتصال دیتابیس کلادفلر فعال می‌شود.
          </div>
        ) : filteredBroadcasts.length === 0 && !isLoadingTracks ? (
          <div className="bg-[#160F1C] border border-white/10 rounded-xl p-5 text-center space-y-1">
            <p className="text-xs font-bold text-white">هنوز اثری در این دسته‌بندی ثبت نشده است.</p>
            <p className="text-xs text-slate-400">
              اولین نفر باشید! در بخش «ضبط و سنجش»، یکی از اشعار یا آوازها را با امتیاز بالای ۹۰ بخوانید تا صدایتان با نام خودتان اینجا پخش شود.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredBroadcasts.map((item, idx) => {
              const isCurrent = track.id === item.id;
              const currentLikes = likesCount[item.id] ?? item.likes;
              const liked = hasLiked[item.id] ?? false;

              return (
                <div
                  key={item.id}
                  className={`p-4 rounded-xl border transition flex items-center justify-between gap-3 ${
                    isCurrent
                      ? 'bg-[#B84A69]/15 border-[#B84A69]'
                      : 'bg-[#160F1C] border-white/10 hover:border-white/25'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => selectStation(idx, true)}
                    className="flex items-center gap-3 min-w-0 text-right flex-1 cursor-pointer"
                  >
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        isCurrent && isPlaying
                          ? 'bg-rose-600 text-white'
                          : 'bg-[#B84A69]/20 text-[#F0B6C2]'
                      }`}
                    >
                      {isCurrent && isPlaying ? (
                        <Pause className="w-4 h-4 fill-white stroke-none" />
                      ) : (
                        <Play className="w-4 h-4 fill-[#F0B6C2] stroke-none" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{item.performerName}</div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">{item.title}</div>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0 text-xs">
                    <span className="font-bold text-[#F0B6C2] flex items-center gap-1 tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-[#F0B6C2] stroke-none" />
                      {item.scoreOverall}%
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        handleLike({
                          id: item.id,
                          kind: 'broadcast',
                          frequency: '',
                          title: item.title,
                          vocalist: item.performerName,
                          farsiCategory: item.farsiCategory,
                          poemAuthor: item.author,
                          duration: formatSeconds(item.durationSeconds),
                          likes: item.likes,
                          coachReview: item.coachFeedback,
                          scoreOverall: item.scoreOverall,
                          audioUrl: item.audioUrl,
                        })
                      }
                      className={`px-2.5 py-1.5 rounded-full border flex items-center gap-1 transition cursor-pointer ${
                        liked
                          ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                          : 'border-white/10 bg-[#221729] text-slate-300 hover:border-white/25'
                      }`}
                      title="پسندیدن"
                    >
                      <Heart className={`w-3 h-3 ${liked ? 'fill-rose-500 stroke-none' : ''}`} />
                      <span className="tabular-nums text-[11px]">{currentLikes}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setCardPayload({
                          id: item.id,
                          performerName: item.performerName,
                          title: item.title,
                          author: item.author,
                          farsiCategory: item.farsiCategory,
                          scoreOverall: item.scoreOverall,
                        })
                      }
                      className="p-1.5 rounded-full border border-white/10 bg-[#221729] text-[#F0B6C2] hover:border-[#B84A69]/50 transition cursor-pointer"
                      title="ساخت کارت گرافیکی و اشتراک در تلگرام"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
