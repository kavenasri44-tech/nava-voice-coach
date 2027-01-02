import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  FileJson,
  OctagonX,
  Play,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import {
  LEXICON_CATEGORY_LABELS,
  LexiconCategory,
  PERSIAN_DIALECTS,
} from '../../shared/persianLexicon';
import {
  PRONUNCIATION_ORIGIN_LABELS,
  PRONUNCIATION_STYLE_LABELS,
  PronunciationOriginType,
  PronunciationStyle,
} from '../../shared/pronunciationEngine';

interface SearchEntrySummary {
  id: string;
  slug: string;
  headword: string;
  diacriticizedHeadword: string;
  category: LexiconCategory;
  categoryLabel: string;
  partOfSpeech: string;
  domainTag: string;
  summaryDefinition: string;
  dialectCode: string;
  dataTier: 'sample_fixture' | 'verified_canonical';
  verificationLabel: 'تأییدشده' | 'تأییدنشده';
  discrepancyCount: number;
  sourceCount: number;
  pronunciationCount: number;
  previewPronunciations: Array<{
    style: PronunciationStyle;
    dialectCode: string;
    ipa: string;
    formattedSyllables: string;
    verificationLabel: 'تأییدشده' | 'تأییدنشده';
    originType: PronunciationOriginType;
  }>;
  permalink: string;
  canonicalProductionUrl: string;
}

interface AudioDisclosureDetail {
  id: string;
  url: string;
  sourceType: 'human_recording' | 'ai_tts';
  sourceLabel: string;
  speakerName: string;
  isFictionalAiVoice: boolean;
  isSyntheticTestFixture: boolean;
  dialectCode: string;
  mimeType: string;
  durationSeconds: number;
  sampleRate: number;
  licenseLabel: string;
  sourceAttribution: string;
  consentDocumented: boolean;
  qualityStatus: 'passed';
  approvalStatus: 'approved';
  version: number;
}

interface AudioBankSummaryData {
  totalAssets: number;
  humanRecordingCount: number;
  aiTtsCount: number;
  approvedCount: number;
  pendingCount: number;
  qcPassedCount: number;
  totalPronunciationVariants: number;
  variantsWithApprovedAudio: number;
  coveragePercent: number;
  paidExternalTtsEnabled: boolean;
  sandboxNotice?: string | null;
}

interface PronunciationDetail {
  id: string;
  style: PronunciationStyle;
  dialectCode: string;
  diacriticizedForm: string;
  ipa: string;
  syllables: string[];
  formattedSyllables: string;
  primaryStressIndex: number;
  secondaryStressIndex: number | null;
  homographGroupId: string | null;
  disambiguationCue: string;
  originType: PronunciationOriginType;
  verificationLabel: 'تأییدشده' | 'تأییدنشده';
  verifiedBy: string | null;
  preferredAudioUrl: string | null;
  preferredAudioMeta?: AudioDisclosureDetail | null;
}

interface SourceCitationDetail {
  id: string;
  sourceTitle: string;
  authorOrInstitution: string;
  editionOrVersion: string;
  pageOrLocator: string;
  sourceUrl: string;
  verifiedDate: string;
  usageRight: string;
  verbatimCopyUsed: boolean;
  notes: string;
}

interface DiscrepancyDetail {
  id: string;
  field: string;
  summary: string;
  status: string;
  resolutionNote: string;
  positions: Array<{
    citationId: string;
    sourceTitle: string;
    claimedValue: string;
    note: string;
  }>;
}

interface EntryDetailPayload {
  id: string;
  slug: string;
  headword: string;
  diacriticizedHeadword: string;
  category: LexiconCategory;
  partOfSpeech: string;
  domainTag: string;
  definitions: string[];
  etymology: string;
  rootNote: string;
  usageNotes: string;
  examples: Array<{ sentence: string; register: string; note?: string }>;
  relatedTerms: string[];
  synonyms: string[];
  antonyms: string[];
  dialectCode: string;
  dataTier: 'sample_fixture' | 'verified_canonical';
  verificationLabel: 'تأییدشده' | 'تأییدنشده';
  sandboxNotice?: string | null;
  meaningComparisonNote: string;
  sourceCitations: SourceCitationDetail[];
  discrepancies: DiscrepancyDetail[];
  pronunciationsByRegister: Record<PronunciationStyle, PronunciationDetail[]>;
  version: number;
  updatedAt: string;
  permalink: string;
  canonicalProductionUrl: string;
  attribution: {
    sourceName: string;
    provider: string;
    canonicalUrl: string;
    apiEndpoint: string;
    license: string;
    attributionText: string;
    citationPolicy: string;
    developerDocsPath: string;
  };
}

interface ReferenceSourceItem {
  id: string;
  title: string;
  authorOrInstitution: string;
  officialUrl: string;
  verbatimCopyAllowed: boolean;
  scholarlyNote: string;
}

interface ControlCenterAuditRow {
  id: string;
  at: string;
  action: string;
  actor: string;
  reason: string;
  outcome: 'allowed' | 'blocked' | 'updated';
}

interface ControlCenterSnapshotData {
  state: {
    killSwitchActive: boolean;
    killSwitchReason: string;
    killSwitchUpdatedAt: string | null;
    killSwitchUpdatedBy: string | null;
    dailyBudgetCapUsd: number;
    spentTodayUsd: number;
    estimatedNextRunCostUsd: number;
    maxEpisodesPerDay: number;
    episodesProducedToday: number;
    paidExternalServicesEnabled: boolean;
    cronLiveEnabled: boolean;
    productionApproved: boolean;
    blockedOperationsCount: number;
    successfulDryCyclesCount: number;
    lastDryCycleAt: string | null;
    auditLog: ControlCenterAuditRow[];
  };
  safety: {
    allowed: boolean;
    killSwitchActive: boolean;
    budgetExceeded: boolean;
    episodeCapReached: boolean;
    remainingBudgetUsd: number;
    blockers: string[];
  };
  dailyPlan: {
    dateKey: string;
    totalSlots: number;
    filledApprovedSlots: number;
    fallbackReserveSlots: number;
    programCoverageCount: number;
    dryRun: boolean;
    externalCallsEnabled: boolean;
    paidTtsTriggered: boolean;
    cronLiveEnabled: boolean;
    slots: Array<{
      slotIndex: number;
      timeLabel: string;
      programId: string;
      programTitle: string;
      durationMinutes: number;
      episodeTitle: string;
      isFallback: boolean;
      fallbackReason: string;
    }>;
  };
  audioSummary: {
    totalAssets: number;
    humanRecordings: number;
    aiGeneratedAssets: number;
    approvedPublicAssets: number;
    pendingReviewAssets: number;
    sampleFixtureAssets: number;
    totalEstimatedCostUsd: number;
  } | null;
  cronBlueprint: Array<{
    id: string;
    cronExpressionUtc: string;
    description: string;
    liveDeployed: boolean;
  }>;
  stageBoundaries: {
    isolatedOnly: boolean;
    priorStagesProductionApproved: boolean;
    liveDeploymentEnabled: boolean;
    cronLiveEnabled: boolean;
    paidExternalServicesEnabled: boolean;
    notice: string;
  };
}

const AUDIT_ACTION_LABELS_FA: Record<string, string> = {
  kill_switch_enabled: 'فعال‌سازی کلید توقف اضطراری',
  kill_switch_disabled: 'غیرفعال‌سازی کلید توقف اضطراری',
  budget_config_updated: 'تغییر سقف بودجه و تولید',
  dry_cycle_executed: 'اجرای آزمایشی چرخهٔ روزانه',
  operation_blocked_by_kill_switch: 'مسدودشده توسط کلید توقف اضطراری',
  operation_blocked_by_budget: 'مسدودشده توسط سقف بودجه',
  operation_blocked_by_episode_cap: 'مسدودشده توسط سقف تولید روزانه',
  state_reset: 'بازنشانی حالت آزمایشی',
};

const AUDIT_OUTCOME_LABELS_FA: Record<'allowed' | 'blocked' | 'updated', string> = {
  allowed: 'مجاز',
  blocked: 'متوقف‌شده',
  updated: 'ثبت تغییر',
};

interface LexiconPublicPageProps {
  initialSlug: string | null;
  viewMode?: 'lexicon' | 'control-center';
  onNavigatePath: (path: string) => void;
  onBackToStudio: () => void;
}

const REGISTER_ORDER: PronunciationStyle[] = [
  'standard',
  'colloquial',
  'dialect',
  'literary',
  'technical',
];

const DIALECT_LABEL_MAP = new Map<string, string>(PERSIAN_DIALECTS.map((d) => [d.code, d.label]));

const DISCREPANCY_STATUS_FA: Record<string, string> = {
  open: 'باز — نیازمند بررسی',
  specialist_review: 'در دست بررسی متخصص',
  consensus_recorded: 'اجماع علمی ثبت‌شده',
  dual_view_published: 'انتشار شفاف دو دیدگاه',
};

const POS_LABELS_FA: Record<string, string> = {
  noun: 'اسم',
  verb: 'فعل',
  adjective: 'صفت',
  adverb: 'قید',
  pronoun: 'ضمیر',
  preposition: 'حرف اضافه',
  conjunction: 'حرف ربط',
  interjection: 'شبه جمله',
  phrase: 'عبارت',
  idiom: 'اصطلاح',
  music_term: 'اصطلاح موسیقی',
};

function isSafeHttpLink(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeAudioUrl(raw: string): boolean {
  const trimmed = (raw || '').trim();
  if (trimmed.startsWith('/api/v1/lexicon/audio/') && !trimmed.includes('..') && !trimmed.includes('\\')) {
    return true;
  }
  return isSafeHttpLink(trimmed);
}

export default function LexiconPublicPage({
  initialSlug,
  viewMode = 'lexicon',
  onNavigatePath,
  onBackToStudio,
}: LexiconPublicPageProps) {
  const isControlCenter = viewMode === 'control-center';
  const [slug, setSlug] = useState<string | null>(initialSlug);
  const [previewSamples, setPreviewSamples] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('preview_samples') === '1';
  });

  // Stage 7 isolated Control Center state (admin-only: requests carry the radio admin Bearer token)
  const [ccToken, setCcToken] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try { return window.sessionStorage.getItem('nava_cc_admin_token'); } catch { return null; }
  });
  const [ccPassword, setCcPassword] = useState('');
  const [ccAuthError, setCcAuthError] = useState<string | null>(null);
  const [ccAuthBusy, setCcAuthBusy] = useState(false);
  const ccAuthHeaders = (extra?: Record<string, string>): Record<string, string> => ({
    ...(extra || {}),
    ...(ccToken ? { Authorization: `Bearer ${ccToken}` } : {}),
  });
  const ccHandleUnauthorized = (res: Response): boolean => {
    if (res.status !== 401) return false;
    try { window.sessionStorage.removeItem('nava_cc_admin_token'); } catch { /* ignore */ }
    setCcToken(null);
    setCcSnapshot(null);
    return true;
  };
  const handleCcLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setCcAuthBusy(true);
    setCcAuthError(null);
    try {
      const res = await fetch('/api/radio/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: ccPassword }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.token) {
        setCcAuthError(json?.error || 'ورود مدیر ناموفق بود.');
        return;
      }
      try { window.sessionStorage.setItem('nava_cc_admin_token', json.token); } catch { /* ignore */ }
      setCcPassword('');
      setCcToken(json.token);
    } catch {
      setCcAuthError('ارتباط با سرور برقرار نشد.');
    } finally {
      setCcAuthBusy(false);
    }
  };

  const [ccSnapshot, setCcSnapshot] = useState<ControlCenterSnapshotData | null>(null);
  const [ccLoading, setCcLoading] = useState(false);
  const [ccBusy, setCcBusy] = useState(false);
  const [ccError, setCcError] = useState<string | null>(null);
  const [ccDate, setCcDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [killReasonInput, setKillReasonInput] = useState('');
  const [capInput, setCapInput] = useState('0.50');
  const [spentInput, setSpentInput] = useState('0.00');
  const [estCostInput, setEstCostInput] = useState('0.00');
  const [maxEpInput, setMaxEpInput] = useState('6');
  const [prodEpInput, setProdEpInput] = useState('0');
  const [slotFilter, setSlotFilter] = useState<'all' | 'fallback' | 'approved'>('all');
  const [liveTestResult, setLiveTestResult] = useState<{
    label: string;
    status: number;
    ok: boolean;
    message: string;
  } | null>(null);

  // Search view state
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('');
  const [dialect, setDialect] = useState<string>('');
  const [searchResults, setSearchResults] = useState<SearchEntrySummary[]>([]);
  const [searchTotal, setSearchTotal] = useState(0);
  const [pendingReviewCount, setPendingReviewCount] = useState<number | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [searchNote, setSearchNote] = useState<string | null>(null);
  const [sandboxNotice, setSandboxNotice] = useState<string | null>(null);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [sources, setSources] = useState<ReferenceSourceItem[]>([]);
  const [audioSummary, setAudioSummary] = useState<AudioBankSummaryData | null>(null);

  // Detail view state
  const [entry, setEntry] = useState<EntryDetailPayload | null>(null);
  const [loadingEntry, setLoadingEntry] = useState(false);
  const [entryError, setEntryError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Stage 5 dual-host radio preview state
  const [radioFormat, setRadioFormat] = useState<'word_of_the_day' | 'pronunciation_clinic' | 'etymology_and_dialect'>('word_of_the_day');
  const [radioPreview, setRadioPreview] = useState<{
    title: string;
    programTitle: string;
    readyForBroadcast: boolean;
    broadcastBlockers: string[];
    sandboxNotice?: string | null;
    pipeline: {
      estimatedDurationSeconds: number;
      externalCallsEnabled: boolean;
      aiDisclosureText: string;
      turns: Array<{
        index: number;
        speaker: 'ostad_nava' | 'navachi';
        speakerName: string;
        voiceId: string;
        preparedTextForTts: string;
        audioClipHints: string[];
      }>;
    };
  } | null>(null);
  const [loadingRadioPreview, setLoadingRadioPreview] = useState(false);
  const [radioPreviewError, setRadioPreviewError] = useState<string | null>(null);

  useEffect(() => {
    setSlug(initialSlug);
  }, [initialSlug]);

  useEffect(() => {
    let active = true;
    fetch('/api/v1/lexicon/sources')
      .then((r) => r.json())
      .then((json) => {
        if (active && json?.ok && Array.isArray(json.data?.sources)) {
          setSources(json.data.sources);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const sp = previewSamples ? '?preview_samples=1' : '';
    fetch(`/api/v1/lexicon/audio/summary${sp}`)
      .then((r) => r.json())
      .then((json) => {
        if (active && json?.ok && json.data) {
          setAudioSummary(json.data as AudioBankSummaryData);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [previewSamples]);

  const runSearch = useCallback(
    async (opts?: { q?: string; cat?: string; dial?: string; preview?: boolean }) => {
      const qVal = opts?.q ?? query;
      const catVal = opts?.cat ?? category;
      const dialVal = opts?.dial ?? dialect;
      const prevVal = opts?.preview ?? previewSamples;

      setLoadingSearch(true);
      setSearchError(null);
      try {
        const sp = new URLSearchParams();
        if (qVal.trim()) sp.set('q', qVal.trim());
        if (catVal) sp.set('category', catVal);
        if (dialVal) sp.set('dialect', dialVal);
        if (prevVal) sp.set('preview_samples', '1');
        sp.set('limit', '50');

        const res = await fetch(`/api/v1/lexicon/search?${sp.toString()}`);
        const json = await res.json();
        if (!res.ok || !json?.ok) {
          setSearchError(json?.error || 'دریافت نتایج جست‌وجو ناموفق بود.');
          setSearchResults([]);
          setSearchTotal(0);
          return;
        }
        setSearchResults(Array.isArray(json.data) ? json.data : []);
        setSearchTotal(Number(json.meta?.total || 0));
        setPendingReviewCount(typeof json.meta?.pendingReviewCount === 'number' ? json.meta.pendingReviewCount : null);
        setSearchNote(json.meta?.note || null);
        setSandboxNotice(json.meta?.sandboxNotice || null);
      } catch {
        setSearchError('ارتباط با سرویس فرهنگ فارسی برقرار نشد.');
      } finally {
        setLoadingSearch(false);
      }
    },
    [query, category, dialect, previewSamples]
  );

  useEffect(() => {
    if (!slug) {
      runSearch();
    }
  }, [slug, previewSamples, category, dialect, runSearch]);

  const loadMoreResults = useCallback(async () => {
    setLoadingMore(true);
    try {
      const sp = new URLSearchParams();
      if (query.trim()) sp.set('q', query.trim());
      if (category) sp.set('category', category);
      if (dialect) sp.set('dialect', dialect);
      if (previewSamples) sp.set('preview_samples', '1');
      sp.set('limit', '50');
      sp.set('offset', String(searchResults.length));
      const res = await fetch(`/api/v1/lexicon/search?${sp.toString()}`);
      const json = await res.json();
      if (res.ok && json?.ok && Array.isArray(json.data)) {
        setSearchResults((prev) => [...prev, ...json.data]);
        setSearchTotal(Number(json.meta?.total || 0));
      }
    } catch {
      // keep the results already shown
    } finally {
      setLoadingMore(false);
    }
  }, [query, category, dialect, previewSamples, searchResults.length]);

  useEffect(() => {
    if (!slug) {
      setEntry(null);
      setEntryError(null);
      setRadioPreview(null);
      setRadioPreviewError(null);
      return;
    }
    setRadioPreview(null);
    setRadioPreviewError(null);
    let active = true;
    setLoadingEntry(true);
    setEntryError(null);
    const sp = previewSamples ? '?preview_samples=1' : '';
    fetch(`/api/v1/lexicon/entries/${encodeURIComponent(slug)}${sp}`)
      .then(async (res) => ({ status: res.status, json: await res.json() }))
      .then(({ status, json }) => {
        if (!active) return;
        if (status >= 400 || !json?.ok || !json?.data) {
          setEntry(null);
          setEntryError(json?.error || 'مدخل مورد نظر یافت نشد.');
          return;
        }
        setEntry(json.data as EntryDetailPayload);
      })
      .catch(() => {
        if (active) setEntryError('دریافت اطلاعات مدخل ناموفق بود.');
      })
      .finally(() => {
        if (active) setLoadingEntry(false);
      });
    return () => {
      active = false;
    };
  }, [slug, previewSamples]);

  const syncBudgetInputs = useCallback((snap: ControlCenterSnapshotData) => {
    setCapInput(snap.state.dailyBudgetCapUsd.toFixed(2));
    setSpentInput(snap.state.spentTodayUsd.toFixed(2));
    setEstCostInput(snap.state.estimatedNextRunCostUsd.toFixed(2));
    setMaxEpInput(String(snap.state.maxEpisodesPerDay));
    setProdEpInput(String(snap.state.episodesProducedToday));
  }, []);

  const loadControlCenter = useCallback(async (targetDate: string) => {
    setCcLoading(true);
    setCcError(null);
    try {
      const res = await fetch(
        `/api/v1/lexicon/radio-bridge/control-center?date=${encodeURIComponent(targetDate)}`,
        { headers: ccAuthHeaders() }
      );
      if (ccHandleUnauthorized(res)) return;
      const json = await res.json();
      if (!res.ok || !json?.ok || !json?.data) {
        setCcError(json?.error || 'دریافت گزارش مرکز کنترل ناموفق بود.');
        return;
      }
      const snap = json.data as ControlCenterSnapshotData;
      setCcSnapshot(snap);
      syncBudgetInputs(snap);
    } catch {
      setCcError('ارتباط با سرور مرکز کنترل ایزوله برقرار نشد.');
    } finally {
      setCcLoading(false);
    }
  }, [syncBudgetInputs, ccToken]);

  useEffect(() => {
    if (isControlCenter && ccToken) {
      loadControlCenter(ccDate);
    }
  }, [isControlCenter, ccToken, ccDate, loadControlCenter]);

  const handleToggleKillSwitch = async (nextActive: boolean) => {
    setCcBusy(true);
    setCcError(null);
    try {
      const res = await fetch(
        `/api/v1/lexicon/radio-bridge/control-center/kill-switch?date=${encodeURIComponent(ccDate)}`,
        {
          method: 'POST',
          headers: ccAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            active: nextActive,
            actor: 'اپراتور داشبورد ایزوله',
            reason:
              killReasonInput.trim() ||
              (nextActive
                ? 'توقف اضطراری دستی از مرکز کنترل'
                : 'رفع توقف اضطراری پس از بررسی'),
          }),
        }
      );
      if (ccHandleUnauthorized(res)) return;
      const json = await res.json();
      if (!res.ok || !json?.ok || !json?.data) {
        setCcError(json?.error || 'تغییر وضعیت کلید توقف اضطراری ناموفق بود.');
        return;
      }
      const snap = json.data as ControlCenterSnapshotData;
      setCcSnapshot(snap);
      syncBudgetInputs(snap);
      setLiveTestResult(null);
      if (!nextActive) setKillReasonInput('');
    } catch {
      setCcError('خطا در ارسال فرمان کلید توقف اضطراری.');
    } finally {
      setCcBusy(false);
    }
  };

  const handleSaveBudgetConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    const dailyBudgetCapUsd = Number(capInput);
    const spentTodayUsd = Number(spentInput);
    const estimatedNextRunCostUsd = Number(estCostInput);
    const maxEpisodesPerDay = Number(maxEpInput);
    const episodesProducedToday = Number(prodEpInput);
    if (
      !Number.isFinite(dailyBudgetCapUsd) ||
      !Number.isFinite(spentTodayUsd) ||
      !Number.isFinite(estimatedNextRunCostUsd) ||
      !Number.isInteger(maxEpisodesPerDay) ||
      !Number.isInteger(episodesProducedToday)
    ) {
      setCcError('مقادیر بودجه باید عددی و سقف تولید باید عدد صحیح باشند.');
      return;
    }
    setCcBusy(true);
    setCcError(null);
    try {
      const res = await fetch(
        `/api/v1/lexicon/radio-bridge/control-center/config?date=${encodeURIComponent(ccDate)}`,
        {
          method: 'POST',
          headers: ccAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            dailyBudgetCapUsd,
            spentTodayUsd,
            estimatedNextRunCostUsd,
            maxEpisodesPerDay,
            episodesProducedToday,
            actor: 'اپراتور داشبورد ایزوله',
          }),
        }
      );
      if (ccHandleUnauthorized(res)) return;
      const json = await res.json();
      if (!res.ok || !json?.ok || !json?.data) {
        setCcError(json?.error || 'ذخیرهٔ تنظیمات بودجه ناموفق بود.');
        return;
      }
      const snap = json.data as ControlCenterSnapshotData;
      setCcSnapshot(snap);
      syncBudgetInputs(snap);
    } catch {
      setCcError('خطا در ذخیرهٔ تنظیمات بودجه.');
    } finally {
      setCcBusy(false);
    }
  };

  const handleTestDryCycle = async () => {
    setCcBusy(true);
    setCcError(null);
    try {
      const res = await fetch(
        `/api/v1/lexicon/radio-bridge/control-center/run-dry-cycle?date=${encodeURIComponent(ccDate)}`,
        {
          method: 'POST',
          headers: ccAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ date: ccDate, actor: 'آزمون عملی داشبورد' }),
        }
      );
      if (ccHandleUnauthorized(res)) return;
      const json = await res.json();
      if (json?.data) {
        const snap = json.data as ControlCenterSnapshotData;
        setCcSnapshot(snap);
        syncBudgetInputs(snap);
      }
      setLiveTestResult({
        label: 'آزمون چرخهٔ روزانه',
        status: res.status,
        ok: Boolean(json?.ok),
        message: json?.ok
          ? 'چرخهٔ آزمایشی با موفقیت اجرا شد (بدون تماس خارجی یا هزینه).'
          : json?.error || 'عملیات توسط نگهبان ایمنی متوقف شد.',
      });
    } catch {
      setCcError('خطا در اجرای آزمون عملی چرخهٔ روزانه.');
    } finally {
      setCcBusy(false);
    }
  };

  const handleTestRadioPreviewGuard = async () => {
    setCcBusy(true);
    setCcError(null);
    try {
      const res = await fetch(
        `/api/v1/lexicon/radio-bridge/preview?slug=${encodeURIComponent('نوا')}&format=word_of_the_day&preview_samples=1`
      );
      const json = await res.json();
      setLiveTestResult({
        label: 'آزمون پل رادیو و گفت‌وگو',
        status: res.status,
        ok: res.ok && Boolean(json?.ok),
        message: res.ok
          ? 'ساخت پیش‌نمایش گفت‌وگو در حالت عادی در دسترس است.'
          : json?.error || 'ساخت پیش‌نمایش گفت‌وگو متوقف شد.',
      });
      await loadControlCenter(ccDate);
    } catch {
      setCcError('خطا در آزمون مسیر پیش‌نمایش گفت‌وگو.');
    } finally {
      setCcBusy(false);
    }
  };

  const handleResetControlCenter = async () => {
    setCcBusy(true);
    setCcError(null);
    try {
      const res = await fetch(
        `/api/v1/lexicon/radio-bridge/control-center/reset?date=${encodeURIComponent(ccDate)}`,
        {
          method: 'POST',
          headers: ccAuthHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ actor: 'اپراتور داشبورد ایزوله' }),
        }
      );
      if (ccHandleUnauthorized(res)) return;
      const json = await res.json();
      if (!res.ok || !json?.ok || !json?.data) {
        setCcError(json?.error || 'بازنشانی مرکز کنترل ناموفق بود.');
        return;
      }
      const snap = json.data as ControlCenterSnapshotData;
      setCcSnapshot(snap);
      syncBudgetInputs(snap);
      setLiveTestResult(null);
      setKillReasonInput('');
    } catch {
      setCcError('خطا در بازنشانی حالت آزمایشی.');
    } finally {
      setCcBusy(false);
    }
  };

  const handleOpenEntry = (targetSlug: string, usePreview: boolean) => {
    const querySuffix = usePreview ? '?preview_samples=1' : '';
    onNavigatePath(`/pronunciation/${encodeURIComponent(targetSlug)}${querySuffix}`);
    setSlug(targetSlug);
  };

  const handleBackToIndex = () => {
    const querySuffix = previewSamples ? '?preview_samples=1' : '';
    onNavigatePath(`/pronunciation${querySuffix}`);
    setSlug(null);
  };

  const handleOpenControlCenter = () => {
    onNavigatePath('/control-center');
    setSlug(null);
  };

  const handleTogglePreview = (next: boolean) => {
    setPreviewSamples(next);
    const querySuffix = next ? '?preview_samples=1' : '';
    if (slug) {
      onNavigatePath(`/pronunciation/${encodeURIComponent(slug)}${querySuffix}`);
    } else {
      onNavigatePath(`/pronunciation${querySuffix}`);
    }
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      setCopiedKey(null);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch();
  };

  const handleLoadRadioPreview = async (
    nextFormat: 'word_of_the_day' | 'pronunciation_clinic' | 'etymology_and_dialect' = radioFormat
  ) => {
    if (!slug) return;
    setRadioFormat(nextFormat);
    setLoadingRadioPreview(true);
    setRadioPreviewError(null);
    try {
      const sp = new URLSearchParams({ slug, format: nextFormat });
      if (previewSamples) sp.set('preview_samples', '1');
      const res = await fetch(`/api/v1/lexicon/radio-bridge/preview?${sp.toString()}`);
      const json = await res.json();
      if (!res.ok || !json?.ok || !json?.data) {
        setRadioPreview(null);
        setRadioPreviewError(json?.error || 'ساخت پیش‌نمایش گفت‌وگوی رادیویی ناموفق بود.');
        return;
      }
      setRadioPreview(json.data);
    } catch {
      setRadioPreviewError('ارتباط با پیش‌نمایش پل رادیو برقرار نشد.');
    } finally {
      setLoadingRadioPreview(false);
    }
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#15121B] text-[#F7F3FA] font-sans antialiased">
      {/* Clean 3-zone top bar */}
      <header className="border-b border-[#382D42] bg-[#15121B]/95 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={handleBackToIndex}
            className="text-lg font-bold text-[#F7F3FA] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#F0A7C8] transition-colors"
          >
            فرهنگ و بانک تلفظ نوا
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[#CEC6D6]">
            <button
              type="button"
              onClick={handleBackToIndex}
              className={`hover:text-[#F7F3FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !isControlCenter ? 'text-[#F7F3FA] underline underline-offset-8 decoration-[#9B6BE0]' : ''
              }`}
            >
              جست‌وجوی واژگان
            </button>
            {isControlCenter && (
            <button
              type="button"
              onClick={handleOpenControlCenter}
              className={`hover:text-[#F7F3FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isControlCenter ? 'text-[#F7F3FA] underline underline-offset-8 decoration-[#9B6BE0]' : ''
              }`}
            >
              مرکز کنترل
            </button>
            )}
            <a
              href="/api/v1/lexicon/openapi.json"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#F7F3FA] transition-colors whitespace-nowrap shrink-0"
            >
              مستندات توسعه‌دهندگان
            </a>
          </nav>

          <button
            type="button"
            onClick={onBackToStudio}
            className="px-4 py-2 rounded-lg border border-[#382D42] bg-[#211B29] hover:border-[#9B6BE0] text-xs font-medium text-[#F7F3FA] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            بازگشت به استودیو نوا
          </button>
        </div>
      </header>

      <main className="max-w-[1160px] mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-12">
        {/* STAGE 7 — ISOLATED UNIFIED CONTROL CENTER (/control-center) */}
        {isControlCenter && !ccToken ? (
          <section className="max-w-md mx-auto space-y-5 border border-[#382D42] rounded-2xl p-6">
            <h1 className="text-xl font-bold text-[#F7F3FA]">ورود مدیر به مرکز کنترل</h1>
            <p className="text-sm leading-7 text-[#CEC6D6]">این بخش فقط برای مدیر نواست. با رمز مدیریت رادیو وارد شوید.</p>
            <form onSubmit={handleCcLogin} className="space-y-3">
              <input
                type="password"
                autoComplete="current-password"
                value={ccPassword}
                onChange={(e) => setCcPassword(e.target.value)}
                className="w-full rounded-xl bg-[#1A1420] border border-[#382D42] px-4 py-3 text-[#F7F3FA]"
                placeholder="رمز مدیریت"
                aria-label="رمز مدیریت"
              />
              {ccAuthError && <p className="text-sm text-[#F0A7C8]">{ccAuthError}</p>}
              <button
                type="submit"
                disabled={ccAuthBusy || !ccPassword.trim()}
                className="w-full rounded-xl bg-[#9B6BE0] px-4 py-3 font-bold text-white disabled:opacity-50 cursor-pointer"
              >
                {ccAuthBusy ? 'در حال ورود…' : 'ورود'}
              </button>
            </form>
          </section>
        ) : isControlCenter ? (
          <div className="space-y-10">
            <section className="space-y-4 border-b border-[#382D42] pb-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="space-y-3 max-w-2xl">
                  <h1 className="text-2xl sm:text-3xl font-bold text-[#F7F3FA] tracking-tight">
                    مرکز کنترل یکپارچهٔ محیط ایزوله
                  </h1>
                  <p className="text-sm leading-7 text-[#CEC6D6]">
                    پایش بودجه، گزارش جدول روزانهٔ ۱۱ برنامه، گزارش رویدادها و کلید توقف اضطراری واقعی.
                    این صفحه فقط در محیط ایزوله فعال است و به‌معنای تأیید مراحل پیشین، انتشار عملیاتی
                    یا فعال‌سازی زمان‌بندهای زنده نیست.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <label htmlFor="cc-date" className="text-xs text-[#AAA0B4] whitespace-nowrap">
                    تاریخ برنامه
                  </label>
                  <input
                    id="cc-date"
                    type="date"
                    value={ccDate}
                    onChange={(e) => setCcDate(e.target.value)}
                    className="h-10 px-3 rounded-lg bg-[#211B29] border border-[#382D42] text-xs text-[#F7F3FA] tabular-nums focus:outline-none focus:border-[#9B6BE0]"
                  />
                  <button
                    type="button"
                    onClick={handleResetControlCenter}
                    disabled={ccBusy}
                    className="h-10 inline-flex items-center gap-2 px-4 rounded-lg border border-[#382D42] bg-[#211B29] hover:border-[#9B6BE0] text-xs font-medium text-[#F7F3FA] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>بازنشانی آزمایش</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#AAA0B4]">
                <span>محیط: ایزوله و آزمایشی</span>
                <span aria-hidden="true">·</span>
                <span>تأیید عملیاتی مراحل قبل: انجام‌نشده</span>
                <span aria-hidden="true">·</span>
                <span>زمان‌بند زنده: غیرفعال</span>
                <span aria-hidden="true">·</span>
                <span>سرویس پولی خارجی: غیرفعال</span>
              </div>
            </section>

            {ccError ? (
              <div
                role="alert"
                className="rounded-xl border border-[#DC2626]/50 bg-[#DC2626]/10 px-5 py-4 text-sm text-[#FCA5A5]"
              >
                {ccError}
              </div>
            ) : null}

            {ccLoading && !ccSnapshot ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className="h-24 rounded-xl bg-[#211B29] border border-[#382D42] animate-pulse"
                  />
                ))}
              </div>
            ) : ccSnapshot ? (
              <>
                {/* Dominant Anchor: Real Working Emergency Kill Switch */}
                <section
                  className={`rounded-xl border p-6 sm:p-8 space-y-6 ${
                    ccSnapshot.state.killSwitchActive
                      ? 'border-[#DC2626]/60 bg-[#2A1720]'
                      : 'border-[#382D42] bg-[#211B29]'
                  }`}
                >
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                    <div className="space-y-2 max-w-2xl">
                      <div className="flex items-center gap-2.5">
                        {ccSnapshot.state.killSwitchActive ? (
                          <ShieldAlert className="w-5 h-5 text-[#F87171] shrink-0" />
                        ) : (
                          <ShieldCheck className="w-5 h-5 text-[#4ADE80] shrink-0" />
                        )}
                        <h2 className="text-lg font-semibold text-[#F7F3FA]">
                          کلید توقف اضطراری رادیوی خودکار
                        </h2>
                      </div>
                      <p className="text-sm font-medium text-[#F7F3FA]">
                        وضعیت فعلی:{' '}
                        {ccSnapshot.state.killSwitchActive
                          ? 'توقف اضطراری فعال است — اجرای چرخهٔ روزانه، جدول برنامه و پل گفت‌وگو واقعاً مسدود شده‌اند.'
                          : 'حالت آمادهٔ آزمایش — کنترل‌های ایمنی برقرار است و هیچ سرویس خارجی یا زمان‌بند زنده‌ای فعال نیست.'}
                      </p>
                      {ccSnapshot.state.killSwitchActive && ccSnapshot.state.killSwitchReason ? (
                        <p className="text-xs text-[#FCA5A5] leading-6">
                          دلیل ثبت‌شده: {ccSnapshot.state.killSwitchReason}
                        </p>
                      ) : null}
                      {ccSnapshot.state.killSwitchUpdatedAt ? (
                        <p className="text-xs text-[#AAA0B4] tabular-nums">
                          آخرین تغییر: {new Date(ccSnapshot.state.killSwitchUpdatedAt).toLocaleString('fa-IR')}
                          {' · '}
                          توسط: {ccSnapshot.state.killSwitchUpdatedBy || 'اپراتور آزمایشی'}
                        </p>
                      ) : null}
                    </div>

                    <div className="w-full lg:w-[360px] space-y-3 shrink-0">
                      <input
                        type="text"
                        value={killReasonInput}
                        onChange={(e) => setKillReasonInput(e.target.value)}
                        placeholder="دلیل فعال یا غیرفعال‌سازی (اختیاری)"
                        className="w-full h-10 px-3 rounded-lg bg-[#15121B] border border-[#382D42] text-xs text-[#F7F3FA] placeholder:text-[#8E8299] focus:outline-none focus:border-[#9B6BE0]"
                      />
                      <button
                        type="button"
                        disabled={ccBusy}
                        onClick={() => handleToggleKillSwitch(!ccSnapshot.state.killSwitchActive)}
                        className={`w-full h-11 inline-flex items-center justify-center gap-2 px-5 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50 transition-colors ${
                          ccSnapshot.state.killSwitchActive
                            ? 'bg-[#16A34A] hover:bg-[#15803D] text-white'
                            : 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                        }`}
                      >
                        <OctagonX className="w-4 h-4" />
                        <span>
                          {ccSnapshot.state.killSwitchActive
                            ? 'غیرفعال‌سازی توقف اضطراری'
                            : 'فعال‌سازی توقف اضطراری واقعی'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Operational Verification Controls */}
                  <div className="border-t border-[#382D42] pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-xs font-medium text-[#F7F3FA]">آزمون عملی مسدودسازی</p>
                      <p className="text-xs text-[#AAA0B4]">
                        کلید را فعال کنید و سپس یکی از دکمه‌ها را بزنید تا توقف واقعی عملیات در سرور تأیید شود.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <button
                        type="button"
                        disabled={ccBusy}
                        onClick={handleTestDryCycle}
                        className="h-10 inline-flex items-center gap-2 px-4 rounded-lg border border-[#382D42] bg-[#15121B] hover:border-[#9B6BE0] text-xs font-medium text-[#F7F3FA] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>آزمون چرخهٔ روزانه</span>
                      </button>
                      <button
                        type="button"
                        disabled={ccBusy}
                        onClick={handleTestRadioPreviewGuard}
                        className="h-10 inline-flex items-center gap-2 px-4 rounded-lg border border-[#382D42] bg-[#15121B] hover:border-[#9B6BE0] text-xs font-medium text-[#F7F3FA] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>آزمون پل گفت‌وگو</span>
                      </button>
                    </div>
                  </div>

                  {liveTestResult ? (
                    <div
                      role="status"
                      className={`rounded-lg border px-4 py-3 text-xs leading-6 ${
                        liveTestResult.ok
                          ? 'border-[#16A34A]/50 bg-[#16A34A]/10 text-[#86EFAC]'
                          : 'border-[#DC2626]/50 bg-[#DC2626]/10 text-[#FCA5A5]'
                      }`}
                    >
                      <span className="font-semibold">{liveTestResult.label}</span>
                      {' · '}
                      <span className="tabular-nums">کد پاسخ: {liveTestResult.status}</span>
                      {' · '}
                      <span>{liveTestResult.message}</span>
                    </div>
                  ) : null}
                </section>

                {/* Full-width 4-column Tabular KPI Strip */}
                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-xl border border-[#382D42] bg-[#211B29] p-5 space-y-1.5">
                    <p className="text-xs text-[#AAA0B4]">بودجهٔ باقیماندهٔ امروز</p>
                    <p className="text-2xl font-bold text-[#F7F3FA] tabular-nums">
                      ${ccSnapshot.safety.remainingBudgetUsd.toFixed(2)}
                    </p>
                    <p className="text-xs text-[#CEC6D6] tabular-nums">
                      از سقف ${ccSnapshot.state.dailyBudgetCapUsd.toFixed(2)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#382D42] bg-[#211B29] p-5 space-y-1.5">
                    <p className="text-xs text-[#AAA0B4]">سقف تولید روزانه</p>
                    <p className="text-2xl font-bold text-[#F7F3FA] tabular-nums">
                      {ccSnapshot.state.episodesProducedToday} / {ccSnapshot.state.maxEpisodesPerDay}
                    </p>
                    <p className="text-xs text-[#CEC6D6]">
                      {ccSnapshot.safety.episodeCapReached ? 'سقف امروز تکمیل است' : 'ظرفیت آزمایشی باقی‌مانده'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#382D42] bg-[#211B29] p-5 space-y-1.5">
                    <p className="text-xs text-[#AAA0B4]">عملیات متوقف‌شده</p>
                    <p className="text-2xl font-bold text-[#F7F3FA] tabular-nums">
                      {ccSnapshot.state.blockedOperationsCount}
                    </p>
                    <p className="text-xs text-[#CEC6D6] tabular-nums">
                      چرخهٔ مجاز: {ccSnapshot.state.successfulDryCyclesCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#382D42] bg-[#211B29] p-5 space-y-1.5">
                    <p className="text-xs text-[#AAA0B4]">نوبت‌های جدول روزانه</p>
                    <p className="text-2xl font-bold text-[#F7F3FA] tabular-nums">
                      {ccSnapshot.dailyPlan.filledApprovedSlots} / {ccSnapshot.dailyPlan.totalSlots}
                    </p>
                    <p className="text-xs text-[#CEC6D6] tabular-nums">
                      رزرو ایمن: {ccSnapshot.dailyPlan.fallbackReserveSlots}
                    </p>
                  </div>
                </section>

                {/* 2-Column Workspace: Budget Monitor + Cron Blueprint */}
                <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                  <form
                    onSubmit={handleSaveBudgetConfig}
                    className="rounded-xl border border-[#382D42] bg-[#211B29] p-6 space-y-5 flex flex-col justify-between"
                  >
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <h2 className="text-base font-semibold text-[#F7F3FA]">
                          پایش و تنظیم سقف بودجهٔ آزمایشی
                        </h2>
                        <p className="text-xs text-[#AAA0B4]">
                          مقادیر فقط در حافظهٔ ایزوله نگهداری می‌شوند و سرویس پولی خارجی در این محیط قفل است.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <label className="space-y-1.5 text-xs text-[#CEC6D6]">
                          <span>سقف بودجهٔ روزانه (دلار)</span>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.05"
                            value={capInput}
                            onChange={(e) => setCapInput(e.target.value)}
                            className="w-full h-10 px-3 rounded-lg bg-[#15121B] border border-[#382D42] text-sm text-[#F7F3FA] tabular-nums focus:outline-none focus:border-[#9B6BE0]"
                          />
                        </label>
                        <label className="space-y-1.5 text-xs text-[#CEC6D6]">
                          <span>هزینهٔ شبیه‌سازی‌شدهٔ امروز (دلار)</span>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.05"
                            value={spentInput}
                            onChange={(e) => setSpentInput(e.target.value)}
                            className="w-full h-10 px-3 rounded-lg bg-[#15121B] border border-[#382D42] text-sm text-[#F7F3FA] tabular-nums focus:outline-none focus:border-[#9B6BE0]"
                          />
                        </label>
                        <label className="space-y-1.5 text-xs text-[#CEC6D6]">
                          <span>برآورد هزینهٔ اجرای بعدی (دلار)</span>
                          <input
                            type="number"
                            min="0"
                            max="100"
                            step="0.05"
                            value={estCostInput}
                            onChange={(e) => setEstCostInput(e.target.value)}
                            className="w-full h-10 px-3 rounded-lg bg-[#15121B] border border-[#382D42] text-sm text-[#F7F3FA] tabular-nums focus:outline-none focus:border-[#9B6BE0]"
                          />
                        </label>
                        <label className="space-y-1.5 text-xs text-[#CEC6D6]">
                          <span>سقف تولید اپیزود در روز</span>
                          <input
                            type="number"
                            min="0"
                            max="24"
                            step="1"
                            value={maxEpInput}
                            onChange={(e) => setMaxEpInput(e.target.value)}
                            className="w-full h-10 px-3 rounded-lg bg-[#15121B] border border-[#382D42] text-sm text-[#F7F3FA] tabular-nums focus:outline-none focus:border-[#9B6BE0]"
                          />
                        </label>
                        <label className="space-y-1.5 text-xs text-[#CEC6D6] sm:col-span-2">
                          <span>تعداد تولید شبیه‌سازی‌شدهٔ امروز</span>
                          <input
                            type="number"
                            min="0"
                            max="24"
                            step="1"
                            value={prodEpInput}
                            onChange={(e) => setProdEpInput(e.target.value)}
                            className="w-full h-10 px-3 rounded-lg bg-[#15121B] border border-[#382D42] text-sm text-[#F7F3FA] tabular-nums focus:outline-none focus:border-[#9B6BE0]"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-xs text-[#AAA0B4]">
                        هزینهٔ واقعی مصرف‌شده: <strong className="text-[#F7F3FA] tabular-nums">$0.00</strong>
                      </span>
                      <button
                        type="submit"
                        disabled={ccBusy}
                        className="h-10 px-5 rounded-lg bg-[#9B6BE0] hover:bg-[#B184EE] text-[#15121B] text-xs font-semibold whitespace-nowrap cursor-pointer disabled:opacity-50 transition-colors"
                      >
                        ذخیرهٔ سقف‌های آزمایشی
                      </button>
                    </div>
                  </form>

                  <div className="rounded-xl border border-[#382D42] bg-[#211B29] p-6 space-y-6 flex flex-col justify-between">
                    <div className="space-y-4">
                      <div className="space-y-1">
                        <h2 className="text-base font-semibold text-[#F7F3FA]">
                          طرح پیشنهادی زمان‌بندها (غیرفعال)
                        </h2>
                        <p className="text-xs text-[#AAA0B4]">
                          هیچ زمان‌بندی روی کلودفلر مستقر نشده و همه فقط به‌عنوان طرح فنی نمایش داده می‌شوند.
                        </p>
                      </div>
                      <div className="divide-y divide-[#382D42]">
                        {ccSnapshot.cronBlueprint.map((item) => (
                          <div key={item.id} className="py-3.5 space-y-1">
                            <div className="flex items-center justify-between gap-3">
                              <span dir="ltr" className="font-mono text-xs text-[#F0A7C8] tabular-nums">
                                {item.cronExpressionUtc}
                              </span>
                              <span className="text-xs text-[#AAA0B4]">غیرفعال</span>
                            </div>
                            <p className="text-xs leading-6 text-[#CEC6D6]">{item.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {ccSnapshot.audioSummary ? (
                      <div className="border-t border-[#382D42] pt-4 space-y-2">
                        <h3 className="text-xs font-semibold text-[#F7F3FA]">خلاصهٔ بانک صوت تلفظ</h3>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#CEC6D6] tabular-nums">
                          <span>فایل تأییدشده: {ccSnapshot.audioSummary.approvedPublicAssets}</span>
                          <span aria-hidden="true">·</span>
                          <span>ضبط انسانی: {ccSnapshot.audioSummary.humanRecordings}</span>
                          <span aria-hidden="true">·</span>
                          <span>نمونهٔ آزمایشی: {ccSnapshot.audioSummary.sampleFixtureAssets}</span>
                          <span aria-hidden="true">·</span>
                          <span>در انتظار بازبینی: {ccSnapshot.audioSummary.pendingReviewAssets}</span>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </section>

                {/* Daily 11-Program Report Table */}
                <section className="rounded-xl border border-[#382D42] bg-[#211B29] overflow-hidden">
                  <div className="px-6 py-5 border-b border-[#382D42] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <h2 className="text-base font-semibold text-[#F7F3FA]">
                        گزارش روزانهٔ جدول ۱۱ برنامه
                      </h2>
                      <p className="text-xs text-[#AAA0B4] tabular-nums">
                        تاریخ: {ccSnapshot.dailyPlan.dateKey} · پوشش برنامه‌ها:{' '}
                        {ccSnapshot.dailyPlan.programCoverageCount} از {ccSnapshot.dailyPlan.totalSlots}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[#15121B] border border-[#382D42] shrink-0">
                      {(
                        [
                          { id: 'all', label: 'همه' },
                          { id: 'fallback', label: 'رزرو ایمن' },
                          { id: 'approved', label: 'تأییدشده' },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setSlotFilter(tab.id)}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                            slotFilter === tab.id
                              ? 'bg-[#2E2538] text-[#F7F3FA]'
                              : 'text-[#AAA0B4] hover:text-[#F7F3FA]'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-right border-collapse">
                      <thead>
                        <tr className="border-b border-[#382D42] text-xs text-[#AAA0B4]">
                          <th className="py-3 px-4 font-medium">ساعت</th>
                          <th className="py-3 px-4 font-medium">برنامه</th>
                          <th className="py-3 px-4 font-medium">مدت</th>
                          <th className="py-3 px-4 font-medium">وضعیت نوبت</th>
                          <th className="py-3 px-4 font-medium">عنوان / توضیح</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#382D42] text-xs">
                        {ccSnapshot.dailyPlan.slots
                          .filter((slot) => {
                            if (slotFilter === 'fallback') return slot.isFallback;
                            if (slotFilter === 'approved') return !slot.isFallback;
                            return true;
                          })
                          .map((slot) => (
                            <tr key={slot.slotIndex} className="hover:bg-[#292134] transition-colors">
                              <td className="py-3 px-4 text-[#F7F3FA] tabular-nums whitespace-nowrap">
                                {slot.timeLabel}
                              </td>
                              <td className="py-3 px-4 text-[#F7F3FA] whitespace-nowrap">
                                {slot.programTitle}
                              </td>
                              <td className="py-3 px-4 text-[#CEC6D6] tabular-nums whitespace-nowrap">
                                {slot.durationMinutes} دقیقه
                              </td>
                              <td
                                className={`py-3 px-4 whitespace-nowrap font-medium ${
                                  ccSnapshot.state.killSwitchActive
                                    ? 'text-[#F87171]'
                                    : slot.isFallback
                                    ? 'text-[#FBBF24]'
                                    : 'text-[#4ADE80]'
                                }`}
                              >
                                {ccSnapshot.state.killSwitchActive
                                  ? 'متوقف‌شده'
                                  : slot.isFallback
                                  ? 'رزرو ایمن'
                                  : 'تأییدشده'}
                              </td>
                              <td className="py-3 px-4 text-[#CEC6D6] min-w-[260px]">
                                {slot.episodeTitle}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                    {ccSnapshot.dailyPlan.slots.filter((slot) =>
                      slotFilter === 'approved' ? !slot.isFallback : slotFilter === 'fallback' ? slot.isFallback : true
                    ).length === 0 ? (
                      <div className="px-6 py-8 text-center text-xs text-[#AAA0B4]">
                        در محیط ایزوله هیچ نوبت تأییدشده‌ی نهایی برای انتشار قطعی ثبت نشده است.
                      </div>
                    ) : null}
                  </div>
                </section>

                {/* Audit Log Table */}
                <section className="rounded-xl border border-[#382D42] bg-[#211B29] overflow-hidden">
                  <div className="px-6 py-5 border-b border-[#382D42] space-y-1">
                    <h2 className="text-base font-semibold text-[#F7F3FA]">
                      دفتر رویدادها و مسدودسازی‌های ایمنی
                    </h2>
                    <p className="text-xs text-[#AAA0B4]">
                      تمام تغییرات کلید توقف اضطراری، تنظیمات بودجه و درخواست‌های مسدودشده به‌ترتیب از جدیدترین ثبت می‌شوند.
                    </p>
                  </div>
                  {ccSnapshot.state.auditLog.length === 0 ? (
                    <div className="px-6 py-8 text-center text-xs text-[#AAA0B4]">
                      هنوز رویدادی ثبت نشده است. کلید توقف اضطراری را فعال کنید یا یکی از آزمون‌های بالا را اجرا نمایید.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-right border-collapse">
                        <thead>
                          <tr className="border-b border-[#382D42] text-xs text-[#AAA0B4]">
                            <th className="py-3 px-4 font-medium">زمان</th>
                            <th className="py-3 px-4 font-medium">رویداد</th>
                            <th className="py-3 px-4 font-medium">نتیجه</th>
                            <th className="py-3 px-4 font-medium">عامل</th>
                            <th className="py-3 px-4 font-medium">توضیح</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#382D42] text-xs">
                          {ccSnapshot.state.auditLog.map((row) => (
                            <tr key={row.id} className="hover:bg-[#292134] transition-colors">
                              <td className="py-3 px-4 text-[#AAA0B4] tabular-nums whitespace-nowrap">
                                {new Date(row.at).toLocaleTimeString('fa-IR')}
                              </td>
                              <td className="py-3 px-4 text-[#F7F3FA] whitespace-nowrap">
                                {AUDIT_ACTION_LABELS_FA[row.action] || row.action}
                              </td>
                              <td
                                className={`py-3 px-4 whitespace-nowrap font-medium ${
                                  row.outcome === 'blocked'
                                    ? 'text-[#F87171]'
                                    : row.outcome === 'allowed'
                                    ? 'text-[#4ADE80]'
                                    : 'text-[#CEC6D6]'
                                }`}
                              >
                                {AUDIT_OUTCOME_LABELS_FA[row.outcome]}
                              </td>
                              <td className="py-3 px-4 text-[#CEC6D6] whitespace-nowrap">{row.actor}</td>
                              <td className="py-3 px-4 text-[#CEC6D6] min-w-[260px]">{row.reason}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              </>
            ) : null}
          </div>
        ) : slug ? (
          /* DEDICATED ENTRY DETAIL VIEW (/pronunciation/:slug) */
          <div className="space-y-10">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#382D42] pb-5">
              <button
                type="button"
                onClick={handleBackToIndex}
                className="inline-flex items-center gap-2 text-sm text-[#CEC6D6] hover:text-[#F7F3FA] cursor-pointer transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
                <span>بازگشت به فهرست فرهنگ فارسی</span>
              </button>

              <button
                type="button"
                onClick={() => handleTogglePreview(!previewSamples)}
                className={`px-4 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors border ${
                  previewSamples
                    ? 'bg-[#292131] border-[#F0A7C8]/60 text-[#F0A7C8]'
                    : 'bg-[#211B29] border-[#382D42] text-[#CEC6D6] hover:border-[#9B6BE0]'
                }`}
              >
                {previewSamples ? 'نمایش فقط مدخل‌های تأییدشده' : 'پیش‌نمایش دادهٔ آزمایشی ایزوله'}
              </button>
            </div>

            {loadingEntry && (
              <div className="py-16 text-center text-sm text-[#AAA0B4]">
                در حال دریافت اطلاعات مدخل...
              </div>
            )}

            {!loadingEntry && entryError && (
              <section className="bg-[#211B29] border border-[#382D42] rounded-xl p-8 space-y-4 max-w-2xl">
                <h1 className="text-2xl font-bold text-[#F7F3FA]">مدخل در فهرست عمومی تأییدشده در دسترس نیست</h1>
                <p className="text-sm leading-relaxed text-[#CEC6D6]">{entryError}</p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  {!previewSamples && (
                    <button
                      type="button"
                      onClick={() => handleTogglePreview(true)}
                      className="px-4 py-2 rounded-lg bg-[#9B6BE0] hover:bg-[#B184EE] text-[#15121B] text-xs font-semibold cursor-pointer transition-colors"
                    >
                      بررسی همین نشانه در پیش‌نمایش آزمایشی
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleBackToIndex}
                    className="px-4 py-2 rounded-lg border border-[#382D42] text-xs text-[#CEC6D6] hover:text-[#F7F3FA] cursor-pointer transition-colors"
                  >
                    جست‌وجوی واژهٔ دیگر
                  </button>
                </div>
              </section>
            )}

            {!loadingEntry && entry && (
              <article className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
                {/* Main editorial reading column */}
                <div className="lg:col-span-8 space-y-10 min-w-0">
                  {entry.dataTier === 'sample_fixture' && (
                    <div
                      role="note"
                      className="bg-[#292131] border border-[#F0A7C8]/40 rounded-xl px-5 py-4 text-sm text-[#F0A7C8] leading-relaxed"
                    >
                      {entry.sandboxNotice ||
                        'دادهٔ آزمایشی محیط ایزوله — غیرقابل استناد به‌عنوان تلفظ یا تعریف قطعی.'}
                    </div>
                  )}

                  <header className="space-y-4 border-b border-[#382D42] pb-8">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#AAA0B4]">
                      <span>{LEXICON_CATEGORY_LABELS[entry.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{POS_LABELS_FA[entry.partOfSpeech] || entry.partOfSpeech}</span>
                      {entry.domainTag && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{entry.domainTag}</span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          entry.verificationLabel === 'تأییدشده'
                            ? 'text-[#B5E5C5]'
                            : 'text-[#F0A7C8]'
                        }
                      >
                        وضعیت علمی: {entry.verificationLabel}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <h1 className="text-4xl sm:text-5xl font-bold text-[#F7F3FA] font-poem leading-tight">
                        {entry.headword}
                      </h1>
                      {entry.diacriticizedHeadword && (
                        <p className="text-lg text-[#CEC6D6]">{entry.diacriticizedHeadword}</p>
                      )}
                    </div>
                  </header>

                  {/* Definitions & usage */}
                  <section className="space-y-5 max-w-2xl">
                    <h2 className="text-xl font-semibold text-[#F7F3FA]">معنی و کاربرد</h2>
                    <ol className="space-y-3 list-decimal list-inside text-[15px] leading-8 text-[#EAE4F0]">
                      {entry.definitions.map((def, idx) => (
                        <li key={idx}>{def}</li>
                      ))}
                    </ol>
                    {entry.meaningComparisonNote && (
                      <p className="text-sm leading-7 text-[#AAA0B4] pt-2 border-t border-[#382D42]">
                        {entry.meaningComparisonNote}
                      </p>
                    )}
                    {entry.etymology && (
                      <div className="space-y-1.5 pt-2">
                        <h3 className="text-sm font-semibold text-[#F7F3FA]">ریشه و پیشینه</h3>
                        <p className="text-sm leading-7 text-[#CEC6D6]">{entry.etymology}</p>
                      </div>
                    )}
                    {entry.examples.length > 0 && (
                      <div className="space-y-2 pt-2">
                        <h3 className="text-sm font-semibold text-[#F7F3FA]">مثال‌های کاربرد</h3>
                        <ul className="space-y-2">
                          {entry.examples.map((ex, i) => (
                            <li key={i} className="text-sm leading-7 text-[#CEC6D6] font-poem text-lg">
                              «{ex.sentence}»
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </section>

                  {/* Pronunciations grouped by register */}
                  <section className="space-y-6 pt-6 border-t border-[#382D42]">
                    <h2 className="text-xl font-semibold text-[#F7F3FA]">
                      تلفظ، آوانگاری بین‌المللی و هجابندی
                    </h2>
                    <div className="space-y-6">
                      {REGISTER_ORDER.map((reg) => {
                        const list = entry.pronunciationsByRegister[reg] || [];
                        if (list.length === 0) return null;
                        return (
                          <div key={reg} className="space-y-3">
                            <h3 className="text-sm font-semibold text-[#CEC6D6]">
                              {PRONUNCIATION_STYLE_LABELS[reg]}
                            </h3>
                            <div className="divide-y divide-[#382D42] border-t border-b border-[#382D42]">
                              {list.map((p) => (
                                <div key={p.id} className="py-4 space-y-2">
                                  <div className="flex flex-wrap items-baseline justify-between gap-4">
                                    <div className="space-y-1">
                                      <p className="text-lg font-medium text-[#F7F3FA]">
                                        {p.diacriticizedForm}
                                        <span className="mx-3 text-[#382D42]">/</span>
                                        <span dir="ltr" className="inline-block font-mono text-base text-[#F0A7C8]">
                                          {p.ipa}
                                        </span>
                                      </p>
                                      <p className="text-xs text-[#AAA0B4]">
                                        هجابندی و تکیه: {p.formattedSyllables}
                                        <span className="mx-2" aria-hidden="true">·</span>
                                        {DIALECT_LABEL_MAP.get(p.dialectCode) || p.dialectCode}
                                      </p>
                                    </div>
                                    <span
                                      className={`text-xs font-medium ${
                                        p.verificationLabel === 'تأییدشده'
                                          ? 'text-[#B5E5C5]'
                                          : 'text-[#F0A7C8]'
                                      }`}
                                    >
                                      {p.verificationLabel}
                                    </span>
                                  </div>
                                  <p className="text-xs text-[#AAA0B4]">
                                    منشأ: {PRONUNCIATION_ORIGIN_LABELS[p.originType]}
                                    {p.disambiguationCue ? ` · نشانهٔ معنایی: ${p.disambiguationCue}` : ''}
                                  </p>
                                  {p.preferredAudioUrl && isSafeAudioUrl(p.preferredAudioUrl) ? (
                                    <div className="pt-2 space-y-2 max-w-md">
                                      <audio
                                        controls
                                        preload="none"
                                        src={p.preferredAudioUrl}
                                        className="w-full h-9"
                                      />
                                      {p.preferredAudioMeta && (
                                        <div className="text-[11px] leading-5 text-[#AAA0B4] space-y-0.5">
                                          <p className="text-[#CEC6D6]">
                                            {p.preferredAudioMeta.sourceLabel}
                                            <span className="mx-1.5" aria-hidden="true">·</span>
                                            {p.preferredAudioMeta.durationSeconds.toFixed(2)} ثانیه
                                            <span className="mx-1.5" aria-hidden="true">·</span>
                                            کنترل کیفیت: تأییدشده
                                          </p>
                                          <p>{p.preferredAudioMeta.speakerName}</p>
                                          <p>
                                            مجوز: {p.preferredAudioMeta.licenseLabel}
                                            {p.preferredAudioMeta.sourceAttribution
                                              ? ` · ${p.preferredAudioMeta.sourceAttribution}`
                                              : ''}
                                          </p>
                                          {p.preferredAudioMeta.isSyntheticTestFixture && (
                                            <p className="text-[#F0A7C8]">
                                              این فایل صرفاً سیگنال آزمایشی محیط ایزوله برای تست پخش است و تلفظ واقعی واژه نیست.
                                            </p>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  ) : (
                                    <p className="text-[11px] text-[#AAA0B4] pt-1">
                                      فایل صوتی تأییدشده هنوز برای این صورت تلفظ ثبت نشده است.
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* Discrepancies */}
                  {entry.discrepancies.length > 0 && (
                    <section className="space-y-4 pt-6 border-t border-[#382D42]">
                      <h2 className="text-xl font-semibold text-[#F7F3FA]">
                        اختلاف نظر و مقایسهٔ منابع
                      </h2>
                      <div className="space-y-4">
                        {entry.discrepancies.map((d) => (
                          <div
                            key={d.id}
                            className="bg-[#211B29] border border-[#382D42] rounded-xl p-5 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#AAA0B4]">
                              <span>وضعیت: {DISCREPANCY_STATUS_FA[d.status] || d.status}</span>
                            </div>
                            <p className="text-sm leading-7 text-[#EAE4F0]">{d.summary}</p>
                            <ul className="space-y-1.5 text-xs text-[#CEC6D6] pt-2 border-t border-[#382D42]">
                              {d.positions.map((pos, i) => (
                                <li key={i}>
                                  <strong className="text-[#F7F3FA]">{pos.sourceTitle}:</strong>{' '}
                                  {pos.claimedValue}
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Scholarly citations */}
                  <section className="space-y-4 pt-6 border-t border-[#382D42]">
                    <h2 className="text-xl font-semibold text-[#F7F3FA]">منابع علمی و ارجاع‌ها</h2>
                    <div className="divide-y divide-[#382D42] border-t border-b border-[#382D42]">
                      {entry.sourceCitations.map((cit) => (
                        <div key={cit.id} className="py-4 space-y-1.5 text-sm">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-[#F7F3FA]">{cit.sourceTitle}</span>
                            <span className="text-xs text-[#AAA0B4] tabular-nums">
                              تاریخ بررسی: {cit.verifiedDate}
                            </span>
                          </div>
                          <p className="text-xs text-[#CEC6D6]">
                            {cit.authorOrInstitution} · {cit.editionOrVersion}
                            {cit.pageOrLocator ? ` · ${cit.pageOrLocator}` : ''}
                          </p>
                          {cit.notes && <p className="text-xs text-[#AAA0B4] leading-6">{cit.notes}</p>}
                          {cit.sourceUrl && isSafeHttpLink(cit.sourceUrl) && (
                            <a
                              href={cit.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs text-[#F0A7C8] hover:underline pt-1"
                            >
                              <span>نشانی مرجع</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Stage 5 dual-host radio dialogue preview */}
                  <section className="space-y-4 pt-6 border-t border-[#382D42]">
                    <div className="space-y-1.5">
                      <h2 className="text-xl font-semibold text-[#F7F3FA]">
                        پیش‌نمایش گفت‌وگوی رادیویی استاد نوا و نواچی
                      </h2>
                      <p className="text-xs leading-6 text-[#AAA0B4]">
                        تست بدون هزینهٔ نحوهٔ خوانش این مدخل در برنامه‌های آموزشی رادیو نوا.
                        هیچ تماس صوتی یا تولید پولی انجام نمی‌شود.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <select
                        aria-label="قالب برنامهٔ رادیویی"
                        value={radioFormat}
                        onChange={(e) => {
                          const fmt = e.target.value as 'word_of_the_day' | 'pronunciation_clinic' | 'etymology_and_dialect';
                          setRadioFormat(fmt);
                          if (radioPreview) handleLoadRadioPreview(fmt);
                        }}
                        className="h-10 px-3 rounded-lg bg-[#211B29] border border-[#382D42] text-xs text-[#CEC6D6] focus:border-[#9B6BE0] focus:outline-none"
                      >
                        <option value="word_of_the_day">واژهٔ روز (یک دقیقه موسیقی)</option>
                        <option value="pronunciation_clinic">تمرین تلفظ و بیان (تمرین روز)</option>
                        <option value="etymology_and_dialect">ریشه و گویش (دنیای موسیقی)</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleLoadRadioPreview(radioFormat)}
                        disabled={loadingRadioPreview}
                        className="h-10 px-4 rounded-lg border border-[#382D42] hover:border-[#9B6BE0] bg-[#211B29] text-xs font-medium text-[#F7F3FA] cursor-pointer transition-colors disabled:opacity-60"
                      >
                        {loadingRadioPreview ? 'در حال آماده‌سازی...' : 'نمایش پیش‌نویس گفت‌وگو'}
                      </button>
                    </div>

                    {radioPreviewError && (
                      <p className="text-xs text-[#F0A7C8]">{radioPreviewError}</p>
                    )}

                    {radioPreview && (
                      <div className="bg-[#211B29] border border-[#382D42] rounded-xl p-5 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#AAA0B4]">
                          <span className="font-semibold text-[#F7F3FA]">{radioPreview.title}</span>
                          <span>
                            برآورد مدت: {radioPreview.pipeline.estimatedDurationSeconds} ثانیه
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            وضعیت پخش: {radioPreview.readyForBroadcast ? 'آماده' : 'نیازمند بازبینی'}
                          </span>
                        </div>
                        {radioPreview.sandboxNotice && (
                          <p className="text-xs text-[#F0A7C8] leading-6">{radioPreview.sandboxNotice}</p>
                        )}
                        {radioPreview.broadcastBlockers.length > 0 && (
                          <ul className="space-y-1 text-xs text-[#F0A7C8] list-disc list-inside border-t border-[#382D42] pt-3">
                            {radioPreview.broadcastBlockers.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        )}
                        <div className="divide-y divide-[#382D42] border-t border-b border-[#382D42]">
                          {radioPreview.pipeline.turns.map((turn) => (
                            <div key={turn.index} className="py-3 space-y-1 text-sm">
                              <p className="text-xs font-semibold text-[#CEC6D6]">
                                {turn.speakerName}
                              </p>
                              <p className="text-sm leading-7 text-[#EAE4F0]">{turn.preparedTextForTts}</p>
                            </div>
                          ))}
                        </div>
                        <p className="text-[11px] text-[#AAA0B4] leading-5">
                          {radioPreview.pipeline.aiDisclosureText}
                        </p>
                      </div>
                    )}
                  </section>
                </div>

                {/* Margin reference & attribution rail */}
                <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
                  <div className="bg-[#211B29] border border-[#382D42] rounded-xl p-6 space-y-4">
                    <h2 className="text-base font-semibold text-[#F7F3FA]">ارجاع به این مدخل</h2>
                    <p className="text-xs leading-6 text-[#AAA0B4]">
                      {entry.attribution.citationPolicy}
                    </p>
                    <dl className="space-y-3 text-xs border-t border-[#382D42] pt-4">
                      <div>
                        <dt className="text-[#AAA0B4]">نام مرجع</dt>
                        <dd className="text-[#F7F3FA] mt-0.5">{entry.attribution.sourceName}</dd>
                      </div>
                      <div>
                        <dt className="text-[#AAA0B4]">مجوز داده</dt>
                        <dd className="text-[#F7F3FA] mt-0.5">{entry.attribution.license}</dd>
                      </div>
                      <div>
                        <dt className="text-[#AAA0B4]">نشانی مستقیم</dt>
                        <dd dir="ltr" className="text-[#F0A7C8] font-mono break-all mt-0.5 text-[11px]">
                          {entry.permalink}
                        </dd>
                      </div>
                    </dl>
                    <div className="flex flex-col gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => handleCopy('attr', entry.attribution.attributionText)}
                        className="w-full py-2.5 px-4 rounded-lg bg-[#9B6BE0] hover:bg-[#B184EE] text-[#15121B] text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        {copiedKey === 'attr' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === 'attr' ? 'متن ارجاع کپی شد' : 'کپی متن ارجاع'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy('link', entry.permalink)}
                        className="w-full py-2 px-4 rounded-lg border border-[#382D42] hover:border-[#9B6BE0] text-[#CEC6D6] text-xs inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                      >
                        {copiedKey === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedKey === 'link' ? 'پیوند مستقیم کپی شد' : 'کپی پیوند مستقیم'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="bg-[#211B29] border border-[#382D42] rounded-xl p-6 space-y-3">
                    <h3 className="text-sm font-semibold text-[#F7F3FA]">دسترسی توسعه‌دهندگان</h3>
                    <p className="text-xs text-[#AAA0B4] leading-6">
                      دریافت اطلاعات ساختاریافتهٔ همین مدخل بدون نیاز به ورود:
                    </p>
                    <div className="flex flex-col gap-2 text-xs">
                      <a
                        href={`${entry.attribution.apiEndpoint}${entry.dataTier === 'sample_fixture' ? '?preview_samples=1' : ''}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-[#F0A7C8] hover:underline"
                      >
                        <FileJson className="w-3.5 h-3.5" />
                        <span>خروجی ساختاریافتهٔ این مدخل</span>
                      </a>
                      <a
                        href={entry.attribution.developerDocsPath}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-[#CEC6D6] hover:text-[#F7F3FA] hover:underline"
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>مشاهدهٔ سند رسمی رابط عمومی</span>
                      </a>
                    </div>
                  </div>
                </aside>
              </article>
            )}
          </div>
        ) : (
          /* PUBLIC INDEX & SEARCH VIEW (/pronunciation) */
          <div className="space-y-12">
            <section className="space-y-6 max-w-3xl">
              <p className="text-xs text-[#AAA0B4]">مرجع مستقل زبان فارسی · آوانگاری · گویش‌های ایران</p>
              <h1 className="text-4xl sm:text-5xl font-bold text-[#F7F3FA] leading-tight text-balance">
                فرهنگ و بانک تلفظ نوا
              </h1>
              <p className="text-base leading-8 text-[#CEC6D6] max-w-2xl">
                تلفظ درست واژه‌های شعر کلاسیک، موسیقی ایرانی و آواز: اعراب، آوانگاری بین‌المللی (IPA)،
                هجابندی و تکیه، هم‌خوان با لغت‌نامهٔ دهخدا و فرهنگ معین. تعریف‌ها نوشتهٔ مستقل نواست.
              </p>
              <p className="text-xs leading-6 text-[#AAA0B4] max-w-2xl">
                منبع: «فرهنگ و بانک تلفظ نوا» —{' '}
                <a href="https://studionava.ir" className="underline hover:text-[#F7F3FA]">
                  studionava.ir
                </a>
                {pendingReviewCount && !previewSamples
                  ? ` · ${pendingReviewCount.toLocaleString('fa-IR')} واژهٔ دیگر در صف بازبینی است و پس از تأیید افزوده می‌شود.`
                  : ''}
              </p>

              <form onSubmit={handleSearchSubmit} className="pt-2 flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#AAA0B4] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="جست‌وجوی واژه (مثلاً: نوا، مهر)"
                    className="w-full h-12 pr-11 pl-4 rounded-lg bg-[#211B29] border border-[#382D42] focus:border-[#9B6BE0] focus:outline-none text-sm text-[#F7F3FA] placeholder:text-[#AAA0B4]"
                  />
                </div>
                <button
                  type="submit"
                  className="h-12 px-7 rounded-lg bg-[#9B6BE0] hover:bg-[#B184EE] text-[#15121B] text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  جست‌وجو
                </button>
              </form>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <select
                  aria-label="فیلتر دسته"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#211B29] border border-[#382D42] text-xs text-[#CEC6D6] focus:border-[#9B6BE0] focus:outline-none"
                >
                  <option value="">همهٔ دسته‌ها</option>
                  {Object.entries(LEXICON_CATEGORY_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="فیلتر گویش"
                  value={dialect}
                  onChange={(e) => setDialect(e.target.value)}
                  className="h-10 px-3 rounded-lg bg-[#211B29] border border-[#382D42] text-xs text-[#CEC6D6] focus:border-[#9B6BE0] focus:outline-none"
                >
                  <option value="">همهٔ گونه‌ها و گویش‌ها</option>
                  {PERSIAN_DIALECTS.map((d) => (
                    <option key={d.code} value={d.code}>
                      {d.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => handleTogglePreview(!previewSamples)}
                  className={`h-10 px-4 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                    previewSamples
                      ? 'bg-[#292131] border-[#F0A7C8]/60 text-[#F0A7C8]'
                      : 'bg-[#211B29] border-[#382D42] text-[#CEC6D6] hover:border-[#9B6BE0]'
                  }`}
                >
                  {previewSamples ? 'بازگشت به فهرست تأییدشده' : 'نمایش نمونه‌های آزمایشی ایزوله'}
                </button>
              </div>
            </section>

            {/* Results section */}
            <section className="space-y-6 border-t border-[#382D42] pt-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="text-xl font-semibold text-[#F7F3FA]">نتایج جست‌وجو</h2>
                <span className="text-xs text-[#AAA0B4] tabular-nums">
                  {searchTotal} مدخل {previewSamples ? '(پیش‌نمایش آزمایشی)' : '(تأییدشده)'}
                </span>
              </div>

              {sandboxNotice && (
                <div className="bg-[#292131] border border-[#F0A7C8]/40 rounded-xl px-5 py-3.5 text-sm text-[#F0A7C8]">
                  {sandboxNotice}
                </div>
              )}

              {loadingSearch && (
                <p className="py-10 text-sm text-[#AAA0B4]">در حال جست‌وجو در فرهنگ نوا...</p>
              )}

              {!loadingSearch && searchError && (
                <p className="py-6 text-sm text-[#F0A7C8]">{searchError}</p>
              )}

              {!loadingSearch && !searchError && searchResults.length === 0 && (
                <div className="bg-[#211B29] border border-[#382D42] rounded-xl p-8 space-y-4 max-w-2xl">
                  <p className="text-sm leading-7 text-[#EAE4F0]">
                    {searchNote || 'مدخل تأییدشده‌ای با این شرط جست‌وجو پیدا نشد.'}
                  </p>
                  {!previewSamples && (
                    <button
                      type="button"
                      onClick={() => handleTogglePreview(true)}
                      className="px-4 py-2 rounded-lg bg-[#9B6BE0] hover:bg-[#B184EE] text-[#15121B] text-xs font-semibold cursor-pointer transition-colors"
                    >
                      مشاهدهٔ نمونه‌های آزمایشی محیط ایزوله
                    </button>
                  )}
                </div>
              )}

              {!loadingSearch && !searchError && searchResults.length > 0 && (
                <div className="divide-y divide-[#382D42] border-t border-b border-[#382D42]">
                  {searchResults.map((item) => (
                    <div
                      key={item.id}
                      className="py-6 flex flex-col md:flex-row md:items-start md:justify-between gap-4"
                    >
                      <div className="space-y-2 max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#AAA0B4]">
                          <span>{item.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.sourceCount} ارجاع علمی</span>
                          {item.discrepancyCount > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{item.discrepancyCount} اختلاف ثبت‌شده</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span
                            className={
                              item.verificationLabel === 'تأییدشده'
                                ? 'text-[#B5E5C5]'
                                : 'text-[#F0A7C8]'
                            }
                          >
                            {item.verificationLabel}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenEntry(item.slug, previewSamples)}
                          className="text-2xl font-bold text-[#F7F3FA] hover:text-[#F0A7C8] font-poem cursor-pointer transition-colors text-right"
                        >
                          {item.headword}
                        </button>
                        <p className="text-sm leading-7 text-[#CEC6D6]">{item.summaryDefinition}</p>
                        {item.previewPronunciations.length > 0 && (
                          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-[#AAA0B4]">
                            {item.previewPronunciations.map((pr, idx) => (
                              <span key={idx} className="inline-flex items-center gap-1.5">
                                <Volume2 className="w-3.5 h-3.5 text-[#9B6BE0]" />
                                <span>{PRONUNCIATION_STYLE_LABELS[pr.style]}:</span>
                                <span dir="ltr" className="font-mono text-[#F0A7C8]">
                                  {pr.ipa}
                                </span>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleOpenEntry(item.slug, previewSamples)}
                        className="self-start px-4 py-2 rounded-lg border border-[#382D42] hover:border-[#9B6BE0] text-xs font-medium text-[#F7F3FA] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                      >
                        مشاهدهٔ صفحهٔ مدخل
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {!loadingSearch && !searchError && searchResults.length > 0 && searchResults.length < searchTotal && (
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={loadMoreResults}
                    disabled={loadingMore}
                    className="px-5 py-2.5 rounded-lg border border-[#382D42] bg-[#211B29] hover:border-[#9B6BE0] text-xs font-medium text-[#F7F3FA] cursor-pointer disabled:opacity-50 transition-colors"
                  >
                    {loadingMore
                      ? 'در حال بارگذاری…'
                      : `نمایش واژه‌های بیشتر (${(searchTotal - searchResults.length).toLocaleString('fa-IR')} مانده)`}
                  </button>
                </div>
              )}
            </section>

            {/* Audio Bank summary band */}
            {audioSummary && (
              <section className="space-y-5 border-t border-[#382D42] pt-10">
                <div className="space-y-2 max-w-2xl">
                  <h2 className="text-xl font-semibold text-[#F7F3FA]">
                    وضعیت بانک صوتی تلفظ
                  </h2>
                  <p className="text-sm leading-7 text-[#AAA0B4]">
                    اولویت همواره با ضبط صدای انسان با رضایت‌نامهٔ ثبت‌شده است. هر فایل پیش از پخش
                    عمومی باید کنترل کیفیت را بگذراند و سرویس‌های پولی تبدیل متن به گفتار به‌صورت
                    پیش‌فرض غیرفعال هستند.
                  </p>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="bg-[#211B29] border border-[#382D42] rounded-xl p-4 space-y-1">
                    <p className="text-xs text-[#AAA0B4]">فایل‌های صوتی تأییدشده</p>
                    <p className="text-2xl font-bold text-[#F7F3FA] tabular-nums">{audioSummary.approvedCount}</p>
                  </div>
                  <div className="bg-[#211B29] border border-[#382D42] rounded-xl p-4 space-y-1">
                    <p className="text-xs text-[#AAA0B4]">ضبط صدای انسان</p>
                    <p className="text-2xl font-bold text-[#F7F3FA] tabular-nums">{audioSummary.humanRecordingCount}</p>
                  </div>
                  <div className="bg-[#211B29] border border-[#382D42] rounded-xl p-4 space-y-1">
                    <p className="text-xs text-[#AAA0B4]">تولید هوش مصنوعی</p>
                    <p className="text-2xl font-bold text-[#F7F3FA] tabular-nums">{audioSummary.aiTtsCount}</p>
                  </div>
                  <div className="bg-[#211B29] border border-[#382D42] rounded-xl p-4 space-y-1">
                    <p className="text-xs text-[#AAA0B4]">پوشش صوتی تلفظ‌ها</p>
                    <p className="text-2xl font-bold text-[#F7F3FA] tabular-nums">{audioSummary.coveragePercent}%</p>
                  </div>
                </div>
                {audioSummary.sandboxNotice && (
                  <p className="text-xs text-[#F0A7C8]">{audioSummary.sandboxNotice}</p>
                )}
              </section>
            )}

            {/* Authoritative reference sources section */}
            <section id="reference-sources" className="space-y-6 border-t border-[#382D42] pt-10">
              <div className="space-y-2 max-w-2xl">
                <h2 className="text-xl font-semibold text-[#F7F3FA]">
                  منابع معتبر و سیاست حقوق نشر
                </h2>
                <p className="text-sm leading-7 text-[#AAA0B4]">
                  منابع دارای حق نشر صرفاً برای ارجاع و مقایسهٔ علمی ثبت می‌شوند و هیچ متن دارای حق نشری
                  بدون مجوز رسمی کپی یا بازنشر نمی‌شود.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {sources.map((src) => (
                  <div
                    key={src.id}
                    className="bg-[#211B29] border border-[#382D42] rounded-xl p-5 space-y-2"
                  >
                    <h3 className="text-sm font-semibold text-[#F7F3FA]">{src.title}</h3>
                    <p className="text-xs text-[#CEC6D6] leading-6">{src.authorOrInstitution}</p>
                    <p className="text-xs text-[#AAA0B4] leading-6">{src.scholarlyNote}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Developer OpenAPI footer band */}
            <section className="bg-[#211B29] border border-[#382D42] rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2 max-w-xl">
                <h2 className="text-lg font-semibold text-[#F7F3FA]">رابط عمومی برای توسعه‌دهندگان و ابزارهای هوشمند</h2>
                <p className="text-sm text-[#CEC6D6] leading-7">
                  جست‌وجو، دریافت اطلاعات معتبر، آوانگاری و پیوند مستقیم هر مدخل بدون نیاز به ورود به پنل مدیریت.
                </p>
              </div>
              <a
                href="/api/v1/lexicon/openapi.json"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#9B6BE0] hover:bg-[#B184EE] text-[#15121B] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
              >
                <FileJson className="w-4 h-4" />
                <span>دریافت مستند استاندارد</span>
              </a>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
