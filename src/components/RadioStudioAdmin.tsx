import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Calendar,
  CheckCircle2,
  Download,
  FileAudio,
  Inbox,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Youtube,
} from 'lucide-react';
import {
  formatRadioDuration,
  formatScheduleTime,
  MAX_RADIO_EPISODE_AUDIO_BYTES,
  MediaLicenseRecord,
  OFFICIAL_INSTAGRAM_HANDLE,
  OFFICIAL_INSTAGRAM_URL,
  PERSIAN_WEEKDAYS,
  RADIO_JOB_STAGES,
  RADIO_LICENSE_LABELS,
  RADIO_STAGE_LABELS,
  Radio2Analytics,
  RadioAiAgentRole,
  RadioContentJob,
  RadioEpisode,
  RadioJobStage,
  RadioLicenseScope,
  RadioScheduleSlot,
  RadioShow,
  RadioSuggestion,
  RadioWeeklyGrid,
  YoutubePrivacyStatus,
  YoutubePublicationRecord,
} from '../../shared/radio2';

type StudioTab = 'overview' | 'pipeline' | 'schedule' | 'licenses' | 'youtube' | 'suggestions';

interface DashboardData {
  grid?: RadioWeeklyGrid;
  shows: RadioShow[];
  jobs: RadioContentJob[];
  episodes: RadioEpisode[];
  schedule: RadioScheduleSlot[];
  licenses: MediaLicenseRecord[];
  youtubePublications: YoutubePublicationRecord[];
  suggestions: RadioSuggestion[];
  analytics: Radio2Analytics;
  storageMode: 'r2' | 'd1-chunks' | 'local';
  geminiConfigured: boolean;
  youtubeConfigured: boolean;
}

const AGENT_ROLE_BUTTONS: Array<{ role: RadioAiAgentRole; label: string }> = [
  { role: 'editor', label: 'سردبیر هوشمند' },
  { role: 'researcher', label: 'پژوهشگر منابع' },
  { role: 'scriptwriter', label: 'نویسنده متن' },
  { role: 'music_expert', label: 'کارشناس موسیقی' },
  { role: 'publisher', label: 'ناشر یوتوب و سئو' },
];

export default function RadioStudioAdmin({ adminToken }: { adminToken: string }) {
  const [tab, setTab] = useState<StudioTab>('overview');
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Pipeline state
  const [stageFilter, setStageFilter] = useState<'all' | RadioJobStage>('all');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [newJobTitle, setNewJobTitle] = useState('');
  const [newJobTopic, setNewJobTopic] = useState('');
  const [newJobShowId, setNewJobShowId] = useState('');
  const [newJobDualHost, setNewJobDualHost] = useState(false);
  const [newJobPresenter, setNewJobPresenter] = useState('');
  const [newJobScript, setNewJobScript] = useState('');
  const [editScript, setEditScript] = useState('');
  const [editPresenter, setEditPresenter] = useState('');

  // Schedule form
  const [schedShowId, setSchedShowId] = useState('');
  const [schedEpisodeId, setSchedEpisodeId] = useState('');
  const [schedDay, setSchedDay] = useState(6);
  const [schedTime, setSchedTime] = useState('08:00');
  const [schedDuration, setSchedDuration] = useState(30);
  const [schedIsLive, setSchedIsLive] = useState(false);

  // License form
  const [licTitle, setLicTitle] = useState('');
  const [licSourceName, setLicSourceName] = useState('');
  const [licSourceUrl, setLicSourceUrl] = useState('');
  const [licScope, setLicScope] = useState<RadioLicenseScope>('ai_generated');
  const [licSiteAllowed, setLicSiteAllowed] = useState(true);
  const [licYoutubeAllowed, setLicYoutubeAllowed] = useState(true);
  const [licAiGenerated, setLicAiGenerated] = useState(true);
  const [licAttribution, setLicAttribution] = useState('');

  // YouTube prep form
  const [ytTargetType, setYtTargetType] = useState<'episode' | 'job'>('episode');
  const [ytTargetId, setYtTargetId] = useState('');
  const [ytPrivacy, setYtPrivacy] = useState<YoutubePrivacyStatus>('private');
  const [ytSchedule, setYtSchedule] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/radio2/dashboard', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'بارگذاری استودیو رادیو ممکن نشد.');
      setData(json as DashboardData);
      if (json.shows?.length) {
        setNewJobShowId((prev) => prev || json.shows[0].id);
        setSchedShowId((prev) => prev || json.shows[0].id);
      }
      if (json.jobs?.length) {
        setSelectedJobId((prev) => prev || json.jobs[0].id);
      }
      if (json.episodes?.length) {
        setYtTargetId((prev) => prev || json.episodes[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در دریافت اطلاعات.');
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const selectedJob = data?.jobs.find((j) => j.id === selectedJobId) || null;

  useEffect(() => {
    setEditScript(selectedJob?.scriptText || '');
    setEditPresenter(selectedJob?.presenterName || '');
    // Only resync when switching پرونده, not on every dashboard reload.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedJobId]);
  const filteredJobs = (data?.jobs || []).filter((j) => stageFilter === 'all' || j.stage === stageFilter);

  const authHeaders = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${adminToken}`,
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJobTitle.trim() || !newJobTopic.trim() || !newJobShowId) return;
    setBusyId('create-job');
    setNotice(null);
    try {
      const res = await fetch('/api/admin/radio2/jobs', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          title: newJobTitle.trim(),
          topic: newJobTopic.trim(),
          showId: newJobShowId,
          presenterDualHost: newJobDualHost,
          presenterName: newJobPresenter.trim(),
          scriptText: newJobScript,
          scriptManual: newJobScript.trim().length > 0,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ساخت پرونده ناموفق بود.');
      setNewJobTitle('');
      setNewJobTopic('');
      setNewJobDualHost(false);
      setNewJobPresenter('');
      setNewJobScript('');
      await loadDashboard();
      setSelectedJobId(json.job.id);
      setNotice('پرونده تولید جدید در مرحله پیش‌نویس ثبت شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ایجاد پرونده.');
    } finally {
      setBusyId(null);
    }
  };

  const handleRunAgent = async (jobId: string, role: RadioAiAgentRole) => {
    if (
      role === 'scriptwriter' &&
      selectedJob?.scriptManual &&
      selectedJob.scriptText.trim() &&
      !window.confirm('متن گویندگی دستی/تأییدشده ثبت شده است. نویسنده هوشمند آن را بازنویسی کند؟')
    ) {
      return;
    }
    setBusyId(`agent-${role}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/radio2/jobs/${encodeURIComponent(jobId)}/run-stage`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ role, confirmOverwrite: role === 'scriptwriter' ? true : undefined }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'اجرای مرحله هوشمند با خطا مواجه شد.');
      await loadDashboard();
      setNotice('خروجی ایجنت با موفقیت در پرونده ذخیره شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در اجرای ایجنت.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateJob = async (jobId: string, patch: Record<string, unknown>, message?: string) => {
    setBusyId(`patch-${jobId}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/radio2/jobs/${encodeURIComponent(jobId)}`, {
        method: 'PATCH',
        headers: authHeaders,
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'به‌روزرسانی پرونده ناموفق بود.');
      await loadDashboard();
      if (message) setNotice(message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ذخیره تغییرات.');
    } finally {
      setBusyId(null);
    }
  };

  const handleUploadAudio = async (job: RadioContentJob, file: File | null) => {
    if (!file) return;
    if (file.size > MAX_RADIO_EPISODE_AUDIO_BYTES) {
      setError('حجم فایل صوتی باید کمتر از ۱۲ مگابایت باشد.');
      return;
    }
    setBusyId(`upload-${job.id}`);
    setError(null);
    setNotice(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('خواندن فایل صوتی ناموفق بود.'));
        reader.readAsDataURL(file);
      });
      const durationSeconds = await new Promise<number>((resolve) => {
        const url = URL.createObjectURL(file);
        const audio = new Audio();
        audio.preload = 'metadata';
        audio.onloadedmetadata = () => {
          URL.revokeObjectURL(url);
          resolve(Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0);
        };
        audio.onerror = () => {
          URL.revokeObjectURL(url);
          resolve(0);
        };
        audio.src = url;
      });
      const res = await fetch(`/api/admin/radio2/jobs/${encodeURIComponent(job.id)}/upload-audio`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          audioBase64: base64,
          base64Audio: base64,
          mimeType: file.type || 'audio/mpeg',
          durationSeconds,
          licenseId: job.licenseId,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'بارگذاری صوت ناموفق بود.');
      await loadDashboard();
      setNotice('فایل صوتی بارگذاری شد و پرونده به مرحله بازبینی رفت.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در آپلود صوت.');
    } finally {
      setBusyId(null);
    }
  };


  const handleGenerateTts = async (job: RadioContentJob) => {
    setBusyId(`tts-${job.id}`);
    setError(null);
    setNotice(null);
    try {
      // Long-form production is segmented + resumable on the server:
      // keep calling until complete (each call voices a few segments).
      // Regenerating a completed episode restarts; an interrupted one resumes.
      let restart = Boolean(job.audioUrl && (!job.ttsProgress || job.ttsProgress.complete));
      let json: { complete?: boolean; durationSeconds?: number; segmentsDone?: number; segmentsTotal?: number; error?: string } = {};
      for (let attempt = 0; attempt < 60; attempt += 1) {
        const res = await fetch(`/api/admin/radio2/jobs/${encodeURIComponent(job.id)}/generate-tts`, {
          method: 'POST',
          headers: authHeaders,
          body: JSON.stringify({ restart }),
        });
        restart = false;
        json = await res.json();
        if (!res.ok) {
          throw new Error(
            `${json.error || 'تولید صدا با TTS ناموفق بود.'} پیشرفت تا اینجا ذخیره شده و با تلاش دوباره از همان قطعه ادامه می‌یابد.`
          );
        }
        if (json.complete) break;
        setNotice(
          `تولید صدا در جریان است: قطعه ${json.segmentsDone} از ${json.segmentsTotal} (${formatRadioDuration(json.durationSeconds || 0)} تا اینجا)...`
        );
      }
      if (!json.complete) throw new Error('تولید صدا هنوز کامل نشده؛ دوباره روی تولید صدا بزنید تا از همان قطعه ادامه یابد.');
      await loadDashboard();
      setNotice(
        `صدای گویندگی با TTS جمینای کامل تولید و به پرونده متصل شد (${formatRadioDuration(json.durationSeconds || 0)}). پرونده به مرحله بازبینی رفت.`
      );
    } catch (err) {
      await loadDashboard().catch(() => {});
      setError(err instanceof Error ? err.message : 'خطا در تولید صدا با TTS.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePublishEpisode = async (job: RadioContentJob) => {
    setBusyId(`pub-${job.id}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/radio2/jobs/${encodeURIComponent(job.id)}/publish-episode`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'انتشار قسمت ناموفق بود.');
      await loadDashboard();
      setNotice('قسمت با موفقیت روی رادیو و آرشیو پادکست نوا منتشر شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در انتشار.');
    } finally {
      setBusyId(null);
    }
  };

  const handleEpisodeAction = async (job: RadioContentJob, action: 'unpublish' | 'delete') => {
    if (!job.publishedEpisodeId) return;
    const question =
      action === 'delete'
        ? 'این قسمت منتشرشده برای همیشه حذف شود؟'
        : 'این قسمت از انتشار خارج شود؟ (فایل و پرونده باقی می‌مانند)';
    if (!window.confirm(question)) return;
    setBusyId(`ep-${action}-${job.id}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/radio2/episodes/${encodeURIComponent(job.publishedEpisodeId)}`, {
        method: action === 'delete' ? 'DELETE' : 'PATCH',
        headers: authHeaders,
        body: action === 'delete' ? undefined : JSON.stringify({ status: 'draft' }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'انجام عملیات روی قسمت ناموفق بود.');
      await loadDashboard();
      setNotice(action === 'delete' ? 'قسمت حذف شد.' : 'قسمت از انتشار خارج شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در عملیات قسمت.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedShowId) return;
    const [hh, mm] = schedTime.split(':').map((n) => Number(n) || 0);
    const startMinute = Math.max(0, Math.min(1439, hh * 60 + mm));
    setBusyId('add-sched');
    try {
      const res = await fetch('/api/admin/radio2/schedule', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          showId: schedShowId,
          episodeId: schedEpisodeId || null,
          dayOfWeek: schedDay,
          startMinute,
          durationMinutes: schedDuration,
          isLive: schedIsLive,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ثبت نوبت پخش ناموفق بود.');
      await loadDashboard();
      setNotice('نوبت پخش جدید به جدول هفتگی اضافه شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت نوبت.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteSchedule = async (id: string) => {
    setBusyId(`del-sched-${id}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/radio2/schedule/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'حذف نوبت پخش ناموفق بود.');
      await loadDashboard();
      setNotice('نوبت پخش حذف شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در حذف نوبت پخش.');
    } finally {
      setBusyId(null);
    }
  };


  const handleDraftNextWeek = async () => {
    setBusyId('grid-draft');
    setError(null);
    setNotice(null);
    try {
      const res = await fetch('/api/admin/radio2/grid/draft-next-week', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ساخت پیش‌نویس‌های هفته بعد ناموفق بود.');
      setNotice(
        `${json.message || 'پیش‌نویس‌ها ثبت شدند.'}${
          Array.isArray(json.scriptFailed) && json.scriptFailed.length > 0
            ? ` سناریوی ${json.scriptFailed.length} قسمت ساخته نشد و موضوعشان برای ادامه دستی ثبت شد.`
            : ''
        }`
      );
      await loadDashboard();
      setTab('pipeline');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ساخت پیش‌نویس‌های هفته بعد.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licTitle.trim()) return;
    setBusyId('add-lic');
    try {
      const res = await fetch('/api/admin/radio2/licenses', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          title: licTitle.trim(),
          sourceName: licSourceName.trim(),
          sourceUrl: licSourceUrl.trim(),
          scope: licScope,
          siteAllowed: licSiteAllowed,
          youtubeAllowed: licYoutubeAllowed,
          aiGenerated: licAiGenerated,
          attributionText: licAttribution.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ثبت مجوز ناموفق بود.');
      setLicTitle('');
      setLicSourceName('');
      setLicSourceUrl('');
      setLicAttribution('');
      await loadDashboard();
      setNotice('سند مجوز جدید ثبت شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در ثبت مجوز.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePrepareYoutube = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ytTargetId) return;
    setBusyId('prep-yt');
    setError(null);
    try {
      const res = await fetch('/api/admin/radio2/youtube/prepare', {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          episodeId: ytTargetType === 'episode' ? ytTargetId : null,
          jobId: ytTargetType === 'job' ? ytTargetId : null,
          privacyStatus: ytPrivacy,
          scheduledFor: ytSchedule || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'آماده‌سازی بسته یوتیوب ناموفق بود.');
      await loadDashboard();
      setNotice('بسته انتشار یوتیوب همراه زیرنویس فارسی ساخته شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در آماده‌سازی.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAttemptYoutubePublish = async (pubId: string) => {
    setBusyId(`yt-pub-${pubId}`);
    setError(null);
    try {
      const res = await fetch(`/api/admin/radio2/youtube/publish/${encodeURIComponent(pubId)}`, {
        method: 'POST',
        headers: authHeaders,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'انتشار مستقیم در دسترس نیست.');
      await loadDashboard();
      setNotice(json.notice || 'انتشار مستقیم از این پنل انجام نشد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در انتشار یوتیوب.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConvertSuggestion = async (sugId: string) => {
    setBusyId(`sug-${sugId}`);
    try {
      const res = await fetch(`/api/admin/radio2/suggestions/${encodeURIComponent(sugId)}/convert`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'تبدیل پیشنهاد ناموفق بود.');
      await loadDashboard();
      setTab('pipeline');
      setSelectedJobId(json.job.id);
      setNotice('پیشنهاد شنونده به پیش‌نویس تولید تبدیل شد.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در تبدیل پیشنهاد.');
    } finally {
      setBusyId(null);
    }
  };

  const downloadText = (fileName: string, content: string) => {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (loading && !data) {
    return (
      <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#B9B9C0]">
        <Loader2 className="w-4 h-4 animate-spin text-[#F5B544]" />
        <span>در حال بارگذاری استودیو رادیو هوشمند...</span>
      </div>
    );
  }

  const tabs: Array<{ id: StudioTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'آمار و وضعیت', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'pipeline', label: 'خط تولید هوشمند', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'schedule', label: 'جدول پخش', icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: 'licenses', label: 'مجوزهای رسانه', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { id: 'youtube', label: 'انتشار یوتوب', icon: <Youtube className="w-3.5 h-3.5" /> },
    { id: 'suggestions', label: 'پیشنهادهای شنوندگان', icon: <Inbox className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-5 text-right">
      {/* Header & Tabs */}
      <div className="bg-[#16161A] border border-[#2A2A30] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#F5F5F2]">مرکز محتوا و استودیو رادیو هوشمند نوا</h2>
            <p className="text-xs text-[#B9B9C0] mt-1">
              خط تولید قسمت‌ها، مجوزهای رسانه، جدول پخش، پیشنهادهای شنوندگان و بسته انتشار یوتیوب.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={OFFICIAL_INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#F5B544]/15 hover:bg-[#F5B544]/25 border border-[#F5B544]/35 text-xs font-bold text-[#FFD08A] transition"
              dir="ltr"
            >
              <span>@{OFFICIAL_INSTAGRAM_HANDLE}</span>
            </a>
            <button
              type="button"
              onClick={loadDashboard}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1F1F24] hover:bg-[#2A2A30] border border-[#2A2A30] text-xs font-semibold text-[#F5F5F2] transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>بروزرسانی</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                tab === t.id
                  ? 'bg-[#F5B544]/20 border-[#F5B544] text-[#F5F5F2]'
                  : 'bg-[#0A0A0C] border-[#2A2A30] text-[#B9B9C0] hover:text-[#F5F5F2]'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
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

      {/* TAB: OVERVIEW */}
      {tab === 'overview' && data && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'قسمت‌های منتشرشده', value: data.analytics.totalEpisodes },
              { label: 'کل پخش‌ها', value: data.analytics.totalPlays },
              { label: 'شنوندگان یکتا', value: data.analytics.uniqueListeners },
              { label: 'درصد تکمیل میانگین', value: `${data.analytics.avgCompletionPct}%` },
              { label: 'پسندها', value: data.analytics.totalLikes },
              { label: 'ذخیره‌شده‌ها', value: data.analytics.totalBookmarks },
              { label: 'آماده یوتوب', value: data.analytics.youtubeReadyCount },
              { label: 'پیشنهادهای جدید', value: data.suggestions.filter((s) => s.status === 'new').length },
            ].map((stat) => (
              <div key={stat.label} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30]">
                <p className="text-[11px] text-[#B9B9C0]">{stat.label}</p>
                <p className="text-xl font-extrabold text-[#F5F5F2] mt-1 tabular-nums">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] flex flex-wrap items-center gap-2.5 text-xs">
            <span className="px-3 py-1.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-[#F5F5F2]">
              فضای صوت:{' '}
              {data.storageMode === 'r2'
                ? 'فضای ابری متصل'
                : data.storageMode === 'd1-chunks'
                  ? 'پایگاه داده داخلی'
                  : 'ذخیره‌سازی محلی'}
            </span>
            <span
              className={`px-3 py-1.5 rounded-xl border ${
                data.geminiConfigured
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-200'
              }`}
            >
              هوش مصنوعی: {data.geminiConfigured ? 'کلید روی سرور ثبت شده' : 'تنظیم‌نشده'}
            </span>
            <span
              className={`px-3 py-1.5 rounded-xl border ${
                data.youtubeConfigured
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-[#0A0A0C] border-[#2A2A30] text-[#B9B9C0]'
              }`}
            >
              انتشار مستقیم یوتوب از این پنل: فعال نیست ({data.youtubeConfigured ? 'کلید ثبت شده' : 'کلید ثبت نشده'}؛ خروجی قابل دانلود)
            </span>
          </div>
        </div>
      )}

      {/* TAB: PIPELINE */}
      {tab === 'pipeline' && data && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateJob}
            className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] grid grid-cols-1 md:grid-cols-12 gap-3"
          >
            <select
              value={newJobShowId}
              onChange={(e) => setNewJobShowId(e.target.value)}
              className="md:col-span-3 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            >
              {data.shows.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={newJobTitle}
              onChange={(e) => setNewJobTitle(e.target.value)}
              placeholder="عنوان قسمت جدید..."
              className="md:col-span-4 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2] placeholder:text-[#B9B9C0]/60"
            />
            <input
              type="text"
              value={newJobTopic}
              onChange={(e) => setNewJobTopic(e.target.value)}
              placeholder="موضوع و هدف برنامه..."
              className="md:col-span-3 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2] placeholder:text-[#B9B9C0]/60"
            />
            <button
              type="submit"
              disabled={busyId === 'create-job'}
              className="md:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold px-3 py-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>ساخت پیش‌نویس</span>
            </button>
            <label className="md:col-span-12 inline-flex items-center gap-2 text-[11px] text-[#B9B9C0] cursor-pointer">
              <input
                type="checkbox"
                checked={newJobDualHost}
                onChange={(e) => setNewJobDualHost(e.target.checked)}
                className="rounded border-[#2A2A30]"
              />
              <span>حالت گفت‌وگوی دو مجری (مناسب گپ موسیقایی)</span>
            </label>
            <input
              type="text"
              value={newJobPresenter}
              onChange={(e) => setNewJobPresenter(e.target.value)}
              placeholder="نام گوینده (اختیاری؛ خالی یعنی گوینده برنامه)"
              className="md:col-span-4 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2] placeholder:text-[#B9B9C0]/60"
            />
            <textarea
              value={newJobScript}
              onChange={(e) => setNewJobScript(e.target.value)}
              placeholder="متن گویندگی آماده را اینجا بچسبانید؛ همان متن عیناً برای تولید صدا استفاده می‌شود و نویسنده هوشمند بدون تأیید شما بازنویسی‌اش نمی‌کند. (اختیاری)"
              rows={5}
              className="md:col-span-8 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs leading-6 text-[#F5F5F2] placeholder:text-[#B9B9C0]/60"
            />
          </form>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setStageFilter('all')}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border cursor-pointer ${
                stageFilter === 'all'
                  ? 'bg-[#F5B544]/20 border-[#F5B544] text-[#F5F5F2]'
                  : 'bg-[#0A0A0C] border-[#2A2A30] text-[#B9B9C0]'
              }`}
            >
              همه ({data.jobs.length})
            </button>
            {RADIO_JOB_STAGES.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStageFilter(st.id)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border cursor-pointer ${
                  stageFilter === st.id
                    ? 'bg-[#F5B544]/20 border-[#F5B544] text-[#F5F5F2]'
                    : 'bg-[#0A0A0C] border-[#2A2A30] text-[#B9B9C0]'
                }`}
              >
                {st.label} ({data.analytics.jobsByStage[st.id] || 0})
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 space-y-2 max-h-[540px] overflow-y-auto">
              {filteredJobs.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#16161A] border border-[#2A2A30] text-center text-xs text-[#B9B9C0]">
                  هنوز پرونده‌ای در این مرحله ثبت نشده است.
                </div>
              ) : (
                filteredJobs.map((job) => (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => setSelectedJobId(job.id)}
                    className={`w-full p-3.5 rounded-xl border text-right transition cursor-pointer ${
                      selectedJobId === job.id
                        ? 'bg-[#1F1F24] border-[#F5B544]'
                        : 'bg-[#16161A] border-[#2A2A30] hover:border-[#F5B544]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#FFD08A] truncate">{job.showTitle}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#0A0A0C] border border-[#2A2A30] text-[#B9B9C0] shrink-0">
                        {RADIO_STAGE_LABELS[job.stage]}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#F5F5F2] mt-1.5 line-clamp-1">{job.title}</p>
                    {job.hasUncertainFacts && (
                      <p className="text-[10px] text-amber-300 mt-1 flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>نیازمند بررسی دقیق منابع</span>
                      </p>
                    )}
                  </button>
                ))
              )}
            </div>

            <div className="lg:col-span-8">
              {!selectedJob ? (
                <div className="p-10 rounded-2xl bg-[#16161A] border border-[#2A2A30] text-center text-xs text-[#B9B9C0]">
                  یک پرونده تولید را انتخاب کنید تا مراحل هوشمند آن نمایش داده شود.
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#2A2A30] pb-3">
                    <div>
                      <p className="text-[11px] text-[#FFD08A] font-semibold">{selectedJob.showTitle}</p>
                      <h3 className="text-sm font-extrabold text-[#F5F5F2] mt-0.5">{selectedJob.title}</h3>
                      <p className="text-xs text-[#B9B9C0] mt-1">{selectedJob.topic}</p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#F5B544]/20 border border-[#F5B544]/40 text-xs font-bold text-[#F5F5F2]">
                      {RADIO_STAGE_LABELS[selectedJob.stage]}
                    </span>
                  </div>

                  {/* AI Role Actions */}
                  <div className="flex flex-wrap gap-2">
                    {AGENT_ROLE_BUTTONS.map((btn) => (
                      <button
                        key={btn.role}
                        type="button"
                        disabled={busyId !== null}
                        onClick={() => handleRunAgent(selectedJob.id, btn.role)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#1F1F24] hover:bg-[#2A2A30] border border-[#2A2A30] text-xs font-semibold text-[#F5F5F2] disabled:opacity-50 transition cursor-pointer"
                      >
                        {busyId === `agent-${btn.role}` ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#F5B544]" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-[#FFD08A]" />
                        )}
                        <span>{btn.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Stage Outputs */}
                  <div className="space-y-3 text-xs">
                    {selectedJob.editorNotes && (
                      <div className="p-3 rounded-xl bg-[#0A0A0C] border border-[#2A2A30]">
                        <p className="font-bold text-[#FFD08A] mb-1">طرح سردبیری</p>
                        <p className="text-[#F5F5F2]/90 leading-6 whitespace-pre-line">{selectedJob.editorNotes}</p>
                      </div>
                    )}
                    {selectedJob.researchSummary && (
                      <div className="p-3 rounded-xl bg-[#0A0A0C] border border-[#2A2A30]">
                        <p className="font-bold text-[#FFD08A] mb-1">خلاصه پژوهش</p>
                        <p className="text-[#F5F5F2]/90 leading-6 whitespace-pre-line">{selectedJob.researchSummary}</p>
                      </div>
                    )}
                    {selectedJob.musicExpertNotes && (
                      <div className="p-3 rounded-xl bg-[#0A0A0C] border border-[#2A2A30]">
                        <p className="font-bold text-[#FFD08A] mb-1">بررسی کارشناس موسیقی</p>
                        <p className="text-[#F5F5F2]/90 leading-6 whitespace-pre-line">{selectedJob.musicExpertNotes}</p>
                      </div>
                    )}
                    <div className="p-3 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold text-[#FFD08A]">
                          متن گویندگی
                          {selectedJob.scriptManual && selectedJob.scriptText.trim() ? (
                            <span className="text-[10px] text-emerald-300 font-semibold"> (دستی/تأییدشده؛ نویسنده هوشمند بدون تأیید بازنویسی نمی‌کند)</span>
                          ) : null}
                        </p>
                        <span className="text-[10px] text-[#B9B9C0]">{editScript.length} نویسه</span>
                      </div>
                      <textarea
                        value={editScript}
                        onChange={(e) => setEditScript(e.target.value)}
                        placeholder="متن آماده گویندگی را اینجا بچسبانید؛ همان متن عیناً برای تولید صدا (TTS) استفاده می‌شود."
                        rows={8}
                        className="w-full rounded-xl bg-[#16161A] border border-[#2A2A30] px-3 py-2 text-xs leading-7 text-[#F5F5F2] placeholder:text-[#B9B9C0]/60"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={editPresenter}
                          onChange={(e) => setEditPresenter(e.target.value)}
                          placeholder="نام گوینده (خالی یعنی گوینده برنامه)"
                          className="flex-1 min-w-40 rounded-lg bg-[#16161A] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2] placeholder:text-[#B9B9C0]/60"
                        />
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() =>
                            handleUpdateJob(
                              selectedJob.id,
                              { scriptText: editScript, scriptManual: editScript.trim().length > 0, presenterName: editPresenter.trim() },
                              'متن گویندگی و گوینده عیناً ذخیره شد؛ تولید صدا از همین متن انجام می‌شود.'
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F5B544] hover:bg-[#D99A2B] disabled:opacity-50 text-xs font-bold text-[#0A0A0C] cursor-pointer"
                        >
                          <span>ذخیره متن و گوینده</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Audio Upload & License */}
                  <div className="p-3.5 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-[#B9B9C0]">
                      <FileAudio className="w-4 h-4 text-[#F5B544]" />
                      <span>
                        {selectedJob.audioUrl
                          ? `فایل صوتی متصل (${formatRadioDuration(selectedJob.durationSeconds)})`
                          : 'فایل صوتی ضبط‌شده یا تولیدشده را بارگذاری کنید (حداکثر ۱۲ مگابایت)'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={selectedJob.licenseId || ''}
                        onChange={(e) =>
                          handleUpdateJob(
                            selectedJob.id,
                            { licenseId: e.target.value || null },
                            'مجوز پرونده ذخیره شد.'
                          )
                        }
                        className="rounded-lg bg-[#16161A] border border-[#2A2A30] px-2.5 py-1.5 text-[11px] text-[#F5F5F2]"
                      >
                        <option value="">انتخاب مجوز رسانه...</option>
                        {data.licenses.map((lic) => (
                          <option key={lic.id} value={lic.id}>
                            {lic.title}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        disabled={busyId !== null || !selectedJob.scriptText.trim()}
                        title={selectedJob.scriptText.trim() ? 'تولید صدا از متن گویندگی ذخیره‌شده با TTS جمینای' : 'ابتدا متن گویندگی را بچسبانید و ذخیره کنید'}
                        onClick={() => handleGenerateTts(selectedJob)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5B544] hover:bg-[#D99A2B] disabled:opacity-40 disabled:cursor-not-allowed text-xs font-semibold text-[#0A0A0C] cursor-pointer transition"
                      >
                        <FileAudio className="w-3.5 h-3.5" />
                        <span>{busyId === `tts-${selectedJob.id}` ? 'در حال تولید صدا...' : selectedJob.ttsProgress && !selectedJob.ttsProgress.complete ? `ادامه تولید صدا (قطعه ${selectedJob.ttsProgress.segmentsDone} از ${selectedJob.ttsProgress.segmentsTotal})` : selectedJob.audioUrl ? 'تولید دوباره صدا با TTS' : 'تولید صدا با TTS'}</span>
                      </button>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1F1F24] hover:bg-[#2A2A30] border border-[#2A2A30] text-xs font-semibold text-[#F5F5F2] cursor-pointer">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{busyId === `upload-${selectedJob.id}` ? 'در حال آپلود...' : 'بارگذاری صوت'}</span>
                        <input
                          type="file"
                          accept="audio/*"
                          className="hidden"
                          onChange={(e) => handleUploadAudio(selectedJob, e.target.files?.[0] || null)}
                        />
                      </label>
                    </div>
                  </div>

                  {/* Approval Gate & Publish */}
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#2A2A30]">
                    {selectedJob.stage !== 'approved' && selectedJob.stage !== 'published' && (
                      <button
                        type="button"
                        disabled={busyId !== null}
                        onClick={() =>
                          handleUpdateJob(
                            selectedJob.id,
                            { stage: 'approved' },
                            'پرونده توسط مدیر تایید شد و آماده انتشار است.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>تایید مدیر</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={
                        busyId !== null ||
                        (selectedJob.stage !== 'approved' && selectedJob.stage !== 'published')
                      }
                      onClick={() => handlePublishEpisode(selectedJob)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] disabled:opacity-40 text-[#0A0A0C] text-xs font-bold transition cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>
                        {selectedJob.stage === 'published' ? 'به‌روزرسانی انتشار (جایگزینی صدا و متن)' : 'انتشار در رادیو و پادکست'}
                      </span>
                    </button>
                    {selectedJob.publishedEpisodeId && (
                      <>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleEpisodeAction(selectedJob, 'unpublish')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1F1F24] hover:bg-[#2A2A30] border border-[#2A2A30] text-[#F5F5F2] text-xs font-bold transition cursor-pointer"
                        >
                          <span>عدم انتشار قسمت</span>
                        </button>
                        <button
                          type="button"
                          disabled={busyId !== null}
                          onClick={() => handleEpisodeAction(selectedJob, 'delete')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-200 text-xs font-bold transition cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>حذف قسمت</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: SCHEDULE */}
      {tab === 'schedule' && data && (
        <div className="space-y-4">
          {data.grid && (
            <div className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-extrabold text-[#F5F5F2]">کنداکتور هفتگی رادیو</h4>
                  <p className="text-[11px] text-[#B9B9C0] mt-1">
                    شاعر هفته: {data.grid.poetOfWeek} · خانه کم‌محتوا: {data.grid.lowContentCount} از {data.grid.cells.length}
                    {data.grid.emptyCount > 0 ? ` · خانه خالی: ${data.grid.emptyCount}` : ''}
                    {data.grid.current ? ` · الان: ${data.grid.current.title}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDraftNextWeek}
                  disabled={busyId === 'grid-draft'}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] disabled:opacity-50 text-[#0A0A0C] text-xs font-bold px-3.5 py-2 cursor-pointer"
                >
                  {busyId === 'grid-draft' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>ساخت پیش‌نویس قسمت‌های هفته بعد</span>
                </button>
              </div>
              <p className="text-[11px] text-[#B9B9C0] leading-5">
                ساختار ریتم رادیو: برنامه اصلی ۱۰ تا ۳۰ دقیقه (قصه شب و خلاصه کتاب ۲۰ تا ۳۰، گفتگو و شاعر هفته ۱۵ تا ۲۰، آموزش صدا ۱۰ تا ۱۵ با تمرین عملی)، میان‌برنامه ۱ تا ۳ دقیقه و موسیقی آرشیو بین برنامه‌ها. پیش‌نویس‌های هفته بعد (قصه، کتاب، شاعر، آموزش و میان‌برنامه) با سناریو در صف بازبینی ثبت می‌شوند و بدون تأیید شما منتشر نمی‌شوند. قسمت‌های کوتاه موجود میان‌برنامه‌اند و خانه‌ای که فقط میان‌برنامه دارد «کم‌محتوا» علامت می‌خورد تا برنامه اصلی‌اش تولید شود.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {data.grid.cells.filter((c) => c.lowContent).slice(0, 14).map((cell) => (
                  <div key={`${cell.dayOfWeek}-${cell.blockId}`} className="p-3 rounded-xl bg-[#0A0A0C] border border-amber-500/30 text-xs space-y-1">
                    <p className="font-bold text-[#F5F5F2]">
                      {cell.dayLabel} · {cell.title}
                      <span className="text-[10px] text-amber-300 font-semibold">
                        {' '}({cell.fillSource === 'empty' ? 'خالی' : cell.fillSource === 'repeated' ? 'تکرار قسمت' : 'محتوای جایگزین'})
                      </span>
                    </p>
                    <p className="text-[11px] text-[#B9B9C0]">
                      {formatScheduleTime(cell.startMinute)} تا {formatScheduleTime(cell.endMinute % 1440)}
                      {cell.mainTargetLabel ? ` · ${cell.mainTargetLabel}` : ''}
                      {cell.contentTitle ? ` · ${cell.contentClass === 'main' ? 'برنامه اصلی' : cell.contentClass === 'music' ? 'موسیقی' : 'میان‌برنامه'}: ${cell.contentTitle}` : ' · بدون قسمت'}
                    </p>
                  </div>
                ))}
                {data.grid.lowContentCount === 0 && (
                  <p className="text-[11px] text-emerald-300">همه خانه‌های کنداکتور محتوای متناسب و تازه دارند.</p>
                )}
              </div>
            </div>
          )}
          <form
            onSubmit={handleAddSchedule}
            className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
          >
            <select
              value={schedShowId}
              onChange={(e) => setSchedShowId(e.target.value)}
              className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            >
              {data.shows.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
            <select
              value={schedEpisodeId}
              onChange={(e) => setSchedEpisodeId(e.target.value)}
              className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            >
              <option value="">پخش خودکار جدیدترین قسمت</option>
              {data.episodes.map((ep) => (
                <option key={ep.id} value={ep.id}>
                  {ep.title}
                </option>
              ))}
            </select>
            <select
              value={schedDay}
              onChange={(e) => setSchedDay(Number(e.target.value))}
              className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            >
              {PERSIAN_WEEKDAYS.map((day, idx) => (
                <option key={day} value={idx}>
                  {day}
                </option>
              ))}
            </select>
            <input
              type="time"
              value={schedTime}
              onChange={(e) => setSchedTime(e.target.value)}
              className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            />
            <input
              type="number"
              min={5}
              max={240}
              value={schedDuration}
              onChange={(e) => setSchedDuration(Number(e.target.value) || 30)}
              className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
              placeholder="مدت (دقیقه)"
            />
            <button
              type="submit"
              disabled={busyId === 'add-sched'}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold px-3 py-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن نوبت</span>
            </button>
            <label className="sm:col-span-2 lg:col-span-6 inline-flex items-center gap-2 text-[11px] text-[#B9B9C0] cursor-pointer">
              <input
                type="checkbox"
                checked={schedIsLive}
                onChange={(e) => setSchedIsLive(e.target.checked)}
              />
              <span>این نوبت پخش زنده واقعی است (فقط در صورت اجرای زنده علامت بزنید)</span>
            </label>
          </form>

          <div className="space-y-2">
            {data.schedule.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#16161A] border border-[#2A2A30] text-center text-xs text-[#B9B9C0]">
                هنوز نوبت پخشی ثبت نشده است.
              </div>
            ) : (
              data.schedule.map((slot) => (
                <div
                  key={slot.id}
                  className="p-3.5 rounded-xl bg-[#16161A] border border-[#2A2A30] flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#F5F5F2]">{slot.showTitle}</p>
                    <p className="text-[11px] text-[#B9B9C0] mt-0.5">
                      {PERSIAN_WEEKDAYS[slot.dayOfWeek]} · ساعت {formatScheduleTime(slot.startMinute)} ·{' '}
                      {slot.durationMinutes} دقیقه · {slot.isLive ? 'پخش زنده واقعی' : 'ضبط‌شده زمان‌بندی‌شده'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteSchedule(slot.id)}
                    className="p-2 rounded-lg text-rose-300 hover:bg-rose-500/15 transition cursor-pointer"
                    aria-label="حذف نوبت"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: LICENSES */}
      {tab === 'licenses' && data && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddLicense}
            className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <input
              type="text"
              value={licTitle}
              onChange={(e) => setLicTitle(e.target.value)}
              placeholder="عنوان فایل یا موسیقی..."
              className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            />
            <select
              value={licScope}
              onChange={(e) => setLicScope(e.target.value as RadioLicenseScope)}
              className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            >
              {(Object.keys(RADIO_LICENSE_LABELS) as RadioLicenseScope[]).map((sc) => (
                <option key={sc} value={sc}>
                  {RADIO_LICENSE_LABELS[sc]}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={licSourceName}
              onChange={(e) => setLicSourceName(e.target.value)}
              placeholder="نام صاحب اثر یا مرجع..."
              className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            />
            <input
              type="url"
              value={licSourceUrl}
              onChange={(e) => setLicSourceUrl(e.target.value)}
              placeholder="نشانی منبع یا مجوز (اختیاری)"
              className="rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            />
            <input
              type="text"
              value={licAttribution}
              onChange={(e) => setLicAttribution(e.target.value)}
              placeholder="متن ارجاع و ذکر نام در توضیحات..."
              className="md:col-span-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            />
            <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-4 text-[11px] text-[#B9B9C0]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={licSiteAllowed} onChange={(e) => setLicSiteAllowed(e.target.checked)} />
                  <span>مجاز برای پخش در سایت</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={licYoutubeAllowed}
                    onChange={(e) => setLicYoutubeAllowed(e.target.checked)}
                  />
                  <span>مجاز برای انتشار در یوتوب</span>
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" checked={licAiGenerated} onChange={(e) => setLicAiGenerated(e.target.checked)} />
                  <span>نیاز به شفاف‌سازی هوش مصنوعی</span>
                </label>
              </div>
              <button
                type="submit"
                disabled={busyId === 'add-lic'}
                className="px-4 py-2 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold cursor-pointer"
              >
                ثبت مجوز
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {data.licenses.map((lic) => (
              <div
                key={lic.id}
                className="p-3.5 rounded-xl bg-[#16161A] border border-[#2A2A30] flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-bold text-[#F5F5F2]">{lic.title}</p>
                  <p className="text-[11px] text-[#B9B9C0] mt-0.5">
                    {RADIO_LICENSE_LABELS[lic.scope]} · {lic.sourceName || 'منبع داخلی'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-semibold">
                  <span className={`px-2 py-0.5 rounded-full ${lic.siteAllowed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
                    سایت: {lic.siteAllowed ? 'مجاز' : 'نامطمئن'}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full ${lic.youtubeAllowed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
                    یوتوب: {lic.youtubeAllowed ? 'مجاز' : 'نامطمئن'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: YOUTUBE */}
      {tab === 'youtube' && data && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-100 leading-6">
            انتشار مستقیم یوتیوب از این پنل پیاده‌سازی نشده است{data.youtubeConfigured ? ' (کلیدها ثبت شده‌اند اما آپلود انجام نمی‌شود)' : ''}.
            اینجا فقط بسته عنوان، توضیحات، برچسب‌ها و زیرنویس فارسی ساخته و دانلود می‌شود؛ انتشار از مسیر دستی یا Muse انجام می‌شود.
          </div>

          <form
            onSubmit={handlePrepareYoutube}
            className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] grid grid-cols-1 md:grid-cols-12 gap-3"
          >
            <select
              value={ytTargetType}
              onChange={(e) => {
                const next = e.target.value === 'job' ? 'job' : 'episode';
                setYtTargetType(next);
                setYtTargetId(next === 'episode' ? data.episodes[0]?.id || '' : data.jobs[0]?.id || '');
              }}
              className="md:col-span-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            >
              <option value="episode">قسمت منتشرشده</option>
              <option value="job">پرونده تولید</option>
            </select>
            <select
              value={ytTargetId}
              onChange={(e) => setYtTargetId(e.target.value)}
              className="md:col-span-4 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            >
              {ytTargetType === 'episode'
                ? data.episodes.map((ep) => (
                    <option key={ep.id} value={ep.id}>
                      {ep.title}
                    </option>
                  ))
                : data.jobs.map((j) => (
                    <option key={j.id} value={j.id}>
                      {j.title}
                    </option>
                  ))}
            </select>
            <select
              value={ytPrivacy}
              onChange={(e) => setYtPrivacy(e.target.value as YoutubePrivacyStatus)}
              className="md:col-span-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            >
              <option value="private">خصوصی</option>
              <option value="unlisted">فقط با پیوند</option>
              <option value="public">عمومی</option>
            </select>
            <input
              type="date"
              value={ytSchedule}
              onChange={(e) => setYtSchedule(e.target.value)}
              className="md:col-span-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] px-3 py-2 text-xs text-[#F5F5F2]"
            />
            <button
              type="submit"
              disabled={busyId === 'prep-yt' || !ytTargetId}
              className="md:col-span-2 rounded-xl bg-[#F5B544] hover:bg-[#c55994] disabled:opacity-40 text-[#0A0A0C] text-xs font-bold px-3 py-2 cursor-pointer"
            >
              آماده‌سازی بسته
            </button>
          </form>

          <div className="space-y-3">
            {data.youtubePublications.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#16161A] border border-[#2A2A30] text-center text-xs text-[#B9B9C0]">
                هنوز بسته‌ای برای یوتوب آماده نشده است.
              </div>
            ) : (
              data.youtubePublications.map((pub) => (
                <div key={pub.id} className="p-4 rounded-2xl bg-[#16161A] border border-[#2A2A30] space-y-3 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#F5F5F2]">{pub.title}</p>
                      <p className="text-[11px] text-[#B9B9C0] mt-1">
                        وضعیت: {pub.status === 'uploaded' ? 'منتشرشده' : pub.status === 'ready' ? 'آماده انتشار' : 'نیازمند بررسی'} · نمایش: {pub.privacyStatus}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {pub.srtCaptions && (
                        <button
                          type="button"
                          onClick={() => downloadText(`${pub.id}-fa.srt`, pub.srtCaptions)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1F1F24] border border-[#2A2A30] text-[#F5F5F2] cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>زیرنویس</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          downloadText(
                            `${pub.id}-youtube.txt`,
                            `عنوان:\n${pub.title}\n\nتوضیحات:\n${pub.description}\n\nبرچسب‌ها:\n${pub.tags.join(', ')}`
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1F1F24] border border-[#2A2A30] text-[#F5F5F2] cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>متادیتا</span>
                      </button>
                      <button
                        type="button"
                        disabled={busyId === `yt-pub-${pub.id}` || pub.status === 'uploaded'}
                        onClick={() => handleAttemptYoutubePublish(pub.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-600 disabled:opacity-40 text-white font-bold cursor-pointer"
                      >
                        <Youtube className="w-3.5 h-3.5" />
                        <span>بررسی انتشار مستقیم (غیرفعال)</span>
                      </button>
                    </div>
                  </div>
                  {pub.lastError && <p className="text-[11px] text-amber-200">{pub.lastError}</p>}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB: SUGGESTIONS */}
      {tab === 'suggestions' && data && (
        <div className="space-y-2.5">
          {data.suggestions.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#16161A] border border-[#2A2A30] text-center text-xs text-[#B9B9C0]">
              هنوز پیشنهادی از شنوندگان دریافت نشده است.
            </div>
          ) : (
            data.suggestions.map((sug) => (
              <div
                key={sug.id}
                className="p-4 rounded-xl bg-[#16161A] border border-[#2A2A30] flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="font-bold text-[#FFD08A]">{sug.senderName}</span>
                    <span className="text-[#B9B9C0]">
                      {sug.kind === 'question' ? 'پرسش از مجری' : 'پیشنهاد موضوع'}
                    </span>
                    {sug.showTitle && <span className="text-[#F5B544]">{sug.showTitle}</span>}
                  </div>
                  <p className="text-[#F5F5F2]/90 leading-6">{sug.message}</p>
                </div>
                {sug.status === 'converted' ? (
                  <span className="px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-300 text-[11px] font-semibold">
                    تبدیل‌شده به پرونده
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === `sug-${sug.id}`}
                    onClick={() => handleConvertSuggestion(sug.id)}
                    className="px-3 py-1.5 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] font-bold cursor-pointer"
                  >
                    تبدیل به پیش‌نویس برنامه
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

    </div>
  );
}
