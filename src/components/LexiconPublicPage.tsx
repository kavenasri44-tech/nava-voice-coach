import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  FileJson,
  Search,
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

interface LexiconPublicPageProps {
  initialSlug: string | null;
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
  onNavigatePath,
  onBackToStudio,
}: LexiconPublicPageProps) {
  const [slug, setSlug] = useState<string | null>(initialSlug);
  const [previewSamples, setPreviewSamples] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('preview_samples') === '1';
  });

  // Search view state
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string>('');
  const [dialect, setDialect] = useState<string>('');
  const [searchResults, setSearchResults] = useState<SearchEntrySummary[]>([]);
  const [searchTotal, setSearchTotal] = useState(0);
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
            فرهنگ فارسی نوا
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm text-[#CEC6D6]">
            <button
              type="button"
              onClick={handleBackToIndex}
              className="hover:text-[#F7F3FA] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              جست‌وجوی واژگان
            </button>
            <a
              href="#reference-sources"
              className="hover:text-[#F7F3FA] transition-colors whitespace-nowrap shrink-0"
            >
              منابع علمی
            </a>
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
        {/* DEDICATED ENTRY DETAIL VIEW (/pronunciation/:slug) */}
        {slug ? (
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
                فرهنگ جامع و بانک تلفظ فارسی نوا
              </h1>
              <p className="text-base leading-8 text-[#CEC6D6] max-w-2xl">
                دسترسی عمومی برای پژوهشگران، هنرجویان، توسعه‌دهندگان و ابزارهای هوشمند به معنی، ریشه،
                آوانگاری بین‌المللی، هجابندی، تکیه و ارجاع‌های علمی مستند با رعایت کامل حقوق نشر منابع فارسی.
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
