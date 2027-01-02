import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Bot,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Globe,
  LayoutDashboard,
  ListTodo,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Play,
  PlugZap,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Send,
  Settings2,
  Share2,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  TrendingUp,
  Target,
  Users,
  Megaphone,
  FileBarChart2,
  ExternalLink,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import {
  ACCESS_LEVEL_META,
  AI_AGENTS,
  AiAgentId,
  AiCalendarChannel,
  AiCalendarStatus,
  AiManagerDashboardResponse,
  AiManagerTask,
  AiTaskStatus,
  CAMPAIGN_STATUS_LABELS,
  CHANNEL_LABELS,
  COMMAND_EXAMPLES,
  COST_TYPE_LABELS,
  getAgentSpec,
  GrowthCampaignStatus,
  GrowthCostType,
  GrowthDashboardResponse,
  GrowthOpportunityCategory,
  GrowthOpportunityStatus,
  GrowthSocialChannel,
  OPPORTUNITY_CATEGORY_LABELS,
  OPPORTUNITY_STATUS_LABELS,
  OUTREACH_ROLE_LABELS,
  OUTREACH_STATUS_LABELS,
  OutreachConsentStatus,
  OutreachRole,
  OutreachStatus,
  POEM_LICENSE_LABELS,
  PoemLicenseStatus,
  TASK_STATUS_LABELS,
  DEFAULT_VOICE_PREFERENCES,
  VOICE_COMMAND_EXAMPLES,
  VOICE_DOMAIN_META,
  VOICE_PERSONAS,
  VOICE_STATE_META,
  VoiceAssistantName,
  VoiceCommanderCommandResponse,
  VoiceCommanderState,
  VoiceDetailLevel,
  VoiceDomainId,
  VoiceLanguage,
  VoicePendingConfirmation,
  VoicePreferences,
  VoiceProvidersStatus,
  VoiceSessionRecord,
} from '../../shared/aiManager';
import RadioStudioAdmin from './RadioStudioAdmin';

type ManagerSection =
  | 'dashboard'
  | 'voice'
  | 'chat'
  | 'agents'
  | 'calendar'
  | 'tasks'
  | 'radio'
  | 'social'
  | 'seo'
  | 'lyrics'
  | 'growth'
  | 'analytics'
  | 'approvals'
  | 'logs'
  | 'integrations';

type GrowthSubView = 'campaigns' | 'opportunities' | 'social' | 'outreach' | 'referrals' | 'reports';

const VOICE_PREFS_STORAGE_KEY = 'nava_voice_commander_prefs_v1';

function loadVoicePrefs(): VoicePreferences {
  try {
    const raw = localStorage.getItem(VOICE_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_VOICE_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<VoicePreferences>;
    return {
      voiceName: parsed.voiceName || DEFAULT_VOICE_PREFERENCES.voiceName,
      speechRate: Math.max(0.8, Math.min(1.4, Number(parsed.speechRate) || 1.0)),
      detailLevel:
        parsed.detailLevel === 'concise' || parsed.detailLevel === 'detailed'
          ? parsed.detailLevel
          : 'balanced',
      language: parsed.language === 'en-US' ? 'en-US' : 'fa-IR',
      voiceReplyEnabled: typeof parsed.voiceReplyEnabled === 'boolean' ? parsed.voiceReplyEnabled : true,
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : true,
      sttMode:
        parsed.sttMode === 'server' || parsed.sttMode === 'browser' ? parsed.sttMode : 'auto',
    };
  } catch {
    return { ...DEFAULT_VOICE_PREFERENCES };
  }
}

export default function NavaAiManagerPanel({ adminToken }: { adminToken: string }) {
  const [view, setView] = useState<ManagerSection>('dashboard');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AiManagerDashboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Chat / Command
  const [commandText, setCommandText] = useState('');

  // Task manager
  const [taskFilter, setTaskFilter] = useState<'all' | AiTaskStatus>('all');
  const [selectedTask, setSelectedTask] = useState<AiManagerTask | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Quick dispatch form
  const [dispAgent, setDispAgent] = useState<AiAgentId>('content');
  const [dispTitle, setDispTitle] = useState('');
  const [dispInstruction, setDispInstruction] = useState('');

  // Calendar form
  const [calTitle, setCalTitle] = useState('');
  const [calChannel, setCalChannel] = useState<AiCalendarChannel>('instagram');
  const [calDate, setCalDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [calSummary, setCalSummary] = useState('');

  // Poem form
  const [poemTitle, setPoemTitle] = useState('');
  const [poemPoet, setPoemPoet] = useState('');
  const [poemEra, setPoemEra] = useState('کلاسیک');
  const [poemStyle, setPoemStyle] = useState('غزل');
  const [poemTopic, setPoemTopic] = useState('عاشقانه و عرفانی');
  const [poemSource, setPoemSource] = useState('');
  const [poemLicense, setPoemLicense] = useState<PoemLicenseStatus>('public_domain');
  const [poemText, setPoemText] = useState('');

  // Approval confirmation state
  const [specialConfirmIds, setSpecialConfirmIds] = useState<Record<string, boolean>>({});
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});

  // Growth Engine state
  const [growthSub, setGrowthSub] = useState<GrowthSubView>('opportunities');
  const [growthData, setGrowthData] = useState<GrowthDashboardResponse | null>(null);
  const [growthLoading, setGrowthLoading] = useState(false);

  // Campaign form
  const [cmpName, setCmpName] = useState('');
  const [cmpChannel, setCmpChannel] = useState('چندکاناله');
  const [cmpObjective, setCmpObjective] = useState('');
  const [cmpUtm, setCmpUtm] = useState('');
  const [cmpBudget, setCmpBudget] = useState('0');
  const [cmpNotes, setCmpNotes] = useState('');
  const [cmpSpendInputs, setCmpSpendInputs] = useState<Record<string, string>>({});

  // Opportunity form
  const [oppTitle, setOppTitle] = useState('');
  const [oppUrl, setOppUrl] = useState('');
  const [oppCat, setOppCat] = useState<GrowthOpportunityCategory>('media');
  const [oppCost, setOppCost] = useState<GrowthCostType>('free');
  const [oppFit, setOppFit] = useState('8');
  const [oppAuth, setOppAuth] = useState('7');
  const [oppReach, setOppReach] = useState('7');
  const [oppNote, setOppNote] = useState('');

  // Direct Telegram send (social view)
  const [telegramText, setTelegramText] = useState(
    '🎙️ رادیو نوا | تست اتصال ایجنت نوا انجام شد. به‌زودی هر روز با شعر، آواز و ساز همراه‌تان هستیم. studionava.ir'
  );
  const [telegramSendResult, setTelegramSendResult] = useState<{
    kind: 'success' | 'error';
    text: string;
  } | null>(null);
  const [telegramBotStatus, setTelegramBotStatus] = useState<any>(null);
  useEffect(() => {
    fetch('/api/admin/agent/telegram-bot/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j?.bot) setTelegramBotStatus(j.bot); })
      .catch(() => undefined);
  }, []);

  // Growth social draft form
  const [gsSourceKind, setGsSourceKind] = useState<'site' | 'radio' | 'podcast' | 'challenge'>('site');
  const [gsSourceTitle, setGsSourceTitle] = useState('');
  const [gsChannel, setGsChannel] = useState<GrowthSocialChannel>('instagram');
  const [gsDate, setGsDate] = useState('');

  // Outreach form
  const [outName, setOutName] = useState('');
  const [outRole, setOutRole] = useState<OutreachRole>('instructor');
  const [outChannel, setOutChannel] = useState('صفحه عمومی رسمی');
  const [outHandle, setOutHandle] = useState('');
  const [outNote, setOutNote] = useState('');
  const [outFollowUp, setOutFollowUp] = useState('');

  // Voice Commander state
  const [voiceState, setVoiceState] = useState<VoiceCommanderState>('ready');
  const [voicePrefs, setVoicePrefs] = useState<VoicePreferences>(loadVoicePrefs);
  const [voiceSessions, setVoiceSessions] = useState<VoiceSessionRecord[]>([]);
  const [activeVoiceSessionId, setActiveVoiceSessionId] = useState<string | null>(null);
  const [voicePendingConfs, setVoicePendingConfs] = useState<VoicePendingConfirmation[]>([]);
  const [voiceProviders, setVoiceProviders] = useState<VoiceProvidersStatus>({
    geminiStt: false,
    geminiTts: false,
    geminiOrchestrator: false,
    browserFallback: true,
  });
  const [voiceSearch, setVoiceSearch] = useState('');
  const [voiceLiveTranscript, setVoiceLiveTranscript] = useState('');
  const [voiceManualInput, setVoiceManualInput] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceMuted, setVoiceMuted] = useState(false);
  const [voiceMicActive, setVoiceMicActive] = useState(false);
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const [voiceConfirmClearAll, setVoiceConfirmClearAll] = useState(false);
  const [voiceSpecialAck, setVoiceSpecialAck] = useState<Record<string, boolean>>({});
  const [continueTaskId, setContinueTaskId] = useState('');

  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const waveAnimRef = useRef<number | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recognitionRef = useRef<any>(null);
  const browserTranscriptRef = useRef('');
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const activeVoiceSessionIdRef = useRef<string | null>(null);
  const voiceCancelledRef = useRef(false);

  useEffect(() => {
    activeVoiceSessionIdRef.current = activeVoiceSessionId;
  }, [activeVoiceSessionId]);

  useEffect(() => {
    try {
      localStorage.setItem(VOICE_PREFS_STORAGE_KEY, JSON.stringify(voicePrefs));
    } catch {
      // ignore storage errors
    }
  }, [voicePrefs]);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken}`,
  };

  const loadVoiceSessions = useCallback(
    async (query = '') => {
      try {
        const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
        const res = await fetch(`/api/admin/voice-commander/sessions${qs}`, {
          headers: { Authorization: `Bearer ${adminToken}` },
        });
        if (!res.ok) return;
        const json = await res.json();
        const sessions = Array.isArray(json.sessions) ? (json.sessions as VoiceSessionRecord[]) : [];
        setVoiceSessions(sessions);
        setVoicePendingConfs(
          Array.isArray(json.pendingConfirmations) ? (json.pendingConfirmations as VoicePendingConfirmation[]) : []
        );
        if (json.providers) setVoiceProviders(json.providers as VoiceProvidersStatus);
        if (!activeVoiceSessionIdRef.current && sessions.length > 0 && !query.trim()) {
          setActiveVoiceSessionId(sessions[0].id);
        }
      } catch {
        // non-fatal
      }
    },
    [adminToken]
  );

  const loadGrowth = useCallback(async () => {
    setGrowthLoading(true);
    try {
      const res = await fetch('/api/admin/growth/dashboard', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'بارگذاری موتور رشد ممکن نشد.');
      setGrowthData(json as GrowthDashboardResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در دریافت داده‌های رشد.');
    } finally {
      setGrowthLoading(false);
    }
  }, [adminToken]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/ai-manager/dashboard', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'بارگذاری مدیر هوشمند نوا ممکن نشد.');
      setData(json as AiManagerDashboardResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در دریافت اطلاعات.');
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    loadDashboard();
    loadGrowth();
    loadVoiceSessions();
  }, [loadDashboard, loadGrowth, loadVoiceSessions]);

  const sendCommand = async (rawCommand?: string) => {
    const message = (rawCommand ?? commandText).trim();
    if (!message) return;
    setBusyKey('chat');
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/ai-manager/chat', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ message }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ثبت دستور ناموفق بود.');
      if (!rawCommand) setCommandText('');
      await loadDashboard();
      const count = Array.isArray(json.createdTaskIds) ? json.createdTaskIds.length : 0;
      setNotice(
        count > 0
          ? `دستور ثبت شد و ${count} وظیفه جدید در صف قرار گرفت؛ اجراکننده ساعتی آن‌ها را اجرا می‌کند.`
          : 'دستور ثبت شد (وظیفه مشابه قبلاً در صف وجود داشت).'
      );
      setView('chat');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ارسال دستور.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dispTitle.trim() || !dispInstruction.trim()) return;
    setBusyKey('create-task');
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/ai-manager/tasks', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          agentId: dispAgent,
          title: dispTitle.trim(),
          instruction: dispInstruction.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ایجاد وظیفه ناموفق بود.');
      setDispTitle('');
      setDispInstruction('');
      await loadDashboard();
      setNotice('وظیفه ثبت شد؛ اجراکننده ساعتی وظایف سطح ۱ و ۲ را اجرا می‌کند و خروجی سطح ۲ به مرکز تأییدها می‌رود.');
      setView('tasks');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ایجاد وظیفه.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleRunTask = async (taskId: string) => {
    setBusyKey(`run-${taskId}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/ai-manager/tasks/${encodeURIComponent(taskId)}/run`, {
        method: 'POST',
        headers: authHeaders,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'اجرای وظیفه با خطا مواجه شد.');
      await loadDashboard();
      setNotice('وظیفه اجرا شد. خروجی در صف وظایف یا مرکز تاییدها قابل بررسی است.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در اجرا.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleCancelTask = async (taskId: string) => {
    setBusyKey(`cancel-${taskId}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/ai-manager/tasks/${encodeURIComponent(taskId)}/cancel`, {
        method: 'POST',
        headers: authHeaders,
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'لغو وظیفه ناموفق بود.');
      await loadDashboard();
      setNotice('وظیفه لغو شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در لغو وظیفه.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleRunRunner = async () => {
    setBusyKey('runner');
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/agent/runner/run', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'اجرای اجراکننده وظایف ناموفق بود.');
      await loadDashboard();
      setNotice(json.notice || json.summary?.notice || 'اجراکننده وظایف اجرا شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در اجرای اجراکننده وظایف.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDecideApproval = async (id: string, decision: 'approve' | 'reject') => {
    setBusyKey(`aprv-${id}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/ai-manager/approvals/${encodeURIComponent(id)}/decide`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          decision,
          note: decisionNotes[id] || '',
          confirmSpecial: Boolean(specialConfirmIds[id]),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ثبت تصمیم ناموفق بود.');
      await loadDashboard();
      setNotice(json.dispatchNotice || (decision === 'approve' ? 'درخواست تایید شد.' : 'درخواست رد شد.'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت تصمیم.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleAddCalendar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!calTitle.trim() || !calDate) return;
    setBusyKey('add-cal');
    try {
      const res = await fetch('/api/admin/ai-manager/calendar', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          title: calTitle.trim(),
          channel: calChannel,
          scheduledDate: calDate,
          summary: calSummary.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ثبت برنامه ناموفق بود.');
      setCalTitle('');
      setCalSummary('');
      await loadDashboard();
      setNotice('آیتم تقویم ثبت شد؛ در تاریخ سررسید، اجراکننده ساعتی آن را به وظیفه تبدیل و اجرا می‌کند.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت تقویم.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleUpdateCalendarStatus = async (id: string, status: AiCalendarStatus) => {
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/ai-manager/calendar/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ status }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'تغییر وضعیت تقویم ناموفق بود.');
      await loadDashboard();
      setNotice(json.notice || 'وضعیت تقویم ذخیره شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در تغییر وضعیت تقویم.');
      await loadDashboard();
    }
  };

  const handleDeleteCalendar = async (id: string) => {
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/ai-manager/calendar/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'حذف آیتم تقویم ناموفق بود.');
      await loadDashboard();
      setNotice(json.notice || 'آیتم تقویم حذف شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در حذف آیتم تقویم.');
    }
  };

  const handleAddPoem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!poemTitle.trim() || !poemPoet.trim() || !poemText.trim()) return;
    setBusyKey('add-poem');
    setError(null);
    try {
      const res = await fetch('/api/admin/ai-manager/poems', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          title: poemTitle.trim(),
          poet: poemPoet.trim(),
          era: poemEra.trim(),
          style: poemStyle.trim(),
          topic: poemTopic.trim(),
          source: poemSource.trim(),
          licenseStatus: poemLicense,
          text: poemText.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ثبت شعر ناموفق بود.');
      setPoemTitle('');
      setPoemPoet('');
      setPoemSource('');
      setPoemText('');
      await loadDashboard();
      setNotice('شعر بررسی شد (تشخیص تکرار و نگارش) و در صف تایید مدیر قرار گرفت.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت شعر.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDecidePoem = async (id: string, decision: 'approve' | 'reject') => {
    setBusyKey(`poem-${id}`);
    setError(null);
    try {
      const res = await fetch(`/api/admin/ai-manager/poems/${encodeURIComponent(id)}/decide`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ decision }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'تصمیم‌گیری درباره شعر ناموفق بود.');
      await loadDashboard();
      setNotice(decision === 'approve' ? 'شعر تایید و مجاز به استفاده در بانک نوا شد.' : 'شعر رد شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت تصمیم.');
    } finally {
      setBusyKey(null);
    }
  };

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmpName.trim()) return;
    setBusyKey('cmp-create');
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/growth/campaigns', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          name: cmpName.trim(),
          channel: cmpChannel.trim(),
          objective: cmpObjective.trim(),
          utmCampaign: cmpUtm.trim(),
          budgetLimitTomans: Math.max(0, Number(cmpBudget) || 0),
          notes: cmpNotes.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ثبت کمپین ناموفق بود.');
      setCmpName('');
      setCmpObjective('');
      setCmpUtm('');
      setCmpBudget('0');
      setCmpNotes('');
      await Promise.all([loadGrowth(), loadDashboard()]);
      setNotice(
        Number(cmpBudget) > 0
          ? 'کمپین ثبت شد و سقف بودجه آن در مرکز تاییدها منتظر بررسی مدیر است.'
          : 'کمپین رشد با موفقیت ثبت شد.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت کمپین.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleUpdateCampaign = async (id: string, payload: { status?: GrowthCampaignStatus; spentTomans?: number }) => {
    setBusyKey(`cmp-${id}`);
    setError(null);
    try {
      const res = await fetch(`/api/admin/growth/campaigns/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'به‌روزرسانی کمپین ناموفق بود.');
      await loadGrowth();
      setNotice(json.notice || 'وضعیت/هزینه کمپین فقط ثبت دستی شد؛ تبلیغی اجرا نشد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در تغییر کمپین.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppTitle.trim() || !oppUrl.trim()) return;
    setBusyKey('opp-create');
    setError(null);
    try {
      const res = await fetch('/api/admin/growth/opportunities', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          title: oppTitle.trim(),
          sourceUrl: oppUrl.trim(),
          category: oppCat,
          costType: oppCost,
          audienceFit: Number(oppFit) || 7,
          authority: Number(oppAuth) || 6,
          estimatedReach: Number(oppReach) || 6,
          resultNote: oppNote.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ثبت فرصت معرفی ناموفق بود.');
      setOppTitle('');
      setOppUrl('');
      setOppNote('');
      await loadGrowth();
      setNotice('فرصت جدید بر اساس امتیاز ارتباط و اعتبار رتبه‌بندی و ثبت شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت فرصت.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleUpdateOpportunity = async (id: string, status: GrowthOpportunityStatus) => {
    setBusyKey(`opp-${id}`);
    setError(null);
    try {
      const res = await fetch(`/api/admin/growth/opportunities/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'تغییر وضعیت ناموفق بود.');
      await loadGrowth();
      setNotice(json.notice || 'وضعیت فرصت فقط ثبت دستی شد؛ تماسی از طرف سیستم گرفته نشد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در تغییر وضعیت فرصت.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleGenerateOppPitch = async (id: string) => {
    setBusyKey(`opp-pitch-${id}`);
    setError(null);
    try {
      const res = await fetch(`/api/admin/growth/opportunities/${encodeURIComponent(id)}/pitch`, {
        method: 'POST',
        headers: authHeaders,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'تولید متن معرفی ناموفق بود.');
      await loadGrowth();
      setNotice('متن معرفی اختصاصی و غیرتبلیغاتی آماده شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در تولید متن معرفی.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleSendTelegramDirect = async () => {
    const caption = telegramText.trim();
    if (!caption) return;
    setBusyKey('telegram-send');
    setTelegramSendResult(null);
    try {
      const res = await fetch('/api/admin/agent/post-telegram', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ caption }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        const detail = json.telegramDescription ? ` (${json.telegramDescription})` : '';
        throw new Error(`${json.error || 'ارسال پیام به کانال تلگرام ناموفق بود.'}${detail}`);
      }
      setTelegramSendResult({
        kind: 'success',
        text: json.messageId
          ? `پیام با موفقیت در کانال تلگرام منتشر شد. شناسه پیام: ${json.messageId}`
          : json.message || 'پیام با موفقیت در کانال تلگرام منتشر شد.',
      });
    } catch (err) {
      setTelegramSendResult({
        kind: 'error',
        text: err instanceof Error ? err.message : 'خطا در ارسال پیام به کانال تلگرام.',
      });
    } finally {
      setBusyKey(null);
    }
  };


  const handleRunTelegramDaily = async () => {
    setBusyKey('telegram-daily');
    setTelegramSendResult(null);
    try {
      const res = await fetch('/api/admin/agent/telegram-daily/run', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({}),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'اجرای پست روزانه تلگرام ناموفق بود.');
      setTelegramSendResult({
        kind: 'success',
        text: json.skipped
          ? 'پست روزانه امروز قبلاً منتشر شده است و دوباره ارسال نشد.'
          : json.messageId
            ? `پست روزانه تلگرام منتشر شد. شناسه پیام: ${json.messageId}`
            : json.message || 'پست روزانه تلگرام منتشر شد.',
      });
    } catch (err) {
      setTelegramSendResult({
        kind: 'error',
        text: err instanceof Error ? err.message : 'خطا در اجرای پست روزانه تلگرام.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateSocialDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gsSourceTitle.trim()) return;
    setBusyKey('gs-create');
    setError(null);
    try {
      const res = await fetch('/api/admin/growth/social-drafts', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          sourceKind: gsSourceKind,
          sourceTitle: gsSourceTitle.trim(),
          channel: gsChannel,
          scheduledDate: gsDate || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'تولید پیش‌نویس اجتماعی ناموفق بود.');
      setGsSourceTitle('');
      await Promise.all([loadGrowth(), loadDashboard()]);
      setNotice('محتوای شبکه اجتماعی تولید شد و در صف تایید مدیر قرار گرفت.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در تولید محتوای اجتماعی.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateOutreach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outName.trim() || !outHandle.trim()) return;
    setBusyKey('out-create');
    setError(null);
    try {
      const res = await fetch('/api/admin/growth/outreach', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          name: outName.trim(),
          role: outRole,
          publicContactChannel: outChannel.trim(),
          contactHandleOrUrl: outHandle.trim(),
          audienceNote: outNote.trim(),
          followUpDate: outFollowUp || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ثبت مخاطب همکاری ناموفق بود.');
      setOutName('');
      setOutHandle('');
      setOutNote('');
      setOutFollowUp('');
      await loadGrowth();
      setNotice('مخاطب جدید در مسیر همکاری ثبت شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت مخاطب.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleUpdateOutreach = async (
    id: string,
    payload: { status?: OutreachStatus; consentStatus?: OutreachConsentStatus }
  ) => {
    setBusyKey(`out-${id}`);
    setError(null);
    try {
      const res = await fetch(`/api/admin/growth/outreach/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'به‌روزرسانی وضعیت ناموفق بود.');
      await loadGrowth();
      setNotice(json.notice || 'وضعیت مخاطب فقط ثبت دستی شد؛ پیامی از طرف سیستم ارسال نشد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در تغییر وضعیت همکاری.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleGenerateOutreachPitch = async (id: string) => {
    setBusyKey(`out-pitch-${id}`);
    setError(null);
    try {
      const res = await fetch(`/api/admin/growth/outreach/${encodeURIComponent(id)}/pitch`, {
        method: 'POST',
        headers: authHeaders,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'تولید پیشنهاد همکاری ناموفق بود.');
      await loadGrowth();
      setNotice('پیشنهاد همکاری اختصاصی تولید و آماده بررسی مدیر شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در تولید پیام همکاری.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleGenerateReport = async (period: 'daily' | 'weekly') => {
    setBusyKey(`rep-${period}`);
    setError(null);
    try {
      const res = await fetch('/api/admin/growth/reports/generate', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ period }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'تولید گزارش رشد ناموفق بود.');
      await loadGrowth();
      setNotice(period === 'daily' ? 'گزارش واقعی رشد روزانه ثبت شد.' : 'گزارش واقعی رشد هفتگی ثبت شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در تولید گزارش.');
    } finally {
      setBusyKey(null);
    }
  };

  // ================= NAVA VOICE COMMANDER HANDLERS =================

  const stopVoicePlayback = useCallback(() => {
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
      audioPlayerRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const stopWaveAnimation = useCallback(() => {
    if (waveAnimRef.current !== null) {
      cancelAnimationFrame(waveAnimRef.current);
      waveAnimRef.current = null;
    }
  }, []);

  const cleanupMicResources = useCallback(() => {
    stopWaveAnimation();
    try {
      recognitionRef.current?.stop?.();
    } catch {
      // ignore
    }
    recognitionRef.current = null;
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    setVoiceMicActive(false);
  }, [stopWaveAnimation]);

  useEffect(() => {
    return () => {
      cleanupMicResources();
      stopVoicePlayback();
    };
  }, [cleanupMicResources, stopVoicePlayback]);

  // Live reactive waveform canvas
  useEffect(() => {
    const canvas = waveCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let phase = 0;
    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      let amp = 0.08;
      if (voiceState === 'listening' && analyserRef.current) {
        const buf = new Uint8Array(analyserRef.current.frequencyBinCount);
        analyserRef.current.getByteTimeDomainData(buf);
        let sum = 0;
        for (let i = 0; i < buf.length; i += 1) {
          const v = (buf[i] - 128) / 128;
          sum += v * v;
        }
        amp = Math.max(0.14, Math.min(1, Math.sqrt(sum / buf.length) * 4.2));
      } else if (voiceState === 'speaking') {
        amp = 0.35 + Math.abs(Math.sin(phase * 2.1)) * 0.38;
      } else if (voiceState === 'analyzing' || voiceState === 'transcribing' || voiceState === 'executing') {
        amp = 0.24 + Math.abs(Math.sin(phase * 1.4)) * 0.16;
      }

      const barCount = 42;
      const gap = w / barCount;
      const barColor =
        voiceState === 'listening'
          ? '#F43F5E'
          : voiceState === 'speaking'
          ? '#34D399'
          : voiceState === 'attention'
          ? '#F59E0B'
          : '#F5B544';

      for (let i = 0; i < barCount; i += 1) {
        const centerDist = 1 - Math.abs((i - barCount / 2) / (barCount / 2));
        const wave = Math.sin(phase * 2.6 + i * 0.42) * 0.5 + 0.5;
        const barH = Math.max(4, (h * 0.78) * amp * (0.28 + wave * 0.72) * (0.45 + centerDist * 0.55));
        const x = i * gap + gap * 0.2;
        const y = (h - barH) / 2;
        ctx.fillStyle = i % 3 === 0 ? '#FFD08A' : barColor;
        ctx.globalAlpha = voiceState === 'ready' ? 0.35 : 0.92;
        ctx.fillRect(x, y, Math.max(2.5, gap * 0.56), barH);
      }
      ctx.globalAlpha = 1;
      phase += voiceState === 'ready' ? 0.03 : 0.09;
      waveAnimRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => stopWaveAnimation();
  }, [voiceState, view, stopWaveAnimation]);

  const speakReply = useCallback(
    async (text: string) => {
      if (!text.trim() || !voicePrefs.voiceReplyEnabled || voiceMuted || !voicePrefs.enabled) {
        return;
      }
      stopVoicePlayback();
      setVoiceState('speaking');
      // 1) Prefer server Gemini TTS when available
      if (voiceProviders.geminiTts) {
        try {
          const res = await fetch('/api/admin/voice-commander/synthesize', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({
              text: text.slice(0, 1000),
              voiceName: voicePrefs.voiceName,
              language: voicePrefs.language,
            }),
          });
          if (res.ok) {
            const json = await res.json();
            if (json.audioBase64) {
              const audio = new Audio(`data:${json.mimeType || 'audio/wav'};base64,${json.audioBase64}`);
              audio.playbackRate = voicePrefs.speechRate;
              audioPlayerRef.current = audio;
              await new Promise<void>((resolve) => {
                audio.onended = () => resolve();
                audio.onerror = () => resolve();
                audio.play().catch(() => resolve());
              });
              if (audioPlayerRef.current === audio) {
                audioPlayerRef.current = null;
                setVoiceState('completed');
              }
              return;
            }
          }
        } catch {
          // fallback to browser speech synthesis
        }
      }
      // 2) Graceful browser SpeechSynthesis fallback
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        await new Promise<void>((resolve) => {
          const utter = new SpeechSynthesisUtterance(text.slice(0, 600));
          utter.lang = voicePrefs.language;
          utter.rate = voicePrefs.speechRate;
          utter.onend = () => resolve();
          utter.onerror = () => resolve();
          window.speechSynthesis.speak(utter);
        });
      }
      setVoiceState('completed');
    },
    [authHeaders, stopVoicePlayback, voiceMuted, voicePrefs, voiceProviders.geminiTts]
  );

  const dispatchVoiceCommand = useCallback(
    async (rawText: string) => {
      const commandText = rawText.trim();
      if (!commandText) {
        setVoiceState('ready');
        return;
      }
      setVoiceError(null);
      setVoiceLiveTranscript(commandText);
      setVoiceState('analyzing');
      try {
        const res = await fetch('/api/admin/voice-commander/command', {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({
            text: commandText,
            sessionId: activeVoiceSessionIdRef.current || undefined,
            language: voicePrefs.language,
            detailLevel: voicePrefs.detailLevel,
          }),
        });
        const json = (await res.json()) as VoiceCommanderCommandResponse;
        if (!res.ok) throw new Error(json.error || 'پردازش فرمان صوتی ناموفق بود.');

        setActiveVoiceSessionId(json.session.id);
        setVoiceManualInput('');
        setVoiceState(json.pendingConfirmation ? 'attention' : 'executing');

        await Promise.all([loadVoiceSessions(voiceSearch), loadDashboard(), loadGrowth()]);

        if (json.pendingConfirmation) {
          setVoiceState('attention');
          await speakReply(json.spokenSummary);
          setVoiceState('attention');
        } else {
          setVoiceState('completed');
          await speakReply(json.spokenSummary);
        }
      } catch (err) {
        setVoiceError(err instanceof Error ? err.message : 'خطا در ارسال یا اجرای دستور صوتی.');
        setVoiceState('attention');
      }
    },
    [authHeaders, loadDashboard, loadGrowth, loadVoiceSessions, speakReply, voicePrefs.detailLevel, voicePrefs.language, voiceSearch]
  );

  const handleStopAndSendVoice = useCallback(() => {
    setVoiceState('transcribing');
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    } else {
      cleanupMicResources();
      const t = browserTranscriptRef.current.trim();
      if (t) dispatchVoiceCommand(t);
      else setVoiceState('ready');
    }
  }, [cleanupMicResources, dispatchVoiceCommand]);

  const handleCancelVoiceSessionTurn = useCallback(() => {
    voiceCancelledRef.current = true;
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        // ignore
      }
    }
    cleanupMicResources();
    stopVoicePlayback();
    setVoiceLiveTranscript('');
    setVoiceError(null);
    setVoiceState('ready');
  }, [cleanupMicResources, stopVoicePlayback]);

  const handleStartListening = useCallback(async () => {
    if (!voicePrefs.enabled) {
      setVoiceError('قابلیت فرمانده صوتی غیرفعال است. از تنظیمات آن را فعال کنید.');
      setVoiceState('attention');
      return;
    }
    stopVoicePlayback();
    setVoiceError(null);
    setVoiceLiveTranscript('');
    browserTranscriptRef.current = '';
    recordedChunksRef.current = [];
    voiceCancelledRef.current = false;

    if (!navigator.mediaDevices?.getUserMedia) {
      setVoiceError('مرورگر شما اجازه دسترسی به میکروفون را پشتیبانی نمی‌کند. می‌توانید دستور را در کادر متنی پایین وارد کنید.');
      setVoiceState('attention');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      setVoiceMicActive(true);
      setVoiceState('listening');

      // Live amplitude analyser
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        audioCtxRef.current = ctx;
        analyserRef.current = analyser;
      }

      // Live browser SpeechRecognition for real-time Persian captioning + fallback
      const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRec && voicePrefs.sttMode !== 'server') {
        try {
          const recog = new SpeechRec();
          recog.lang = voicePrefs.language;
          recog.continuous = true;
          recog.interimResults = true;
          recog.onresult = (event: any) => {
            let finalText = '';
            let interimText = '';
            for (let i = 0; i < event.results.length; i += 1) {
              const seg = event.results[i][0]?.transcript || '';
              if (event.results[i].isFinal) finalText += seg + ' ';
              else interimText += seg + ' ';
            }
            const combined = (finalText + interimText).trim();
            if (combined) {
              browserTranscriptRef.current = combined;
              setVoiceLiveTranscript(combined);
            }
          };
          recog.onerror = () => {
            // Silent; MediaRecorder server STT still captures audio
          };
          recog.start();
          recognitionRef.current = recog;
        } catch {
          // ignore
        }
      }

      // MediaRecorder for server Gemini STT accuracy
      if (typeof MediaRecorder !== 'undefined') {
        const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
        const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) recordedChunksRef.current.push(ev.data);
        };
        recorder.onstop = async () => {
          cleanupMicResources();
          if (voiceCancelledRef.current) {
            recordedChunksRef.current = [];
            return;
          }
          const chunks = recordedChunksRef.current;
          recordedChunksRef.current = [];
          const fallbackText = browserTranscriptRef.current.trim();

          if (voicePrefs.sttMode !== 'browser' && voiceProviders.geminiStt && chunks.length > 0) {
            setVoiceState('transcribing');
            try {
              const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
              const base64Audio = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader();
                reader.onloadend = () => {
                  const res = String(reader.result || '');
                  const idx = res.indexOf(',');
                  resolve(idx >= 0 ? res.slice(idx + 1) : res);
                };
                reader.onerror = () => reject(new Error('read failed'));
                reader.readAsDataURL(blob);
              });
              const sttRes = await fetch('/api/admin/voice-commander/transcribe', {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify({
                  base64Audio,
                  mimeType: recorder.mimeType || 'audio/webm',
                  language: voicePrefs.language,
                }),
              });
              if (sttRes.ok) {
                const sttJson = await sttRes.json();
                if (sttJson.transcript) {
                  await dispatchVoiceCommand(String(sttJson.transcript));
                  return;
                }
              }
            } catch {
              // Fall back to live browser transcript below
            }
          }

          if (fallbackText) {
            await dispatchVoiceCommand(fallbackText);
          } else {
            setVoiceError('گفتاری تشخیص داده نشد. دوباره تلاش کنید یا فرمان را تایپ کنید.');
            setVoiceState('attention');
          }
        };
        recorder.start();
      }
    } catch (err) {
      cleanupMicResources();
      setVoiceError(
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'اجازه دسترسی به میکروفون داده نشد. لطفاً در مرورگر اجازه میکروفون را فعال کنید.'
          : 'خطا در فعال‌سازی میکروفون. می‌توانید از کادر متنی پایین استفاده کنید.'
      );
      setVoiceState('attention');
    }
  }, [authHeaders, cleanupMicResources, dispatchVoiceCommand, stopVoicePlayback, voicePrefs, voiceProviders.geminiStt]);

  const handleNewVoiceSession = async (taskId?: string) => {
    setVoiceError(null);
    try {
      const res = await fetch('/api/admin/voice-commander/sessions', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          language: voicePrefs.language,
          continueTaskId: taskId || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ایجاد جلسه جدید ناموفق بود.');
      await loadVoiceSessions(voiceSearch);
      setActiveVoiceSessionId(json.session.id);
      setContinueTaskId('');
      setVoiceState('ready');
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : 'خطا در ایجاد جلسه صوتی.');
    }
  };

  const handleDeleteVoiceSession = async (id: string) => {
    try {
      const res = await fetch(`/api/admin/voice-commander/sessions/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) throw new Error('حذف جلسه ناموفق بود.');
      if (activeVoiceSessionId === id) setActiveVoiceSessionId(null);
      await loadVoiceSessions(voiceSearch);
      setNotice('جلسه صوتی با موفقیت حذف شد.');
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : 'خطا در حذف جلسه.');
    }
  };

  const handleClearAllVoiceSessions = async () => {
    try {
      const res = await fetch('/api/admin/voice-commander/sessions', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) throw new Error('پاک‌سازی تاریخچه ناموفق بود.');
      setActiveVoiceSessionId(null);
      setVoiceConfirmClearAll(false);
      await loadVoiceSessions('');
      setNotice('کل تاریخچه مکالمات صوتی پاک‌سازی شد.');
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : 'خطا در پاک‌سازی تاریخچه.');
    }
  };

  const handleDecideVoiceConfirmation = async (conf: VoicePendingConfirmation, decision: 'confirm' | 'cancel') => {
    setBusyKey(`vconf-${conf.id}`);
    setVoiceError(null);
    try {
      const res = await fetch(`/api/admin/voice-commander/confirmations/${encodeURIComponent(conf.id)}/decide`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          decision,
          specialAck: Boolean(voiceSpecialAck[conf.id]),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ثبت تصمیم تأیید ناموفق بود.');
      await Promise.all([loadVoiceSessions(voiceSearch), loadDashboard(), loadGrowth()]);
      setVoiceState('ready');
      setNotice(json.replyText || 'تصمیم شما ثبت شد.');
      if (json.replyText) speakReply(json.replyText);
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : 'خطا در ثبت تصمیم.');
    } finally {
      setBusyKey(null);
    }
  };

  const activeVoiceSession = voiceSessions.find((s) => s.id === activeVoiceSessionId) || voiceSessions[0] || null;
  const activeVoiceMeta = VOICE_STATE_META[voiceState];

  const navTabs: Array<{ id: ManagerSection; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'dashboard', label: 'داشبورد فرماندهی', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
    { id: 'voice', label: 'فرمانده صوتی نوا', icon: <Mic className="w-3.5 h-3.5" />, badge: voicePendingConfs.length },
    { id: 'chat', label: 'گفت‌وگو و دستور', icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { id: 'agents', label: 'تیم ایجنت‌ها', icon: <Bot className="w-3.5 h-3.5" /> },
    { id: 'tasks', label: 'مدیریت وظایف', icon: <ListTodo className="w-3.5 h-3.5" />, badge: data?.analytics.tasksByStatus.queued },
    { id: 'approvals', label: 'مرکز تاییدها', icon: <ClipboardCheck className="w-3.5 h-3.5" />, badge: data?.analytics.pendingApprovals },
    { id: 'calendar', label: 'تقویم انتشار', icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: 'radio', label: 'رادیو و پادکست', icon: <Radio className="w-3.5 h-3.5" /> },
    { id: 'social', label: 'شبکه‌های اجتماعی', icon: <Share2 className="w-3.5 h-3.5" /> },
    { id: 'seo', label: 'مرکز سئو', icon: <Globe className="w-3.5 h-3.5" /> },
    { id: 'lyrics', label: 'بانک اشعار', icon: <BookOpen className="w-3.5 h-3.5" />, badge: data?.analytics.proposedPoems },
    { id: 'growth', label: 'موتور رشد و بازاریابی', icon: <TrendingUp className="w-3.5 h-3.5" />, badge: growthData?.totals.opportunitiesCount },
    { id: 'analytics', label: 'تحلیل عملکرد', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'logs', label: 'گزارش فعالیت‌ها', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'integrations', label: 'اتصال‌ها و تنظیمات', icon: <PlugZap className="w-3.5 h-3.5" /> },
  ];

  const filteredTasks = (data?.tasks || []).filter((t) => taskFilter === 'all' || t.status === taskFilter);

  if (loading && !data) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-xs text-[#B9B9C0]">
        <Loader2 className="w-5 h-5 animate-spin text-[#F5B544]" />
        <span>در حال بارگذاری مرکز فرماندهی مدیر هوشمند نوا...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-right">
      {/* Command Header */}
      <div className="rounded-2xl border border-[#2A2A30] bg-gradient-to-l from-[#F5B544]/20 via-[#16161A] to-[#F5B544]/15 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#FFD08A]" />
              <h2 className="text-lg font-extrabold text-[#F5F5F2]">مدیر هوشمند مجموعه نوا</h2>
            </div>
            <p className="text-xs text-[#B9B9C0] mt-1">
              مرکز فرماندهی هشت زیرایجنت تخصصی برای مدیریت محتوا، رادیو، شبکه‌های اجتماعی، سئو، اشعار و جامعه نوا.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-semibold border ${
                data?.geminiConfigured
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                  : 'bg-amber-500/15 border-amber-500/35 text-amber-200'
              }`}
            >
              {data?.geminiConfigured ? 'هوش مصنوعی فعال' : 'حالت برنامه‌ریزی پایه'}
            </span>
            <button
              type="button"
              onClick={loadDashboard}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1F1F24] hover:bg-[#2A2A30] border border-[#2A2A30] text-xs font-semibold text-[#F5F5F2] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>بروزرسانی</span>
            </button>
          </div>
        </div>

        {/* Navigation Strip */}
        <div className="flex flex-wrap gap-1.5">
          {navTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setView(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                view === t.id
                  ? 'bg-[#F5B544]/25 border-[#F5B544] text-[#F5F5F2]'
                  : 'bg-[#0A0A0C]/90 border-[#2A2A30] text-[#B9B9C0] hover:text-[#F5F5F2]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.badge && t.badge > 0 ? (
                <span className="px-1.5 py-0.2 rounded-full bg-[#F5B544] text-[#0A0A0C] text-[10px] tabular-nums">
                  {t.badge}
                </span>
              ) : null}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* 1. DASHBOARD */}
      {view === 'dashboard' && data && (
        <div className="space-y-5">
          {/* Nava Voice Commander Spotlight */}
          <div className="rounded-2xl border border-[#F5B544]/50 bg-gradient-to-l from-[#F5B544]/25 via-[#16161A] to-[#F5B544]/20 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="w-9 h-9 rounded-xl bg-[#F5B544]/25 border border-[#F5B544]/50 flex items-center justify-center text-[#FFD08A]">
                  <Mic className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold text-[#F5F5F2]">فرمانده صوتی نوا</h3>
                  <p className="text-[11px] text-[#B9B9C0]">
                    بدون تایپ کردن، با صدای خودتان تمام ایجنت‌ها، رادیو، موتور رشد و گزارش‌های واقعی نوا را هدایت کنید.
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setView('voice')}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-extrabold transition cursor-pointer shrink-0"
            >
              <Mic className="w-4 h-4" />
              <span>باز کردن فرمانده صوتی</span>
              {voicePendingConfs.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-[#0A0A0C] text-[10px] font-black tabular-nums">
                  {voicePendingConfs.length}
                </span>
              )}
            </button>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'وظایف در صف', value: data.analytics.tasksByStatus.queued },
              { label: 'منتظر تایید مدیر', value: data.analytics.pendingApprovals },
              { label: 'وظایف تکمیل‌شده', value: data.analytics.tasksByStatus.completed + data.analytics.tasksByStatus.approved },
              { label: 'وظایف دارای خطا', value: data.analytics.tasksByStatus.failed },
              { label: 'کاربران ثبت‌نام‌شده', value: data.analytics.totalUsers },
              { label: 'قسمت‌های رادیو جدید', value: data.analytics.totalRadio2Episodes },
              { label: 'امتیاز بررسی زنده سئو', value: `${data.seoAudit.score}%` },
              { label: 'کلید/قابلیت ثبت‌شده (نه اتصال آزموده‌شده)', value: `${data.integrations.filter((i) => i.configured).length} / ${data.integrations.length}` },
            ].map((k) => (
              <div key={k.label} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30]">
                <p className="text-[11px] text-[#B9B9C0]">{k.label}</p>
                <p className="text-xl font-extrabold text-[#F5F5F2] mt-1 tabular-nums">{k.value}</p>
              </div>
            ))}
          </div>

          {/* Quick Command Box */}
          <div className="p-5 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-3">
            <h3 className="text-sm font-extrabold text-[#F5F5F2]">دستور سریع به مدیر هوشمند</h3>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={commandText}
                onChange={(e) => setCommandText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendCommand()}
                placeholder="مثلاً: برای این هفته ۴ پادکست و یک تقویم اینستاگرام آماده کن..."
                className="flex-1 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-4 py-2.5 text-xs text-[#F5F5F2] placeholder:text-[#B9B9C0]/60"
              />
              <button
                type="button"
                disabled={busyKey === 'chat'}
                onClick={() => sendCommand()}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] disabled:opacity-50 text-[#0A0A0C] text-xs font-bold cursor-pointer"
              >
                {busyKey === 'chat' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>برنامه‌ریزی و واگذاری</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {COMMAND_EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => sendCommand(ex)}
                  className="px-2.5 py-1 rounded-full bg-[#0A0A0C] hover:bg-[#1F1F24] border border-[#2A2A30] text-[11px] text-[#B9B9C0] hover:text-[#FFD08A] transition cursor-pointer"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>

          {/* 3-Tier Access Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {([1, 2, 3] as const).map((lvl) => {
              const meta = ACCESS_LEVEL_META[lvl];
              return (
                <div key={lvl} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-2">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}>
                    <ShieldCheck className="w-3 h-3" />
                    {meta.label}
                  </span>
                  <p className="text-xs text-[#B9B9C0] leading-6">{meta.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. AI CHAT */}
      {view === 'chat' && data && (
        <div className="p-5 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-4">
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {data.chat.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#B9B9C0]">
                دستور خود را به زبان طبیعی بنویسید تا مدیر هوشمند آن را به وظایف تخصصی تبدیل کند.
              </div>
            ) : (
              data.chat.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-3.5 rounded-2xl text-xs leading-6 border ${
                    msg.role === 'user'
                      ? 'bg-[#F5B544]/15 border-[#F5B544]/35 mr-8 text-[#F5F5F2]'
                      : 'bg-[#0A0A0C] border-[#2A2A30] ml-8 text-[#F5F5F2]/95'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] text-[#B9B9C0] mb-1">
                    <span className="font-bold text-[#FFD08A]">
                      {msg.role === 'user' ? 'مدیر سایت' : 'مدیر هوشمند نوا'}
                    </span>
                    <span>{new Date(msg.createdAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="whitespace-pre-line">{msg.text}</p>
                  {msg.createdTaskIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setView('tasks')}
                      className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1F1F24] text-[10px] font-bold text-[#F5B544] cursor-pointer"
                    >
                      <ListTodo className="w-3 h-3" />
                      <span>مشاهده {msg.createdTaskIds.length} وظیفه ایجادشده</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#2A2A30]">
            <input
              type="text"
              value={commandText}
              onChange={(e) => setCommandText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendCommand()}
              placeholder="دستور جدید خود را بنویسید..."
              className="flex-1 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-4 py-2.5 text-xs text-[#F5F5F2]"
            />
            <button
              type="button"
              disabled={busyKey === 'chat'}
              onClick={() => sendCommand()}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] disabled:opacity-50 text-[#0A0A0C] text-xs font-bold cursor-pointer"
            >
              {busyKey === 'chat' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>ارسال</span>
            </button>
          </div>
        </div>
      )}

      {/* 3. SPECIALIST AGENTS */}
      {view === 'agents' && data && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {AI_AGENTS.map((agent) => (
              <div
                key={agent.id}
                className={`p-4 rounded-2xl border border-[#2A2A30] bg-gradient-to-b ${agent.accentClass} flex flex-col justify-between gap-3`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${ACCESS_LEVEL_META[agent.defaultAccessLevel].badgeClass}`}>
                      {ACCESS_LEVEL_META[agent.defaultAccessLevel].shortLabel}
                    </span>
                    <span className="text-[10px] text-[#B9B9C0] tabular-nums">
                      {data.analytics.tasksByAgent[agent.id] || 0} وظیفه
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[#F5F5F2]">{agent.name}</h3>
                  <p className="text-[11px] text-[#B9B9C0] leading-5">{agent.description}</p>
                  <ul className="space-y-1 text-[10px] text-[#F5F5F2]/80">
                    {agent.capabilities.slice(0, 3).map((cap) => (
                      <li key={cap}>• {cap}</li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDispAgent(agent.id);
                    setDispTitle(agent.samplePrompts[0].slice(0, 60));
                    setDispInstruction(agent.samplePrompts[0]);
                  }}
                  className="w-full py-2 rounded-xl bg-[#0A0A0C]/85 hover:bg-[#0A0A0C] border border-[#2A2A30] text-[11px] font-bold text-[#FFD08A] cursor-pointer"
                >
                  واگذاری وظیفه نمونه
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateTask} className="p-5 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-3">
            <h3 className="text-sm font-extrabold text-[#F5F5F2]">ثبت مستقیم وظیفه برای زیرایجنت</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <select
                value={dispAgent}
                onChange={(e) => setDispAgent(e.target.value as AiAgentId)}
                className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
              >
                {AI_AGENTS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={dispTitle}
                onChange={(e) => setDispTitle(e.target.value)}
                placeholder="عنوان وظیفه..."
                className="md:col-span-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
              />
            </div>
            <textarea
              rows={3}
              value={dispInstruction}
              onChange={(e) => setDispInstruction(e.target.value)}
              placeholder="شرح دقیق خروجی مورد انتظار..."
              className="w-full rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            />
            <button
              type="submit"
              disabled={busyKey === 'create-task'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن به صف وظایف</span>
            </button>
          </form>
        </div>
      )}

      {/* 4. TASK MANAGER */}
      {view === 'tasks' && data && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'queued', 'awaiting_approval', 'completed', 'approved', 'failed', 'cancelled', 'expired'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setTaskFilter(st)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border cursor-pointer ${
                  taskFilter === st
                    ? 'bg-[#F5B544]/20 border-[#F5B544] text-[#F5F5F2]'
                    : 'bg-[#0A0A0C] border-[#2A2A30] text-[#B9B9C0]'
                }`}
              >
                {st === 'all' ? `همه (${data.tasks.length})` : `${TASK_STATUS_LABELS[st]} (${data.analytics.tasksByStatus[st] || 0})`}
              </button>
            ))}
          </div>

          {filteredTasks.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[#16161A] border border-[#2A2A30] text-center text-xs text-[#B9B9C0]">
              وظیفه‌ای در این وضعیت ثبت نشده است.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredTasks.map((task) => {
                const spec = getAgentSpec(task.agentId);
                return (
                  <div key={task.id} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold">
                          <span className="text-[#FFD08A]">{spec.name}</span>
                          <span className={`px-2 py-0.5 rounded-full border ${ACCESS_LEVEL_META[task.accessLevel].badgeClass}`}>
                            {ACCESS_LEVEL_META[task.accessLevel].shortLabel}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#0A0A0C] border border-[#2A2A30] text-[#B9B9C0]">
                            {TASK_STATUS_LABELS[task.status]}
                          </span>
                          <span className="text-[#B9B9C0] tabular-nums">
                            تلاش: {task.attempts}/{task.maxAttempts}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-[#F5F5F2]">{task.title}</p>
                        <p className="text-xs text-[#B9B9C0]">{task.instruction}</p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(task.status === 'queued' || task.status === 'failed') && (
                          <button
                            type="button"
                            disabled={busyKey === `run-${task.id}`}
                            onClick={() => handleRunTask(task.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold cursor-pointer"
                          >
                            {busyKey === `run-${task.id}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                            <span>{task.status === 'failed' ? 'تلاش مجدد' : 'اجرا'}</span>
                          </button>
                        )}
                        {task.outputText && (
                          <button
                            type="button"
                            onClick={() => setSelectedTask(selectedTask?.id === task.id ? null : task)}
                            className="px-3 py-1.5 rounded-xl bg-[#1F1F24] border border-[#2A2A30] text-xs text-[#F5F5F2] cursor-pointer"
                          >
                            {selectedTask?.id === task.id ? 'بستن خروجی' : 'نمایش خروجی'}
                          </button>
                        )}
                        {(task.status === 'queued' || task.status === 'running' || task.status === 'awaiting_approval') && (
                          <button
                            type="button"
                            onClick={() => handleCancelTask(task.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>لغو</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {task.errorMessage && (
                      <p className="text-[11px] text-rose-300">{task.errorMessage}</p>
                    )}

                    {selectedTask?.id === task.id && task.outputText && (
                      <div className="p-3.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-[#FFD08A]">خروجی آماده</span>
                          <button
                            type="button"
                            onClick={() => copyText(task.id, task.outputText)}
                            className="inline-flex items-center gap-1 text-[#B9B9C0] hover:text-white cursor-pointer"
                          >
                            {copiedId === task.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedId === task.id ? 'کپی شد' : 'کپی متن'}</span>
                          </button>
                        </div>
                        <p className="text-xs text-[#F5F5F2]/90 leading-7 whitespace-pre-line max-h-80 overflow-y-auto">
                          {task.outputText}
                        </p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* 5. APPROVAL CENTER */}
      {view === 'approvals' && data && (
        <div className="space-y-3">
          {data.approvals.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[#16161A] border border-[#2A2A30] text-center text-xs text-[#B9B9C0]">
              هیچ درخواستی در صف تایید مدیر وجود ندارد.
            </div>
          ) : (
            data.approvals.map((aprv) => (
              <div key={aprv.id} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-[10px] font-bold">
                      <span className={`px-2 py-0.5 rounded-full border ${ACCESS_LEVEL_META[aprv.accessLevel].badgeClass}`}>
                        {ACCESS_LEVEL_META[aprv.accessLevel].label}
                      </span>
                      <span className="text-[#FFD08A]">{getAgentSpec(aprv.agentId).name}</span>
                    </div>
                    <h4 className="text-sm font-bold text-[#F5F5F2] mt-1">{aprv.title}</h4>
                  </div>
                  <span className="text-xs text-[#B9B9C0]">
                    {aprv.status === 'pending' ? 'منتظر تصمیم' : aprv.status === 'approved' ? 'تاییدشده' : 'ردشده'}
                  </span>
                </div>
                <p className="text-xs text-[#F5F5F2]/90 bg-[#0A0A0C] border border-[#2A2A30] rounded-xl p-3 leading-6 whitespace-pre-line max-h-56 overflow-y-auto">
                  {aprv.payloadPreview || aprv.summary}
                </p>
                {aprv.status === 'pending' && (
                  <div className="space-y-2.5 pt-1">
                    {aprv.accessLevel === 3 && (
                      <label className="inline-flex items-center gap-2 text-xs text-rose-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(specialConfirmIds[aprv.id])}
                          onChange={(e) =>
                            setSpecialConfirmIds((prev) => ({ ...prev, [aprv.id]: e.target.checked }))
                          }
                        />
                        <span>مجوز ویژه مدیر را برای این عملیات حساس تایید می‌کنم.</span>
                      </label>
                    )}
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={decisionNotes[aprv.id] || ''}
                        onChange={(e) =>
                          setDecisionNotes((prev) => ({ ...prev, [aprv.id]: e.target.value }))
                        }
                        placeholder="یادداشت مدیر (اختیاری)"
                        className="flex-1 min-w-[200px] rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
                      />
                      <button
                        type="button"
                        disabled={busyKey === `aprv-${aprv.id}`}
                        onClick={() => handleDecideApproval(aprv.id, 'approve')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                      >
                        ثبت تأیید و اجرای اقدام ممکن
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `aprv-${aprv.id}`}
                        onClick={() => handleDecideApproval(aprv.id, 'reject')}
                        className="px-4 py-2 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs font-bold cursor-pointer"
                      >
                        رد درخواست
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* 6. CONTENT CALENDAR */}
      {view === 'calendar' && data && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-[#B9B9C0] leading-6">
              اجراکننده هر ساعت وظایف سطح ۱ و ۲ و آیتم‌های سررسیدشده تقویم را اجرا می‌کند؛ خروجی سطح ۲ به مرکز تأییدها می‌رود،
              تلگرامِ تأییدشده واقعاً ارسال می‌شود و اینستاگرام/یوتیوب «آماده انتشار توسط Muse/دستی» می‌ماند و منتشرشده علامت نمی‌خورد.
              گارد ضد انفجار: در هر اجرا حداکثر یک پیام تلگرام؛ موارد قدیمی‌تر از ۴۸ ساعت منقضی و نیازمند بازبینی مدیر می‌شوند و متن تکراری یا تست هرگز خودکار ارسال نمی‌شود.
            </p>
            <button
              type="button"
              disabled={busyKey === 'runner'}
              onClick={handleRunRunner}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] disabled:opacity-50 text-[#0A0A0C] text-xs font-bold cursor-pointer shrink-0"
            >
              {busyKey === 'runner' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              اجرای اجراکننده الان
            </button>
          </div>
          <form onSubmit={handleAddCalendar} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] grid grid-cols-1 md:grid-cols-12 gap-3">
            <input
              type="text"
              value={calTitle}
              onChange={(e) => setCalTitle(e.target.value)}
              placeholder="عنوان برنامه یا پست..."
              className="md:col-span-4 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            />
            <select
              value={calChannel}
              onChange={(e) => setCalChannel(e.target.value as AiCalendarChannel)}
              className="md:col-span-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            >
              {(Object.keys(CHANNEL_LABELS) as AiCalendarChannel[]).map((ch) => (
                <option key={ch} value={ch}>
                  {CHANNEL_LABELS[ch]}
                </option>
              ))}
            </select>
            <input
              type="date"
              value={calDate}
              onChange={(e) => setCalDate(e.target.value)}
              className="md:col-span-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            />
            <input
              type="text"
              value={calSummary}
              onChange={(e) => setCalSummary(e.target.value)}
              placeholder="توضیح کوتاه..."
              className="md:col-span-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            />
            <button
              type="submit"
              disabled={busyKey === 'add-cal'}
              className="md:col-span-2 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold py-2 cursor-pointer"
            >
              ثبت در تقویم
            </button>
          </form>

          {data.calendar.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[#16161A] border border-[#2A2A30] text-center text-xs text-[#B9B9C0]">
              تقویم انتشار هنوز خالی است.
            </div>
          ) : (
            <div className="space-y-2">
              {data.calendar.map((item) => (
                <div key={item.id} className="p-3.5 rounded-xl bg-[#16161A] border border-[#2A2A30] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-[#F5F5F2]">{item.title}</p>
                    <p className="text-[11px] text-[#B9B9C0] mt-0.5">
                      {CHANNEL_LABELS[item.channel]} · {item.scheduledDate} {item.summary ? `· ${item.summary}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={item.status}
                      onChange={(e) => handleUpdateCalendarStatus(item.id, e.target.value as AiCalendarStatus)}
                      className="rounded-lg bg-[#0A0A0C] border border-[#2A2A30] px-2.5 py-1 text-[11px] text-[#F5F5F2]"
                    >
                      <option value="planned">برنامه‌ریزی‌شده (اجرای خودکار در سررسید)</option>
                      <option value="draft">پیش‌نویس</option>
                      <option value="running">در حال اجرا</option>
                      <option value="awaiting_approval">منتظر تایید مدیر</option>
                      <option value="ready">آماده انتشار توسط Muse/دستی</option>
                      <option value="published">منتشرشده (ثبت دستی)</option>
                      <option value="failed">ناموفق</option>
                      <option value="cancelled">لغوشده</option>
                      <option value="expired">منقضی‌شده (نیازمند بازبینی مدیر)</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteCalendar(item.id)}
                      className="p-1.5 rounded-lg text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                      aria-label="حذف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 7. RADIO & PODCAST STUDIO (Reuses existing RadioStudioAdmin — zero duplication!) */}
      {view === 'radio' && <RadioStudioAdmin adminToken={adminToken} />}

      {/* 8. SOCIAL MEDIA STUDIO */}
      {view === 'social' && data && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['youtube', 'instagram', 'telegram'] as const).map((id) => {
            const spec = getAgentSpec(id);
            const integration = data.integrations.find((i) => i.id === id);
            return (
              <div key={id} className="p-5 rounded-2xl bg-[#16161A] border border-[#2A2A30] flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[#F5F5F2]">{spec.name}</h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        integration?.verified
                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                          : integration?.configured
                            ? 'bg-amber-500/15 border-amber-500/35 text-amber-200'
                            : 'bg-[#0A0A0C] border-[#2A2A30] text-[#B9B9C0]'
                      }`}
                    >
                      {integration?.statusLabel || 'خروجی دستی'}
                    </span>
                  </div>
                  <p className="text-xs text-[#B9B9C0] leading-6">{spec.description}</p>
                  {id === 'instagram' && (
                    <a
                      href="https://www.instagram.com/studio4nava/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F5B544]/15 border border-[#F5B544]/35 text-[11px] font-bold text-[#FFD08A] hover:bg-[#F5B544]/25 transition"
                      dir="ltr"
                    >
                      <span>@studio4nava</span>
                    </a>
                  )}
                  <p className="text-[11px] text-[#FFD08A]">{integration?.fallbackMode}</p>
                  {id === 'telegram' && (
                    <div className="mt-3 space-y-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] p-3">
                      <label className="block text-[11px] font-bold text-[#F5F5F2]" htmlFor="telegram-direct-text">
                        ارسال مستقیم به کانال تلگرام
                      </label>
                      <textarea
                        id="telegram-direct-text"
                        rows={4}
                        value={telegramText}
                        onChange={(e) => setTelegramText(e.target.value)}
                        placeholder="متن پیام کانال تلگرام..."
                        className="w-full rounded-xl bg-[#16161A] border border-[#2A2A30] px-3 py-2 text-xs leading-6 text-[#F5F5F2]"
                      />
                      {!integration?.configured && (
                        <p className="text-[11px] leading-5 text-amber-200">
                          ارسال مستقیم غیرفعال است؛ ابتدا TELEGRAM_BOT_TOKEN و TELEGRAM_CHANNEL_ID را در تنظیمات
                          سرور (Cloudflare) ثبت کنید و ربات را مدیر کانال کنید.
                        </p>
                      )}
                      <button
                        type="button"
                        disabled={!integration?.configured || !telegramText.trim() || busyKey === 'telegram-send'}
                        onClick={handleSendTelegramDirect}
                        className="inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#2AABEE] hover:bg-[#229ED9] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer transition"
                      >
                        {busyKey === 'telegram-send' ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Send className="w-4 h-4" />
                        )}
                        {busyKey === 'telegram-send' ? 'در حال ارسال...' : 'ارسال به کانال تلگرام'}
                      </button>

                      <button
                        type="button"
                        disabled={!integration?.configured || busyKey === 'telegram-daily'}
                        onClick={handleRunTelegramDaily}
                        className="inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#2AABEE]/50 text-[#7CD0F7] hover:bg-[#2AABEE]/10 disabled:opacity-40 disabled:cursor-not-allowed text-xs font-bold cursor-pointer transition"
                      >
                        {busyKey === 'telegram-daily' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                        {busyKey === 'telegram-daily' ? 'در حال تولید و ارسال...' : 'اجرای پست روزانه الان (خودکار: هر روز ۹ صبح)'}
                      </button>
                      <div className="rounded-xl bg-[#16161A] border border-[#2A2A30] px-3 py-2.5 text-[11px] leading-6 text-[#D9D9DE]">
                        <p className="font-bold text-[#F5F5F2]">🤖 ربات جذب مخاطب @Studionava_radio_bot</p>
                        {telegramBotStatus ? (
                          <>
                            <p>{telegramBotStatus.webhookRegistered ? '✅ وب‌هوک فعال است' : '⚠️ وب‌هوک هنوز ثبت نشده؛ در اجرای ساعتی بعدی خودکار ثبت می‌شود یا دکمه زیر را بزنید.'}</p>
                            <p>مشترکان فعال: {Number(telegramBotStatus.activeSubscribers || 0).toLocaleString('fa-IR')} · کل کاربران ربات: {Number(telegramBotStatus.subscribers || 0).toLocaleString('fa-IR')} · دعوت‌ها: {Number(telegramBotStatus.referrals || 0).toLocaleString('fa-IR')}</p>
                            <p>تمرین صدا: {Number(telegramBotStatus.byTopic?.practice || 0).toLocaleString('fa-IR')} · شعر روز: {Number(telegramBotStatus.byTopic?.poem || 0).toLocaleString('fa-IR')} · قسمت جدید: {Number(telegramBotStatus.byTopic?.episode || 0).toLocaleString('fa-IR')} · چالش: {Number(telegramBotStatus.byTopic?.challenge || 0).toLocaleString('fa-IR')}</p>
                          </>
                        ) : (
                          <p>در حال خواندن وضعیت واقعی ربات…</p>
                        )}
                        <button
                          type="button"
                          disabled={!integration?.configured || busyKey === 'telegram-bot-register'}
                          onClick={async () => {
                            setBusyKey('telegram-bot-register');
                            try {
                              const res = await fetch('/api/admin/agent/telegram-bot/register', { method: 'POST' });
                              const json = await res.json().catch(() => ({}));
                              if (json.bot) setTelegramBotStatus(json.bot);
                              setTelegramSendResult({ kind: res.ok ? 'success' : 'error', text: json.detail || (res.ok ? 'وب‌هوک ثبت شد.' : 'ثبت وب‌هوک ناموفق بود.') });
                            } catch {
                              setTelegramSendResult({ kind: 'error', text: 'خطا در ارتباط با سرور برای ثبت وب‌هوک.' });
                            } finally { setBusyKey(null); }
                          }}
                          className="mt-1 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[#2AABEE]/50 text-[#7CD0F7] text-[11px] font-bold disabled:opacity-40 cursor-pointer"
                        >
                          ثبت/به‌روزرسانی وب‌هوک ربات
                        </button>
                      </div>
                      {telegramSendResult && (
                        <p
                          role="status"
                          className={`text-[11px] leading-5 rounded-lg border px-2.5 py-2 ${
                            telegramSendResult.kind === 'success'
                              ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-200'
                              : 'bg-rose-500/10 border-rose-500/35 text-rose-200'
                          }`}
                        >
                          {telegramSendResult.text}
                        </p>
                      )}
                    </div>
                  )}
                </div>
                <div className="space-y-2">
                  {spec.samplePrompts.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => sendCommand(p)}
                      className="w-full p-2.5 rounded-xl bg-[#0A0A0C] hover:bg-[#1F1F24] border border-[#2A2A30] text-[11px] text-[#F5F5F2] text-right cursor-pointer"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 9. SEO CENTER */}
      {view === 'seo' && data && (
        <div className="space-y-4">
          <div className="p-5 rounded-2xl bg-[#16161A] border border-[#2A2A30] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-extrabold text-[#F5F5F2]">مرکز سئوی فنی و محتوایی نوا</h3>
              <p className="text-xs text-[#B9B9C0] mt-1">
                بررسی واقعی سایت است: sitemap و robots و متای صفحه اصلی، صفحه رشد و یک قسمت رادیو همین حالا واکشی می‌شوند. سرچ کنسول متصل نیست و داده کلیک/رتبه نمایش داده نمی‌شود.
              </p>
            </div>
            <div className="text-center px-5 py-2.5 rounded-2xl bg-[#0A0A0C] border border-[#2A2A30]">
              <p className="text-[10px] text-[#B9B9C0]">امتیاز بررسی زنده</p>
              <p className="text-2xl font-extrabold text-[#FFD08A] tabular-nums">{data.seoAudit.score}%</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.seoAudit.checks.map((chk) => (
              <div key={chk.id} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#F5F5F2]">{chk.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      chk.status === 'ok'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : chk.status === 'warning'
                          ? 'bg-amber-500/15 text-amber-200'
                          : 'bg-[#0A0A0C] text-[#B9B9C0]'
                    }`}
                  >
                    {chk.status === 'ok' ? 'در بررسی زنده درست است' : chk.status === 'warning' ? 'نیازمند بهبود' : 'ناموجود/متصل نیست'}
                  </span>
                </div>
                <p className="text-[#B9B9C0] leading-6">{chk.detail}</p>
                {chk.recommendation && <p className="text-[11px] text-[#FFD08A]">{chk.recommendation}</p>}
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-[#F5F5F2]">کلمات کلیدی پیشنهادی برای رشد ارگانیک (داده GSC نیست؛ سرچ کنسول متصل نیست)</h4>
              <button
                type="button"
                onClick={() => sendCommand('وضعیت سئوی سایت را بررسی کن و برنامه بهبود متاتگ و ساختار صفحات را بنویس')}
                className="px-3 py-1.5 rounded-xl bg-[#F5B544] text-[#0A0A0C] text-[11px] font-bold cursor-pointer"
              >
                تولید گزارش تخصصی سئو
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {data.seoAudit.keywordOpportunities.map((kw) => (
                <span key={kw} className="px-3 py-1 rounded-full bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2]">
                  {kw}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 10. LYRICS LIBRARY */}
      {view === 'lyrics' && data && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-100 leading-6">
            بانک اصلی اشعار هم‌اکنون شامل <strong className="tabular-nums">{data.analytics.verifiedBankPoems}</strong> اثر تاییدشده است. اشعار دارای حق نشر بدون مجوز معتبر هیچ‌گاه اجازه تایید و انتشار عمومی نمی‌گیرند و تمام پیشنهادهای جدید به‌صورت خودکار برای تشابه و نکات نگارشی بررسی می‌شوند.
          </div>

          <form onSubmit={handleAddPoem} className="p-5 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-3">
            <h3 className="text-sm font-extrabold text-[#F5F5F2]">پیشنهاد شعر جدید با پایش حق نشر و نگارش</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input value={poemTitle} onChange={(e) => setPoemTitle(e.target.value)} placeholder="عنوان شعر..." className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]" />
              <input value={poemPoet} onChange={(e) => setPoemPoet(e.target.value)} placeholder="نام شاعر..." className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]" />
              <input value={poemEra} onChange={(e) => setPoemEra(e.target.value)} placeholder="دوره ادبی..." className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]" />
              <input value={poemStyle} onChange={(e) => setPoemStyle(e.target.value)} placeholder="سبک یا قالب..." className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]" />
              <input value={poemTopic} onChange={(e) => setPoemTopic(e.target.value)} placeholder="موضوع..." className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]" />
              <input value={poemSource} onChange={(e) => setPoemSource(e.target.value)} placeholder="منبع (دیوان، چاپ، مجوز)..." className="sm:col-span-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]" />
              <select value={poemLicense} onChange={(e) => setPoemLicense(e.target.value as PoemLicenseStatus)} className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]">
                {(Object.keys(POEM_LICENSE_LABELS) as PoemLicenseStatus[]).map((k) => (
                  <option key={k} value={k}>
                    {POEM_LICENSE_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
            <textarea rows={4} value={poemText} onChange={(e) => setPoemText(e.target.value)} placeholder="متن کامل شعر..." className="w-full rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]" />
            <button type="submit" disabled={busyKey === 'add-poem'} className="px-4 py-2 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold cursor-pointer">
              بررسی و ثبت در صف تایید
            </button>
          </form>

          <div className="space-y-2.5">
            {data.poems.map((p) => (
              <div key={p.id} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#F5F5F2]">{p.title} — {p.poet}</p>
                    <p className="text-[11px] text-[#B9B9C0] mt-0.5">
                      {p.era} · {p.style} · {POEM_LICENSE_LABELS[p.licenseStatus]} {p.source ? `· منبع: ${p.source}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {p.status === 'proposed' ? (
                      <>
                        <button
                          type="button"
                          disabled={p.licenseStatus === 'copyrighted'}
                          onClick={() => handleDecidePoem(p.id, 'approve')}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 disabled:opacity-35 text-white font-bold cursor-pointer"
                        >
                          تایید
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDecidePoem(p.id, 'reject')}
                          className="px-3 py-1.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 font-bold cursor-pointer"
                        >
                          رد
                        </button>
                      </>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-[#0A0A0C] text-[#FFD08A]">
                        {p.status === 'approved' ? 'تاییدشده' : 'ردشده'}
                      </span>
                    )}
                  </div>
                </div>
                {p.duplicateWarning && <p className="text-[11px] text-amber-300">هشدار تشابه: {p.duplicateWarning}</p>}
                {p.spellingNotes.length > 0 && (
                  <p className="text-[11px] text-sky-300">نکات نگارشی: {p.spellingNotes.join(' ')}</p>
                )}
                <p className="text-[#F5F5F2]/85 bg-[#0A0A0C] p-3 rounded-xl whitespace-pre-line leading-7">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 11. ANALYTICS */}
      {view === 'analytics' && data && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-2">
            <h4 className="text-xs font-bold text-[#FFD08A]">شاخص‌های واقعی پلتفرم</h4>
            <p className="text-xs text-[#B9B9C0]">کاربران ثبت‌نام‌شده: <strong className="text-[#F5F5F2] tabular-nums">{data.analytics.totalUsers}</strong></p>
            <p className="text-xs text-[#B9B9C0]">اجراهای تاییدشده رادیو: <strong className="text-[#F5F5F2] tabular-nums">{data.analytics.totalRadioTracks}</strong></p>
            <p className="text-xs text-[#B9B9C0]">پست‌های منتشرشده جامعه: <strong className="text-[#F5F5F2] tabular-nums">{data.analytics.totalCommunityPosts}</strong></p>
            <p className="text-xs text-[#B9B9C0]">پخش‌های رادیو جدید: <strong className="text-[#F5F5F2] tabular-nums">{data.analytics.totalRadio2Plays}</strong></p>
          </div>
          <div className="md:col-span-2 p-5 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-3">
            <h4 className="text-xs font-bold text-[#FFD08A]">توزیع وظایف بر اساس زیرایجنت</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {AI_AGENTS.map((a) => (
                <div key={a.id} className="p-3 rounded-xl bg-[#0A0A0C] border border-[#2A2A30]">
                  <p className="text-[11px] text-[#B9B9C0] truncate">{a.name}</p>
                  <p className="text-lg font-extrabold text-[#F5F5F2] tabular-nums mt-0.5">
                    {data.analytics.tasksByAgent[a.id] || 0}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 12. ACTIVITY LOGS */}
      {view === 'logs' && data && (
        <div className="space-y-2 max-h-[520px] overflow-y-auto">
          {data.logs.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[#16161A] border border-[#2A2A30] text-center text-xs text-[#B9B9C0]">
              هنوز فعالیتی ثبت نشده است.
            </div>
          ) : (
            data.logs.map((log) => (
              <div key={log.id} className="p-3.5 rounded-xl bg-[#16161A] border border-[#2A2A30] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <p className="font-bold text-[#F5F5F2]">{log.action}</p>
                  <p className="text-[11px] text-[#B9B9C0]">{log.details}</p>
                </div>
                <div className="text-[10px] text-[#B9B9C0] text-left">
                  <span className={`px-2 py-0.5 rounded-full border ${ACCESS_LEVEL_META[log.level].badgeClass}`}>
                    سطح {log.level}
                  </span>
                  <p className="mt-1">{new Date(log.createdAt).toLocaleString('fa-IR')}</p>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* 12.5. NAVA GROWTH ENGINE */}
      {view === 'growth' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#2A2A30] bg-[#16161A] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-extrabold text-[#F5F5F2] flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#FFD08A]" />
                  <span>موتور بازاریابی و رشد خودکار نوا</span>
                </h3>
                <p className="text-[11px] text-[#B9B9C0] mt-0.5">
                  مدیریت یکپارچه کمپین‌ها، کشف فرصت‌های معرفی، همکاری با هنرمندان، ناشر شبکه‌ها، سیستم سفیران و گزارش‌های واقعی.
                </p>
              </div>
              <button
                type="button"
                onClick={loadGrowth}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-[11px] font-bold text-[#F5F5F2] cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${growthLoading ? 'animate-spin' : ''}`} />
                <span>تازه‌سازی</span>
              </button>
            </div>

            {growthData && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30]">
                  <p className="text-[10px] text-[#B9B9C0]">بازدید واقعی</p>
                  <p className="text-base font-extrabold text-[#F5F5F2] tabular-nums">{growthData.totals.visits}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30]">
                  <p className="text-[10px] text-[#B9B9C0]">کاربران ثبت‌نام‌شده</p>
                  <p className="text-base font-extrabold text-[#F5B544] tabular-nums">{growthData.totals.totalUsers}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30]">
                  <p className="text-[10px] text-[#B9B9C0]">دعوت‌های معتبر</p>
                  <p className="text-base font-extrabold text-emerald-300 tabular-nums">{growthData.totals.validReferrals}</p>
                </div>
                <div className="p-2.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30]">
                  <p className="text-[10px] text-[#B9B9C0]">معرفی منتشرشده</p>
                  <p className="text-base font-extrabold text-[#FFD08A] tabular-nums">{growthData.totals.opportunitiesPublished}</p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5 pt-1">
              {(
                [
                  { id: 'campaigns', label: 'کمپین‌ها', icon: <Megaphone className="w-3.5 h-3.5" /> },
                  { id: 'opportunities', label: 'فرصت‌های معرفی', icon: <Target className="w-3.5 h-3.5" /> },
                  { id: 'social', label: 'ناشر شبکه‌ها', icon: <Share2 className="w-3.5 h-3.5" /> },
                  { id: 'outreach', label: 'مسیر همکاری', icon: <Send className="w-3.5 h-3.5" /> },
                  { id: 'referrals', label: 'دعوت و سفیران', icon: <Users className="w-3.5 h-3.5" /> },
                  { id: 'reports', label: 'گزارش‌های رشد', icon: <FileBarChart2 className="w-3.5 h-3.5" /> },
                ] as Array<{ id: GrowthSubView; label: string; icon: React.ReactNode }>
              ).map((sub) => (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => setGrowthSub(sub.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                    growthSub === sub.id
                      ? 'bg-[#F5B544]/25 border-[#F5B544] text-[#F5F5F2]'
                      : 'bg-[#0A0A0C] border-[#2A2A30] text-[#B9B9C0] hover:text-[#F5F5F2]'
                  }`}
                >
                  {sub.icon}
                  <span>{sub.label}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setView('calendar')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border bg-[#0A0A0C] border-[#2A2A30] text-[#B9B9C0] hover:text-[#F5F5F2] cursor-pointer"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>تقویم انتشار</span>
              </button>
              <button
                type="button"
                onClick={() => setView('seo')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border bg-[#0A0A0C] border-[#2A2A30] text-[#B9B9C0] hover:text-[#F5F5F2] cursor-pointer"
              >
                <Globe className="w-3.5 h-3.5" />
                <span>پایش سئو</span>
              </button>
              <button
                type="button"
                onClick={() => setView('approvals')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border bg-[#0A0A0C] border-[#2A2A30] text-[#B9B9C0] hover:text-[#F5F5F2] cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>مرکز تاییدها</span>
              </button>
            </div>
          </div>

          {!growthData ? (
            <div className="p-8 rounded-2xl bg-[#16161A] border border-[#2A2A30] flex items-center justify-center gap-2 text-xs text-[#B9B9C0]">
              <Loader2 className="w-4 h-4 animate-spin text-[#F5B544]" />
              <span>در حال بارگذاری اطلاعات موتور رشد...</span>
            </div>
          ) : (
            <>
              {/* 1. Campaigns */}
              {growthSub === 'campaigns' && (
                <div className="space-y-4">
                  <form onSubmit={handleCreateCampaign} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-3">
                    <h4 className="text-xs font-extrabold text-[#F5F5F2]">تعریف کمپین رشد جدید</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      <input
                        value={cmpName}
                        onChange={(e) => setCmpName(e.target.value)}
                        placeholder="نام کمپین"
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2] outline-none"
                        required
                      />
                      <input
                        value={cmpChannel}
                        onChange={(e) => setCmpChannel(e.target.value)}
                        placeholder="کانال هدف"
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2] outline-none"
                      />
                      <input
                        type="number"
                        min={0}
                        value={cmpBudget}
                        onChange={(e) => setCmpBudget(e.target.value)}
                        placeholder="سقف بودجه به تومان (صفر = رایگان)"
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2] outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      <input
                        value={cmpObjective}
                        onChange={(e) => setCmpObjective(e.target.value)}
                        placeholder="هدف کمپین"
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2] outline-none"
                      />
                      <input
                        value={cmpUtm}
                        onChange={(e) => setCmpUtm(e.target.value)}
                        placeholder="شناسه کمپین در لینک (اختیاری)"
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2] outline-none"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[11px] text-[#B9B9C0]">
                        کمپین‌های دارای بودجه به‌صورت خودکار برای تایید سقف هزینه به مرکز تاییدها ارسال می‌شوند.
                      </p>
                      <button
                        type="submit"
                        disabled={busyKey === 'cmp-create'}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>ثبت کمپین</span>
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2.5">
                    {growthData.campaigns.length === 0 ? (
                      <div className="p-6 rounded-2xl bg-[#16161A] border border-[#2A2A30] text-center text-xs text-[#B9B9C0]">
                        هنوز کمپینی ثبت نشده است.
                      </div>
                    ) : (
                      growthData.campaigns.map((c) => {
                        const pct = c.budgetLimitTomans > 0 ? Math.min(100, Math.round((c.spentTomans / c.budgetLimitTomans) * 100)) : 0;
                        return (
                          <div key={c.id} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-2.5 text-xs">
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div>
                                <p className="font-extrabold text-[#F5F5F2]">{c.name}</p>
                                <p className="text-[11px] text-[#B9B9C0] mt-0.5">
                                  کانال: {c.channel} — هدف: {c.objective}
                                </p>
                              </div>
                              <span className="px-2.5 py-0.5 rounded-full bg-[#0A0A0C] border border-[#2A2A30] text-[10px] font-bold text-[#FFD08A]">
                                {CAMPAIGN_STATUS_LABELS[c.status]}
                              </span>
                            </div>
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[11px] text-[#B9B9C0]">
                                <span>
                                  هزینه ثبت‌شده: {c.spentTomans.toLocaleString('fa-IR')} تومان
                                </span>
                                <span>
                                  سقف بودجه: {c.budgetLimitTomans > 0 ? `${c.budgetLimitTomans.toLocaleString('fa-IR')} تومان` : 'رایگان'}
                                </span>
                              </div>
                              {c.budgetLimitTomans > 0 && (
                                <div className="h-2 rounded-full bg-[#0A0A0C] overflow-hidden">
                                  <div className="h-full bg-[#F5B544]" style={{ width: `${pct}%` }} />
                                </div>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 pt-1">
                              <select
                                value={c.status}
                                onChange={(e) => handleUpdateCampaign(c.id, { status: e.target.value as GrowthCampaignStatus })}
                                className="px-2.5 py-1 rounded-lg bg-[#0A0A0C] border border-[#2A2A30] text-[11px] text-[#F5F5F2]"
                              >
                                {(Object.keys(CAMPAIGN_STATUS_LABELS) as GrowthCampaignStatus[]).map((st) => (
                                  <option key={st} value={st}>
                                    {CAMPAIGN_STATUS_LABELS[st]}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="number"
                                min={0}
                                value={cmpSpendInputs[c.id] ?? String(c.spentTomans)}
                                onChange={(e) => setCmpSpendInputs((prev) => ({ ...prev, [c.id]: e.target.value }))}
                                className="w-32 px-2.5 py-1 rounded-lg bg-[#0A0A0C] border border-[#2A2A30] text-[11px] text-[#F5F5F2]"
                              />
                              <button
                                type="button"
                                disabled={busyKey === `cmp-${c.id}`}
                                onClick={() =>
                                  handleUpdateCampaign(c.id, {
                                    spentTomans: Math.max(0, Number(cmpSpendInputs[c.id] ?? c.spentTomans) || 0),
                                  })
                                }
                                className="px-3 py-1 rounded-lg bg-[#1F1F24] hover:bg-[#2A2A30] border border-[#2A2A30] text-[11px] font-bold text-[#F5F5F2] cursor-pointer"
                              >
                                ثبت هزینه
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* 2. Promotion Opportunities */}
              {growthSub === 'opportunities' && (
                <div className="space-y-4">
                  <form onSubmit={handleCreateOpportunity} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-3">
                    <h4 className="text-xs font-extrabold text-[#F5F5F2]">ثبت فرصت معرفی جدید (با امتیازدهی هوشمند و ضد اسپم)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      <input
                        value={oppTitle}
                        onChange={(e) => setOppTitle(e.target.value)}
                        placeholder="نام سایت، دایرکتوری، رسانه یا پادکست"
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2] outline-none"
                        required
                      />
                      <input
                        value={oppUrl}
                        onChange={(e) => setOppUrl(e.target.value)}
                        placeholder="نشانی کامل منبع"
                        dir="ltr"
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2] outline-none"
                        required
                      />
                      <select
                        value={oppCat}
                        onChange={(e) => setOppCat(e.target.value as GrowthOpportunityCategory)}
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2]"
                      >
                        {(Object.keys(OPPORTUNITY_CATEGORY_LABELS) as GrowthOpportunityCategory[]).map((cat) => (
                          <option key={cat} value={cat}>
                            {OPPORTUNITY_CATEGORY_LABELS[cat]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 text-[11px] text-[#B9B9C0]">
                      <label className="space-y-1">
                        <span>نوع هزینه</span>
                        <select
                          value={oppCost}
                          onChange={(e) => setOppCost(e.target.value as GrowthCostType)}
                          className="w-full px-2.5 py-1.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2]"
                        >
                          {(Object.keys(COST_TYPE_LABELS) as GrowthCostType[]).map((ct) => (
                            <option key={ct} value={ct}>
                              {COST_TYPE_LABELS[ct]}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1">
                        <span>تناسب مخاطب (۱ تا ۱۰)</span>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={oppFit}
                          onChange={(e) => setOppFit(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span>اعتبار منبع (۱ تا ۱۰)</span>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={oppAuth}
                          onChange={(e) => setOppAuth(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span>احتمال جذب (۱ تا ۱۰)</span>
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={oppReach}
                          onChange={(e) => setOppReach(e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2]"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <input
                        value={oppNote}
                        onChange={(e) => setOppNote(e.target.value)}
                        placeholder="توضیح کوتاه درباره نحوه معرفی اصیل و غیرتبلیغاتی"
                        className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2] outline-none"
                      />
                      <button
                        type="submit"
                        disabled={busyKey === 'opp-create'}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>افزودن و رتبه‌بندی</span>
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2.5">
                    {growthData.opportunities.map((opp) => (
                      <div key={opp.id} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-2.5 text-xs">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-extrabold text-[#F5F5F2]">{opp.title}</p>
                              <span className="px-2 py-0.5 rounded-full bg-[#F5B544]/20 border border-[#F5B544]/40 text-[#FFD08A] text-[10px] font-bold tabular-nums">
                                امتیاز {opp.score} از ۱۰۰
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#B9B9C0]">
                              <span>{OPPORTUNITY_CATEGORY_LABELS[opp.category]}</span>
                              <span>•</span>
                              <span>{COST_TYPE_LABELS[opp.costType]}</span>
                              <span>•</span>
                              <a
                                href={opp.sourceUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[#FFD08A] hover:underline"
                                dir="ltr"
                              >
                                <span>{opp.sourceUrl}</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>
                          <select
                            value={opp.status}
                            onChange={(e) => handleUpdateOpportunity(opp.id, e.target.value as GrowthOpportunityStatus)}
                            className="px-2.5 py-1 rounded-lg bg-[#0A0A0C] border border-[#2A2A30] text-[11px] text-[#F5F5F2]"
                          >
                            {(Object.keys(OPPORTUNITY_STATUS_LABELS) as GrowthOpportunityStatus[]).map((st) => (
                              <option key={st} value={st}>
                                {OPPORTUNITY_STATUS_LABELS[st]}
                              </option>
                            ))}
                          </select>
                        </div>

                        {opp.resultNote && <p className="text-[11px] text-[#B9B9C0]">{opp.resultNote}</p>}

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={busyKey === `opp-pitch-${opp.id}`}
                            onClick={() => handleGenerateOppPitch(opp.id)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5B544]/20 hover:bg-[#F5B544]/30 border border-[#F5B544]/40 text-[#FFD08A] text-[11px] font-bold cursor-pointer"
                          >
                            {busyKey === `opp-pitch-${opp.id}` ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Sparkles className="w-3.5 h-3.5" />
                            )}
                            <span>تولید متن معرفی اختصاصی</span>
                          </button>
                          {opp.tailoredPitch && (
                            <button
                              type="button"
                              onClick={() => copyText(`opp-${opp.id}`, opp.tailoredPitch)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-[11px] text-[#F5F5F2] cursor-pointer"
                            >
                              {copiedId === `opp-${opp.id}` ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                              <span>{copiedId === `opp-${opp.id}` ? 'کپی شد' : 'کپی متن معرفی'}</span>
                            </button>
                          )}
                        </div>

                        {opp.tailoredPitch && (
                          <p className="p-3 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-[11px] text-[#F5F5F2] leading-6 whitespace-pre-wrap">
                            {opp.tailoredPitch}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 3. Social Media Publisher */}
              {growthSub === 'social' && (
                <div className="space-y-4">
                  <div className="p-3.5 rounded-2xl bg-[#16161A] border border-[#2A2A30] flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#B9B9C0]">وضعیت کلید و انتشار کانال‌ها در این پنل:</span>
                    <div className="flex flex-wrap gap-2">
                      {(
                        [
                          { label: 'اینستاگرام', ok: growthData.integrations.instagram, okLabel: 'کلید ثبت شده؛ انتشار از این پنل فعال نیست' },
                          { label: 'یوتوب', ok: growthData.integrations.youtube, okLabel: 'کلید ثبت شده؛ انتشار از این پنل فعال نیست' },
                          { label: 'تلگرام', ok: growthData.integrations.telegram, okLabel: 'کلید ثبت شده؛ ارسال از پنل فعال است' },
                        ] as const
                      ).map((ch) => (
                        <span
                          key={ch.label}
                          className={`px-2.5 py-0.5 rounded-full border font-bold ${
                            ch.ok
                              ? 'bg-amber-500/15 border-amber-500/35 text-amber-200'
                              : 'bg-[#0A0A0C] border-[#2A2A30] text-[#B9B9C0]'
                          }`}
                        >
                          {ch.label}: {ch.ok ? ch.okLabel : 'خروجی آماده انتشار دستی/Muse'}
                        </span>
                      ))}
                      <a
                        href="https://www.instagram.com/studio4nava/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-0.5 rounded-full border border-[#F5B544]/40 bg-[#F5B544]/15 text-[#FFD08A] font-bold hover:bg-[#F5B544]/25 transition"
                        dir="ltr"
                      >
                        @studio4nava
                      </a>
                    </div>
                  </div>

                  <form onSubmit={handleCreateSocialDraft} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-3">
                    <h4 className="text-xs font-extrabold text-[#F5F5F2]">تبدیل محتوای نوا به پیش‌نویس اختصاصی شبکه‌های اجتماعی</h4>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
                      <select
                        value={gsSourceKind}
                        onChange={(e) => setGsSourceKind(e.target.value as 'site' | 'radio' | 'podcast' | 'challenge')}
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2]"
                      >
                        <option value="site">محتوای سایت</option>
                        <option value="radio">رادیو نوا</option>
                        <option value="podcast">پادکست</option>
                        <option value="challenge">چالش کاربران</option>
                      </select>
                      <select
                        value={gsChannel}
                        onChange={(e) => setGsChannel(e.target.value as GrowthSocialChannel)}
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2]"
                      >
                        <option value="instagram">اینستاگرام</option>
                        <option value="youtube">یوتوب</option>
                        <option value="telegram">تلگرام</option>
                      </select>
                      <input
                        type="date"
                        value={gsDate}
                        onChange={(e) => setGsDate(e.target.value)}
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2]"
                      />
                      <button
                        type="submit"
                        disabled={busyKey === 'gs-create'}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        {busyKey === 'gs-create' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                        <span>تولید و ارسال به صف تایید</span>
                      </button>
                    </div>
                    <input
                      value={gsSourceTitle}
                      onChange={(e) => setGsSourceTitle(e.target.value)}
                      placeholder="عنوان برنامه رادیویی، پادکست، چالش یا صفحه سایت"
                      className="w-full px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2] outline-none"
                      required
                    />
                  </form>

                  <div className="space-y-2.5">
                    {growthData.socialDrafts.length === 0 ? (
                      <div className="p-6 rounded-2xl bg-[#16161A] border border-[#2A2A30] text-center text-xs text-[#B9B9C0]">
                        هنوز پیش‌نویسی تولید نشده است.
                      </div>
                    ) : (
                      growthData.socialDrafts.map((d) => (
                        <div key={d.id} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-2 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-extrabold text-[#F5F5F2]">{d.title}</p>
                            <div className="flex items-center gap-1.5">
                              <span className="px-2 py-0.5 rounded-full bg-[#F5B544]/20 text-[#FFD08A] text-[10px] font-bold">
                                {d.channel === 'instagram' ? 'اینستاگرام' : d.channel === 'youtube' ? 'یوتوب' : 'تلگرام'}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[#0A0A0C] border border-[#2A2A30] text-[#B9B9C0] text-[10px] font-bold">
                                {d.status === 'awaiting_approval'
                                  ? 'منتظر تأیید'
                                  : d.status === 'approved'
                                    ? 'تأییدشده، منتشرنشده'
                                    : d.status === 'rejected'
                                      ? 'ردشده'
                                      : d.status === 'published'
                                        ? 'منتشرشده'
                                        : d.status === 'published_manual'
                                          ? 'منتشرشده (ثبت دستی)'
                                          : 'پیش‌نویس'}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(
                                    `gs-${d.id}`,
                                    `${d.title}\n\n${d.caption}\n\n${d.hashtags.map((h) => '#' + h).join(' ')}`
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0A0A0C] border border-[#2A2A30] text-[11px] text-[#F5F5F2] cursor-pointer"
                              >
                                {copiedId === `gs-${d.id}` ? <Check className="w-3 h-3 text-emerald-300" /> : <Copy className="w-3 h-3" />}
                                <span>{copiedId === `gs-${d.id}` ? 'کپی شد' : 'کپی'}</span>
                              </button>
                            </div>
                          </div>
                          {d.duplicateWarning && (
                            <p className="px-2.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-amber-200 text-[11px]">
                              {d.duplicateWarning}
                            </p>
                          )}
                          <p className="p-3 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-[11px] text-[#F5F5F2] leading-6 whitespace-pre-wrap">
                            {d.caption}
                          </p>
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#B9B9C0]">
                            <span>پیشنهاد تصویر کاور: {d.thumbnailHint}</span>
                            <span className="text-[#FFD08A]">{d.hashtags.map((h) => '#' + h).join(' ')}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* 4. Outreach Pipeline */}
              {growthSub === 'outreach' && (
                <div className="space-y-4">
                  <form onSubmit={handleCreateOutreach} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-3">
                    <h4 className="text-xs font-extrabold text-[#F5F5F2]">افزودن مخاطب همکاری (فقط راه‌های ارتباطی عمومی و رسمی)</h4>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      <input
                        value={outName}
                        onChange={(e) => setOutName(e.target.value)}
                        placeholder="نام مدرس، هنرمند یا رسانه"
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2] outline-none"
                        required
                      />
                      <select
                        value={outRole}
                        onChange={(e) => setOutRole(e.target.value as OutreachRole)}
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2]"
                      >
                        {(Object.keys(OUTREACH_ROLE_LABELS) as OutreachRole[]).map((r) => (
                          <option key={r} value={r}>
                            {OUTREACH_ROLE_LABELS[r]}
                          </option>
                        ))}
                      </select>
                      <input
                        value={outChannel}
                        onChange={(e) => setOutChannel(e.target.value)}
                        placeholder="کانال ارتباطی عمومی"
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2] outline-none"
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                      <input
                        value={outHandle}
                        onChange={(e) => setOutHandle(e.target.value)}
                        placeholder="نشانی صفحه عمومی یا شناسه"
                        dir="ltr"
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2] outline-none"
                        required
                      />
                      <input
                        type="date"
                        value={outFollowUp}
                        onChange={(e) => setOutFollowUp(e.target.value)}
                        className="px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2]"
                      />
                      <button
                        type="submit"
                        disabled={busyKey === 'out-create'}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>ثبت در مسیر همکاری</span>
                      </button>
                    </div>
                    <input
                      value={outNote}
                      onChange={(e) => setOutNote(e.target.value)}
                      placeholder="یادداشت درباره مخاطبان و ایده همکاری مشترک"
                      className="w-full px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-xs text-[#F5F5F2] outline-none"
                    />
                  </form>

                  <div className="space-y-2.5">
                    {growthData.outreach.length === 0 ? (
                      <div className="p-6 rounded-2xl bg-[#16161A] border border-[#2A2A30] text-center text-xs text-[#B9B9C0]">
                        هنوز مخاطب همکاری ثبت نشده است.
                      </div>
                    ) : (
                      growthData.outreach.map((c) => (
                        <div key={c.id} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-2.5 text-xs">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="font-extrabold text-[#F5F5F2]">{c.name}</p>
                              <p className="text-[11px] text-[#B9B9C0] mt-0.5">
                                {OUTREACH_ROLE_LABELS[c.role]} • {c.publicContactChannel} •{' '}
                                <span dir="ltr" className="text-[#FFD08A]">
                                  {c.contactHandleOrUrl}
                                </span>
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <select
                                value={c.consentStatus}
                                onChange={(e) =>
                                  handleUpdateOutreach(c.id, {
                                    consentStatus: e.target.value as OutreachConsentStatus,
                                  })
                                }
                                className="px-2 py-1 rounded-lg bg-[#0A0A0C] border border-[#2A2A30] text-[10px] text-[#F5F5F2]"
                              >
                                <option value="pending">رضایت نامشخص</option>
                                <option value="opted_in">مایل به همکاری</option>
                                <option value="declined">انصراف از تماس</option>
                              </select>
                              <select
                                value={c.status}
                                onChange={(e) =>
                                  handleUpdateOutreach(c.id, { status: e.target.value as OutreachStatus })
                                }
                                className="px-2 py-1 rounded-lg bg-[#0A0A0C] border border-[#2A2A30] text-[10px] text-[#F5F5F2]"
                              >
                                {(Object.keys(OUTREACH_STATUS_LABELS) as OutreachStatus[]).map((st) => (
                                  <option key={st} value={st}>
                                    {OUTREACH_STATUS_LABELS[st]}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                          {c.followUpDate && (
                            <p className="text-[10px] text-[#B9B9C0]">تاریخ پیگیری: {c.followUpDate}</p>
                          )}
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              disabled={busyKey === `out-pitch-${c.id}` || c.consentStatus === 'declined'}
                              onClick={() => handleGenerateOutreachPitch(c.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5B544]/20 hover:bg-[#F5B544]/30 border border-[#F5B544]/40 text-[#FFD08A] text-[11px] font-bold cursor-pointer disabled:opacity-40"
                            >
                              {busyKey === `out-pitch-${c.id}` ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Sparkles className="w-3.5 h-3.5" />
                              )}
                              <span>تولید پیشنهاد همکاری</span>
                            </button>
                            {c.tailoredMessage && (
                              <button
                                type="button"
                                onClick={() => copyText(`out-${c.id}`, c.tailoredMessage)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-[11px] text-[#F5F5F2] cursor-pointer"
                              >
                                {copiedId === `out-${c.id}` ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                                <span>{copiedId === `out-${c.id}` ? 'کپی شد' : 'کپی پیام'}</span>
                              </button>
                            )}
                          </div>
                          {c.tailoredMessage && (
                            <p className="p-3 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-[11px] text-[#F5F5F2] leading-6 whitespace-pre-wrap">
                              {c.tailoredMessage}
                            </p>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* 5. Referral & Ambassador System */}
              {growthSub === 'referrals' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-center">
                    <div className="p-3.5 rounded-2xl bg-[#16161A] border border-[#2A2A30]">
                      <p className="text-[11px] text-[#B9B9C0]">دعوت‌های معتبر</p>
                      <p className="text-lg font-extrabold text-emerald-300 mt-1 tabular-nums">
                        {growthData.totals.validReferrals}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#16161A] border border-[#2A2A30]">
                      <p className="text-[11px] text-[#B9B9C0]">موارد مشکوک ضد تقلب</p>
                      <p className="text-lg font-extrabold text-rose-300 mt-1 tabular-nums">
                        {growthData.totals.flaggedReferrals}
                      </p>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-[#16161A] border border-[#2A2A30]">
                      <p className="text-[11px] text-[#B9B9C0]">تعداد سفیران فعال</p>
                      <p className="text-lg font-extrabold text-[#FFD08A] mt-1 tabular-nums">
                        {growthData.ambassadors.length}
                      </p>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-2.5">
                    <h4 className="text-xs font-extrabold text-[#F5F5F2]">جدول سفیران نوا</h4>
                    {growthData.ambassadors.length === 0 ? (
                      <p className="text-[11px] text-[#B9B9C0]">هنوز دعوت ثبت‌شده‌ای وجود ندارد.</p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-[11px] text-right">
                          <thead>
                            <tr className="border-b border-[#2A2A30] text-[#B9B9C0]">
                              <th className="py-2 px-2">نام</th>
                              <th className="py-2 px-2">کد دعوت</th>
                              <th className="py-2 px-2">سطح</th>
                              <th className="py-2 px-2">معتبر</th>
                              <th className="py-2 px-2">فعال</th>
                              <th className="py-2 px-2">مشکوک</th>
                              <th className="py-2 px-2">امتیاز</th>
                            </tr>
                          </thead>
                          <tbody>
                            {growthData.ambassadors.map((a) => (
                              <tr key={a.userId} className="border-b border-[#2A2A30]/50 text-[#F5F5F2]">
                                <td className="py-2 px-2 font-bold">{a.displayName}</td>
                                <td className="py-2 px-2 font-mono text-[#FFD08A]" dir="ltr">
                                  {a.referralCode}
                                </td>
                                <td className="py-2 px-2">{a.tierLabel}</td>
                                <td className="py-2 px-2 tabular-nums text-emerald-300">{a.totalReferred}</td>
                                <td className="py-2 px-2 tabular-nums">{a.activatedCount}</td>
                                <td className="py-2 px-2 tabular-nums text-rose-300">{a.flaggedCount}</td>
                                <td className="py-2 px-2 tabular-nums font-bold">{a.points}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {growthData.referrals.length > 0 && (
                    <div className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-2">
                      <h4 className="text-xs font-extrabold text-[#F5F5F2]">تاریخچه بررسی ضد تقلب دعوت‌ها</h4>
                      <div className="space-y-1.5 max-h-64 overflow-y-auto">
                        {growthData.referrals.map((r) => (
                          <div
                            key={r.id}
                            className="p-2.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] flex flex-wrap items-center justify-between gap-2 text-[11px]"
                          >
                            <div>
                              <span className="font-mono text-[#FFD08A]" dir="ltr">
                                {r.referrerCode}
                              </span>
                              <span className="text-[#B9B9C0] mx-2">←</span>
                              <span className="text-[#F5F5F2]">{r.referredUserId}</span>
                              {r.fraudReason && <p className="text-[10px] text-rose-300 mt-0.5">{r.fraudReason}</p>}
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                r.status === 'flagged_fraud'
                                  ? 'bg-rose-500/20 text-rose-200'
                                  : 'bg-emerald-500/15 text-emerald-300'
                              }`}
                            >
                              {r.status === 'flagged_fraud' ? 'مشکوک' : r.status === 'activated' ? 'فعال‌شده' : 'ثبت‌شده'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 6. Real Attribution & Growth Reports */}
              {growthSub === 'reports' && (
                <div className="space-y-4">
                  <div className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs">
                      <h4 className="font-extrabold text-[#F5F5F2]">گزارش‌ساز واقعی رشد (بدون آمار فرضی)</h4>
                      <p className="text-[11px] text-[#B9B9C0] mt-0.5">
                        تمام ارقام مستقیماً از رویدادهای واقعی ثبت‌شده در پایگاه‌داده استخراج می‌شوند.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyKey === 'rep-daily'}
                        onClick={() => handleGenerateReport('daily')}
                        className="px-3.5 py-2 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-[11px] font-bold cursor-pointer"
                      >
                        تولید گزارش روزانه
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === 'rep-weekly'}
                        onClick={() => handleGenerateReport('weekly')}
                        className="px-3.5 py-2 rounded-xl bg-[#F5B544] hover:bg-[#C65B96] text-[#0A0A0C] text-[11px] font-bold cursor-pointer"
                      >
                        تولید گزارش هفتگی
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-2">
                      <h4 className="text-xs font-extrabold text-[#F5F5F2]">تفکیک بر اساس منبع جذب</h4>
                      {growthData.attributionBySource.length === 0 ? (
                        <p className="text-[11px] text-[#B9B9C0]">هنوز رویدادی ثبت نشده است.</p>
                      ) : (
                        <table className="w-full text-[11px] text-right">
                          <thead>
                            <tr className="border-b border-[#2A2A30] text-[#B9B9C0]">
                              <th className="py-1.5">منبع</th>
                              <th className="py-1.5">بازدید</th>
                              <th className="py-1.5">بازگشت</th>
                              <th className="py-1.5">ثبت‌نام</th>
                              <th className="py-1.5">فعال‌سازی</th>
                            </tr>
                          </thead>
                          <tbody>
                            {growthData.attributionBySource.map((row) => (
                              <tr key={row.key} className="border-b border-[#2A2A30]/50 text-[#F5F5F2]">
                                <td className="py-1.5 font-mono text-[#FFD08A]" dir="ltr">
                                  {row.key}
                                </td>
                                <td className="py-1.5 tabular-nums">{row.visits}</td>
                                <td className="py-1.5 tabular-nums">{row.returns}</td>
                                <td className="py-1.5 tabular-nums">{row.signups}</td>
                                <td className="py-1.5 tabular-nums">{row.activations}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>

                    <div className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-2">
                      <h4 className="text-xs font-extrabold text-[#F5F5F2]">تفکیک بر اساس کمپین</h4>
                      {growthData.attributionByCampaign.length === 0 ? (
                        <p className="text-[11px] text-[#B9B9C0]">هنوز رویداد کمپینی ثبت نشده است.</p>
                      ) : (
                        <table className="w-full text-[11px] text-right">
                          <thead>
                            <tr className="border-b border-[#2A2A30] text-[#B9B9C0]">
                              <th className="py-1.5">کمپین</th>
                              <th className="py-1.5">بازدید</th>
                              <th className="py-1.5">بازگشت</th>
                              <th className="py-1.5">ثبت‌نام</th>
                              <th className="py-1.5">فعال‌سازی</th>
                            </tr>
                          </thead>
                          <tbody>
                            {growthData.attributionByCampaign.map((row) => (
                              <tr key={row.key} className="border-b border-[#2A2A30]/50 text-[#F5F5F2]">
                                <td className="py-1.5 font-mono text-[#FFD08A]" dir="ltr">
                                  {row.key}
                                </td>
                                <td className="py-1.5 tabular-nums">{row.visits}</td>
                                <td className="py-1.5 tabular-nums">{row.returns}</td>
                                <td className="py-1.5 tabular-nums">{row.signups}</td>
                                <td className="py-1.5 tabular-nums">{row.activations}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {growthData.reports.length === 0 ? (
                      <div className="p-6 rounded-2xl bg-[#16161A] border border-[#2A2A30] text-center text-xs text-[#B9B9C0]">
                        هنوز گزارشی تولید نشده است. یکی از دکمه‌های بالا را بزنید تا اولین گزارش واقعی ثبت شود.
                      </div>
                    ) : (
                      growthData.reports.map((rep) => (
                        <div key={rep.id} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-2 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-extrabold text-[#F5F5F2]">{rep.headline}</p>
                            <span className="text-[10px] text-[#B9B9C0]">
                              {new Date(rep.createdAt).toLocaleString('fa-IR')}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#F5F5F2] leading-6">{rep.summary}</p>
                          <div className="space-y-1 pt-1">
                            <p className="text-[10px] font-bold text-[#FFD08A]">اقدام‌های پیشنهادی بعدی:</p>
                            <ul className="list-disc pr-4 text-[11px] text-[#B9B9C0] space-y-0.5">
                              {rep.nextActions.map((act, idx) => (
                                <li key={`${rep.id}-${idx}`}>{act}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* 1.5. NAVA VOICE COMMANDER */}
      {view === 'voice' && (
        <div className="space-y-4">
          {/* Control Stage */}
          <div className="rounded-2xl border border-[#2A2A30] bg-[#16161A] p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <Mic className="w-4 h-4 text-[#FFD08A]" />
                  <h3 className="text-sm font-extrabold text-[#F5F5F2]">فرمانده صوتی نوا</h3>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${activeVoiceMeta.badgeClass}`}>
                    {activeVoiceMeta.label}
                  </span>
                </div>
                <p className="text-[11px] text-[#B9B9C0]">{activeVoiceMeta.hint}</p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                    voiceMicActive
                      ? 'bg-rose-500/20 border-rose-500/40 text-rose-200'
                      : 'bg-[#0A0A0C] border-[#2A2A30] text-[#B9B9C0]'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${voiceMicActive ? 'bg-rose-400 animate-pulse' : 'bg-slate-500'}`} />
                  <span>{voiceMicActive ? 'میکروفون روشن' : 'میکروفون خاموش'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next = !voiceMuted;
                    setVoiceMuted(next);
                    if (next) stopVoicePlayback();
                  }}
                  title={voiceMuted ? 'وصل صدا' : 'قطع صدا'}
                  className={`p-2 rounded-xl border text-xs cursor-pointer ${
                    voiceMuted
                      ? 'bg-rose-500/20 border-rose-500/40 text-rose-200'
                      : 'bg-[#0A0A0C] border-[#2A2A30] text-[#F5F5F2]'
                  }`}
                >
                  {voiceMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => setShowVoiceSettings((v) => !v)}
                  className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-[11px] font-bold cursor-pointer ${
                    showVoiceSettings
                      ? 'bg-[#F5B544]/25 border-[#F5B544] text-[#F5F5F2]'
                      : 'bg-[#0A0A0C] border-[#2A2A30] text-[#B9B9C0] hover:text-[#F5F5F2]'
                  }`}
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span>تنظیمات صدا</span>
                </button>
              </div>
            </div>

            {/* Settings Drawer */}
            {showVoiceSettings && (
              <div className="p-4 rounded-2xl bg-[#0A0A0C] border border-[#2A2A30] grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-[11px] text-[#B9B9C0]">انتخاب صدای دستیار</span>
                  <select
                    value={voicePrefs.voiceName}
                    onChange={(e) => setVoicePrefs((p) => ({ ...p, voiceName: e.target.value as VoiceAssistantName }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#16161A] border border-[#2A2A30] text-[#F5F5F2]"
                  >
                    {VOICE_PERSONAS.map((vp) => (
                      <option key={vp.id} value={vp.id}>
                        {vp.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-[#B9B9C0]">سطح جزئیات پاسخ</span>
                  <select
                    value={voicePrefs.detailLevel}
                    onChange={(e) => setVoicePrefs((p) => ({ ...p, detailLevel: e.target.value as VoiceDetailLevel }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#16161A] border border-[#2A2A30] text-[#F5F5F2]"
                  >
                    <option value="concise">خلاصه و سریع</option>
                    <option value="balanced">متعادل</option>
                    <option value="detailed">تفصیلی</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-[#B9B9C0]">زبان مکالمه</span>
                  <select
                    value={voicePrefs.language}
                    onChange={(e) => setVoicePrefs((p) => ({ ...p, language: e.target.value as VoiceLanguage }))}
                    className="w-full px-3 py-2 rounded-xl bg-[#16161A] border border-[#2A2A30] text-[#F5F5F2]"
                  >
                    <option value="fa-IR">فارسی</option>
                    <option value="en-US">انگلیسی</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-[#B9B9C0]">سرعت پخش صدا: {voicePrefs.speechRate.toFixed(1)} برابر</span>
                  <input
                    type="range"
                    min={0.8}
                    max={1.4}
                    step={0.1}
                    value={voicePrefs.speechRate}
                    onChange={(e) => setVoicePrefs((p) => ({ ...p, speechRate: Number(e.target.value) }))}
                    className="w-full accent-[#F5B544]"
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] text-[#B9B9C0]">حالت تشخیص گفتار</span>
                  <select
                    value={voicePrefs.sttMode}
                    onChange={(e) =>
                      setVoicePrefs((p) => ({ ...p, sttMode: e.target.value as VoicePreferences['sttMode'] }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#16161A] border border-[#2A2A30] text-[#F5F5F2]"
                  >
                    <option value="auto">خودکار (دقت بالا با پشتیبان مرورگر)</option>
                    <option value="server">پردازش سمت سرور</option>
                    <option value="browser">تشخیص گفتار سریع مرورگر</option>
                  </select>
                </label>

                <div className="flex flex-col justify-center gap-2 text-[11px] text-[#F5F5F2]">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={voicePrefs.voiceReplyEnabled}
                      onChange={(e) => setVoicePrefs((p) => ({ ...p, voiceReplyEnabled: e.target.checked }))}
                      className="accent-[#F5B544]"
                    />
                    <span>پخش خودکار پاسخ صوتی</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={voicePrefs.enabled}
                      onChange={(e) => {
                        const on = e.target.checked;
                        setVoicePrefs((p) => ({ ...p, enabled: on }));
                        if (!on) handleCancelVoiceSessionTurn();
                      }}
                      className="accent-[#F5B544]"
                    />
                    <span>فعال بودن کامل قابلیت صوتی</span>
                  </label>
                </div>
              </div>
            )}

            {/* Central Orb + Waveform */}
            <div className="flex flex-col items-center justify-center gap-4 py-3">
              <div className="relative flex items-center justify-center">
                {voiceState === 'listening' && (
                  <span className="absolute w-32 h-32 rounded-full border border-rose-400/50 animate-ping" />
                )}
                <button
                  type="button"
                  disabled={!voicePrefs.enabled || voiceState === 'transcribing' || voiceState === 'analyzing' || voiceState === 'executing'}
                  onClick={voiceState === 'listening' ? handleStopAndSendVoice : handleStartListening}
                  className={`relative z-10 w-24 h-24 rounded-full bg-gradient-to-br border-2 flex flex-col items-center justify-center gap-1 transition shadow-lg cursor-pointer disabled:opacity-50 ${activeVoiceMeta.orbClass}`}
                >
                  {voiceState === 'listening' ? (
                    <>
                      <Square className="w-7 h-7 text-rose-100 fill-rose-100" />
                      <span className="text-[10px] font-bold text-white">ارسال</span>
                    </>
                  ) : voiceState === 'transcribing' || voiceState === 'analyzing' || voiceState === 'executing' ? (
                    <Loader2 className="w-7 h-7 text-white animate-spin" />
                  ) : voicePrefs.enabled ? (
                    <>
                      <Mic className="w-8 h-8 text-white" />
                      <span className="text-[10px] font-bold text-white">شروع مکالمه</span>
                    </>
                  ) : (
                    <>
                      <MicOff className="w-7 h-7 text-[#B9B9C0]" />
                      <span className="text-[10px] font-bold text-[#B9B9C0]">غیرفعال</span>
                    </>
                  )}
                </button>
              </div>

              <canvas
                ref={waveCanvasRef}
                width={420}
                height={56}
                className="w-full max-w-[420px] h-14 rounded-xl bg-[#0A0A0C] border border-[#2A2A30]"
              />

              <div className="flex flex-wrap items-center justify-center gap-2">
                {(voiceState === 'listening' || voiceState === 'speaking') && (
                  <button
                    type="button"
                    onClick={handleCancelVoiceSessionTurn}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-xs font-bold cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>توقف مکالمه</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleNewVoiceSession()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0A0A0C] hover:bg-[#1F1F24] border border-[#2A2A30] text-xs font-bold text-[#F5F5F2] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>جلسه جدید</span>
                </button>
                {activeVoiceSession && activeVoiceSession.turns.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      copyText(
                        `voice-export-${activeVoiceSession.id}`,
                        activeVoiceSession.turns
                          .map((t) => `[${t.role === 'admin' ? 'مدیر' : 'نوا'}] ${t.text}`)
                          .join('\n\n')
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0A0A0C] hover:bg-[#1F1F24] border border-[#2A2A30] text-xs font-bold text-[#F5F5F2] cursor-pointer"
                  >
                    {copiedId === `voice-export-${activeVoiceSession.id}` ? (
                      <Check className="w-3.5 h-3.5 text-emerald-300" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === `voice-export-${activeVoiceSession.id}` ? 'گزارش کپی شد' : 'خروجی متنی مکالمه'}</span>
                  </button>
                )}
              </div>

              {/* Live Transcript */}
              {voiceLiveTranscript && (
                <div className="w-full max-w-2xl p-3 rounded-xl bg-[#0A0A0C] border border-[#F5B544]/40 text-xs text-[#F5F5F2]">
                  <span className="text-[10px] font-bold text-[#FFD08A] block mb-1">متن زنده دریافت‌شده:</span>
                  <p className="leading-6">{voiceLiveTranscript}</p>
                </div>
              )}

              {voiceError && (
                <div className="w-full max-w-2xl px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-xs text-rose-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{voiceError}</span>
                </div>
              )}

              {/* Provider Honesty Strip */}
              <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] text-[#B9B9C0]">
                <span className="px-2.5 py-0.5 rounded-full bg-[#0A0A0C] border border-[#2A2A30]">
                  تشخیص گفتار: {voiceProviders.geminiStt ? 'سرور هوش مصنوعی + پشتیبان مرورگر' : 'پشتیبان زنده مرورگر'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#0A0A0C] border border-[#2A2A30]">
                  پاسخ صوتی: {voiceProviders.geminiTts ? 'صدای طبیعی سرور' : 'صدای مرورگر'}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#0A0A0C] border border-[#2A2A30]">
                  حفظ حریم خصوصی: بدون ضبط مخفیانه یا ارسال دائمی محیط
                </span>
              </div>
            </div>

            {/* Text Fallback / Follow-up Input */}
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={voiceManualInput}
                onChange={(e) => setVoiceManualInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && dispatchVoiceCommand(voiceManualInput)}
                placeholder="در صورت نبود میکروفون یا برای ادامه سریع جلسه، دستور خود را اینجا بنویسید..."
                className="flex-1 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-4 py-2.5 text-xs text-[#F5F5F2] placeholder:text-[#B9B9C0]/60 outline-none"
              />
              <button
                type="button"
                disabled={!voiceManualInput.trim() || voiceState === 'analyzing'}
                onClick={() => dispatchVoiceCommand(voiceManualInput)}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] disabled:opacity-50 text-[#0A0A0C] text-xs font-bold cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>ارسال به فرمانده</span>
              </button>
            </div>

            {/* Quick Voice Command Examples */}
            <div className="flex flex-wrap gap-1.5">
              {VOICE_COMMAND_EXAMPLES.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => dispatchVoiceCommand(ex)}
                  className="px-2.5 py-1 rounded-full bg-[#0A0A0C] hover:bg-[#1F1F24] border border-[#2A2A30] text-[11px] text-[#B9B9C0] hover:text-[#FFD08A] transition cursor-pointer"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>

          {/* Pending Sensitive Confirmations (In-panel security gate) */}
          {voicePendingConfs.length > 0 && (
            <div className="rounded-2xl border border-amber-500/45 bg-amber-500/10 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold text-amber-200">
                <ShieldCheck className="w-4 h-4" />
                <span>عملیات حساس منتظر تأیید صریح داخل پنل ({voicePendingConfs.length})</span>
              </div>
              {voicePendingConfs.map((conf) => (
                <div key={conf.id} className="p-3.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-extrabold text-[#F5F5F2]">{conf.title}</p>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${ACCESS_LEVEL_META[conf.accessLevel].badgeClass}`}>
                      سطح امنیتی {conf.accessLevel}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#B9B9C0] leading-6">{conf.summary}</p>
                  <p className="text-[11px] text-amber-200 leading-6">
                    پس از تأیید، نتیجه دقیق همین‌جا نمایش داده می‌شود؛ انتشار یا حذفِ بدون محتوای/رکورد مشخص، خودکار انجام نمی‌شود.
                  </p>
                  {conf.accessLevel === 3 && (
                    <label className="inline-flex items-center gap-2 text-[11px] text-amber-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(voiceSpecialAck[conf.id])}
                        onChange={(e) => setVoiceSpecialAck((p) => ({ ...p, [conf.id]: e.target.checked }))}
                        className="accent-amber-400"
                      />
                      <span>مسئولیت اجرای این عملیات حساس سطح ۳ را به‌صورت صریح تأیید می‌کنم.</span>
                    </label>
                  )}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busyKey === `vconf-${conf.id}` || (conf.accessLevel === 3 && !voiceSpecialAck[conf.id])}
                      onClick={() => handleDecideVoiceConfirmation(conf, 'confirm')}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-[11px] font-bold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>تأیید و ثبت اقدام بعدی</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyKey === `vconf-${conf.id}`}
                      onClick={() => handleDecideVoiceConfirmation(conf, 'cancel')}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#1F1F24] hover:bg-rose-500/25 border border-[#2A2A30] text-rose-200 text-[11px] font-bold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>لغو دستور</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Active Conversation + History Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Active Session Transcript */}
            <div className="lg:col-span-2 rounded-2xl border border-[#2A2A30] bg-[#16161A] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-xs font-extrabold text-[#F5F5F2]">
                    {activeVoiceSession ? activeVoiceSession.title : 'گفت‌وگوی جاری فرمانده صوتی'}
                  </h4>
                  {activeVoiceSession?.contextSummary && (
                    <p className="text-[10px] text-[#B9B9C0] mt-0.5">حافظه زمینه: {activeVoiceSession.contextSummary}</p>
                  )}
                </div>
                {data && data.tasks.length > 0 && (
                  <div className="flex items-center gap-1.5">
                    <select
                      value={continueTaskId}
                      onChange={(e) => setContinueTaskId(e.target.value)}
                      className="max-w-[180px] px-2 py-1 rounded-lg bg-[#0A0A0C] border border-[#2A2A30] text-[10px] text-[#F5F5F2]"
                    >
                      <option value="">ادامه یک وظیفه با صدا...</option>
                      {data.tasks.slice(0, 15).map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title.slice(0, 36)}
                        </option>
                      ))}
                    </select>
                    {continueTaskId && (
                      <button
                        type="button"
                        onClick={() => handleNewVoiceSession(continueTaskId)}
                        className="px-2.5 py-1 rounded-lg bg-[#F5B544] text-[#0A0A0C] text-[10px] font-bold cursor-pointer"
                      >
                        باز کردن
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-2.5 max-h-[380px] overflow-y-auto pl-1">
                {!activeVoiceSession || activeVoiceSession.turns.length === 0 ? (
                  <div className="py-12 text-center text-xs text-[#B9B9C0]">
                    هنوز مکالمه‌ای در این جلسه ثبت نشده است. دکمه میکروفون را بزنید یا یکی از نمونه‌های آماده را انتخاب کنید.
                  </div>
                ) : (
                  activeVoiceSession.turns.map((turn) => (
                    <div
                      key={turn.id}
                      className={`p-3.5 rounded-2xl border text-xs space-y-1.5 ${
                        turn.role === 'admin'
                          ? 'bg-[#F5B544]/15 border-[#F5B544]/35 mr-8'
                          : 'bg-[#0A0A0C] border-[#2A2A30] ml-4'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                        <span className={turn.role === 'admin' ? 'font-bold text-[#FFD08A]' : 'font-bold text-emerald-300'}>
                          {turn.role === 'admin' ? 'مدیر سایت' : 'فرمانده هوشمند نوا'}
                        </span>
                        <div className="flex items-center gap-1.5 text-[#B9B9C0]">
                          {turn.role === 'manager' && (
                            <button
                              type="button"
                              onClick={() => speakReply(turn.spokenSummary || turn.text)}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#16161A] border border-[#2A2A30] hover:text-[#FFD08A] cursor-pointer"
                            >
                              <Play className="w-2.5 h-2.5" />
                              <span>پخش صدا</span>
                            </button>
                          )}
                          <span>{new Date(turn.createdAt).toLocaleTimeString('fa-IR')}</span>
                        </div>
                      </div>
                      <p className="text-[#F5F5F2] leading-6 whitespace-pre-wrap">{turn.text}</p>
                      {(turn.domains.length > 0 || turn.createdTaskIds.length > 0) && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {turn.domains.map((d) => (
                            <span
                              key={`${turn.id}-${d}`}
                              className="px-2 py-0.5 rounded-full bg-[#16161A] border border-[#2A2A30] text-[10px] text-[#B9B9C0]"
                            >
                              {VOICE_DOMAIN_META[d]?.label || d}
                            </span>
                          ))}
                          {turn.createdTaskIds.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setView('tasks')}
                              className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-[10px] text-emerald-300 font-bold cursor-pointer"
                            >
                              {turn.createdTaskIds.length} وظیفه در صف وظایف ←
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Searchable Session History & Privacy Delete */}
            <div className="rounded-2xl border border-[#2A2A30] bg-[#16161A] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-extrabold text-[#F5F5F2]">تاریخچه مکالمات صوتی</h4>
                {voiceSessions.length > 0 && !voiceConfirmClearAll && (
                  <button
                    type="button"
                    onClick={() => setVoiceConfirmClearAll(true)}
                    className="text-[10px] text-rose-300 hover:underline cursor-pointer"
                  >
                    پاک‌سازی کامل
                  </button>
                )}
              </div>

              {voiceConfirmClearAll && (
                <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-[11px] text-rose-200 space-y-2">
                  <p>کل تاریخچه مکالمات صوتی حذف شود؟</p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={handleClearAllVoiceSessions}
                      className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold text-[10px] cursor-pointer"
                    >
                      بله، پاک شود
                    </button>
                    <button
                      type="button"
                      onClick={() => setVoiceConfirmClearAll(false)}
                      className="px-3 py-1 rounded-lg bg-[#0A0A0C] text-[#F5F5F2] text-[10px] cursor-pointer"
                    >
                      انصراف
                    </button>
                  </div>
                </div>
              )}

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#B9B9C0] absolute right-3 top-2.5" />
                <input
                  type="text"
                  value={voiceSearch}
                  onChange={(e) => {
                    setVoiceSearch(e.target.value);
                    loadVoiceSessions(e.target.value);
                  }}
                  placeholder="جست‌وجو در مکالمات قبلی..."
                  className="w-full pr-8 pl-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-[11px] text-[#F5F5F2] outline-none"
                />
              </div>

              <div className="space-y-2 max-h-[300px] overflow-y-auto pl-1">
                {voiceSessions.length === 0 ? (
                  <p className="text-[11px] text-[#B9B9C0] text-center py-6">تاریخچه‌ای ثبت نشده است.</p>
                ) : (
                  voiceSessions.map((s) => (
                    <div
                      key={s.id}
                      className={`p-2.5 rounded-xl border text-[11px] flex items-start justify-between gap-2 transition ${
                        activeVoiceSession?.id === s.id
                          ? 'bg-[#F5B544]/20 border-[#F5B544]'
                          : 'bg-[#0A0A0C] border-[#2A2A30] hover:border-[#F5B544]/40'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveVoiceSessionId(s.id)}
                        className="text-right flex-1 min-w-0 cursor-pointer"
                      >
                        <p className="font-bold text-[#F5F5F2] truncate">{s.title}</p>
                        <p className="text-[10px] text-[#B9B9C0] mt-0.5">
                          {s.turns.length} پیام • {new Date(s.updatedAt).toLocaleDateString('fa-IR')}
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteVoiceSession(s.id)}
                        title="حذف جلسه"
                        className="p-1 text-[#B9B9C0] hover:text-rose-300 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Connected 13-Domain Strip */}
          <div className="rounded-2xl border border-[#2A2A30] bg-[#16161A] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold text-[#F5F5F2]">زیرایجنت‌ها و بخش‌های فرمانده صوتی (۱۳ واحد)</h4>
              <div className="flex flex-wrap gap-1.5 text-[10px]">
                <button type="button" onClick={() => setView('tasks')} className="px-2.5 py-1 rounded-lg bg-[#0A0A0C] border border-[#2A2A30] text-[#FFD08A] cursor-pointer">
                  صف وظایف
                </button>
                <button type="button" onClick={() => setView('growth')} className="px-2.5 py-1 rounded-lg bg-[#0A0A0C] border border-[#2A2A30] text-[#FFD08A] cursor-pointer">
                  موتور رشد
                </button>
                <button type="button" onClick={() => setView('approvals')} className="px-2.5 py-1 rounded-lg bg-[#0A0A0C] border border-[#2A2A30] text-[#FFD08A] cursor-pointer">
                  مرکز تأییدها
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(Object.keys(VOICE_DOMAIN_META) as VoiceDomainId[]).map((d) => (
                <span
                  key={d}
                  className="px-2.5 py-1 rounded-full bg-[#0A0A0C] border border-[#2A2A30] text-[10px] text-[#F5F5F2]"
                >
                  {VOICE_DOMAIN_META[d].label}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 13. INTEGRATIONS */}
      {view === 'integrations' && data && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {data.integrations.map((intg) => (
            <div key={intg.id} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-extrabold text-[#F5F5F2]">{intg.name}</p>
                  <p className="text-[11px] text-[#B9B9C0]">{intg.category}</p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    intg.verified
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                      : intg.configured
                        ? 'bg-amber-500/15 border-amber-500/35 text-amber-200'
                        : 'bg-[#0A0A0C] border-[#2A2A30] text-[#B9B9C0]'
                  }`}
                >
                  {intg.statusLabel}
                </span>
              </div>
              <p className="text-[11px] text-[#B9B9C0]">حالت جایگزین ایمن: {intg.fallbackMode}</p>
              {intg.requiredEnvVars.length > 0 && (
                <p className="text-[10px] font-mono text-[#FFD08A]/80 bg-[#0A0A0C] px-2.5 py-1.5 rounded-lg" dir="ltr">
                  {intg.requiredEnvVars.join(' , ')}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
