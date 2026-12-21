import React, { useCallback, useEffect, useState } from 'react';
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
  Play,
  PlugZap,
  Plus,
  Radio,
  RefreshCw,
  Send,
  Share2,
  ShieldCheck,
  Sparkles,
  Trash2,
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
  CHANNEL_LABELS,
  COMMAND_EXAMPLES,
  getAgentSpec,
  POEM_LICENSE_LABELS,
  PoemLicenseStatus,
  TASK_STATUS_LABELS,
} from '../../shared/aiManager';
import RadioStudioAdmin from './RadioStudioAdmin';

type ManagerSection =
  | 'dashboard'
  | 'chat'
  | 'agents'
  | 'calendar'
  | 'tasks'
  | 'radio'
  | 'social'
  | 'seo'
  | 'lyrics'
  | 'analytics'
  | 'approvals'
  | 'logs'
  | 'integrations';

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

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken}`,
  };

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
  }, [loadDashboard]);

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
          ? `دستور ثبت شد و ${count} وظیفه جدید در صف مدیریت وظایف قرار گرفت.`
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
      setNotice('وظیفه جدید برای ایجنت تخصصی ثبت شد.');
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
    try {
      await fetch(`/api/admin/ai-manager/tasks/${encodeURIComponent(taskId)}/cancel`, {
        method: 'POST',
        headers: authHeaders,
      });
      await loadDashboard();
      setNotice('وظیفه متوقف و لغو شد.');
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
      setNotice('آیتم جدید در تقویم انتشار ثبت شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت تقویم.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleUpdateCalendarStatus = async (id: string, status: AiCalendarStatus) => {
    await fetch(`/api/admin/ai-manager/calendar/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({ status }),
    });
    await loadDashboard();
  };

  const handleDeleteCalendar = async (id: string) => {
    await fetch(`/api/admin/ai-manager/calendar/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await loadDashboard();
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

  const navTabs: Array<{ id: ManagerSection; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'dashboard', label: 'داشبورد فرماندهی', icon: <LayoutDashboard className="w-3.5 h-3.5" /> },
    { id: 'chat', label: 'گفت‌وگو و دستور', icon: <MessageSquare className="w-3.5 h-3.5" /> },
    { id: 'agents', label: 'تیم ایجنت‌ها', icon: <Bot className="w-3.5 h-3.5" /> },
    { id: 'tasks', label: 'مدیریت وظایف', icon: <ListTodo className="w-3.5 h-3.5" />, badge: data?.analytics.tasksByStatus.queued },
    { id: 'approvals', label: 'مرکز تاییدها', icon: <ClipboardCheck className="w-3.5 h-3.5" />, badge: data?.analytics.pendingApprovals },
    { id: 'calendar', label: 'تقویم انتشار', icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: 'radio', label: 'رادیو و پادکست', icon: <Radio className="w-3.5 h-3.5" /> },
    { id: 'social', label: 'شبکه‌های اجتماعی', icon: <Share2 className="w-3.5 h-3.5" /> },
    { id: 'seo', label: 'مرکز سئو', icon: <Globe className="w-3.5 h-3.5" /> },
    { id: 'lyrics', label: 'بانک اشعار', icon: <BookOpen className="w-3.5 h-3.5" />, badge: data?.analytics.proposedPoems },
    { id: 'analytics', label: 'تحلیل عملکرد', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'logs', label: 'گزارش فعالیت‌ها', icon: <Activity className="w-3.5 h-3.5" /> },
    { id: 'integrations', label: 'اتصال‌ها و تنظیمات', icon: <PlugZap className="w-3.5 h-3.5" /> },
  ];

  const filteredTasks = (data?.tasks || []).filter((t) => taskFilter === 'all' || t.status === taskFilter);

  if (loading && !data) {
    return (
      <div className="py-16 flex items-center justify-center gap-2 text-xs text-[#AAA0B4]">
        <Loader2 className="w-5 h-5 animate-spin text-[#9B6BE0]" />
        <span>در حال بارگذاری مرکز فرماندهی مدیر هوشمند نوا...</span>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-right">
      {/* Command Header */}
      <div className="rounded-2xl border border-[#382D42] bg-gradient-to-l from-[#9B6BE0]/20 via-[#211B29] to-[#D66BA6]/15 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#F0A7C8]" />
              <h2 className="text-lg font-extrabold text-[#F7F3FA]">مدیر هوشمند مجموعه نوا</h2>
            </div>
            <p className="text-xs text-[#AAA0B4] mt-1">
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#292131] hover:bg-[#382D42] border border-[#382D42] text-xs font-semibold text-[#F7F3FA] cursor-pointer"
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
                  ? 'bg-[#9B6BE0]/25 border-[#9B6BE0] text-[#F7F3FA]'
                  : 'bg-[#15121B]/90 border-[#382D42] text-[#AAA0B4] hover:text-[#F7F3FA]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
              {t.badge && t.badge > 0 ? (
                <span className="px-1.5 py-0.2 rounded-full bg-[#D66BA6] text-white text-[10px] tabular-nums">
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
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'وظایف در صف', value: data.analytics.tasksByStatus.queued },
              { label: 'منتظر تایید مدیر', value: data.analytics.pendingApprovals },
              { label: 'وظایف تکمیل‌شده', value: data.analytics.tasksByStatus.completed + data.analytics.tasksByStatus.approved },
              { label: 'وظایف دارای خطا', value: data.analytics.tasksByStatus.failed },
              { label: 'کاربران ثبت‌نام‌شده', value: data.analytics.totalUsers },
              { label: 'قسمت‌های رادیو جدید', value: data.analytics.totalRadio2Episodes },
              { label: 'امتیاز فنی سئو', value: `${data.seoAudit.score}%` },
              { label: 'سرویس‌های متصل', value: `${data.integrations.filter((i) => i.configured).length} / ${data.integrations.length}` },
            ].map((k) => (
              <div key={k.label} className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42]">
                <p className="text-[11px] text-[#AAA0B4]">{k.label}</p>
                <p className="text-xl font-extrabold text-[#F7F3FA] mt-1 tabular-nums">{k.value}</p>
              </div>
            ))}
          </div>

          {/* Quick Command Box */}
          <div className="p-5 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-3">
            <h3 className="text-sm font-extrabold text-[#F7F3FA]">دستور سریع به مدیر هوشمند</h3>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={commandText}
                onChange={(e) => setCommandText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && sendCommand()}
                placeholder="مثلاً: برای این هفته ۴ پادکست و یک تقویم اینستاگرام آماده کن..."
                className="flex-1 rounded-xl bg-[#15121B] border border-[#382D42] px-4 py-2.5 text-xs text-[#F7F3FA] placeholder:text-[#AAA0B4]/60"
              />
              <button
                type="button"
                disabled={busyKey === 'chat'}
                onClick={() => sendCommand()}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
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
                  className="px-2.5 py-1 rounded-full bg-[#15121B] hover:bg-[#292131] border border-[#382D42] text-[11px] text-[#AAA0B4] hover:text-[#F0A7C8] transition cursor-pointer"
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
                <div key={lvl} className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-2">
                  <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}>
                    <ShieldCheck className="w-3 h-3" />
                    {meta.label}
                  </span>
                  <p className="text-xs text-[#AAA0B4] leading-6">{meta.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. AI CHAT */}
      {view === 'chat' && data && (
        <div className="p-5 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-4">
          <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
            {data.chat.length === 0 ? (
              <div className="py-10 text-center text-xs text-[#AAA0B4]">
                دستور خود را به زبان طبیعی بنویسید تا مدیر هوشمند آن را به وظایف تخصصی تبدیل کند.
              </div>
            ) : (
              data.chat.map((msg) => (
                <div
                  key={msg.id}
                  className={`p-3.5 rounded-2xl text-xs leading-6 border ${
                    msg.role === 'user'
                      ? 'bg-[#9B6BE0]/15 border-[#9B6BE0]/35 mr-8 text-[#F7F3FA]'
                      : 'bg-[#15121B] border-[#382D42] ml-8 text-[#F7F3FA]/95'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] text-[#AAA0B4] mb-1">
                    <span className="font-bold text-[#F0A7C8]">
                      {msg.role === 'user' ? 'مدیر سایت' : 'مدیر هوشمند نوا'}
                    </span>
                    <span>{new Date(msg.createdAt).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="whitespace-pre-line">{msg.text}</p>
                  {msg.createdTaskIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setView('tasks')}
                      className="mt-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#292131] text-[10px] font-bold text-[#9B6BE0] cursor-pointer"
                    >
                      <ListTodo className="w-3 h-3" />
                      <span>مشاهده {msg.createdTaskIds.length} وظیفه ایجادشده</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#382D42]">
            <input
              type="text"
              value={commandText}
              onChange={(e) => setCommandText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendCommand()}
              placeholder="دستور جدید خود را بنویسید..."
              className="flex-1 rounded-xl bg-[#15121B] border border-[#382D42] px-4 py-2.5 text-xs text-[#F7F3FA]"
            />
            <button
              type="button"
              disabled={busyKey === 'chat'}
              onClick={() => sendCommand()}
              className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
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
                className={`p-4 rounded-2xl border border-[#382D42] bg-gradient-to-b ${agent.accentClass} flex flex-col justify-between gap-3`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${ACCESS_LEVEL_META[agent.defaultAccessLevel].badgeClass}`}>
                      {ACCESS_LEVEL_META[agent.defaultAccessLevel].shortLabel}
                    </span>
                    <span className="text-[10px] text-[#AAA0B4] tabular-nums">
                      {data.analytics.tasksByAgent[agent.id] || 0} وظیفه
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[#F7F3FA]">{agent.name}</h3>
                  <p className="text-[11px] text-[#AAA0B4] leading-5">{agent.description}</p>
                  <ul className="space-y-1 text-[10px] text-[#F7F3FA]/80">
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
                  className="w-full py-2 rounded-xl bg-[#15121B]/85 hover:bg-[#15121B] border border-[#382D42] text-[11px] font-bold text-[#F0A7C8] cursor-pointer"
                >
                  واگذاری وظیفه نمونه
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateTask} className="p-5 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-3">
            <h3 className="text-sm font-extrabold text-[#F7F3FA]">ثبت مستقیم وظیفه برای زیرایجنت</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <select
                value={dispAgent}
                onChange={(e) => setDispAgent(e.target.value as AiAgentId)}
                className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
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
                className="md:col-span-2 rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
              />
            </div>
            <textarea
              rows={3}
              value={dispInstruction}
              onChange={(e) => setDispInstruction(e.target.value)}
              placeholder="شرح دقیق خروجی مورد انتظار..."
              className="w-full rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
            />
            <button
              type="submit"
              disabled={busyKey === 'create-task'}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] text-white text-xs font-bold cursor-pointer"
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
            {(['all', 'queued', 'awaiting_approval', 'completed', 'approved', 'failed', 'cancelled'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setTaskFilter(st)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border cursor-pointer ${
                  taskFilter === st
                    ? 'bg-[#9B6BE0]/20 border-[#9B6BE0] text-[#F7F3FA]'
                    : 'bg-[#15121B] border-[#382D42] text-[#AAA0B4]'
                }`}
              >
                {st === 'all' ? `همه (${data.tasks.length})` : `${TASK_STATUS_LABELS[st]} (${data.analytics.tasksByStatus[st] || 0})`}
              </button>
            ))}
          </div>

          {filteredTasks.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[#211B29] border border-[#382D42] text-center text-xs text-[#AAA0B4]">
              وظیفه‌ای در این وضعیت ثبت نشده است.
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredTasks.map((task) => {
                const spec = getAgentSpec(task.agentId);
                return (
                  <div key={task.id} className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold">
                          <span className="text-[#F0A7C8]">{spec.name}</span>
                          <span className={`px-2 py-0.5 rounded-full border ${ACCESS_LEVEL_META[task.accessLevel].badgeClass}`}>
                            {ACCESS_LEVEL_META[task.accessLevel].shortLabel}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-[#15121B] border border-[#382D42] text-[#AAA0B4]">
                            {TASK_STATUS_LABELS[task.status]}
                          </span>
                          <span className="text-[#AAA0B4] tabular-nums">
                            تلاش: {task.attempts}/{task.maxAttempts}
                          </span>
                        </div>
                        <p className="text-sm font-bold text-[#F7F3FA]">{task.title}</p>
                        <p className="text-xs text-[#AAA0B4]">{task.instruction}</p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(task.status === 'queued' || task.status === 'failed') && (
                          <button
                            type="button"
                            disabled={busyKey === `run-${task.id}`}
                            onClick={() => handleRunTask(task.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] text-white text-xs font-bold cursor-pointer"
                          >
                            {busyKey === `run-${task.id}` ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                            <span>{task.status === 'failed' ? 'تلاش مجدد' : 'اجرا'}</span>
                          </button>
                        )}
                        {task.outputText && (
                          <button
                            type="button"
                            onClick={() => setSelectedTask(selectedTask?.id === task.id ? null : task)}
                            className="px-3 py-1.5 rounded-xl bg-[#292131] border border-[#382D42] text-xs text-[#F7F3FA] cursor-pointer"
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
                      <div className="p-3.5 rounded-xl bg-[#15121B] border border-[#382D42] space-y-2">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-[#F0A7C8]">خروجی آماده</span>
                          <button
                            type="button"
                            onClick={() => copyText(task.id, task.outputText)}
                            className="inline-flex items-center gap-1 text-[#AAA0B4] hover:text-white cursor-pointer"
                          >
                            {copiedId === task.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                            <span>{copiedId === task.id ? 'کپی شد' : 'کپی متن'}</span>
                          </button>
                        </div>
                        <p className="text-xs text-[#F7F3FA]/90 leading-7 whitespace-pre-line max-h-80 overflow-y-auto">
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
            <div className="p-10 rounded-2xl bg-[#211B29] border border-[#382D42] text-center text-xs text-[#AAA0B4]">
              هیچ درخواستی در صف تایید مدیر وجود ندارد.
            </div>
          ) : (
            data.approvals.map((aprv) => (
              <div key={aprv.id} className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 text-[10px] font-bold">
                      <span className={`px-2 py-0.5 rounded-full border ${ACCESS_LEVEL_META[aprv.accessLevel].badgeClass}`}>
                        {ACCESS_LEVEL_META[aprv.accessLevel].label}
                      </span>
                      <span className="text-[#F0A7C8]">{getAgentSpec(aprv.agentId).name}</span>
                    </div>
                    <h4 className="text-sm font-bold text-[#F7F3FA] mt-1">{aprv.title}</h4>
                  </div>
                  <span className="text-xs text-[#AAA0B4]">
                    {aprv.status === 'pending' ? 'منتظر تصمیم' : aprv.status === 'approved' ? 'تاییدشده' : 'ردشده'}
                  </span>
                </div>
                <p className="text-xs text-[#F7F3FA]/90 bg-[#15121B] border border-[#382D42] rounded-xl p-3 leading-6 whitespace-pre-line max-h-56 overflow-y-auto">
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
                        className="flex-1 min-w-[200px] rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
                      />
                      <button
                        type="button"
                        disabled={busyKey === `aprv-${aprv.id}`}
                        onClick={() => handleDecideApproval(aprv.id, 'approve')}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                      >
                        تایید و ادامه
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
          <form onSubmit={handleAddCalendar} className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] grid grid-cols-1 md:grid-cols-12 gap-3">
            <input
              type="text"
              value={calTitle}
              onChange={(e) => setCalTitle(e.target.value)}
              placeholder="عنوان برنامه یا پست..."
              className="md:col-span-4 rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
            />
            <select
              value={calChannel}
              onChange={(e) => setCalChannel(e.target.value as AiCalendarChannel)}
              className="md:col-span-2 rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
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
              className="md:col-span-2 rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
            />
            <input
              type="text"
              value={calSummary}
              onChange={(e) => setCalSummary(e.target.value)}
              placeholder="توضیح کوتاه..."
              className="md:col-span-2 rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
            />
            <button
              type="submit"
              disabled={busyKey === 'add-cal'}
              className="md:col-span-2 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] text-white text-xs font-bold py-2 cursor-pointer"
            >
              ثبت در تقویم
            </button>
          </form>

          {data.calendar.length === 0 ? (
            <div className="p-10 rounded-2xl bg-[#211B29] border border-[#382D42] text-center text-xs text-[#AAA0B4]">
              تقویم انتشار هنوز خالی است.
            </div>
          ) : (
            <div className="space-y-2">
              {data.calendar.map((item) => (
                <div key={item.id} className="p-3.5 rounded-xl bg-[#211B29] border border-[#382D42] flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-[#F7F3FA]">{item.title}</p>
                    <p className="text-[11px] text-[#AAA0B4] mt-0.5">
                      {CHANNEL_LABELS[item.channel]} · {item.scheduledDate} {item.summary ? `· ${item.summary}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={item.status}
                      onChange={(e) => handleUpdateCalendarStatus(item.id, e.target.value as AiCalendarStatus)}
                      className="rounded-lg bg-[#15121B] border border-[#382D42] px-2.5 py-1 text-[11px] text-[#F7F3FA]"
                    >
                      <option value="planned">برنامه‌ریزی‌شده</option>
                      <option value="draft">پیش‌نویس</option>
                      <option value="awaiting_approval">منتظر تایید</option>
                      <option value="published">منتشرشده</option>
                      <option value="cancelled">لغوشده</option>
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
              <div key={id} className="p-5 rounded-2xl bg-[#211B29] border border-[#382D42] flex flex-col justify-between gap-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-[#F7F3FA]">{spec.name}</h3>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        integration?.configured
                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                          : 'bg-[#15121B] border-[#382D42] text-[#AAA0B4]'
                      }`}
                    >
                      {integration?.configured ? 'متصل' : 'خروجی دستی'}
                    </span>
                  </div>
                  <p className="text-xs text-[#AAA0B4] leading-6">{spec.description}</p>
                  <p className="text-[11px] text-[#F0A7C8]">{integration?.fallbackMode}</p>
                </div>
                <div className="space-y-2">
                  {spec.samplePrompts.map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => sendCommand(p)}
                      className="w-full p-2.5 rounded-xl bg-[#15121B] hover:bg-[#292131] border border-[#382D42] text-[11px] text-[#F7F3FA] text-right cursor-pointer"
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
          <div className="p-5 rounded-2xl bg-[#211B29] border border-[#382D42] flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-extrabold text-[#F7F3FA]">مرکز سئوی فنی و محتوایی نوا</h3>
              <p className="text-xs text-[#AAA0B4] mt-1">
                بررسی زنده بر اساس ساختار واقعی صفحه اصلی، نقشه سایت، داده‌های ساختاریافته و وضعیت اتصال سرچ کنسول.
              </p>
            </div>
            <div className="text-center px-5 py-2.5 rounded-2xl bg-[#15121B] border border-[#382D42]">
              <p className="text-[10px] text-[#AAA0B4]">امتیاز فنی فعلی</p>
              <p className="text-2xl font-extrabold text-[#F0A7C8] tabular-nums">{data.seoAudit.score}%</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data.seoAudit.checks.map((chk) => (
              <div key={chk.id} className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#F7F3FA]">{chk.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      chk.status === 'ok'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : chk.status === 'warning'
                          ? 'bg-amber-500/15 text-amber-200'
                          : 'bg-[#15121B] text-[#AAA0B4]'
                    }`}
                  >
                    {chk.status === 'ok' ? 'مناسب' : chk.status === 'warning' ? 'نیازمند بهبود' : 'متصل‌نشده'}
                  </span>
                </div>
                <p className="text-[#AAA0B4] leading-6">{chk.detail}</p>
                {chk.recommendation && <p className="text-[11px] text-[#F0A7C8]">{chk.recommendation}</p>}
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-[#F7F3FA]">کلمات کلیدی پیشنهادی برای رشد ارگانیک</h4>
              <button
                type="button"
                onClick={() => sendCommand('وضعیت سئوی سایت را بررسی کن و برنامه بهبود متاتگ و ساختار صفحات را بنویس')}
                className="px-3 py-1.5 rounded-xl bg-[#9B6BE0] text-white text-[11px] font-bold cursor-pointer"
              >
                تولید گزارش تخصصی سئو
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {data.seoAudit.keywordOpportunities.map((kw) => (
                <span key={kw} className="px-3 py-1 rounded-full bg-[#15121B] border border-[#382D42] text-xs text-[#F7F3FA]">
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

          <form onSubmit={handleAddPoem} className="p-5 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-3">
            <h3 className="text-sm font-extrabold text-[#F7F3FA]">پیشنهاد شعر جدید با پایش حق نشر و نگارش</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input value={poemTitle} onChange={(e) => setPoemTitle(e.target.value)} placeholder="عنوان شعر..." className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]" />
              <input value={poemPoet} onChange={(e) => setPoemPoet(e.target.value)} placeholder="نام شاعر..." className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]" />
              <input value={poemEra} onChange={(e) => setPoemEra(e.target.value)} placeholder="دوره ادبی..." className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]" />
              <input value={poemStyle} onChange={(e) => setPoemStyle(e.target.value)} placeholder="سبک یا قالب..." className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]" />
              <input value={poemTopic} onChange={(e) => setPoemTopic(e.target.value)} placeholder="موضوع..." className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]" />
              <input value={poemSource} onChange={(e) => setPoemSource(e.target.value)} placeholder="منبع (دیوان، چاپ، مجوز)..." className="sm:col-span-2 rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]" />
              <select value={poemLicense} onChange={(e) => setPoemLicense(e.target.value as PoemLicenseStatus)} className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]">
                {(Object.keys(POEM_LICENSE_LABELS) as PoemLicenseStatus[]).map((k) => (
                  <option key={k} value={k}>
                    {POEM_LICENSE_LABELS[k]}
                  </option>
                ))}
              </select>
            </div>
            <textarea rows={4} value={poemText} onChange={(e) => setPoemText(e.target.value)} placeholder="متن کامل شعر..." className="w-full rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]" />
            <button type="submit" disabled={busyKey === 'add-poem'} className="px-4 py-2 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] text-white text-xs font-bold cursor-pointer">
              بررسی و ثبت در صف تایید
            </button>
          </form>

          <div className="space-y-2.5">
            {data.poems.map((p) => (
              <div key={p.id} className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#F7F3FA]">{p.title} — {p.poet}</p>
                    <p className="text-[11px] text-[#AAA0B4] mt-0.5">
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
                      <span className="px-2.5 py-1 rounded-full bg-[#15121B] text-[#F0A7C8]">
                        {p.status === 'approved' ? 'تاییدشده' : 'ردشده'}
                      </span>
                    )}
                  </div>
                </div>
                {p.duplicateWarning && <p className="text-[11px] text-amber-300">هشدار تشابه: {p.duplicateWarning}</p>}
                {p.spellingNotes.length > 0 && (
                  <p className="text-[11px] text-sky-300">نکات نگارشی: {p.spellingNotes.join(' ')}</p>
                )}
                <p className="text-[#F7F3FA]/85 bg-[#15121B] p-3 rounded-xl whitespace-pre-line leading-7">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 11. ANALYTICS */}
      {view === 'analytics' && data && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-2">
            <h4 className="text-xs font-bold text-[#F0A7C8]">شاخص‌های واقعی پلتفرم</h4>
            <p className="text-xs text-[#AAA0B4]">کاربران ثبت‌نام‌شده: <strong className="text-[#F7F3FA] tabular-nums">{data.analytics.totalUsers}</strong></p>
            <p className="text-xs text-[#AAA0B4]">اجراهای تاییدشده رادیو: <strong className="text-[#F7F3FA] tabular-nums">{data.analytics.totalRadioTracks}</strong></p>
            <p className="text-xs text-[#AAA0B4]">پست‌های منتشرشده جامعه: <strong className="text-[#F7F3FA] tabular-nums">{data.analytics.totalCommunityPosts}</strong></p>
            <p className="text-xs text-[#AAA0B4]">پخش‌های رادیو جدید: <strong className="text-[#F7F3FA] tabular-nums">{data.analytics.totalRadio2Plays}</strong></p>
          </div>
          <div className="md:col-span-2 p-5 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-3">
            <h4 className="text-xs font-bold text-[#F0A7C8]">توزیع وظایف بر اساس زیرایجنت</h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {AI_AGENTS.map((a) => (
                <div key={a.id} className="p-3 rounded-xl bg-[#15121B] border border-[#382D42]">
                  <p className="text-[11px] text-[#AAA0B4] truncate">{a.name}</p>
                  <p className="text-lg font-extrabold text-[#F7F3FA] tabular-nums mt-0.5">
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
            <div className="p-10 rounded-2xl bg-[#211B29] border border-[#382D42] text-center text-xs text-[#AAA0B4]">
              هنوز فعالیتی ثبت نشده است.
            </div>
          ) : (
            data.logs.map((log) => (
              <div key={log.id} className="p-3.5 rounded-xl bg-[#211B29] border border-[#382D42] flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="space-y-0.5">
                  <p className="font-bold text-[#F7F3FA]">{log.action}</p>
                  <p className="text-[11px] text-[#AAA0B4]">{log.details}</p>
                </div>
                <div className="text-[10px] text-[#AAA0B4] text-left">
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

      {/* 13. INTEGRATIONS */}
      {view === 'integrations' && data && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {data.integrations.map((intg) => (
            <div key={intg.id} className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-extrabold text-[#F7F3FA]">{intg.name}</p>
                  <p className="text-[11px] text-[#AAA0B4]">{intg.category}</p>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                    intg.configured
                      ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                      : 'bg-[#15121B] border-[#382D42] text-[#AAA0B4]'
                  }`}
                >
                  {intg.statusLabel}
                </span>
              </div>
              <p className="text-[11px] text-[#AAA0B4]">حالت جایگزین ایمن: {intg.fallbackMode}</p>
              {intg.requiredEnvVars.length > 0 && (
                <p className="text-[10px] font-mono text-[#F0A7C8]/80 bg-[#15121B] px-2.5 py-1.5 rounded-lg" dir="ltr">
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
