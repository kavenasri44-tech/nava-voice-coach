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
  AUDIO_PROCESSING_PRESETS,
  EDUCATIONAL_TOPICS,
  formatRadioDuration,
  formatScheduleTime,
  MAX_RADIO_EPISODE_AUDIO_BYTES,
  MediaLicenseRecord,
  OFFICIAL_INSTAGRAM_HANDLE,
  OFFICIAL_INSTAGRAM_URL,
  PERSIAN_WEEKDAYS,
  RADIO_INTEL_CONTENT_LABELS,
  RADIO_INTEL_LICENSE_LABELS,
  RADIO_JOB_STAGES,
  RADIO_LICENSE_LABELS,
  RADIO_STAGE_LABELS,
  Radio2Analytics,
  RadioAiAgentRole,
  RadioComplianceResult,
  RadioContentJob,
  RadioEpisode,
  RadioIntelApproval,
  RadioIntelContent,
  RadioIntelContentKind,
  RadioIntelLicense,
  RadioIntelLicenseType,
  RadioIntelPlayHistory,
  RadioIntelProgram,
  RadioIntelQualityCheck,
  RadioIntelRightStatus,
  RadioIntelScript,
  RadioIntelSource,
  RadioIntelSourceKind,
  RadioIntelSpeaker,
  RadioJobStage,
  RadioLicenseScope,
  RadioSchedulePlanKind,
  RadioScheduleSlot,
  RadioShow,
  RadioSuggestion,
  TALK_SHOW_FORMATS,
  YoutubePrivacyStatus,
  YoutubePublicationRecord,
} from '../../shared/radio2';

type StudioTab = 'overview' | 'pipeline' | 'schedule' | 'licenses' | 'youtube' | 'suggestions' | 'intelligence';

type IntelSubTab =
  | 'discovery'
  | 'copyright'
  | 'artists'
  | 'edu_studio'
  | 'talk_studio'
  | 'processing'
  | 'queue'
  | 'qc'
  | 'archive'
  | 'smart_schedule'
  | 'license_registry'
  | 'approvals';

interface IntelDashboardData {
  sources: RadioIntelSource[];
  content: RadioIntelContent[];
  licenses: RadioIntelLicense[];
  speakers: RadioIntelSpeaker[];
  scripts: RadioIntelScript[];
  qualityChecks: RadioIntelQualityCheck[];
  programs: RadioIntelProgram[];
  playHistory: RadioIntelPlayHistory[];
  approvals: RadioIntelApproval[];
  episodes: RadioEpisode[];
  productionJobs: RadioContentJob[];
  geminiConfigured: boolean;
  storageMode: 'r2' | 'd1' | 'local';
  officialInstagram: { handle: string; url: string; apiConnected: boolean };
}

interface DashboardData {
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

  // Nava Radio Intelligence Center state
  const [intelSub, setIntelSub] = useState<IntelSubTab>('discovery');
  const [intel, setIntel] = useState<IntelDashboardData | null>(null);
  const [srcName, setSrcName] = useState('');
  const [srcUrl, setSrcUrl] = useState('');
  const [srcKind, setSrcKind] = useState<RadioIntelSourceKind>('creative_commons');
  const [artTitle, setArtTitle] = useState('');
  const [artCreator, setArtCreator] = useState('');
  const [artUrl, setArtUrl] = useState('');
  const [artNote, setArtNote] = useState('');
  const [chkTitle, setChkTitle] = useState('');
  const [chkLicType, setChkLicType] = useState<RadioIntelLicenseType>('unknown');
  const [chkComp, setChkComp] = useState<RadioIntelRightStatus>('unknown');
  const [chkLyrics, setChkLyrics] = useState<RadioIntelRightStatus>('unknown');
  const [chkPerf, setChkPerf] = useState<RadioIntelRightStatus>('unknown');
  const [chkRec, setChkRec] = useState<RadioIntelRightStatus>('unknown');
  const [chkPdWork, setChkPdWork] = useState(false);
  const [chkPdRec, setChkPdRec] = useState(false);
  const [chkCommercial, setChkCommercial] = useState(false);
  const [chkEditing, setChkEditing] = useState(false);
  const [chkPermDoc, setChkPermDoc] = useState(false);
  const [chkSourceUrl, setChkSourceUrl] = useState('');
  const [chkAttribution, setChkAttribution] = useState('');
  const [chkResult, setChkResult] = useState<RadioComplianceResult | null>(null);
  const [eduTopicId, setEduTopicId] = useState(EDUCATIONAL_TOPICS[0].id);
  const [eduFocus, setEduFocus] = useState('');
  const [eduSpeakerId, setEduSpeakerId] = useState('spk_ava');
  const [eduGenAudio, setEduGenAudio] = useState(false);
  const [talkFormatId, setTalkFormatId] = useState(TALK_SHOW_FORMATS[0].id);
  const [talkTopic, setTalkTopic] = useState('');
  const [talkSpeakerIds, setTalkSpeakerIds] = useState<string[]>(['spk_ava', 'spk_radin']);
  const [talkGenAudio, setTalkGenAudio] = useState(false);
  const [qcPreset, setQcPreset] = useState(AUDIO_PROCESSING_PRESETS[0].id);
  const [qcTargetId, setQcTargetId] = useState('');
  const [planKind, setPlanKind] = useState<RadioSchedulePlanKind>('daily');

  const loadIntel = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/radio-intel/dashboard', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) return;
      const json = await res.json();
      setIntel(json as IntelDashboardData);
    } catch {
      // silent secondary refresh
    }
  }, [adminToken]);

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
      await loadIntel();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطا در دریافت اطلاعات.');
    } finally {
      setLoading(false);
    }
  }, [adminToken, loadIntel]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const selectedJob = data?.jobs.find((j) => j.id === selectedJobId) || null;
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
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'ساخت پرونده ناموفق بود.');
      setNewJobTitle('');
      setNewJobTopic('');
      setNewJobDualHost(false);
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
    setBusyId(`agent-${role}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/radio2/jobs/${encodeURIComponent(jobId)}/run-stage`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({ role }),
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
      const res = await fetch(`/api/admin/radio2/jobs/${encodeURIComponent(job.id)}/upload-audio`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          audioBase64: base64,
          mimeType: file.type || 'audio/mpeg',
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
    try {
      await fetch(`/api/admin/radio2/schedule/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      await loadDashboard();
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
      setNotice('درخواست انتشار ثبت شد.');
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
      <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#AAA0B4]">
        <Loader2 className="w-4 h-4 animate-spin text-[#9B6BE0]" />
        <span>در حال بارگذاری استودیو رادیو هوشمند...</span>
      </div>
    );
  }

  const tabs: Array<{ id: StudioTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'آمار و وضعیت', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'intelligence', label: 'مرکز هوشمند رادیو', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { id: 'pipeline', label: 'خط تولید هوشمند', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { id: 'schedule', label: 'جدول پخش', icon: <Calendar className="w-3.5 h-3.5" /> },
    { id: 'licenses', label: 'مجوزهای رسانه', icon: <ShieldCheck className="w-3.5 h-3.5" /> },
    { id: 'youtube', label: 'انتشار یوتوب', icon: <Youtube className="w-3.5 h-3.5" /> },
    { id: 'suggestions', label: 'پیشنهادهای شنوندگان', icon: <Inbox className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-5 text-right">
      {/* Header & Tabs */}
      <div className="bg-[#211B29] border border-[#382D42] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-[#F7F3FA]">مرکز محتوا و استودیو رادیو هوشمند نوا</h2>
            <p className="text-xs text-[#AAA0B4] mt-1">
              کشف آرشیو مجاز، کنترل حق نشر، استودیو آموزشی و گفت‌وگوی چندنفره، پایش کیفیت صوت و جدول پخش هوشمند.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={OFFICIAL_INSTAGRAM_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#D66BA6]/15 hover:bg-[#D66BA6]/25 border border-[#D66BA6]/35 text-xs font-bold text-[#F0A7C8] transition"
              dir="ltr"
            >
              <span>@{OFFICIAL_INSTAGRAM_HANDLE}</span>
            </a>
            <button
              type="button"
              onClick={loadDashboard}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#292131] hover:bg-[#382D42] border border-[#382D42] text-xs font-semibold text-[#F7F3FA] transition cursor-pointer"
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
                  ? 'bg-[#9B6BE0]/20 border-[#9B6BE0] text-[#F7F3FA]'
                  : 'bg-[#15121B] border-[#382D42] text-[#AAA0B4] hover:text-[#F7F3FA]'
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
              <div key={stat.label} className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42]">
                <p className="text-[11px] text-[#AAA0B4]">{stat.label}</p>
                <p className="text-xl font-extrabold text-[#F7F3FA] mt-1 tabular-nums">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] flex flex-wrap items-center gap-2.5 text-xs">
            <span className="px-3 py-1.5 rounded-xl bg-[#15121B] border border-[#382D42] text-[#F7F3FA]">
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
              هوش مصنوعی: {data.geminiConfigured ? 'فعال روی سرور' : 'تنظیم‌نشده'}
            </span>
            <span
              className={`px-3 py-1.5 rounded-xl border ${
                data.youtubeConfigured
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-[#15121B] border-[#382D42] text-[#AAA0B4]'
              }`}
            >
              انتشار مستقیم یوتوب: {data.youtubeConfigured ? 'متصل' : 'غیرفعال (خروجی قابل دانلود)'}
            </span>
          </div>
        </div>
      )}

      {/* TAB: PIPELINE */}
      {tab === 'pipeline' && data && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreateJob}
            className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] grid grid-cols-1 md:grid-cols-12 gap-3"
          >
            <select
              value={newJobShowId}
              onChange={(e) => setNewJobShowId(e.target.value)}
              className="md:col-span-3 rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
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
              className="md:col-span-4 rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA] placeholder:text-[#AAA0B4]/60"
            />
            <input
              type="text"
              value={newJobTopic}
              onChange={(e) => setNewJobTopic(e.target.value)}
              placeholder="موضوع و هدف برنامه..."
              className="md:col-span-3 rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA] placeholder:text-[#AAA0B4]/60"
            />
            <button
              type="submit"
              disabled={busyId === 'create-job'}
              className="md:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] text-white text-xs font-bold px-3 py-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>ساخت پیش‌نویس</span>
            </button>
            <label className="md:col-span-12 inline-flex items-center gap-2 text-[11px] text-[#AAA0B4] cursor-pointer">
              <input
                type="checkbox"
                checked={newJobDualHost}
                onChange={(e) => setNewJobDualHost(e.target.checked)}
                className="rounded border-[#382D42]"
              />
              <span>حالت گفت‌وگوی دو مجری (مناسب گپ موسیقایی)</span>
            </label>
          </form>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setStageFilter('all')}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border cursor-pointer ${
                stageFilter === 'all'
                  ? 'bg-[#9B6BE0]/20 border-[#9B6BE0] text-[#F7F3FA]'
                  : 'bg-[#15121B] border-[#382D42] text-[#AAA0B4]'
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
                    ? 'bg-[#9B6BE0]/20 border-[#9B6BE0] text-[#F7F3FA]'
                    : 'bg-[#15121B] border-[#382D42] text-[#AAA0B4]'
                }`}
              >
                {st.label} ({data.analytics.jobsByStage[st.id] || 0})
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 space-y-2 max-h-[540px] overflow-y-auto">
              {filteredJobs.length === 0 ? (
                <div className="p-6 rounded-2xl bg-[#211B29] border border-[#382D42] text-center text-xs text-[#AAA0B4]">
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
                        ? 'bg-[#292131] border-[#9B6BE0]'
                        : 'bg-[#211B29] border-[#382D42] hover:border-[#9B6BE0]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#F0A7C8] truncate">{job.showTitle}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#15121B] border border-[#382D42] text-[#AAA0B4] shrink-0">
                        {RADIO_STAGE_LABELS[job.stage]}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#F7F3FA] mt-1.5 line-clamp-1">{job.title}</p>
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
                <div className="p-10 rounded-2xl bg-[#211B29] border border-[#382D42] text-center text-xs text-[#AAA0B4]">
                  یک پرونده تولید را انتخاب کنید تا مراحل هوشمند آن نمایش داده شود.
                </div>
              ) : (
                <div className="p-5 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#382D42] pb-3">
                    <div>
                      <p className="text-[11px] text-[#F0A7C8] font-semibold">{selectedJob.showTitle}</p>
                      <h3 className="text-sm font-extrabold text-[#F7F3FA] mt-0.5">{selectedJob.title}</h3>
                      <p className="text-xs text-[#AAA0B4] mt-1">{selectedJob.topic}</p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-[#9B6BE0]/20 border border-[#9B6BE0]/40 text-xs font-bold text-[#F7F3FA]">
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
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#292131] hover:bg-[#382D42] border border-[#382D42] text-xs font-semibold text-[#F7F3FA] disabled:opacity-50 transition cursor-pointer"
                      >
                        {busyId === `agent-${btn.role}` ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9B6BE0]" />
                        ) : (
                          <Sparkles className="w-3.5 h-3.5 text-[#F0A7C8]" />
                        )}
                        <span>{btn.label}</span>
                      </button>
                    ))}
                  </div>

                  {/* Stage Outputs */}
                  <div className="space-y-3 text-xs">
                    {selectedJob.editorNotes && (
                      <div className="p-3 rounded-xl bg-[#15121B] border border-[#382D42]">
                        <p className="font-bold text-[#F0A7C8] mb-1">طرح سردبیری</p>
                        <p className="text-[#F7F3FA]/90 leading-6 whitespace-pre-line">{selectedJob.editorNotes}</p>
                      </div>
                    )}
                    {selectedJob.researchSummary && (
                      <div className="p-3 rounded-xl bg-[#15121B] border border-[#382D42]">
                        <p className="font-bold text-[#F0A7C8] mb-1">خلاصه پژوهش</p>
                        <p className="text-[#F7F3FA]/90 leading-6 whitespace-pre-line">{selectedJob.researchSummary}</p>
                      </div>
                    )}
                    {selectedJob.musicExpertNotes && (
                      <div className="p-3 rounded-xl bg-[#15121B] border border-[#382D42]">
                        <p className="font-bold text-[#F0A7C8] mb-1">بررسی کارشناس موسیقی</p>
                        <p className="text-[#F7F3FA]/90 leading-6 whitespace-pre-line">{selectedJob.musicExpertNotes}</p>
                      </div>
                    )}
                    {selectedJob.scriptText && (
                      <div className="p-3 rounded-xl bg-[#15121B] border border-[#382D42]">
                        <p className="font-bold text-[#F0A7C8] mb-1">متن آماده گویندگی</p>
                        <p className="text-[#F7F3FA]/90 leading-7 whitespace-pre-line max-h-60 overflow-y-auto">
                          {selectedJob.scriptText}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Audio Upload & License */}
                  <div className="p-3.5 rounded-xl bg-[#15121B] border border-[#382D42] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-[#AAA0B4]">
                      <FileAudio className="w-4 h-4 text-[#9B6BE0]" />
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
                        className="rounded-lg bg-[#211B29] border border-[#382D42] px-2.5 py-1.5 text-[11px] text-[#F7F3FA]"
                      >
                        <option value="">انتخاب مجوز رسانه...</option>
                        {data.licenses.map((lic) => (
                          <option key={lic.id} value={lic.id}>
                            {lic.title}
                          </option>
                        ))}
                      </select>
                      <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#292131] hover:bg-[#382D42] border border-[#382D42] text-xs font-semibold text-[#F7F3FA] cursor-pointer">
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
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-[#382D42]">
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
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] disabled:opacity-40 text-white text-xs font-bold transition cursor-pointer"
                    >
                      <Send className="w-4 h-4" />
                      <span>
                        {selectedJob.stage === 'published' ? 'به‌روزرسانی انتشار' : 'انتشار در رادیو و پادکست'}
                      </span>
                    </button>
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
          <form
            onSubmit={handleAddSchedule}
            className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
          >
            <select
              value={schedShowId}
              onChange={(e) => setSchedShowId(e.target.value)}
              className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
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
              className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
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
              className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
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
              className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
            />
            <input
              type="number"
              min={5}
              max={240}
              value={schedDuration}
              onChange={(e) => setSchedDuration(Number(e.target.value) || 30)}
              className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
              placeholder="مدت (دقیقه)"
            />
            <button
              type="submit"
              disabled={busyId === 'add-sched'}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] text-white text-xs font-bold px-3 py-2 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>افزودن نوبت</span>
            </button>
            <label className="sm:col-span-2 lg:col-span-6 inline-flex items-center gap-2 text-[11px] text-[#AAA0B4] cursor-pointer">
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
              <div className="p-8 rounded-2xl bg-[#211B29] border border-[#382D42] text-center text-xs text-[#AAA0B4]">
                هنوز نوبت پخشی ثبت نشده است.
              </div>
            ) : (
              data.schedule.map((slot) => (
                <div
                  key={slot.id}
                  className="p-3.5 rounded-xl bg-[#211B29] border border-[#382D42] flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-[#F7F3FA]">{slot.showTitle}</p>
                    <p className="text-[11px] text-[#AAA0B4] mt-0.5">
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
            className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <input
              type="text"
              value={licTitle}
              onChange={(e) => setLicTitle(e.target.value)}
              placeholder="عنوان فایل یا موسیقی..."
              className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
            />
            <select
              value={licScope}
              onChange={(e) => setLicScope(e.target.value as RadioLicenseScope)}
              className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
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
              className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
            />
            <input
              type="url"
              value={licSourceUrl}
              onChange={(e) => setLicSourceUrl(e.target.value)}
              placeholder="نشانی منبع یا مجوز (اختیاری)"
              className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
            />
            <input
              type="text"
              value={licAttribution}
              onChange={(e) => setLicAttribution(e.target.value)}
              placeholder="متن ارجاع و ذکر نام در توضیحات..."
              className="md:col-span-2 rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
            />
            <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-4 text-[11px] text-[#AAA0B4]">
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
                className="px-4 py-2 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] text-white text-xs font-bold cursor-pointer"
              >
                ثبت مجوز
              </button>
            </div>
          </form>

          <div className="space-y-2">
            {data.licenses.map((lic) => (
              <div
                key={lic.id}
                className="p-3.5 rounded-xl bg-[#211B29] border border-[#382D42] flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div>
                  <p className="font-bold text-[#F7F3FA]">{lic.title}</p>
                  <p className="text-[11px] text-[#AAA0B4] mt-0.5">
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
          {!data.youtubeConfigured && (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-100 leading-6">
              اتصال مستقیم به کانال یوتوب هنوز در تنظیمات سرور فعال نشده است. در این حالت می‌توانید بسته کامل شامل عنوان، توضیحات استاندارد، برچسب‌ها، شفاف‌سازی هوش مصنوعی و زیرنویس فارسی را تولید و دانلود کنید تا بدون خطا و به‌صورت دستی منتشر شود.
            </div>
          )}

          <form
            onSubmit={handlePrepareYoutube}
            className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] grid grid-cols-1 md:grid-cols-12 gap-3"
          >
            <select
              value={ytTargetType}
              onChange={(e) => {
                const next = e.target.value === 'job' ? 'job' : 'episode';
                setYtTargetType(next);
                setYtTargetId(next === 'episode' ? data.episodes[0]?.id || '' : data.jobs[0]?.id || '');
              }}
              className="md:col-span-2 rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
            >
              <option value="episode">قسمت منتشرشده</option>
              <option value="job">پرونده تولید</option>
            </select>
            <select
              value={ytTargetId}
              onChange={(e) => setYtTargetId(e.target.value)}
              className="md:col-span-4 rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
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
              className="md:col-span-2 rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
            >
              <option value="private">خصوصی</option>
              <option value="unlisted">فقط با پیوند</option>
              <option value="public">عمومی</option>
            </select>
            <input
              type="date"
              value={ytSchedule}
              onChange={(e) => setYtSchedule(e.target.value)}
              className="md:col-span-2 rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
            />
            <button
              type="submit"
              disabled={busyId === 'prep-yt' || !ytTargetId}
              className="md:col-span-2 rounded-xl bg-[#D66BA6] hover:bg-[#c55994] disabled:opacity-40 text-white text-xs font-bold px-3 py-2 cursor-pointer"
            >
              آماده‌سازی بسته
            </button>
          </form>

          <div className="space-y-3">
            {data.youtubePublications.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#211B29] border border-[#382D42] text-center text-xs text-[#AAA0B4]">
                هنوز بسته‌ای برای یوتوب آماده نشده است.
              </div>
            ) : (
              data.youtubePublications.map((pub) => (
                <div key={pub.id} className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-3 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#F7F3FA]">{pub.title}</p>
                      <p className="text-[11px] text-[#AAA0B4] mt-1">
                        وضعیت: {pub.status === 'uploaded' ? 'منتشرشده' : pub.status === 'ready' ? 'آماده انتشار' : 'نیازمند بررسی'} · نمایش: {pub.privacyStatus}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {pub.srtCaptions && (
                        <button
                          type="button"
                          onClick={() => downloadText(`${pub.id}-fa.srt`, pub.srtCaptions)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#292131] border border-[#382D42] text-[#F7F3FA] cursor-pointer"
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
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#292131] border border-[#382D42] text-[#F7F3FA] cursor-pointer"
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
                        <span>انتشار در یوتوب</span>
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
            <div className="p-8 rounded-2xl bg-[#211B29] border border-[#382D42] text-center text-xs text-[#AAA0B4]">
              هنوز پیشنهادی از شنوندگان دریافت نشده است.
            </div>
          ) : (
            data.suggestions.map((sug) => (
              <div
                key={sug.id}
                className="p-4 rounded-xl bg-[#211B29] border border-[#382D42] flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-[11px]">
                    <span className="font-bold text-[#F0A7C8]">{sug.senderName}</span>
                    <span className="text-[#AAA0B4]">
                      {sug.kind === 'question' ? 'پرسش از مجری' : 'پیشنهاد موضوع'}
                    </span>
                    {sug.showTitle && <span className="text-[#9B6BE0]">{sug.showTitle}</span>}
                  </div>
                  <p className="text-[#F7F3FA]/90 leading-6">{sug.message}</p>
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
                    className="px-3 py-1.5 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] text-white font-bold cursor-pointer"
                  >
                    تبدیل به پیش‌نویس برنامه
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: NAVA RADIO INTELLIGENCE (12-module Content Center) */}
      {tab === 'intelligence' && intel && (
        <div className="space-y-4">
          <div className="p-3 rounded-2xl bg-[#211B29] border border-[#382D42] flex flex-wrap gap-1.5">
            {(
              [
                { id: 'discovery', label: 'کشف منابع صوتی' },
                { id: 'copyright', label: 'بررسی مجوز و حق نشر' },
                { id: 'artists', label: 'استادان و هنرمندان' },
                { id: 'edu_studio', label: 'استودیو آموزشی' },
                { id: 'talk_studio', label: 'استودیو گفت‌وگو' },
                { id: 'processing', label: 'پردازش صدا' },
                { id: 'queue', label: 'صف تولید' },
                { id: 'qc', label: 'کنترل کیفیت' },
                { id: 'archive', label: 'آرشیو رادیو' },
                { id: 'smart_schedule', label: 'جدول پخش هوشمند' },
                { id: 'license_registry', label: 'دفتر مجوزها' },
                { id: 'approvals', label: 'مرکز تایید' },
              ] as Array<{ id: IntelSubTab; label: string }>
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setIntelSub(st.id)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                  intelSub === st.id
                    ? 'bg-[#D66BA6]/20 border-[#D66BA6] text-[#F7F3FA]'
                    : 'bg-[#15121B] border-[#382D42] text-[#AAA0B4] hover:text-[#F7F3FA]'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          {/* 1. Audio Discovery */}
          {intelSub === 'discovery' && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-100 leading-6">
                هیچ منبعی به‌طور خودکار کاملاً آزاد فرض نمی‌شود. وضعیت حقوقی و مجوز هر فایل صوتی باید پیش از پخش به‌صورت جداگانه بررسی و تایید شود.
              </div>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!srcName.trim() || !srcUrl.trim()) return;
                  setBusyId('add-src');
                  setError(null);
                  try {
                    const res = await fetch('/api/admin/radio-intel/sources', {
                      method: 'POST',
                      headers: authHeaders,
                      body: JSON.stringify({ name: srcName.trim(), url: srcUrl.trim(), kind: srcKind }),
                    });
                    const json = await res.json();
                    if (!res.ok) throw new Error(json.error || 'ثبت منبع ناموفق بود.');
                    setSrcName('');
                    setSrcUrl('');
                    await loadIntel();
                    setNotice('منبع جدید در فهرست کشف ثبت شد (نیازمند بررسی جداگانه هر فایل).');
                  } catch (err) {
                    setError(err instanceof Error ? err.message : 'خطا در ثبت منبع.');
                  } finally {
                    setBusyId(null);
                  }
                }}
                className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] grid grid-cols-1 md:grid-cols-4 gap-2.5"
              >
                <input
                  value={srcName}
                  onChange={(e) => setSrcName(e.target.value)}
                  placeholder="نام آرشیو یا مرجع..."
                  className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
                />
                <input
                  value={srcUrl}
                  onChange={(e) => setSrcUrl(e.target.value)}
                  placeholder="نشانی رسمی منبع..."
                  className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
                />
                <select
                  value={srcKind}
                  onChange={(e) => setSrcKind(e.target.value as RadioIntelSourceKind)}
                  className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-xs text-[#F7F3FA]"
                >
                  <option value="historical_archive">آرشیو تاریخی</option>
                  <option value="public_domain_hub">مالکیت عمومی</option>
                  <option value="university_archive">آرشیو دانشگاهی</option>
                  <option value="library_archive">آرشیو کتابخانه‌ای</option>
                  <option value="creative_commons">مجوز آزاد</option>
                  <option value="artist_teacher_site">سایت رسمی استاد یا هنرمند</option>
                  <option value="education_publisher">ناشر آموزشی</option>
                </select>
                <button
                  type="submit"
                  disabled={busyId === 'add-src'}
                  className="rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] text-white text-xs font-bold px-3 py-2 cursor-pointer"
                >
                  افزودن منبع
                </button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {intel.sources.map((s) => (
                  <div key={s.id} className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#F7F3FA]">{s.name}</span>
                      <span className="px-2 py-0.5 rounded-full bg-[#15121B] border border-[#382D42] text-[10px] text-[#F0A7C8]">
                        {s.verifiedStatus === 'verified' ? 'تاییدشده' : s.verifiedStatus === 'blocked' ? 'مسدود' : 'فهرست‌شده'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#AAA0B4] leading-5">{s.description}</p>
                    <p className="text-[11px] text-amber-200/90">{s.notes}</p>
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-block text-[11px] text-[#9B6BE0] hover:underline"
                      dir="ltr"
                    >
                      {s.url}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 2. Copyright & License Checker */}
          {intelSub === 'copyright' && (
            <div className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <input value={chkTitle} onChange={(e) => setChkTitle(e.target.value)} placeholder="نام اثر..." className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]" />
                <select value={chkLicType} onChange={(e) => setChkLicType(e.target.value as RadioIntelLicenseType)} className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]">
                  {(Object.keys(RADIO_INTEL_LICENSE_LABELS) as RadioIntelLicenseType[]).map((k) => (
                    <option key={k} value={k}>{RADIO_INTEL_LICENSE_LABELS[k]}</option>
                  ))}
                </select>
                <input value={chkSourceUrl} onChange={(e) => setChkSourceUrl(e.target.value)} placeholder="نشانی منبع..." className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]" />
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                {[
                  { label: 'حق آهنگسازی', val: chkComp, set: setChkComp },
                  { label: 'حق شعر و متن', val: chkLyrics, set: setChkLyrics },
                  { label: 'حق اجرا', val: chkPerf, set: setChkPerf },
                  { label: 'حق ضبط صوتی', val: chkRec, set: setChkRec },
                ].map((f) => (
                  <label key={f.label} className="space-y-1 text-[11px] text-[#AAA0B4]">
                    <span>{f.label}</span>
                    <select value={f.val} onChange={(e) => f.set(e.target.value as RadioIntelRightStatus)} className="w-full rounded-xl bg-[#15121B] border border-[#382D42] px-2.5 py-2 text-xs text-[#F7F3FA]">
                      <option value="unknown">نامشخص</option>
                      <option value="public_domain">مالکیت عمومی</option>
                      <option value="licensed">دارای مجوز</option>
                      <option value="permission_granted">اجازه کتبی</option>
                      <option value="ai_original">تولید اختصاصی نوا</option>
                      <option value="restricted">محدود / دارای حق نشر</option>
                    </select>
                  </label>
                ))}
              </div>
              <input value={chkAttribution} onChange={(e) => setChkAttribution(e.target.value)} placeholder="متن ذکر نام پدیدآورنده..." className="w-full rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]" />
              <div className="flex flex-wrap gap-4 text-[11px] text-[#AAA0B4]">
                <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={chkPdWork} onChange={(e) => setChkPdWork(e.target.checked)} /><span>اثر در مالکیت عمومی</span></label>
                <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={chkPdRec} onChange={(e) => setChkPdRec(e.target.checked)} /><span>ضبط در مالکیت عمومی</span></label>
                <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={chkCommercial} onChange={(e) => setChkCommercial(e.target.checked)} /><span>استفاده تجاری</span></label>
                <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={chkEditing} onChange={(e) => setChkEditing(e.target.checked)} /><span>ویرایش و برش</span></label>
                <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={chkPermDoc} onChange={(e) => setChkPermDoc(e.target.checked)} /><span>اجازه کتبی مستند</span></label>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={busyId === 'chk-lic'}
                  onClick={async () => {
                    setBusyId('chk-lic');
                    try {
                      const res = await fetch('/api/admin/radio-intel/licenses/check', {
                        method: 'POST',
                        headers: authHeaders,
                        body: JSON.stringify({
                          licenseType: chkLicType,
                          compositionRights: chkComp,
                          lyricsRights: chkLyrics,
                          performanceRights: chkPerf,
                          recordingRights: chkRec,
                          publicDomainWork: chkPdWork,
                          publicDomainRecording: chkPdRec,
                          commercialUseAllowed: chkCommercial,
                          editingAllowed: chkEditing,
                          permissionDocumented: chkPermDoc,
                          sourceUrl: chkSourceUrl,
                          attributionText: chkAttribution,
                        }),
                      });
                      const json = await res.json();
                      setChkResult(json.compliance || null);
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-[#292131] hover:bg-[#382D42] border border-[#382D42] font-bold text-[#F7F3FA] cursor-pointer"
                >
                  ارزیابی هوشمند حق نشر
                </button>
                <button
                  type="button"
                  disabled={busyId === 'save-lic' || !chkTitle.trim()}
                  onClick={async () => {
                    setBusyId('save-lic');
                    setError(null);
                    try {
                      const res = await fetch('/api/admin/radio-intel/licenses', {
                        method: 'POST',
                        headers: authHeaders,
                        body: JSON.stringify({
                          workTitle: chkTitle.trim(),
                          licenseType: chkLicType,
                          compositionRights: chkComp,
                          lyricsRights: chkLyrics,
                          performanceRights: chkPerf,
                          recordingRights: chkRec,
                          publicDomainWork: chkPdWork,
                          publicDomainRecording: chkPdRec,
                          commercialUseAllowed: chkCommercial,
                          editingAllowed: chkEditing,
                          permissionDocumented: chkPermDoc,
                          sourceUrl: chkSourceUrl,
                          attributionText: chkAttribution,
                        }),
                      });
                      const json = await res.json();
                      if (!res.ok) throw new Error(json.error || 'ثبت سند مجوز ناموفق بود.');
                      setChkResult(json.compliance || null);
                      setChkTitle('');
                      await loadIntel();
                      setNotice('سند مجوز و نتیجه بررسی حقوقی در دفتر مجوزها ثبت شد.');
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'خطا در ثبت مجوز.');
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] disabled:opacity-40 font-bold text-white cursor-pointer"
                >
                  ثبت در دفتر مجوزها
                </button>
              </div>
              {chkResult && (
                <div className={`p-3.5 rounded-xl border space-y-2 ${chkResult.status === 'blocked' ? 'bg-rose-500/10 border-rose-500/35 text-rose-100' : chkResult.status === 'review_required' ? 'bg-amber-500/10 border-amber-500/35 text-amber-100' : 'bg-emerald-500/10 border-emerald-500/35 text-emerald-100'}`}>
                  <p className="font-bold">
                    وضعیت: {chkResult.status === 'blocked' ? 'مسدود — غیرمجاز برای پخش' : chkResult.status === 'review_required' ? 'نیازمند بازبینی انسانی' : 'مجاز و منطبق با قوانین پخش'}
                  </p>
                  {chkResult.blockers.map((b) => <p key={b} className="text-[11px]">• مانع: {b}</p>)}
                  {chkResult.warnings.map((w) => <p key={w} className="text-[11px]">• هشدار: {w}</p>)}
                </div>
              )}
            </div>
          )}

          {/* 3. Artist & Teacher Discovery */}
          {intelSub === 'artists' && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!artTitle.trim() || !artCreator.trim()) return;
                setBusyId('add-art');
                setError(null);
                try {
                  const res = await fetch('/api/admin/radio-intel/content', {
                    method: 'POST',
                    headers: authHeaders,
                    body: JSON.stringify({
                      title: artTitle.trim(),
                      creatorName: artCreator.trim(),
                      contactPageUrl: artUrl.trim(),
                      permissionNote: artNote.trim(),
                      kind: 'artist_exclusive',
                      isTeacherSubmission: true,
                      permissionRequested: true,
                    }),
                  });
                  const json = await res.json();
                  if (!res.ok) throw new Error(json.error || 'ثبت درخواست همکاری ناموفق بود.');
                  setArtTitle('');
                  setArtCreator('');
                  setArtUrl('');
                  setArtNote('');
                  await loadIntel();
                  setNotice('پرونده استاد یا هنرمند ثبت و برای دریافت و تایید اجازه کتبی ارسال شد.');
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'خطا در ثبت.');
                } finally {
                  setBusyId(null);
                }
              }}
              className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-3 text-xs"
            >
              <p className="text-[#AAA0B4] leading-6">
                ثبت استادان، آموزشگاه‌ها و هنرمندان همراه با نشانی رسمی تماس و یادداشت اجازه کتبی بازنشر. هیچ محتوایی پیش از ثبت اجازه کتبی منتشر نمی‌شود.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <input value={artTitle} onChange={(e) => setArtTitle(e.target.value)} placeholder="عنوان اثر یا دوره آموزشی..." className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]" />
                <input value={artCreator} onChange={(e) => setArtCreator(e.target.value)} placeholder="نام استاد یا هنرمند..." className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]" />
                <input value={artUrl} onChange={(e) => setArtUrl(e.target.value)} placeholder="صفحه رسمی تماس..." className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]" />
              </div>
              <textarea value={artNote} onChange={(e) => setArtNote(e.target.value)} rows={2} placeholder="یادداشت پیشنهاد همکاری و وضعیت اجازه کتبی..." className="w-full rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]" />
              <button type="submit" disabled={busyId === 'add-art'} className="px-4 py-2 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] text-white font-bold cursor-pointer">
                ثبت در فهرست استادان و هنرمندان
              </button>
              <div className="space-y-2 pt-2">
                {intel.content.filter((c) => c.isTeacherSubmission).map((c) => (
                  <div key={c.id} className="p-3 rounded-xl bg-[#15121B] border border-[#382D42] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#F7F3FA]">{c.title} — {c.creatorName}</p>
                      <p className="text-[11px] text-[#AAA0B4] mt-0.5">{c.permissionNote || 'در انتظار ثبت اجازه کتبی'}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#292131] text-[10px] text-[#F0A7C8]">
                      {c.permissionGranted ? 'اجازه کتبی ثبت شده' : 'در انتظار اجازه'}
                    </span>
                  </div>
                ))}
              </div>
            </form>
          )}

          {/* 4. AI Educational Studio (19 topics) */}
          {intelSub === 'edu_studio' && (
            <div className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-3 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                <select value={eduTopicId} onChange={(e) => setEduTopicId(e.target.value)} className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]">
                  {EDUCATIONAL_TOPICS.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                </select>
                <select value={eduSpeakerId} onChange={(e) => setEduSpeakerId(e.target.value)} className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]">
                  {intel.speakers.map((sp) => <option key={sp.id} value={sp.id}>{sp.name} — {sp.roleTitle}</option>)}
                </select>
                <input value={eduFocus} onChange={(e) => setEduFocus(e.target.value)} placeholder="تمرکز یا زاویه دلخواه..." className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]" />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-[11px] text-[#AAA0B4]">
                  <input type="checkbox" checked={eduGenAudio} onChange={(e) => setEduGenAudio(e.target.checked)} />
                  <span>تولید هم‌زمان فایل صوتی و کنترل کیفیت خودکار (نیازمند فعال بودن کلید هوش مصنوعی سرور)</span>
                </label>
                <button
                  type="button"
                  disabled={busyId === 'gen-edu'}
                  onClick={async () => {
                    setBusyId('gen-edu');
                    setError(null);
                    try {
                      const res = await fetch('/api/admin/radio-intel/studio/educational', {
                        method: 'POST',
                        headers: authHeaders,
                        body: JSON.stringify({ topicId: eduTopicId, customFocus: eduFocus.trim(), speakerId: eduSpeakerId, generateAudio: eduGenAudio }),
                      });
                      const json = await res.json();
                      if (!res.ok) throw new Error(json.error || 'تولید برنامه آموزشی ناموفق بود.');
                      setEduFocus('');
                      await loadIntel();
                      setNotice(json.audioError ? `متن ذخیره شد اما تولید صوت ناموفق بود: ${json.audioError}` : 'برنامه آموزشی ساخته شد و به مرکز تایید ارسال گردید.');
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'خطا در تولید.');
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] text-white font-bold cursor-pointer"
                >
                  {busyId === 'gen-edu' ? 'در حال تولید...' : 'تولید برنامه آموزشی'}
                </button>
              </div>
              <div className="space-y-2">
                {intel.scripts.filter((s) => s.mode === 'educational').map((sc) => (
                  <div key={sc.id} className="p-3.5 rounded-xl bg-[#15121B] border border-[#382D42] space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#F7F3FA]">{sc.title}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#292131] text-[#F0A7C8]">{sc.speakers.join('، ')}</span>
                    </div>
                    <p className="text-[11px] text-[#AAA0B4] whitespace-pre-line max-h-36 overflow-y-auto leading-6">{sc.scriptText}</p>
                    {sc.uncertainClaims.length > 0 && (
                      <p className="text-[11px] text-amber-200">نیازمند بازبینی انسانی: {sc.uncertainClaims.join(' | ')}</p>
                    )}
                    {sc.audioUrl && (
                      <audio controls className="w-full h-9" src={sc.audioUrl} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. AI Talk Show Studio (7 formats) */}
          {intelSub === 'talk_studio' && (
            <div className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-3 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <select value={talkFormatId} onChange={(e) => setTalkFormatId(e.target.value)} className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]">
                  {TALK_SHOW_FORMATS.map((f) => <option key={f.id} value={f.id}>{f.label} — {f.description}</option>)}
                </select>
                <input value={talkTopic} onChange={(e) => setTalkTopic(e.target.value)} placeholder="موضوع گفت‌وگوی چندنفره..." className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]" />
              </div>
              <div className="flex flex-wrap gap-2">
                {intel.speakers.map((sp) => {
                  const active = talkSpeakerIds.includes(sp.id);
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => setTalkSpeakerIds((prev) => active ? prev.filter((x) => x !== sp.id) : [...prev, sp.id].slice(-3))}
                      className={`px-3 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer ${active ? 'bg-[#9B6BE0]/25 border-[#9B6BE0] text-[#F7F3FA]' : 'bg-[#15121B] border-[#382D42] text-[#AAA0B4]'}`}
                    >
                      {sp.name} ({sp.roleTitle})
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-[11px] text-[#AAA0B4]">
                  <input type="checkbox" checked={talkGenAudio} onChange={(e) => setTalkGenAudio(e.target.checked)} />
                  <span>تولید گفت‌وگوی صوتی چندنفره بدون هم‌پوشانی صدا</span>
                </label>
                <button
                  type="button"
                  disabled={busyId === 'gen-talk'}
                  onClick={async () => {
                    setBusyId('gen-talk');
                    setError(null);
                    try {
                      const res = await fetch('/api/admin/radio-intel/studio/talkshow', {
                        method: 'POST',
                        headers: authHeaders,
                        body: JSON.stringify({ formatId: talkFormatId, topic: talkTopic.trim(), speakerIds: talkSpeakerIds, generateAudio: talkGenAudio }),
                      });
                      const json = await res.json();
                      if (!res.ok) throw new Error(json.error || 'تولید گفت‌وگو ناموفق بود.');
                      setTalkTopic('');
                      await loadIntel();
                      setNotice(json.audioError ? `متن گفت‌وگو ذخیره شد اما تولید صوت ناموفق بود: ${json.audioError}` : 'گفت‌وگوی چندنفره ساخته شد و در مرکز تایید قرار گرفت.');
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'خطا در تولید.');
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-[#D66BA6] hover:bg-[#c55994] text-white font-bold cursor-pointer"
                >
                  {busyId === 'gen-talk' ? 'در حال تولید...' : 'ساخت گفت‌وگوی چندنفره'}
                </button>
              </div>
              <div className="space-y-2">
                {intel.scripts.filter((s) => s.mode === 'talk_show').map((sc) => (
                  <div key={sc.id} className="p-3.5 rounded-xl bg-[#15121B] border border-[#382D42] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#F7F3FA]">{sc.title}</span>
                      <span className="text-[10px] text-[#F0A7C8]">{sc.speakers.join(' و ')}</span>
                    </div>
                    <p className="text-[11px] text-[#AAA0B4] whitespace-pre-line max-h-40 overflow-y-auto leading-6">{sc.scriptText}</p>
                    {sc.audioUrl && <audio controls className="w-full h-9" src={sc.audioUrl} />}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 6. Audio Processing Studio */}
          {intelSub === 'processing' && (
            <div className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {AUDIO_PROCESSING_PRESETS.map((pr) => (
                  <div key={pr.id} className={`p-3.5 rounded-xl border ${qcPreset === pr.id ? 'bg-[#292131] border-[#9B6BE0]' : 'bg-[#15121B] border-[#382D42]'} space-y-1.5`}>
                    <p className="font-bold text-[#F7F3FA]">{pr.label}</p>
                    <p className="text-[11px] text-[#AAA0B4] leading-5">{pr.eqNote}</p>
                    <p className="text-[10px] text-[#F0A7C8]">هدف بلندی: {pr.targetRmsDb} دسی‌بل · حداقل نسبت سیگنال به نویز: {pr.minSnrDb} دسی‌بل</p>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <select value={qcPreset} onChange={(e) => setQcPreset(e.target.value)} className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]">
                  {AUDIO_PROCESSING_PRESETS.map((pr) => <option key={pr.id} value={pr.id}>{pr.label}</option>)}
                </select>
                <select value={qcTargetId} onChange={(e) => setQcTargetId(e.target.value)} className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]">
                  <option value="">انتخاب فایل تولیدشده برای بررسی...</option>
                  {intel.scripts.filter((s) => s.audioUrl).map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                </select>
                <button
                  type="button"
                  disabled={!qcTargetId || busyId === 'run-qc'}
                  onClick={async () => {
                    setBusyId('run-qc');
                    setError(null);
                    try {
                      const res = await fetch('/api/admin/radio-intel/quality-check', {
                        method: 'POST',
                        headers: authHeaders,
                        body: JSON.stringify({ targetId: qcTargetId, presetId: qcPreset }),
                      });
                      const json = await res.json();
                      if (!res.ok) throw new Error(json.error || 'بررسی کیفیت ناموفق بود.');
                      await loadIntel();
                      setNotice('تحلیل واقعی بلندی، نویز، اعوجاج و سکوت فایل صوتی ثبت شد.');
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'خطا در کنترل کیفیت.');
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] disabled:opacity-40 text-white font-bold cursor-pointer"
                >
                  اجرای کنترل کیفیت
                </button>
              </div>
            </div>
          )}

          {/* 7. Production Queue */}
          {intelSub === 'queue' && (
            <div className="space-y-2 text-xs">
              {intel.scripts.length === 0 && (intel.productionJobs || []).length === 0 ? (
                <div className="p-8 rounded-2xl bg-[#211B29] border border-[#382D42] text-center text-[#AAA0B4]">
                  صف تولید خالی است؛ از استودیو آموزشی یا گفت‌وگو برنامه جدید بسازید.
                </div>
              ) : (
                intel.scripts.map((sc) => (
                  <div key={sc.id} className="p-3.5 rounded-xl bg-[#211B29] border border-[#382D42] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#F7F3FA]">{sc.title}</p>
                      <p className="text-[11px] text-[#AAA0B4] mt-0.5">نوع: {sc.mode === 'talk_show' ? 'گفت‌وگوی چندنفره' : 'برنامه آموزشی'} · گویندگان: {sc.speakers.join('، ')}</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-[#15121B] border border-[#382D42] text-[10px] font-bold text-[#F0A7C8]">{sc.status}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 8. Quality Control History */}
          {intelSub === 'qc' && (
            <div className="space-y-2 text-xs">
              {intel.qualityChecks.length === 0 ? (
                <div className="p-8 rounded-2xl bg-[#211B29] border border-[#382D42] text-center text-[#AAA0B4]">
                  هنوز گزارش کنترل کیفیت صوت ثبت نشده است.
                </div>
              ) : (
                intel.qualityChecks.map((qc) => (
                  <div key={qc.id} className="p-4 rounded-xl bg-[#211B29] border border-[#382D42] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#F7F3FA]">{qc.targetTitle}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${qc.passed ? 'bg-emerald-500/15 text-emerald-300' : 'bg-rose-500/15 text-rose-300'}`}>
                        {qc.passed ? 'قبول شده برای پخش' : 'رد شده — نیازمند اصلاح'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#AAA0B4]">
                      مدت: {qc.durationSeconds} ثانیه · بلندی: {qc.rmsDb} دسی‌بل · سقف اوج: {qc.peakDb} دسی‌بل · نسبت سیگنال به نویز: {qc.estimatedSnrDb} · بریدگی: {qc.clippingRatioPct}% · سکوت: {qc.silenceRatioPct}%
                    </p>
                    {qc.issues.map((iss) => <p key={iss} className="text-[11px] text-rose-200">• {iss}</p>)}
                    {qc.recommendations.map((rec) => <p key={rec} className="text-[11px] text-[#F0A7C8]">• {rec}</p>)}
                  </div>
                ))
              )}
            </div>
          )}

          {/* 9. Radio Archive */}
          {intelSub === 'archive' && (
            <div className="space-y-2 text-xs">
              {intel.content.length === 0 && intel.scripts.filter((s) => s.status === 'approved' || s.status === 'published').length === 0 ? (
                <div className="p-8 rounded-2xl bg-[#211B29] border border-[#382D42] text-center text-[#AAA0B4]">
                  آرشیو هنوز خالی است؛ هیچ فایل صوتی جعلی یا تاییدنشده نمایش داده نمی‌شود.
                </div>
              ) : (
                intel.content.map((c) => (
                  <div key={c.id} className="p-3.5 rounded-xl bg-[#211B29] border border-[#382D42] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#F7F3FA]">{c.title}</p>
                      <p className="text-[11px] text-[#AAA0B4]">{RADIO_INTEL_CONTENT_LABELS[c.kind]} · {c.creatorName || 'منبع داخلی'}</p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#15121B] text-[10px] text-[#F0A7C8]">کیفیت: {c.qualityStatus === 'passed' ? 'قبول' : c.qualityStatus === 'failed' ? 'رد' : 'بررسی‌نشده'}</span>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 10. Smart Radio Scheduler */}
          {intelSub === 'smart_schedule' && (
            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-2xl bg-[#211B29] border border-[#382D42] flex flex-wrap items-center gap-2.5">
                <select value={planKind} onChange={(e) => setPlanKind(e.target.value as RadioSchedulePlanKind)} className="rounded-xl bg-[#15121B] border border-[#382D42] px-3 py-2 text-[#F7F3FA]">
                  <option value="daily">جدول پخش روزانه</option>
                  <option value="two_hour">برنامه ویژه دو ساعته</option>
                  <option value="weekly">جدول پخش هفتگی</option>
                </select>
                <button
                  type="button"
                  disabled={busyId === 'gen-sched'}
                  onClick={async () => {
                    setBusyId('gen-sched');
                    setError(null);
                    try {
                      const res = await fetch('/api/admin/radio-intel/scheduler/generate', {
                        method: 'POST',
                        headers: authHeaders,
                        body: JSON.stringify({ planKind }),
                      });
                      const json = await res.json();
                      if (!res.ok) throw new Error(json.error || 'تولید جدول پخش ناموفق بود.');
                      await loadIntel();
                      setNotice(`جدول پخش ساخته شد (${json.fallbackCount || 0} نوبت رزرو به دلیل کمبود محتوای تاییدشده).`);
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'خطا در زمان‌بندی.');
                    } finally {
                      setBusyId(null);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] text-white font-bold cursor-pointer"
                >
                  ساخت هوشمند جدول پخش
                </button>
              </div>
              <div className="space-y-2">
                {intel.programs.map((p) => (
                  <div key={p.id} className="p-3.5 rounded-xl bg-[#211B29] border border-[#382D42] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#F7F3FA]">{p.title} — {p.itemTitle}</p>
                      <p className="text-[11px] text-[#AAA0B4] mt-0.5">
                        {PERSIAN_WEEKDAYS[p.dayOfWeek]} · ساعت {formatScheduleTime(p.startMinute)} · {p.durationMinutes} دقیقه · {RADIO_INTEL_CONTENT_LABELS[p.contentKind]}
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.isFallback ? 'bg-amber-500/15 text-amber-200' : 'bg-emerald-500/15 text-emerald-300'}`}>
                      {p.isFallback ? 'رزرو (نیازمند محتوای مجاز)' : 'آماده پخش'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 11. License Registry */}
          {intelSub === 'license_registry' && (
            <div className="space-y-2 text-xs">
              {intel.licenses.length === 0 ? (
                <div className="p-8 rounded-2xl bg-[#211B29] border border-[#382D42] text-center text-[#AAA0B4]">
                  هنوز سندی در دفتر مجوزهای هوشمند ثبت نشده است.
                </div>
              ) : (
                intel.licenses.map((lic) => (
                  <div key={lic.id} className="p-3.5 rounded-xl bg-[#211B29] border border-[#382D42] flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-bold text-[#F7F3FA]">{lic.workTitle}</p>
                      <p className="text-[11px] text-[#AAA0B4] mt-0.5">{RADIO_INTEL_LICENSE_LABELS[lic.licenseType]} · {lic.attributionText || 'بدون متن ارجاع'}</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${lic.complianceStatus === 'compliant' ? 'bg-emerald-500/15 text-emerald-300' : lic.complianceStatus === 'review_required' ? 'bg-amber-500/15 text-amber-200' : 'bg-rose-500/15 text-rose-300'}`}>
                      {lic.complianceStatus === 'compliant' ? 'مجاز' : lic.complianceStatus === 'review_required' ? 'نیازمند بررسی' : 'مسدود'}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 12. Approval Center */}
          {intelSub === 'approvals' && (
            <div className="space-y-2.5 text-xs">
              {intel.approvals.length === 0 ? (
                <div className="p-8 rounded-2xl bg-[#211B29] border border-[#382D42] text-center text-[#AAA0B4]">
                  موردی در صف تایید نهایی قرار ندارد.
                </div>
              ) : (
                intel.approvals.map((ap) => (
                  <div key={ap.id} className="p-4 rounded-xl bg-[#211B29] border border-[#382D42] flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <p className="font-bold text-[#F7F3FA]">{ap.title}</p>
                      <p className="text-[11px] text-[#AAA0B4]">{ap.summary}</p>
                      <div className="flex flex-wrap gap-1.5 text-[10px]">
                        <span className={`px-2 py-0.5 rounded-full ${ap.licenseStatus === 'blocked' ? 'bg-rose-500/15 text-rose-300' : 'bg-emerald-500/15 text-emerald-300'}`}>مجوز: {ap.licenseStatus === 'blocked' ? 'مسدود' : ap.licenseStatus === 'compliant' ? 'تاییدشده' : 'نیازمند بررسی'}</span>
                        <span className={`px-2 py-0.5 rounded-full ${ap.qualityStatus === 'failed' ? 'bg-rose-500/15 text-rose-300' : ap.qualityStatus === 'passed' ? 'bg-emerald-500/15 text-emerald-300' : 'bg-[#15121B] text-[#AAA0B4]'}`}>کیفیت: {ap.qualityStatus === 'passed' ? 'قبول' : ap.qualityStatus === 'failed' ? 'رد' : 'بررسی‌نشده'}</span>
                      </div>
                    </div>
                    {ap.status === 'pending' ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === `aprv-${ap.id}` || ap.licenseStatus === 'blocked' || ap.qualityStatus === 'failed'}
                          onClick={async () => {
                            setBusyId(`aprv-${ap.id}`);
                            setError(null);
                            try {
                              const res = await fetch(`/api/admin/radio-intel/approvals/${encodeURIComponent(ap.id)}/decide`, {
                                method: 'POST',
                                headers: authHeaders,
                                body: JSON.stringify({ decision: 'approve' }),
                              });
                              const json = await res.json();
                              if (!res.ok) throw new Error(json.error || 'تایید ممکن نبود.');
                              await loadIntel();
                              setNotice('محتوا توسط مدیر تایید شد و مجاز به قرارگیری در جدول پخش است.');
                            } catch (err) {
                              setError(err instanceof Error ? err.message : 'خطا.');
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-bold cursor-pointer"
                        >
                          تایید نهایی
                        </button>
                        <button
                          type="button"
                          disabled={busyId === `aprv-${ap.id}`}
                          onClick={async () => {
                            setBusyId(`aprv-${ap.id}`);
                            try {
                              await fetch(`/api/admin/radio-intel/approvals/${encodeURIComponent(ap.id)}/decide`, {
                                method: 'POST',
                                headers: authHeaders,
                                body: JSON.stringify({ decision: 'reject' }),
                              });
                              await loadIntel();
                            } finally {
                              setBusyId(null);
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl bg-rose-600/80 hover:bg-rose-600 text-white font-bold cursor-pointer"
                        >
                          رد کردن
                        </button>
                      </div>
                    ) : (
                      <span className="px-2.5 py-1 rounded-full bg-[#15121B] text-[10px] font-bold text-[#F0A7C8]">
                        {ap.status === 'approved' ? 'تاییدشده' : 'ردشده'}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
