// ============================================================================
// NAVA STAGE 2 — PERSIAN LEXICON & PRONUNCIATION CORE ENGINE (ISOLATED)
// Independent domain store & workflow layer for:
// - Standard lexicon entry CRUD with immutable version history
// - IPA, syllabification, stress formatting & register separation
// - Scholarly citations (Dehkhoda, Moin, Sokhan, linguistics, academic)
// - Transparent cross-source discrepancy tracking
// - Specialist verification & explicit «تأییدنشده» labeling for AI suggestions
// - Community contribution intake & moderation queue
// - Clean attribution & direct permalink envelopes for Public API v1
// - Loose bridge export for استاد نوا & نواچی (Stage 5)
//
// NOTE: Strictly isolated in-memory engine (no production D1, Cloudflare,
// GitHub, or external paid service calls). Designed to map 1:1 to D1 in later
// approved stages.
// ============================================================================

import {
  AUTHORITATIVE_PERSIAN_REFERENCE_SOURCES,
  buildLexiconSlug,
  canExposeLexiconEntryInPublicApi,
  canPublishLexiconEntry,
  DEFAULT_LEXICON_API_POLICIES,
  LEXICON_CATEGORY_LABELS,
  LexiconApiResponse,
  LexiconCategory,
  LexiconContentAuthorship,
  LexiconContribution,
  LexiconDiscrepancyField,
  LexiconEntry,
  LexiconLicenseKind,
  LexiconPartOfSpeech,
  LexiconReferenceSourceRecord,
  LexiconSearchQuery,
  LexiconSourceCitation,
  LexiconSourceDiscrepancy,
  LexiconStatus,
  LexiconVersionRecord,
  normalizePersianLexiconKey,
  PERSIAN_DIALECTS,
  PersianDialectCode,
  validateLexiconEntryInput,
  validateLexiconSourceCitation,
} from './persianLexicon.ts';
import {
  ALLOWED_PRONUNCIATION_AUDIO_MIME_TYPES,
  buildPronunciationAudioStorageKey,
  canApprovePronunciationAudio,
  canMarkPronunciationVerified,
  createMemoryAudioStorageAdapter,
  detectAudioMagicFormat,
  estimateTtsBatchCost,
  evaluatePronunciationAudioQc,
  getPronunciationVerificationLabel,
  isSafePronunciationAudioUrl,
  PRONUNCIATION_AUDIO_BANK_POLICIES,
  PRONUNCIATION_AUDIO_SOURCE_LABELS,
  PronunciationAudioAsset,
  PronunciationAudioQcReport,
  PronunciationAudioSourceType,
  PronunciationAudioStorageAdapter,
  PronunciationGlossaryTerm,
  PronunciationOriginType,
  PronunciationStyle,
  PronunciationTtsBatchItem,
  PronunciationTtsBatchJob,
  PronunciationVariant,
  PronunciationVerificationLabel,
  selectPreferredPronunciationAudio,
  validatePronunciationAudioAssetInput,
  validatePronunciationVariant,
} from './pronunciationEngine.ts';
import { seedNavaCanonicalLexicon, type NavaSeedReport } from './lexiconCanonicalSeed.ts';

/**
 * تفکیک قطعی دادهٔ آزمایشی محیط ایزوله از دادهٔ معتبر و تأییدشده.
 * در پاسخ‌های عمومی API، دادهٔ آزمایشی به‌طور پیش‌فرض هرگز برگردانده نمی‌شود.
 */
export type LexiconDataTier = 'sample_fixture' | 'verified_canonical';

export type LexiconEntryOrigin =
  | 'editorial'
  | 'specialist'
  | 'community'
  | 'ai_suggested';

export interface LexiconStoredEntry extends LexiconEntry {
  dataTier: LexiconDataTier;
  entryOrigin: LexiconEntryOrigin;
  verificationLabel: PronunciationVerificationLabel;
}

export interface LexiconStoredPronunciation extends PronunciationVariant {
  dataTier: LexiconDataTier;
  verificationLabel: PronunciationVerificationLabel;
}

export interface LexiconStoredAudioAsset extends PronunciationAudioAsset {
  dataTier: LexiconDataTier;
  qcReport: PronunciationAudioQcReport | null;
  approvedBy: string | null;
  approvedAt: string | null;
  isSyntheticTestFixture?: boolean;
}

export interface PublicApiAudioDisclosure {
  id: string;
  url: string;
  sourceType: PronunciationAudioSourceType;
  sourceLabel: string;
  speakerName: string;
  isFictionalAiVoice: boolean;
  isSyntheticTestFixture: boolean;
  dialectCode: PersianDialectCode;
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

export interface NavaAttributionEnvelope {
  sourceName: string;
  provider: string;
  canonicalUrl: string;
  apiEndpoint: string;
  license: string;
  attributionText: string;
  citationPolicy: string;
  developerDocsPath: string;
}

export interface PublicApiPronunciationPayload {
  id: string;
  style: PronunciationStyle;
  dialectCode: PersianDialectCode;
  diacriticizedForm: string;
  ipa: string;
  syllables: string[];
  formattedSyllables: string;
  primaryStressIndex: number;
  secondaryStressIndex: number | null;
  homographGroupId: string | null;
  disambiguationCue: string;
  originType: PronunciationOriginType;
  verificationLabel: PronunciationVerificationLabel;
  verifiedBy: string | null;
  preferredAudioUrl: string | null;
  preferredAudioMeta: PublicApiAudioDisclosure | null;
  sourceCitations: LexiconSourceCitation[];
  discrepancies: LexiconSourceDiscrepancy[];
}

export interface PublicApiLexiconEntryPayload {
  id: string;
  slug: string;
  headword: string;
  diacriticizedHeadword: string;
  category: LexiconCategory;
  partOfSpeech: LexiconPartOfSpeech;
  domainTag: string;
  definitions: string[];
  etymology: string;
  rootNote: string;
  usageNotes: string;
  examples: LexiconEntry['examples'];
  relatedTerms: string[];
  synonyms: string[];
  antonyms: string[];
  dialectCode: PersianDialectCode;
  dataTier: LexiconDataTier;
  verificationLabel: PronunciationVerificationLabel;
  contentAuthorship: LexiconContentAuthorship;
  meaningComparisonNote: string;
  sourceCitations: LexiconSourceCitation[];
  discrepancies: LexiconSourceDiscrepancy[];
  pronunciationsByRegister: {
    standard: PublicApiPronunciationPayload[];
    colloquial: PublicApiPronunciationPayload[];
    dialect: PublicApiPronunciationPayload[];
    literary: PublicApiPronunciationPayload[];
    technical: PublicApiPronunciationPayload[];
  };
  version: number;
  updatedAt: string;
  attribution: NavaAttributionEnvelope;
}

export interface CreateLexiconEntryInput {
  headword: string;
  /** Stable slug (e.g. for homograph senses); falls back to one built from the headword. */
  slug?: string;
  diacriticizedHeadword?: string;
  category: LexiconCategory;
  partOfSpeech: LexiconPartOfSpeech;
  domainTag?: string;
  definitions: string[];
  etymology?: string;
  rootNote?: string;
  usageNotes?: string;
  examples?: LexiconEntry['examples'];
  relatedTerms?: string[];
  synonyms?: string[];
  antonyms?: string[];
  dialectCode?: PersianDialectCode;
  sourceName?: string;
  sourceUrl?: string;
  sourceCitations?: LexiconSourceCitation[];
  meaningComparisonNote?: string;
  discrepancies?: LexiconSourceDiscrepancy[];
  contentAuthorship: LexiconContentAuthorship;
  licenseKind: LexiconLicenseKind;
  publicApiLicenseLabel?: string;
  consentDocumented?: boolean;
  contributorType?: LexiconEntry['contributorType'];
  contributorName?: string;
  entryOrigin?: LexiconEntryOrigin;
  dataTier?: LexiconDataTier;
}

export interface ExtendedLexiconSearchQuery extends LexiconSearchQuery {
  dataTier?: LexiconDataTier | 'all';
  verificationLabel?: PronunciationVerificationLabel;
  hasDiscrepancies?: boolean;
}

export interface EngineOperationResult<T> {
  ok: boolean;
  data?: T;
  errors: string[];
  warnings: string[];
}

export interface UpdateLexiconEntryPatch {
  diacriticizedHeadword?: string;
  category?: LexiconCategory;
  partOfSpeech?: LexiconPartOfSpeech;
  domainTag?: string;
  definitions?: string[];
  etymology?: string;
  rootNote?: string;
  usageNotes?: string;
  examples?: LexiconEntry['examples'];
  relatedTerms?: string[];
  synonyms?: string[];
  antonyms?: string[];
  meaningComparisonNote?: string;
  contentAuthorship?: LexiconContentAuthorship;
  licenseKind?: LexiconLicenseKind;
  publicApiLicenseLabel?: string;
  consentDocumented?: boolean;
}

export interface LexiconStoreSnapshot {
  schemaVersion: 1;
  exportedAt: string;
  seq: number;
  entries: LexiconStoredEntry[];
  versions: Array<[string, LexiconVersionRecord[]]>;
  pronunciations: LexiconStoredPronunciation[];
  audioAssets: LexiconStoredAudioAsset[];
  ttsBatchJobs?: PronunciationTtsBatchJob[];
  contributions: LexiconContribution[];
  promotedContributions: Array<[string, string]>;
}

export interface LexiconPersistenceAdapter {
  load: () => LexiconStoreSnapshot | null;
  save: (snapshot: LexiconStoreSnapshot) => void;
}

export function createMemoryPersistenceAdapter(): LexiconPersistenceAdapter & { hasData: () => boolean } {
  let saved: LexiconStoreSnapshot | null = null;
  return {
    load: () => (saved ? JSON.parse(JSON.stringify(saved)) : null),
    save: (snapshot) => {
      saved = JSON.parse(JSON.stringify(snapshot));
    },
    hasData: () => saved !== null,
  };
}

export interface LexiconModerationQueueSummary {
  totalEntries: number;
  sampleFixturesCount: number;
  verifiedCanonicalCount: number;
  unverifiedEntriesCount: number;
  pendingContributionsCount: number;
  promotedContributionsCount: number;
  openDiscrepanciesCount: number;
  unverifiedAiPronunciationsCount: number;
}

export interface PronunciationAudioBankSummary {
  dataTier: LexiconDataTier | 'all';
  totalAssets: number;
  humanRecordingCount: number;
  aiTtsCount: number;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
  suspendedCount: number;
  qcPassedCount: number;
  qcFailedCount: number;
  totalPronunciationVariants: number;
  variantsWithApprovedAudio: number;
  coveragePercent: number;
  ttsBatchJobsCount: number;
  paidExternalTtsEnabled: false;
  policies: typeof PRONUNCIATION_AUDIO_BANK_POLICIES;
}

export const NAVA_LEXICON_CANONICAL_BASE_URL = 'https://studionava.ir';
export const NAVA_LEXICON_PUBLIC_API_BASE_PATH = '/api/v1/lexicon';
export const NAVA_LEXICON_DOCS_PATH = '/api/v1/lexicon/openapi.json';

function makeId(prefix: string, seq: number): string {
  return `${prefix}-${Date.now().toString(36)}-${seq}`;
}

/**
 * نمایش خوانای هجابندی همراه با علامت تکیه اصلی (ˈ) و فرعی (ˌ)
 */
export function formatSyllablesWithStress(
  syllables: string[],
  primaryStressIndex: number,
  secondaryStressIndex: number | null = null
): string {
  if (!syllables || syllables.length === 0) return '';
  return syllables
    .map((syl, idx) => {
      if (idx === primaryStressIndex) return `ˈ${syl}`;
      if (secondaryStressIndex !== null && idx === secondaryStressIndex) return `ˌ${syl}`;
      return syl;
    })
    .join('·');
}

/**
 * ساخت پیوند مستقیم و پایدار به مدخل برای ارجاع‌دهی شفاف در وب و API
 */
export function buildLexiconEntryPermalink(
  slug: string,
  baseUrl: string = NAVA_LEXICON_CANONICAL_BASE_URL
): string {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const cleanSlug = encodeURIComponent(slug.trim());
  return `${cleanBase}/pronunciation/${cleanSlug}`;
}

/**
 * ساخت بستهٔ انتساب منبع روشن، منصفانه و سازگار با مجوزهای داده (بدون تبلیغ اجباری).
 * به توسعه‌دهندگان و ابزارهای هوش مصنوعی کمک می‌کند به‌راحتی به مدخل اصلی نوا ارجاع دهند.
 */
export function buildNavaAttributionEnvelope(
  entry: Pick<LexiconEntry, 'headword' | 'slug' | 'publicApiLicenseLabel'>,
  baseUrl: string = NAVA_LEXICON_CANONICAL_BASE_URL
): NavaAttributionEnvelope {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const canonicalUrl = buildLexiconEntryPermalink(entry.slug, cleanBase);
  const apiEndpoint = `${NAVA_LEXICON_PUBLIC_API_BASE_PATH}/entries/${encodeURIComponent(entry.slug)}`;
  const license = entry.publicApiLicenseLabel.trim() || 'مجوز منبع نیازمند تکمیل است';

  return {
    sourceName: 'فرهنگ و بانک تلفظ نوا',
    provider: 'استودیو نوا',
    canonicalUrl,
    apiEndpoint,
    license,
    attributionText: `منبع: فرهنگ و بانک تلفظ نوا — مدخل «${entry.headword}» (${canonicalUrl}) | مجوز: ${license}`,
    citationPolicy:
      'انتساب منبع بر پایهٔ شفافیت علمی و شرایط مجوز انتخاب‌شده ارائه می‌شود؛ هدف ارائهٔ پیوند مستقیم به مدخل معتبر است، نه تحمیل تبلیغ.',
    developerDocsPath: NAVA_LEXICON_DOCS_PATH,
  };
}

/**
 * موتور ایزولهٔ فرهنگ جامع فارسی و تلفظ (مرحلهٔ دوم).
 * قابل جایگزینی با آداپتور Cloudflare D1 در مراحل بعدی بدون تغییر لایهٔ دامنه.
 */
export function createIsolatedLexiconEngine(options?: {
  baseUrl?: string;
  seedSampleFixtures?: boolean;
  /** Load «فرهنگ و بانک تلفظ نوا» canonical entries from shared/lexicon-data. */
  seedCanonicalLexicon?: boolean;
  persistence?: LexiconPersistenceAdapter;
  audioStorage?: PronunciationAudioStorageAdapter;
}) {
  const baseUrl = options?.baseUrl || NAVA_LEXICON_CANONICAL_BASE_URL;
  const persistence = options?.persistence;
  const audioStorage = options?.audioStorage || createMemoryAudioStorageAdapter();
  let seq = 1;

  const entries = new Map<string, LexiconStoredEntry>();
  const versions = new Map<string, LexiconVersionRecord[]>();
  const pronunciations = new Map<string, LexiconStoredPronunciation>();
  const audioAssets = new Map<string, LexiconStoredAudioAsset>();
  const ttsBatchJobs = new Map<string, PronunciationTtsBatchJob>();
  const contributions = new Map<string, LexiconContribution>();
  const promotedContributions = new Map<string, string>(); // contributionId -> entryId
  const sourceRegistry: LexiconReferenceSourceRecord[] = [...AUTHORITATIVE_PERSIAN_REFERENCE_SOURCES];

  function exportSnapshot(): LexiconStoreSnapshot {
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      seq,
      entries: Array.from(entries.values()),
      versions: Array.from(versions.entries()),
      pronunciations: Array.from(pronunciations.values()),
      audioAssets: Array.from(audioAssets.values()),
      ttsBatchJobs: Array.from(ttsBatchJobs.values()),
      contributions: Array.from(contributions.values()),
      promotedContributions: Array.from(promotedContributions.entries()),
    };
  }

  function persistIfConfigured(): void {
    if (persistence) {
      persistence.save(exportSnapshot());
    }
  }

  function importSnapshot(raw: LexiconStoreSnapshot | string): EngineOperationResult<{
    entriesCount: number;
    pronunciationsCount: number;
    contributionsCount: number;
  }> {
    let parsed: unknown = raw;
    if (typeof raw === 'string') {
      try {
        parsed = JSON.parse(raw);
      } catch {
        return { ok: false, errors: ['قالب دادهٔ پشتیبان معتبر نیست.'], warnings: [] };
      }
    }
    const snap = parsed as Partial<LexiconStoreSnapshot>;
    if (!snap || snap.schemaVersion !== 1 || !Array.isArray(snap.entries)) {
      return { ok: false, errors: ['نسخه یا ساختار دادهٔ پشتیبان پشتیبانی نمی‌شود.'], warnings: [] };
    }

    entries.clear();
    versions.clear();
    pronunciations.clear();
    audioAssets.clear();
    ttsBatchJobs.clear();
    contributions.clear();
    promotedContributions.clear();

    for (const e of snap.entries) entries.set(e.id, e);
    for (const [entryId, history] of snap.versions || []) versions.set(entryId, [...history]);
    for (const v of snap.pronunciations || []) pronunciations.set(v.id, v);
    for (const a of snap.audioAssets || []) audioAssets.set(a.id, a);
    for (const j of snap.ttsBatchJobs || []) ttsBatchJobs.set(j.id, j);
    for (const c of snap.contributions || []) contributions.set(c.id, c);
    for (const [cId, eId] of snap.promotedContributions || []) promotedContributions.set(cId, eId);
    seq = typeof snap.seq === 'number' && snap.seq > 0 ? snap.seq : entries.size + pronunciations.size + 1;

    return {
      ok: true,
      data: {
        entriesCount: entries.size,
        pronunciationsCount: pronunciations.size,
        contributionsCount: contributions.size,
      },
      errors: [],
      warnings: [],
    };
  }

  function recordVersion(entry: LexiconStoredEntry, changeSummary: string, editorActor: string): void {
    const history = versions.get(entry.id) || [];
    const rec: LexiconVersionRecord = {
      id: makeId('ver', seq++),
      entryId: entry.id,
      version: entry.version,
      changeSummary,
      snapshotJson: JSON.stringify(entry),
      editorActor,
      createdAt: new Date().toISOString(),
    };
    history.push(rec);
    versions.set(entry.id, history);
  }

  function computeEntryVerificationLabel(
    status: LexiconStatus,
    reviewedBy: string | null,
    entryOrigin: LexiconEntryOrigin
  ): PronunciationVerificationLabel {
    if (status !== 'approved') return 'تأییدنشده';
    if (entryOrigin === 'ai_suggested' && !reviewedBy?.trim()) return 'تأییدنشده';
    return 'تأییدشده';
  }

  function listReferenceSources(): ReadonlyArray<LexiconReferenceSourceRecord> {
    return sourceRegistry;
  }

  function createEntry(
    input: CreateLexiconEntryInput,
    actor = 'editorial-system'
  ): EngineOperationResult<LexiconStoredEntry> {
    const validation = validateLexiconEntryInput({
      headword: input.headword,
      diacriticizedHeadword: input.diacriticizedHeadword,
      definitions: input.definitions,
      licenseKind: input.licenseKind,
      contentAuthorship: input.contentAuthorship,
      consentDocumented: input.consentDocumented,
      sourceCitations: input.sourceCitations,
      sourceName: input.sourceName,
    });

    if (!validation.valid) {
      return { ok: false, errors: validation.errors, warnings: validation.warnings };
    }

    const normalizedKey = normalizePersianLexiconKey(input.headword);
    const dialectCode: PersianDialectCode = input.dialectCode || 'fa-IR-standard';
    const dataTier: LexiconDataTier = input.dataTier || 'verified_canonical';
    const entryOrigin: LexiconEntryOrigin = input.entryOrigin || 'editorial';

    // جلوگیری از ثبت مدخل تکراری با کلید نرمال‌شده، گویش و لایهٔ دادهٔ یکسان.
    // هم‌نویسه‌هایی که اعراب متفاوت دارند (مِهر / مُهر) یا شناسهٔ معنایی جدا دارند، مدخل مستقل‌اند.
    const requestedSlug = (input.slug || '').trim();
    const diacriticized = (input.diacriticizedHeadword || '').trim();
    for (const existing of entries.values()) {
      if (
        existing.normalizedKey === normalizedKey &&
        existing.dialectCode === dialectCode &&
        existing.dataTier === dataTier &&
        existing.category === input.category &&
        (!diacriticized || !existing.diacriticizedHeadword || existing.diacriticizedHeadword === diacriticized) &&
        (!requestedSlug || existing.slug === requestedSlug)
      ) {
        return {
          ok: false,
          errors: [`مدخل مشابه برای «${input.headword}» در این دسته و گویش از قبل وجود دارد.`],
          warnings: validation.warnings,
        };
      }
    }

    const now = new Date().toISOString();
    const id = makeId('lex', seq++);
    const baseSlug = requestedSlug || buildLexiconSlug(input.headword, dialectCode);
    let slugTaken = false;
    for (const e of entries.values()) {
      if (e.slug === baseSlug) {
        slugTaken = true;
        break;
      }
    }
    const slug = slugTaken ? `${baseSlug}-${id.slice(-4)}` : baseSlug;

    const entry: LexiconStoredEntry = {
      id,
      slug,
      headword: input.headword.trim(),
      normalizedKey,
      diacriticizedHeadword: (input.diacriticizedHeadword || '').trim(),
      category: input.category,
      partOfSpeech: input.partOfSpeech,
      domainTag: (input.domainTag || '').trim(),
      definitions: input.definitions.map((d) => d.trim()).filter(Boolean),
      etymology: (input.etymology || '').trim(),
      rootNote: (input.rootNote || '').trim(),
      usageNotes: (input.usageNotes || '').trim(),
      examples: input.examples || [],
      relatedTerms: input.relatedTerms || [],
      synonyms: input.synonyms || [],
      antonyms: input.antonyms || [],
      dialectCode,
      sourceName: (input.sourceName || input.sourceCitations?.[0]?.sourceTitle || '').trim(),
      sourceUrl: (input.sourceUrl || input.sourceCitations?.[0]?.sourceUrl || '').trim(),
      sourceCitations: input.sourceCitations ? [...input.sourceCitations] : [],
      meaningComparisonNote: (input.meaningComparisonNote || '').trim(),
      discrepancies: input.discrepancies ? [...input.discrepancies] : [],
      contentAuthorship: input.contentAuthorship,
      licenseKind: input.licenseKind,
      publicApiLicenseLabel: (input.publicApiLicenseLabel || '').trim(),
      consentDocumented: Boolean(input.consentDocumented),
      contributorType: input.contributorType || (entryOrigin === 'community' ? 'community_user' : 'editorial'),
      contributorName: (input.contributorName || actor).trim(),
      status: entryOrigin === 'ai_suggested' ? 'pending_review' : 'draft',
      version: 1,
      reviewNotes: '',
      reviewedBy: null,
      reviewedAt: null,
      createdAt: now,
      updatedAt: now,
      dataTier,
      entryOrigin,
      verificationLabel: 'تأییدنشده',
    };

    entries.set(entry.id, entry);
    recordVersion(entry, 'ایجاد اولیهٔ مدخل', actor);
    persistIfConfigured();
    return { ok: true, data: entry, errors: [], warnings: validation.warnings };
  }

  /**
   * ویرایش کنترل‌شدهٔ مدخل موجود همراه با اعتبارسنجی کامل و ثبت نسخهٔ تغییرناپذیر جدید.
   * اگر مدخل قبلاً تأیید شده باشد، پس از ویرایش برای بازبینی مجدد متخصص به وضعیت «تأییدنشده» برمی‌گردد.
   */
  function updateEntry(
    entryId: string,
    patch: UpdateLexiconEntryPatch,
    actor: string,
    changeSummary: string
  ): EngineOperationResult<LexiconStoredEntry> {
    const entry = entries.get(entryId);
    if (!entry) return { ok: false, errors: ['مدخل مورد نظر یافت نشد.'], warnings: [] };
    if (!actor.trim()) return { ok: false, errors: ['نام ویرایشگر الزامی است.'], warnings: [] };
    if (!changeSummary.trim()) return { ok: false, errors: ['ثبت شرح کوتاه تغییر الزامی است.'], warnings: [] };

    const merged: LexiconStoredEntry = {
      ...entry,
      diacriticizedHeadword:
        patch.diacriticizedHeadword !== undefined
          ? patch.diacriticizedHeadword.trim()
          : entry.diacriticizedHeadword,
      category: patch.category ?? entry.category,
      partOfSpeech: patch.partOfSpeech ?? entry.partOfSpeech,
      domainTag: patch.domainTag !== undefined ? patch.domainTag.trim() : entry.domainTag,
      definitions:
        patch.definitions !== undefined
          ? patch.definitions.map((d) => d.trim()).filter(Boolean)
          : entry.definitions,
      etymology: patch.etymology !== undefined ? patch.etymology.trim() : entry.etymology,
      rootNote: patch.rootNote !== undefined ? patch.rootNote.trim() : entry.rootNote,
      usageNotes: patch.usageNotes !== undefined ? patch.usageNotes.trim() : entry.usageNotes,
      examples: patch.examples ?? entry.examples,
      relatedTerms: patch.relatedTerms ?? entry.relatedTerms,
      synonyms: patch.synonyms ?? entry.synonyms,
      antonyms: patch.antonyms ?? entry.antonyms,
      meaningComparisonNote:
        patch.meaningComparisonNote !== undefined
          ? patch.meaningComparisonNote.trim()
          : entry.meaningComparisonNote,
      contentAuthorship: patch.contentAuthorship ?? entry.contentAuthorship,
      licenseKind: patch.licenseKind ?? entry.licenseKind,
      publicApiLicenseLabel:
        patch.publicApiLicenseLabel !== undefined
          ? patch.publicApiLicenseLabel.trim()
          : entry.publicApiLicenseLabel,
      consentDocumented: patch.consentDocumented ?? entry.consentDocumented,
    };

    const validation = validateLexiconEntryInput(merged);
    if (!validation.valid) {
      return { ok: false, errors: validation.errors, warnings: validation.warnings };
    }

    const updated: LexiconStoredEntry = {
      ...merged,
      status: entry.status === 'approved' ? 'pending_review' : entry.status,
      verificationLabel: 'تأییدنشده',
      reviewedBy: entry.status === 'approved' ? null : entry.reviewedBy,
      reviewedAt: entry.status === 'approved' ? null : entry.reviewedAt,
      version: entry.version + 1,
      updatedAt: new Date().toISOString(),
    };
    entries.set(entryId, updated);
    recordVersion(updated, changeSummary.trim(), actor.trim());
    persistIfConfigured();
    return { ok: true, data: updated, errors: [], warnings: validation.warnings };
  }

  /**
   * بازگردانی امن به یکی از نسخه‌های تاریخی (بدون حذف تاریخچهٔ قبلی).
   * مدخل بازگردانی‌شده با نسخهٔ جدید و وضعیت «در صف بررسی» ثبت می‌شود تا دوباره تأیید شود.
   */
  function restoreEntryVersion(
    entryId: string,
    targetVersion: number,
    actor: string,
    reason: string
  ): EngineOperationResult<LexiconStoredEntry> {
    const entry = entries.get(entryId);
    if (!entry) return { ok: false, errors: ['مدخل مورد نظر یافت نشد.'], warnings: [] };
    if (!actor.trim() || !reason.trim()) {
      return { ok: false, errors: ['ثبت نام مجری و دلیل بازگردانی الزامی است.'], warnings: [] };
    }

    const history = versions.get(entryId) || [];
    const targetRec = history.find((v) => v.version === targetVersion);
    if (!targetRec) {
      return { ok: false, errors: [`نسخهٔ شمارهٔ ${targetVersion} برای این مدخل یافت نشد.`], warnings: [] };
    }

    let snapshot: LexiconStoredEntry;
    try {
      snapshot = JSON.parse(targetRec.snapshotJson) as LexiconStoredEntry;
    } catch {
      return { ok: false, errors: ['دادهٔ نسخهٔ تاریخی آسیب دیده است.'], warnings: [] };
    }

    const restored: LexiconStoredEntry = {
      ...snapshot,
      id: entry.id,
      slug: entry.slug,
      version: entry.version + 1,
      status: 'pending_review',
      verificationLabel: 'تأییدنشده',
      reviewedBy: null,
      reviewedAt: null,
      updatedAt: new Date().toISOString(),
    };
    entries.set(entryId, restored);
    recordVersion(restored, `بازگردانی از نسخهٔ ${targetVersion}: ${reason.trim()}`, actor.trim());
    persistIfConfigured();
    return { ok: true, data: restored, errors: [], warnings: [] };
  }

  function addCitationToEntry(
    entryId: string,
    citation: LexiconSourceCitation,
    actor: string
  ): EngineOperationResult<LexiconStoredEntry> {
    const entry = entries.get(entryId);
    if (!entry) return { ok: false, errors: ['مدخل مورد نظر یافت نشد.'], warnings: [] };

    const check = validateLexiconSourceCitation(citation);
    if (!check.valid) return { ok: false, errors: check.errors, warnings: check.warnings };

    const updated: LexiconStoredEntry = {
      ...entry,
      sourceCitations: [...entry.sourceCitations, citation],
      version: entry.version + 1,
      updatedAt: new Date().toISOString(),
    };
    entries.set(entryId, updated);
    recordVersion(updated, `افزودن ارجاع علمی: ${citation.sourceTitle}`, actor);
    persistIfConfigured();
    return { ok: true, data: updated, errors: [], warnings: check.warnings };
  }

  function recordDiscrepancyOnEntry(
    entryId: string,
    input: {
      field: LexiconDiscrepancyField;
      summary: string;
      positions: LexiconSourceDiscrepancy['positions'];
      status?: LexiconSourceDiscrepancy['status'];
      resolutionNote?: string;
    },
    actor: string
  ): EngineOperationResult<LexiconSourceDiscrepancy> {
    const entry = entries.get(entryId);
    if (!entry) return { ok: false, errors: ['مدخل مورد نظر یافت نشد.'], warnings: [] };
    if (!input.summary.trim() || input.positions.length < 2) {
      return {
        ok: false,
        errors: ['برای ثبت اختلاف نظر، خلاصهٔ روشن و حداقل دو دیدگاه مستند از منابع لازم است.'],
        warnings: [],
      };
    }

    const discrepancy: LexiconSourceDiscrepancy = {
      id: makeId('disc', seq++),
      field: input.field,
      summary: input.summary.trim(),
      positions: input.positions,
      status: input.status || 'open',
      resolutionNote: (input.resolutionNote || '').trim(),
      resolvedBy: null,
      resolvedAt: null,
    };

    const updated: LexiconStoredEntry = {
      ...entry,
      discrepancies: [...entry.discrepancies, discrepancy],
      version: entry.version + 1,
      updatedAt: new Date().toISOString(),
    };
    entries.set(entryId, updated);
    recordVersion(updated, `ثبت اختلاف نظر منابع در بخش ${input.field}`, actor);
    persistIfConfigured();
    return { ok: true, data: discrepancy, errors: [], warnings: [] };
  }

  /**
   * تعیین تکلیف شفاف اختلاف نظر منابع (به‌جای حذف اختلاف):
   * می‌تواند به‌صورت اجماع مستند یا انتشار دو دیدگاه در کنار هم ثبت شود.
   */
  function resolveDiscrepancy(
    entryId: string,
    discrepancyId: string,
    input: {
      status: 'specialist_review' | 'consensus_recorded' | 'dual_view_published';
      resolutionNote: string;
      resolvedBy: string;
    }
  ): EngineOperationResult<LexiconSourceDiscrepancy> {
    const entry = entries.get(entryId);
    if (!entry) return { ok: false, errors: ['مدخل مورد نظر یافت نشد.'], warnings: [] };
    if (!input.resolvedBy.trim() || !input.resolutionNote.trim()) {
      return {
        ok: false,
        errors: ['ثبت نام متخصص و توضیح تصمیم نهایی برای اختلاف نظر الزامی است.'],
        warnings: [],
      };
    }

    const idx = entry.discrepancies.findIndex((d) => d.id === discrepancyId);
    if (idx === -1) return { ok: false, errors: ['رکورد اختلاف نظر یافت نشد.'], warnings: [] };

    const updatedDisc: LexiconSourceDiscrepancy = {
      ...entry.discrepancies[idx],
      status: input.status,
      resolutionNote: input.resolutionNote.trim(),
      resolvedBy: input.resolvedBy.trim(),
      resolvedAt: new Date().toISOString(),
    };

    const nextDiscrepancies = [...entry.discrepancies];
    nextDiscrepancies[idx] = updatedDisc;

    const updatedEntry: LexiconStoredEntry = {
      ...entry,
      discrepancies: nextDiscrepancies,
      version: entry.version + 1,
      updatedAt: new Date().toISOString(),
    };
    entries.set(entryId, updatedEntry);
    recordVersion(updatedEntry, `تعیین تکلیف اختلاف نظر (${input.status})`, input.resolvedBy.trim());
    persistIfConfigured();
    return { ok: true, data: updatedDisc, errors: [], warnings: [] };
  }

  function approveEntryBySpecialist(
    entryId: string,
    specialistName: string,
    reviewNotes = ''
  ): EngineOperationResult<LexiconStoredEntry> {
    const entry = entries.get(entryId);
    if (!entry) return { ok: false, errors: ['مدخل مورد نظر یافت نشد.'], warnings: [] };
    if (!specialistName.trim()) {
      return { ok: false, errors: ['ثبت نام متخصص تأییدکننده الزامی است.'], warnings: [] };
    }

    const candidate: LexiconStoredEntry = {
      ...entry,
      status: 'approved',
      reviewedBy: specialistName.trim(),
      reviewedAt: new Date().toISOString(),
      reviewNotes: reviewNotes.trim(),
    };
    const gate = canPublishLexiconEntry(candidate);
    if (!gate.allowed) {
      return { ok: false, errors: gate.blockers, warnings: [] };
    }

    const updated: LexiconStoredEntry = {
      ...candidate,
      version: entry.version + 1,
      updatedAt: new Date().toISOString(),
      verificationLabel: computeEntryVerificationLabel(
        'approved',
        specialistName.trim(),
        entry.entryOrigin
      ),
    };
    entries.set(entryId, updated);
    recordVersion(updated, `تأیید نهایی توسط متخصص: ${specialistName.trim()}`, specialistName.trim());
    persistIfConfigured();
    return { ok: true, data: updated, errors: [], warnings: [] };
  }

  function addPronunciationVariant(
    input: Omit<PronunciationVariant, 'id' | 'createdAt' | 'updatedAt'> & {
      dataTier?: LexiconDataTier;
    }
  ): EngineOperationResult<LexiconStoredPronunciation> {
    const entry = entries.get(input.lexiconEntryId);
    if (!entry) {
      return { ok: false, errors: ['مدخل مرتبط برای ثبت تلفظ یافت نشد.'], warnings: [] };
    }

    const validation = validatePronunciationVariant(input);
    if (!validation.valid) {
      return { ok: false, errors: validation.errors, warnings: validation.warnings };
    }

    const now = new Date().toISOString();
    const verificationLabel = getPronunciationVerificationLabel({
      verified: input.verified,
      verifiedBy: input.verifiedBy,
      originType: input.originType,
    });

    const variant: LexiconStoredPronunciation = {
      ...input,
      id: makeId('prn', seq++),
      dataTier: input.dataTier || entry.dataTier,
      // تضمین ایمنی: پیشنهاد هوش مصنوعی بدون نام متخصص هرگز verified=true ذخیره نمی‌شود
      verified: verificationLabel === 'تأییدشده',
      verificationLabel,
      createdAt: now,
      updatedAt: now,
    };
    pronunciations.set(variant.id, variant);
    persistIfConfigured();
    return { ok: true, data: variant, errors: [], warnings: validation.warnings };
  }

  function verifyPronunciationBySpecialist(
    variantId: string,
    specialistName: string,
    note?: string,
    sourceCitations?: LexiconSourceCitation[]
  ): EngineOperationResult<LexiconStoredPronunciation> {
    const variant = pronunciations.get(variantId);
    if (!variant) return { ok: false, errors: ['صورت تلفظ یافت نشد.'], warnings: [] };

    const candidate: LexiconStoredPronunciation = {
      ...variant,
      verifiedBy: specialistName.trim(),
      verifiedAt: new Date().toISOString(),
      note: note !== undefined ? note.trim() : variant.note,
      sourceCitations:
        sourceCitations && sourceCitations.length > 0
          ? [...variant.sourceCitations, ...sourceCitations]
          : variant.sourceCitations,
    };
    const gate = canMarkPronunciationVerified(candidate);
    if (!gate.allowed) {
      return { ok: false, errors: gate.blockers, warnings: [] };
    }

    const updated: LexiconStoredPronunciation = {
      ...candidate,
      verified: true,
      verificationLabel: 'تأییدشده',
      updatedAt: new Date().toISOString(),
    };
    pronunciations.set(variantId, updated);
    persistIfConfigured();
    return { ok: true, data: updated, errors: [], warnings: [] };
  }

  function buildAudioStreamPath(assetId: string): string {
    return `${NAVA_LEXICON_PUBLIC_API_BASE_PATH}/audio/${encodeURIComponent(assetId)}/stream`;
  }

  function registerAudioAsset(
    asset: Omit<PronunciationAudioAsset, 'id' | 'createdAt' | 'updatedAt' | 'approvalStatus' | 'qualityStatus'> & {
      dataTier?: LexiconDataTier;
      rawBytes?: Uint8Array;
      approvalStatus?: PronunciationAudioAsset['approvalStatus'];
      qualityStatus?: PronunciationAudioAsset['qualityStatus'];
      isSyntheticTestFixture?: boolean;
    }
  ): EngineOperationResult<LexiconStoredAudioAsset> {
    const variant = pronunciations.get(asset.variantId);
    if (!variant) return { ok: false, errors: ['صورت تلفظ برای اتصال فایل صوتی یافت نشد.'], warnings: [] };

    const effectiveByteSize = asset.rawBytes ? asset.rawBytes.byteLength : asset.byteSize;
    const validation = validatePronunciationAudioAssetInput({
      sourceType: asset.sourceType,
      speakerName: asset.speakerName,
      dialectCode: asset.dialectCode,
      storageKey: asset.storageKey,
      publicAudioUrl: asset.publicAudioUrl,
      mimeType: asset.mimeType,
      byteSize: effectiveByteSize,
      durationSeconds: asset.durationSeconds,
      sampleRate: asset.sampleRate,
      sourceAttribution: asset.sourceAttribution,
      licenseLabel: asset.licenseLabel,
      consentDocumented: asset.consentDocumented,
      isFictionalAiVoice: asset.isFictionalAiVoice,
    });
    if (!validation.valid) {
      return { ok: false, errors: validation.errors, warnings: validation.warnings };
    }

    if (asset.rawBytes) {
      const detected = detectAudioMagicFormat(asset.rawBytes);
      if (!detected) {
        return {
          ok: false,
          errors: ['سرآیند واقعی فایل صوتی معتبر نیست یا با فرمت‌های مجاز همخوانی ندارد.'],
          warnings: validation.warnings,
        };
      }
      const storedRes = audioStorage.put(asset.storageKey, asset.rawBytes, asset.mimeType);
      if (!storedRes.ok) {
        return {
          ok: false,
          errors: [storedRes.error || 'ذخیره‌سازی بایت‌های صوتی ناموفق بود.'],
          warnings: validation.warnings,
        };
      }
    }

    const now = new Date().toISOString();
    const id = makeId('aud', seq++);
    const stored: LexiconStoredAudioAsset = {
      id,
      variantId: asset.variantId,
      lexiconEntryId: asset.lexiconEntryId,
      sourceType: asset.sourceType,
      speakerName: asset.speakerName.trim(),
      speakerId: asset.speakerId,
      isFictionalAiVoice: asset.isFictionalAiVoice,
      dialectCode: asset.dialectCode,
      storageKey: asset.storageKey,
      publicAudioUrl: asset.publicAudioUrl || null,
      mimeType: asset.mimeType,
      byteSize: effectiveByteSize,
      durationSeconds: asset.durationSeconds,
      sampleRate: asset.sampleRate,
      sourceAttribution: asset.sourceAttribution.trim(),
      licenseLabel: asset.licenseLabel.trim(),
      consentDocumented: Boolean(asset.consentDocumented),
      // همیشه در وضعیت اولیهٔ بررسی‌نشده و در انتظار تأیید ثبت می‌شود تا هیچ‌کس گیت کنترل کیفیت را دور نزند
      qualityStatus: 'unchecked',
      approvalStatus: 'pending',
      rejectionReason: '',
      version: Math.max(1, Math.floor(asset.version || 1)),
      createdAt: now,
      updatedAt: now,
      dataTier: asset.dataTier || variant.dataTier,
      qcReport: null,
      approvedBy: null,
      approvedAt: null,
      isSyntheticTestFixture: Boolean(asset.isSyntheticTestFixture),
    };
    audioAssets.set(stored.id, stored);
    persistIfConfigured();
    return { ok: true, data: stored, errors: [], warnings: validation.warnings };
  }

  /**
   * ثبت استاندارد ضبط انسانی با رضایت‌نامهٔ صریح گوینده و اجرای خودکار کنترل کیفیت
   */
  function recordHumanAudioRecording(input: {
    variantId: string;
    speakerName: string;
    speakerId?: string | null;
    dialectCode?: PersianDialectCode;
    mimeType: string;
    ext: 'wav' | 'mp3' | 'ogg' | 'm4a';
    rawBytes: Uint8Array;
    durationSeconds: number;
    sampleRate: number;
    licenseLabel: string;
    sourceAttribution: string;
    consentDocumented: boolean;
    peakAmplitudeRatio?: number | null;
    silenceRatio?: number | null;
    dataTier?: LexiconDataTier;
  }): EngineOperationResult<LexiconStoredAudioAsset> {
    const variant = pronunciations.get(input.variantId);
    if (!variant) return { ok: false, errors: ['صورت تلفظ یافت نشد.'], warnings: [] };
    if (!input.consentDocumented) {
      return {
        ok: false,
        errors: ['ثبت رضایت‌نامهٔ صریح گوینده پیش از پذیرش ضبط انسانی الزامی است.'],
        warnings: [],
      };
    }
    const existingForVariant = Array.from(audioAssets.values()).filter(
      (a) => a.variantId === input.variantId && a.sourceType === 'human_recording'
    );
    const nextVersion = existingForVariant.reduce((m, a) => Math.max(m, a.version), 0) + 1;
    const dialect = input.dialectCode || variant.dialectCode;
    const storageKey = buildPronunciationAudioStorageKey({
      sourceType: 'human_recording',
      dialectCode: dialect,
      entryId: variant.lexiconEntryId,
      version: nextVersion,
      ext: input.ext,
    });

    const reg = registerAudioAsset({
      variantId: variant.id,
      lexiconEntryId: variant.lexiconEntryId,
      sourceType: 'human_recording',
      speakerName: input.speakerName,
      speakerId: input.speakerId || null,
      isFictionalAiVoice: false,
      dialectCode: dialect,
      storageKey,
      publicAudioUrl: null,
      mimeType: input.mimeType,
      byteSize: input.rawBytes.byteLength,
      durationSeconds: input.durationSeconds,
      sampleRate: input.sampleRate,
      sourceAttribution: input.sourceAttribution,
      licenseLabel: input.licenseLabel,
      consentDocumented: true,
      rejectionReason: '',
      version: nextVersion,
      dataTier: input.dataTier || variant.dataTier,
      rawBytes: input.rawBytes,
    });
    if (!reg.ok || !reg.data) return reg;

    const qc = runAudioQualityCheck(reg.data.id, {
      peakAmplitudeRatio: input.peakAmplitudeRatio,
      silenceRatio: input.silenceRatio,
    });
    if (!qc.ok || !qc.data) return reg;
    return { ok: true, data: qc.data, errors: [], warnings: reg.warnings };
  }

  function runAudioQualityCheck(
    assetId: string,
    metrics?: { peakAmplitudeRatio?: number | null; silenceRatio?: number | null }
  ): EngineOperationResult<LexiconStoredAudioAsset> {
    const asset = audioAssets.get(assetId);
    if (!asset) return { ok: false, errors: ['فایل صوتی یافت نشد.'], warnings: [] };

    const obj = audioStorage.get(asset.storageKey);
    const report = evaluatePronunciationAudioQc({
      asset,
      bytes: obj?.bytes || null,
      peakAmplitudeRatio: metrics?.peakAmplitudeRatio ?? null,
      silenceRatio: metrics?.silenceRatio ?? null,
    });

    const updated: LexiconStoredAudioAsset = {
      ...asset,
      qualityStatus: report.passed ? 'passed' : 'failed',
      qcReport: report,
      updatedAt: new Date().toISOString(),
    };
    audioAssets.set(assetId, updated);
    persistIfConfigured();
    return {
      ok: true,
      data: updated,
      errors: [],
      warnings: report.passed ? [] : ['فایل صوتی حداقل یکی از آزمون‌های کنترل کیفیت را نگذراند.'],
    };
  }

  function approveAudioAsset(
    assetId: string,
    reviewerName: string
  ): EngineOperationResult<LexiconStoredAudioAsset> {
    const asset = audioAssets.get(assetId);
    if (!asset) return { ok: false, errors: ['فایل صوتی یافت نشد.'], warnings: [] };
    if (!reviewerName.trim()) {
      return { ok: false, errors: ['ثبت نام متخصص یا ناظر تأییدکننده الزامی است.'], warnings: [] };
    }

    const candidate: LexiconStoredAudioAsset = {
      ...asset,
      publicAudioUrl: asset.publicAudioUrl || buildAudioStreamPath(asset.id),
    };
    const gate = canApprovePronunciationAudio(candidate);
    if (!gate.allowed) {
      return { ok: false, errors: gate.blockers, warnings: [] };
    }

    const now = new Date().toISOString();
    const updated: LexiconStoredAudioAsset = {
      ...candidate,
      approvalStatus: 'approved',
      rejectionReason: '',
      approvedBy: reviewerName.trim(),
      approvedAt: now,
      updatedAt: now,
    };
    audioAssets.set(assetId, updated);
    persistIfConfigured();
    return { ok: true, data: updated, errors: [], warnings: [] };
  }

  function rejectAudioAsset(
    assetId: string,
    reviewerName: string,
    reason: string
  ): EngineOperationResult<LexiconStoredAudioAsset> {
    const asset = audioAssets.get(assetId);
    if (!asset) return { ok: false, errors: ['فایل صوتی یافت نشد.'], warnings: [] };
    if (!reviewerName.trim() || !reason.trim()) {
      return { ok: false, errors: ['نام ناظر و دلیل رد فایل صوتی الزامی است.'], warnings: [] };
    }

    const updated: LexiconStoredAudioAsset = {
      ...asset,
      approvalStatus: 'rejected',
      rejectionReason: reason.trim(),
      approvedBy: null,
      approvedAt: null,
      updatedAt: new Date().toISOString(),
    };
    audioAssets.set(assetId, updated);
    persistIfConfigured();
    return { ok: true, data: updated, errors: [], warnings: [] };
  }

  function suspendAudioAsset(
    assetId: string,
    actorName: string,
    reason: string
  ): EngineOperationResult<LexiconStoredAudioAsset> {
    const asset = audioAssets.get(assetId);
    if (!asset) return { ok: false, errors: ['فایل صوتی یافت نشد.'], warnings: [] };
    if (!actorName.trim() || !reason.trim()) {
      return { ok: false, errors: ['نام مجری و دلیل تعلیق فایل صوتی الزامی است.'], warnings: [] };
    }

    const updated: LexiconStoredAudioAsset = {
      ...asset,
      approvalStatus: 'suspended',
      rejectionReason: reason.trim(),
      updatedAt: new Date().toISOString(),
    };
    audioAssets.set(assetId, updated);
    persistIfConfigured();
    return { ok: true, data: updated, errors: [], warnings: [] };
  }

  function getAudioAssetById(assetId: string): LexiconStoredAudioAsset | null {
    return audioAssets.get(assetId) || null;
  }

  function listAudioAssets(filters?: {
    variantId?: string;
    lexiconEntryId?: string;
    sourceType?: PronunciationAudioSourceType;
    approvalStatus?: PronunciationAudioAsset['approvalStatus'];
    dataTier?: LexiconDataTier | 'all';
  }): LexiconStoredAudioAsset[] {
    return Array.from(audioAssets.values()).filter((a) => {
      if (filters?.variantId && a.variantId !== filters.variantId) return false;
      if (filters?.lexiconEntryId && a.lexiconEntryId !== filters.lexiconEntryId) return false;
      if (filters?.sourceType && a.sourceType !== filters.sourceType) return false;
      if (filters?.approvalStatus && a.approvalStatus !== filters.approvalStatus) return false;
      if (filters?.dataTier && filters.dataTier !== 'all' && a.dataTier !== filters.dataTier) return false;
      return true;
    });
  }

  function readAudioAssetBytes(
    assetId: string,
    opts?: { allowSampleFixtures?: boolean; range?: { start: number; endInclusive: number } | null }
  ): {
    asset: LexiconStoredAudioAsset;
    bytes: Uint8Array;
    totalSize: number;
    range: { start: number; endInclusive: number } | null;
  } | { error: string; status: 403 | 404 | 416 } {
    const asset = audioAssets.get(assetId);
    if (!asset) return { error: 'فایل صوتی یافت نشد.', status: 404 };
    if (asset.dataTier === 'sample_fixture' && !opts?.allowSampleFixtures) {
      return { error: 'این فایل صوتی آزمایشی است و در حالت عمومی منتشر نمی‌شود.', status: 404 };
    }
    if (asset.approvalStatus !== 'approved' || asset.qualityStatus !== 'passed') {
      return { error: 'این فایل صوتی هنوز مجوز انتشار عمومی یا تأیید کنترل کیفیت ندارد.', status: 403 };
    }
    if (asset.sourceType === 'human_recording' && !asset.consentDocumented) {
      return { error: 'رضایت‌نامهٔ گوینده برای پخش عمومی این فایل صوتی ثبت نشده است.', status: 403 };
    }

    const full = audioStorage.get(asset.storageKey);
    if (!full) {
      return { error: 'دادهٔ باینری فایل صوتی در مخزن ذخیره‌سازی یافت نشد.', status: 404 };
    }

    if (opts?.range) {
      const sliced = audioStorage.getRange(asset.storageKey, opts.range.start, opts.range.endInclusive);
      if (!sliced) return { error: 'بازهٔ درخواستی خارج از اندازهٔ فایل صوتی است.', status: 416 };
      return {
        asset,
        bytes: sliced.slice,
        totalSize: full.byteSize,
        range: { start: sliced.start, endInclusive: sliced.endInclusive },
      };
    }

    return { asset, bytes: full.bytes, totalSize: full.byteSize, range: null };
  }

  /**
   * صف برنامه‌ریزی دسته‌ای تولید صوت هوشمند (کاملاً خشک و بدون هیچ تماس خارجی یا هزینه در مرحلهٔ ۴)
   */
  function createTtsBatchJob(input: {
    voiceProfile: PronunciationTtsBatchJob['voiceProfile'];
    dialectCode?: PersianDialectCode | 'all';
    variantIds?: string[];
    includeSampleFixtures?: boolean;
  }): EngineOperationResult<PronunciationTtsBatchJob> {
    const dialectFilter = input.dialectCode || 'all';
    const idSet = input.variantIds ? new Set(input.variantIds) : null;
    const items: PronunciationTtsBatchItem[] = [];

    for (const v of pronunciations.values()) {
      if (v.dataTier === 'sample_fixture' && !input.includeSampleFixtures) continue;
      if (dialectFilter !== 'all' && v.dialectCode !== dialectFilter) continue;
      if (idSet && !idSet.has(v.id)) continue;

      const existing = Array.from(audioAssets.values()).filter((a) => a.variantId === v.id);
      const preferred = selectPreferredPronunciationAudio(existing);
      const ttsInputText = v.ttsRespellingHint.trim() || v.diacriticizedForm.trim() || v.headword;

      if (preferred) {
        items.push({
          variantId: v.id,
          lexiconEntryId: v.lexiconEntryId,
          headword: v.headword,
          diacriticizedForm: v.diacriticizedForm,
          ttsInputText,
          dialectCode: v.dialectCode,
          style: v.style,
          characterCount: ttsInputText.length,
          status: 'skipped_existing_audio',
          reason: 'این صورت تلفظ از قبل دارای فایل صوتی تأییدشده است.',
        });
      } else if (v.verificationLabel !== 'تأییدشده') {
        items.push({
          variantId: v.id,
          lexiconEntryId: v.lexiconEntryId,
          headword: v.headword,
          diacriticizedForm: v.diacriticizedForm,
          ttsInputText,
          dialectCode: v.dialectCode,
          style: v.style,
          characterCount: ttsInputText.length,
          status: 'blocked_unverified',
          reason: 'برای جلوگیری از تثبیت تلفظ نادرست، تولید صوت فقط پس از تأیید متخصص مجاز است.',
        });
      } else {
        items.push({
          variantId: v.id,
          lexiconEntryId: v.lexiconEntryId,
          headword: v.headword,
          diacriticizedForm: v.diacriticizedForm,
          ttsInputText,
          dialectCode: v.dialectCode,
          style: v.style,
          characterCount: ttsInputText.length,
          status: 'planned_dry_run',
          reason: 'آماده در صف تولید دسته‌ای خشک (بدون تماس خارجی).',
        });
      }
    }

    const estimate = estimateTtsBatchCost(items);
    const job: PronunciationTtsBatchJob = {
      id: makeId('ttsjob', seq++),
      voiceProfile: input.voiceProfile,
      dialectCode: dialectFilter,
      dryRun: true,
      externalCallsEnabled: false,
      items,
      totalPlannedItems: items.filter((i) => i.status === 'planned_dry_run').length,
      totalSkippedItems: items.filter((i) => i.status === 'skipped_existing_audio').length,
      totalBlockedUnverifiedItems: items.filter((i) => i.status === 'blocked_unverified').length,
      totalCharacters: estimate.totalCharacters,
      estimatedDurationSeconds: estimate.estimatedDurationSeconds,
      estimatedCostUsd: estimate.estimatedCostUsd,
      status: 'dry_run_completed',
      costNote:
        'این صف به‌صورت کاملاً خشک (برآورد هزینه) اجرا شده است؛ هیچ تماس بیرونی با سرویس‌های پولی برقرار نشده و هزینهٔ واقعی صفر است.',
      createdAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
    };

    ttsBatchJobs.set(job.id, job);
    persistIfConfigured();
    return { ok: true, data: job, errors: [], warnings: [] };
  }

  function listTtsBatchJobs(): PronunciationTtsBatchJob[] {
    return Array.from(ttsBatchJobs.values());
  }

  function getAudioBankSummary(dataTier: LexiconDataTier | 'all' = 'verified_canonical'): PronunciationAudioBankSummary {
    const assets = Array.from(audioAssets.values()).filter((a) => dataTier === 'all' || a.dataTier === dataTier);
    const variants = Array.from(pronunciations.values()).filter((v) => dataTier === 'all' || v.dataTier === dataTier);
    const approvedVariantIds = new Set(
      assets
        .filter(
          (a) =>
            a.approvalStatus === 'approved' &&
            a.qualityStatus === 'passed' &&
            (a.sourceType === 'ai_tts' || a.consentDocumented)
        )
        .map((a) => a.variantId)
    );
    const coveragePercent =
      variants.length === 0 ? 0 : Math.round((approvedVariantIds.size / variants.length) * 1000) / 10;

    return {
      dataTier,
      totalAssets: assets.length,
      humanRecordingCount: assets.filter((a) => a.sourceType === 'human_recording').length,
      aiTtsCount: assets.filter((a) => a.sourceType === 'ai_tts').length,
      approvedCount: assets.filter((a) => a.approvalStatus === 'approved').length,
      pendingCount: assets.filter((a) => a.approvalStatus === 'pending').length,
      rejectedCount: assets.filter((a) => a.approvalStatus === 'rejected').length,
      suspendedCount: assets.filter((a) => a.approvalStatus === 'suspended').length,
      qcPassedCount: assets.filter((a) => a.qualityStatus === 'passed').length,
      qcFailedCount: assets.filter((a) => a.qualityStatus === 'failed').length,
      totalPronunciationVariants: variants.length,
      variantsWithApprovedAudio: approvedVariantIds.size,
      coveragePercent,
      ttsBatchJobsCount: ttsBatchJobs.size,
      paidExternalTtsEnabled: false,
      policies: PRONUNCIATION_AUDIO_BANK_POLICIES,
    };
  }

  function listVariantsForEntry(entryId: string): LexiconStoredPronunciation[] {
    return Array.from(pronunciations.values()).filter((v) => v.lexiconEntryId === entryId);
  }

  function getEntryById(entryId: string): LexiconStoredEntry | null {
    return entries.get(entryId) || null;
  }

  function getEntryBySlug(slug: string): LexiconStoredEntry | null {
    for (const e of entries.values()) {
      if (e.slug === slug) return e;
    }
    return null;
  }

  function getEntryVersions(entryId: string): LexiconVersionRecord[] {
    return [...(versions.get(entryId) || [])];
  }

  function searchEntries(query: ExtendedLexiconSearchQuery = {}): {
    items: LexiconStoredEntry[];
    total: number;
    limit: number;
    offset: number;
  } {
    const qNorm = normalizePersianLexiconKey(query.q || '');
    const tierFilter = query.dataTier ?? 'verified_canonical';
    const limit = Math.max(1, Math.min(100, query.limit ?? 20));
    const offset = Math.max(0, query.offset ?? 0);

    const filtered = Array.from(entries.values()).filter((entry) => {
      if (tierFilter !== 'all' && entry.dataTier !== tierFilter) return false;
      if (query.includeOnlyApproved && entry.status !== 'approved') return false;
      if (query.category && entry.category !== query.category) return false;
      if (query.dialectCode && entry.dialectCode !== query.dialectCode) return false;
      if (query.domainTag && entry.domainTag !== query.domainTag) return false;
      if (query.verificationLabel && entry.verificationLabel !== query.verificationLabel) return false;
      if (query.hasDiscrepancies && entry.discrepancies.length === 0) return false;
      if (qNorm) {
        const hay = normalizePersianLexiconKey(
          `${entry.headword} ${entry.diacriticizedHeadword} ${entry.definitions.join(' ')} ${entry.domainTag}`
        );
        if (!hay.includes(qNorm)) return false;
      }
      return true;
    });

    return {
      items: filtered.slice(offset, offset + limit),
      total: filtered.length,
      limit,
      offset,
    };
  }

  function submitContribution(input: {
    targetEntryId?: string | null;
    kind: LexiconContribution['kind'];
    proposedHeadword: string;
    proposedPayload: Record<string, unknown>;
    rationale: string;
    sourceReference: string;
    licenseConfirmedBySubmitter: boolean;
    submitterName: string;
    submitterRole: LexiconContribution['submitterRole'];
  }): EngineOperationResult<LexiconContribution> {
    const errors: string[] = [];
    if (!input.proposedHeadword.trim()) errors.push('عنوان واژهٔ پیشنهادی الزامی است.');
    if (!input.submitterName.trim()) errors.push('نام پیشنهاددهنده الزامی است.');
    if (!input.rationale.trim()) errors.push('توضیح یا دلیل پیشنهاد الزامی است.');
    if (!input.licenseConfirmedBySubmitter) {
      errors.push('تأیید حق استفاده و عدم نقض حق نشر توسط پیشنهاددهنده الزامی است.');
    }
    if (errors.length > 0) return { ok: false, errors, warnings: [] };

    const rec: LexiconContribution = {
      id: makeId('cnt', seq++),
      targetEntryId: input.targetEntryId || null,
      kind: input.kind,
      proposedHeadword: input.proposedHeadword.trim(),
      proposedPayload: input.proposedPayload,
      rationale: input.rationale.trim(),
      sourceReference: input.sourceReference.trim(),
      licenseConfirmedBySubmitter: true,
      submitterName: input.submitterName.trim(),
      submitterRole: input.submitterRole,
      status: 'pending',
      moderatorNote: '',
      createdAt: new Date().toISOString(),
      decidedAt: null,
    };
    contributions.set(rec.id, rec);
    persistIfConfigured();
    return { ok: true, data: rec, errors: [], warnings: [] };
  }

  function listContributions(status?: LexiconContribution['status']): LexiconContribution[] {
    return Array.from(contributions.values()).filter((c) => (!status ? true : c.status === status));
  }

  function reviewContribution(
    contributionId: string,
    decision: 'approved' | 'needs_revision' | 'rejected',
    moderatorNote: string
  ): EngineOperationResult<LexiconContribution> {
    const rec = contributions.get(contributionId);
    if (!rec) return { ok: false, errors: ['درخواست مشارکت یافت نشد.'], warnings: [] };

    const updated: LexiconContribution = {
      ...rec,
      status: decision,
      moderatorNote: moderatorNote.trim(),
      decidedAt: new Date().toISOString(),
    };
    contributions.set(contributionId, updated);
    persistIfConfigured();
    return { ok: true, data: updated, errors: [], warnings: [] };
  }

  /**
   * تبدیل مشارکت تأییدشده به پیش‌نویس واقعی مدخل (هرگز به‌طور خودکار منتشر نمی‌شود).
   * برای انتشار همچنان ثبت ارجاع علمی کامل، بررسی حق نشر و تأیید متخصص الزامی است.
   */
  function promoteContributionToDraftEntry(
    contributionId: string,
    input: Omit<CreateLexiconEntryInput, 'headword' | 'entryOrigin' | 'contributorType' | 'contributorName'> & {
      actor: string;
    }
  ): EngineOperationResult<LexiconStoredEntry> {
    const rec = contributions.get(contributionId);
    if (!rec) return { ok: false, errors: ['درخواست مشارکت یافت نشد.'], warnings: [] };
    if (rec.status !== 'approved') {
      return {
        ok: false,
        errors: ['فقط مشارکت‌های تأییدشده توسط مدیر قابل تبدیل به پیش‌نویس مدخل هستند.'],
        warnings: [],
      };
    }
    if (promotedContributions.has(contributionId)) {
      return {
        ok: false,
        errors: ['این مشارکت قبلاً به پیش‌نویس مدخل تبدیل شده است.'],
        warnings: [],
      };
    }

    const created = createEntry(
      {
        ...input,
        headword: rec.proposedHeadword,
        entryOrigin: 'community',
        contributorType: 'community_user',
        contributorName: rec.submitterName,
        consentDocumented: rec.licenseConfirmedBySubmitter && Boolean(input.consentDocumented ?? true),
      },
      input.actor
    );
    if (!created.ok || !created.data) return created;

    promotedContributions.set(contributionId, created.data.id);
    persistIfConfigured();
    return created;
  }

  function buildAudioDisclosure(asset: LexiconStoredAudioAsset): PublicApiAudioDisclosure | null {
    if (
      asset.approvalStatus !== 'approved' ||
      asset.qualityStatus !== 'passed' ||
      !asset.publicAudioUrl ||
      !isSafePronunciationAudioUrl(asset.publicAudioUrl)
    ) {
      return null;
    }
    return {
      id: asset.id,
      url: asset.publicAudioUrl,
      sourceType: asset.sourceType,
      sourceLabel: PRONUNCIATION_AUDIO_SOURCE_LABELS[asset.sourceType],
      speakerName: asset.speakerName,
      isFictionalAiVoice: asset.isFictionalAiVoice,
      isSyntheticTestFixture: Boolean(asset.isSyntheticTestFixture),
      dialectCode: asset.dialectCode,
      mimeType: asset.mimeType,
      durationSeconds: asset.durationSeconds,
      sampleRate: asset.sampleRate,
      licenseLabel: asset.licenseLabel,
      sourceAttribution: asset.sourceAttribution,
      consentDocumented: asset.consentDocumented,
      qualityStatus: 'passed',
      approvalStatus: 'approved',
      version: asset.version,
    };
  }

  function mapPronunciationToPublicPayload(variant: LexiconStoredPronunciation): PublicApiPronunciationPayload {
    const assets = Array.from(audioAssets.values()).filter((a) => a.variantId === variant.id);
    const preferred = selectPreferredPronunciationAudio(assets) as LexiconStoredAudioAsset | null;
    const preferredMeta = preferred ? buildAudioDisclosure(preferred) : null;
    return {
      id: variant.id,
      style: variant.style,
      dialectCode: variant.dialectCode,
      diacriticizedForm: variant.diacriticizedForm,
      ipa: variant.ipa,
      syllables: variant.syllables,
      formattedSyllables: formatSyllablesWithStress(
        variant.syllables,
        variant.primaryStressIndex,
        variant.secondaryStressIndex
      ),
      primaryStressIndex: variant.primaryStressIndex,
      secondaryStressIndex: variant.secondaryStressIndex,
      homographGroupId: variant.homographGroupId,
      disambiguationCue: variant.disambiguationCue,
      originType: variant.originType,
      verificationLabel: variant.verificationLabel,
      verifiedBy: variant.verifiedBy,
      preferredAudioUrl: preferredMeta?.url || null,
      preferredAudioMeta: preferredMeta,
      sourceCitations: variant.sourceCitations,
      discrepancies: variant.discrepancies,
    };
  }

  /**
   * خروجی آماده برای API عمومی نسخه‌دار (/api/v1/lexicon/entries/:slug).
   * دادهٔ آزمایشی هرگز بدون پرچم صریح includeSampleFixtures وارد پاسخ عمومی نمی‌شود.
   */
  function buildPublicApiEntryResponse(
    slug: string,
    opts?: { includeSampleFixtures?: boolean; includeUnverifiedPronunciations?: boolean }
  ): LexiconApiResponse<PublicApiLexiconEntryPayload | null> {
    const entry = getEntryBySlug(slug);
    if (!entry) {
      return { apiVersion: 'v1', ok: false, data: null, error: 'مدخل درخواستی یافت نشد.' };
    }
    if (entry.dataTier === 'sample_fixture' && !opts?.includeSampleFixtures) {
      return {
        apiVersion: 'v1',
        ok: false,
        data: null,
        error: 'این رکورد دادهٔ آزمایشی محیط ایزوله است و در رابط عمومی منتشر نمی‌شود.',
      };
    }

    const gate = canExposeLexiconEntryInPublicApi(entry);
    if (!gate.allowed) {
      return {
        apiVersion: 'v1',
        ok: false,
        data: null,
        error: gate.blockers.join(' | '),
      };
    }

    const variants = listVariantsForEntry(entry.id).filter(
      (v) => opts?.includeUnverifiedPronunciations || v.verificationLabel === 'تأییدشده'
    );
    const byRegister: PublicApiLexiconEntryPayload['pronunciationsByRegister'] = {
      standard: [],
      colloquial: [],
      dialect: [],
      literary: [],
      technical: [],
    };
    for (const v of variants) {
      byRegister[v.style].push(mapPronunciationToPublicPayload(v));
    }

    return {
      apiVersion: 'v1',
      ok: true,
      data: {
        id: entry.id,
        slug: entry.slug,
        headword: entry.headword,
        diacriticizedHeadword: entry.diacriticizedHeadword,
        category: entry.category,
        partOfSpeech: entry.partOfSpeech,
        domainTag: entry.domainTag,
        definitions: entry.definitions,
        etymology: entry.etymology,
        rootNote: entry.rootNote,
        usageNotes: entry.usageNotes,
        examples: entry.examples,
        relatedTerms: entry.relatedTerms,
        synonyms: entry.synonyms,
        antonyms: entry.antonyms,
        dialectCode: entry.dialectCode,
        dataTier: entry.dataTier,
        verificationLabel: entry.verificationLabel,
        contentAuthorship: entry.contentAuthorship,
        meaningComparisonNote: entry.meaningComparisonNote,
        sourceCitations: entry.sourceCitations,
        discrepancies: entry.discrepancies,
        pronunciationsByRegister: byRegister,
        version: entry.version,
        updatedAt: entry.updatedAt,
        attribution: buildNavaAttributionEnvelope(entry, baseUrl),
      },
    };
  }

  /**
   * خروجی سبک پل اتصال برای استاد نوا و نواچی (مرحلهٔ ۵).
   * به‌صورت پیش‌فرض فقط تلفظ‌های تأییدشده (صرف‌نظر از منشأ) و غیرآزمایشی را برمی‌گرداند.
   */
  function buildGlossaryForRadioHosts(opts?: {
    includeSampleFixtures?: boolean;
    includeUnverified?: boolean;
    includeUnverifiedAi?: boolean;
  }): PronunciationGlossaryTerm[] {
    const allowUnverified = Boolean(opts?.includeUnverified);
    const allowUnverifiedAi = Boolean(opts?.includeUnverifiedAi);
    const terms: PronunciationGlossaryTerm[] = [];
    for (const v of pronunciations.values()) {
      if (v.dataTier === 'sample_fixture' && !opts?.includeSampleFixtures) continue;
      if (v.verificationLabel !== 'تأییدشده') {
        if (v.originType === 'ai_suggested' && !allowUnverifiedAi && !allowUnverified) continue;
        if (v.originType !== 'ai_suggested' && !allowUnverified) continue;
      }
      const assets = Array.from(audioAssets.values()).filter((a) => a.variantId === v.id);
      const preferred = selectPreferredPronunciationAudio(assets);
      terms.push({
        headword: v.headword,
        normalizedKey: normalizePersianLexiconKey(v.headword),
        diacriticizedForm: v.diacriticizedForm,
        ipa: v.ipa,
        ttsRespellingHint: v.ttsRespellingHint,
        preferredAudioUrl: preferred?.publicAudioUrl || null,
        homographGroupId: v.homographGroupId,
        disambiguationCue: v.disambiguationCue,
        verified: v.verificationLabel === 'تأییدشده',
        originType: v.originType,
        style: v.style,
        dialectCode: v.dialectCode,
      });
    }
    return terms;
  }

  function getModerationQueueSummary(): LexiconModerationQueueSummary {
    const allEntries = Array.from(entries.values());
    const allVariants = Array.from(pronunciations.values());
    return {
      totalEntries: allEntries.length,
      sampleFixturesCount: allEntries.filter((e) => e.dataTier === 'sample_fixture').length,
      verifiedCanonicalCount: allEntries.filter(
        (e) => e.dataTier === 'verified_canonical' && e.verificationLabel === 'تأییدشده'
      ).length,
      unverifiedEntriesCount: allEntries.filter((e) => e.verificationLabel === 'تأییدنشده').length,
      pendingContributionsCount: listContributions('pending').length,
      promotedContributionsCount: promotedContributions.size,
      openDiscrepanciesCount: allEntries.reduce(
        (sum, e) =>
          sum + e.discrepancies.filter((d) => d.status === 'open' || d.status === 'specialist_review').length,
        0
      ),
      unverifiedAiPronunciationsCount: allVariants.filter(
        (v) => v.originType === 'ai_suggested' && v.verificationLabel === 'تأییدنشده'
      ).length,
    };
  }

  // بارگذاری از آداپتور ماندگاری (در صورت وجود)، یا بارگذاری نمونه‌های آزمایشی ایزوله
  const loadedSnapshot = persistence?.load();
  let canonicalSeedReport: NavaSeedReport | null = null;
  if (loadedSnapshot) {
    importSnapshot(loadedSnapshot);
  } else {
    if (options?.seedSampleFixtures) {
      seedIsolatedSampleFixtures({
        createEntry,
        addPronunciationVariant,
        registerAudioAsset,
        runAudioQualityCheck,
        approveAudioAsset,
        recordDiscrepancyOnEntry,
        submitContribution,
      });
    }
    if (options?.seedCanonicalLexicon) {
      canonicalSeedReport = seedNavaCanonicalLexicon({
        createEntry,
        addPronunciationVariant,
        approveEntryBySpecialist,
      });
    }
  }

  function getCanonicalSeedReport(): NavaSeedReport | null {
    return canonicalSeedReport;
  }

  function countPendingCanonicalEntries(): number {
    let n = 0;
    for (const e of entries.values()) {
      if (e.dataTier === 'verified_canonical' && e.status !== 'approved') n++;
    }
    return n;
  }

  return {
    listReferenceSources,
    createEntry,
    updateEntry,
    restoreEntryVersion,
    addCitationToEntry,
    recordDiscrepancyOnEntry,
    resolveDiscrepancy,
    approveEntryBySpecialist,
    addPronunciationVariant,
    verifyPronunciationBySpecialist,
    registerAudioAsset,
    recordHumanAudioRecording,
    runAudioQualityCheck,
    approveAudioAsset,
    rejectAudioAsset,
    suspendAudioAsset,
    getAudioAssetById,
    listAudioAssets,
    readAudioAssetBytes,
    createTtsBatchJob,
    listTtsBatchJobs,
    getAudioBankSummary,
    listVariantsForEntry,
    getEntryById,
    getEntryBySlug,
    getEntryVersions,
    searchEntries,
    submitContribution,
    listContributions,
    reviewContribution,
    promoteContributionToDraftEntry,
    buildPublicApiEntryResponse,
    buildGlossaryForRadioHosts,
    getModerationQueueSummary,
    exportSnapshot,
    importSnapshot,
    getCanonicalSeedReport,
    countPendingCanonicalEntries,
  };
}

/**
 * نمونه‌های آزمایشی صرفاً برای آزمون ساختار فنی در محیط ایزوله.
 * همگی با برچسب `sample_fixture` از دادهٔ معتبر عملیاتی تفکیک شده‌اند و
 * هیچ متن دارای حق نشر (از دهخدا، معین یا سخن) در آن‌ها کپی نشده است.
 */
function buildSyntheticTestToneWav(durationSeconds = 0.35, sampleRate = 16000, freqHz = 330): Uint8Array {
  const numSamples = Math.max(1600, Math.floor(durationSeconds * sampleRate));
  const dataSize = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);
  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i += 1) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  for (let i = 0; i < numSamples; i += 1) {
    const t = i / sampleRate;
    const envelope = Math.min(1, i / 400) * Math.min(1, (numSamples - i) / 800);
    const sample = Math.sin(2 * Math.PI * freqHz * t) * 0.25 * envelope;
    view.setInt16(44 + i * 2, Math.round(sample * 32767), true);
  }
  return new Uint8Array(buffer);
}

function seedIsolatedSampleFixtures(api: {
  createEntry: (input: CreateLexiconEntryInput, actor?: string) => EngineOperationResult<LexiconStoredEntry>;
  addPronunciationVariant: (
    input: Omit<PronunciationVariant, 'id' | 'createdAt' | 'updatedAt'> & { dataTier?: LexiconDataTier }
  ) => EngineOperationResult<LexiconStoredPronunciation>;
  registerAudioAsset: (
    asset: Omit<PronunciationAudioAsset, 'id' | 'createdAt' | 'updatedAt' | 'approvalStatus' | 'qualityStatus'> & {
      dataTier?: LexiconDataTier;
      rawBytes?: Uint8Array;
      isSyntheticTestFixture?: boolean;
    }
  ) => EngineOperationResult<LexiconStoredAudioAsset>;
  runAudioQualityCheck: (
    assetId: string,
    metrics?: { peakAmplitudeRatio?: number | null; silenceRatio?: number | null }
  ) => EngineOperationResult<LexiconStoredAudioAsset>;
  approveAudioAsset: (assetId: string, reviewerName: string) => EngineOperationResult<LexiconStoredAudioAsset>;
  recordDiscrepancyOnEntry: (
    entryId: string,
    input: {
      field: LexiconDiscrepancyField;
      summary: string;
      positions: LexiconSourceDiscrepancy['positions'];
      status?: LexiconSourceDiscrepancy['status'];
      resolutionNote?: string;
    },
    actor: string
  ) => EngineOperationResult<LexiconSourceDiscrepancy>;
  submitContribution: (input: {
    targetEntryId?: string | null;
    kind: LexiconContribution['kind'];
    proposedHeadword: string;
    proposedPayload: Record<string, unknown>;
    rationale: string;
    sourceReference: string;
    licenseConfirmedBySubmitter: boolean;
    submitterName: string;
    submitterRole: LexiconContribution['submitterRole'];
  }) => EngineOperationResult<LexiconContribution>;
}) {
  const navaRes = api.createEntry(
    {
      headword: 'نوا',
      diacriticizedHeadword: 'نَوا',
      category: 'technical',
      partOfSpeech: 'music_term',
      domainTag: 'موسیقی ایرانی',
      definitions: [
        'نغمه و آواز موزون؛ همچنین نام یکی از هفت دستگاه موسیقی کلاسیک ایرانی (موسیقی دستگاهی ایران هفت دستگاه و پنج آواز دارد) — نمونهٔ آزمایشی تدوین مستقل نوا.',
      ],
      etymology: 'واژهٔ کهن فارسی با کاربرد گسترده در ادب کلاسیک و موسیقی دستگاهی.',
      rootNote: 'نیاز به تکمیل مستند ریشه‌شناسی با ارجاع صفحه به منابع تخصصی.',
      usageNotes: 'در متون ادبی و موسیقایی گاهی با معنای «ساز و برگ» یا «نغمه» به‌کار می‌رود.',
      examples: [
        { sentence: 'آغاز تمرین با دستگاه نوا فضای آرام و روشنی می‌سازد.', register: 'formal' },
      ],
      relatedTerms: ['دستگاه', 'نغمه', 'آواز'],
      synonyms: ['آهنگ', 'نغمه'],
      dialectCode: 'fa-IR-standard',
      contentAuthorship: 'nava_original_synthesis',
      licenseKind: 'nava_original',
      publicApiLicenseLabel: 'CC-BY-4.0 (متن مستقل نوا — نمونهٔ آزمایشی)',
      dataTier: 'sample_fixture',
      entryOrigin: 'editorial',
      sourceCitations: [
        {
          id: 'cit-sample-dehkhoda-nava',
          sourceId: 'ref-dehkhoda',
          sourceKind: 'dehkhoda',
          sourceTitle: 'لغت‌نامه دهخدا',
          authorOrInstitution: 'مؤسسه لغت‌نامه دهخدا و دانشگاه تهران',
          editionOrVersion: 'نسخهٔ دیجیتال رسمی (نمونهٔ ارجاع آزمایشی — نیازمند بررسی صفحه)',
          pageOrLocator: '',
          sourceUrl: 'https://dehkhoda.ut.ac.ir/',
          verifiedDate: '2027-01-01',
          usageRight: 'citation_only',
          verbatimCopyUsed: false,
          notes: 'صرفاً ارجاع علمی برای مقایسهٔ کاربردهای کهن؛ هیچ متنی کپی نشده است.',
        },
        {
          id: 'cit-sample-moin-nava',
          sourceId: 'ref-moin',
          sourceKind: 'moin',
          sourceTitle: 'فرهنگ فارسی معین',
          authorOrInstitution: 'محمد معین',
          editionOrVersion: 'نمونهٔ ارجاع آزمایشی — نیازمند درج شمارهٔ چاپ و صفحه',
          pageOrLocator: '',
          sourceUrl: '',
          verifiedDate: '2027-01-01',
          usageRight: 'citation_only',
          verbatimCopyUsed: false,
          notes: 'ارجاع تطبیقی برای مقایسهٔ معنای معیار و موسیقایی بدون بازنشر متن.',
        },
      ],
      meaningComparisonNote: 'نمونهٔ مقایسه: هر دو منبع معنای نغمه و اصطلاح موسیقایی را جداگانه بررسی می‌کنند.',
    },
    'stage2-fixture-loader'
  );

  if (navaRes.ok && navaRes.data) {
    const stdVarRes = api.addPronunciationVariant({
      lexiconEntryId: navaRes.data.id,
      headword: 'نوا',
      style: 'standard',
      dialectCode: 'fa-IR-standard',
      diacriticizedForm: 'نَوا',
      ipa: '/næ.ˈvɒː/',
      syllables: ['نَ', 'وا'],
      primaryStressIndex: 1,
      secondaryStressIndex: null,
      ttsRespellingHint: 'نَوا',
      homographGroupId: null,
      disambiguationCue: '',
      originType: 'ai_suggested',
      sourceCitations: [],
      discrepancies: [],
      note: 'دادهٔ آزمایشی پیشنهادی هوش مصنوعی — تا تأیید متخصص دارای برچسب «تأییدنشده» است.',
      verified: false,
      verifiedBy: null,
      verifiedAt: null,
      dataTier: 'sample_fixture',
    });

    if (stdVarRes.ok && stdVarRes.data) {
      // نمونهٔ آزمایشی بوق صوتی برای آزمون زندهٔ پخش و کنترل کیفیت (هرگز جایگزین صدای انسان یا تلفظ واقعی نیست)
      const testToneWav = buildSyntheticTestToneWav(0.35, 16000, 330);
      const fixtureAud = api.registerAudioAsset({
        variantId: stdVarRes.data.id,
        lexiconEntryId: navaRes.data.id,
        sourceType: 'ai_tts',
        speakerName: 'نمونهٔ صوتی آزمایشی ایزوله (صدا نیست — صرفاً تست پخش)',
        speakerId: 'sandbox-test-tone',
        isFictionalAiVoice: true,
        isSyntheticTestFixture: true,
        dialectCode: 'fa-IR-standard',
        storageKey: buildPronunciationAudioStorageKey({
          sourceType: 'ai_tts',
          dialectCode: 'fa-IR-standard',
          entryId: navaRes.data.id,
          version: 1,
          ext: 'wav',
        }),
        publicAudioUrl: null,
        mimeType: 'audio/wav',
        byteSize: testToneWav.byteLength,
        durationSeconds: 0.35,
        sampleRate: 16000,
        sourceAttribution: 'آزمایشگاه صوتی ایزولهٔ نوا — سیگنال تست مصنوعی',
        licenseLabel: 'دادهٔ آزمایشی داخلی نوا (غیرعملیاتی)',
        consentDocumented: false,
        rejectionReason: '',
        version: 1,
        dataTier: 'sample_fixture',
        rawBytes: testToneWav,
      });
      if (fixtureAud.ok && fixtureAud.data) {
        api.runAudioQualityCheck(fixtureAud.data.id, { peakAmplitudeRatio: 0.25, silenceRatio: 0.05 });
        api.approveAudioAsset(fixtureAud.data.id, 'sandbox-qc-tester');
      }
    }

    api.addPronunciationVariant({
      lexiconEntryId: navaRes.data.id,
      headword: 'نوا',
      style: 'colloquial',
      dialectCode: 'fa-IR-tehran-colloquial',
      diacriticizedForm: 'نَوا',
      ipa: '/næ.ˈvɒː/',
      syllables: ['نَ', 'وا'],
      primaryStressIndex: 1,
      secondaryStressIndex: null,
      ttsRespellingHint: 'نَوا',
      homographGroupId: null,
      disambiguationCue: '',
      originType: 'ai_suggested',
      sourceCitations: [],
      discrepancies: [],
      note: 'نمونهٔ محاوره‌ای آزمایشی — تا تأیید متخصص «تأییدنشده» است.',
      verified: false,
      verifiedBy: null,
      verifiedAt: null,
      dataTier: 'sample_fixture',
    });

    api.addPronunciationVariant({
      lexiconEntryId: navaRes.data.id,
      headword: 'نوا',
      style: 'dialect',
      dialectCode: 'fa-IR-shiraz',
      diacriticizedForm: 'نَوا',
      ipa: '/næ.ˈvɒː/',
      syllables: ['نَ', 'وا'],
      primaryStressIndex: 1,
      secondaryStressIndex: null,
      ttsRespellingHint: 'نَوا',
      homographGroupId: null,
      disambiguationCue: '',
      originType: 'ai_suggested',
      sourceCitations: [],
      discrepancies: [],
      note: 'نمونهٔ ساختاری برای تلفظ گویشی — نیازمند بررسی گویش‌شناس و گویشور بومی.',
      verified: false,
      verifiedBy: null,
      verifiedAt: null,
      dataTier: 'sample_fixture',
    });
  }

  const mehrRes = api.createEntry(
    {
      headword: 'مهر',
      diacriticizedHeadword: 'مِهر / مُهر',
      category: 'general',
      partOfSpeech: 'noun',
      domainTag: 'هم‌نویسه‌های فارسی',
      definitions: [
        'نمونهٔ آزمایشی هم‌نویسه: با کسره (مِهر) به معنای محبت، خورشید یا ماه هفتم، و با ضمه (مُهر) به معنای نشان رسمی یا تربة نماز.',
      ],
      etymology: 'نمونهٔ آموزشی برای نمایش تفاوت دو واژهٔ هم‌نویسه با ریشه و معنای متفاوت.',
      examples: [
        { sentence: 'با مِهر با شنونده گفت‌وگو کن.', register: 'literary' },
        { sentence: 'مُهر تأیید روی نامه ثبت شد.', register: 'formal' },
      ],
      dialectCode: 'fa-IR-standard',
      contentAuthorship: 'nava_original_synthesis',
      licenseKind: 'nava_original',
      publicApiLicenseLabel: 'CC-BY-4.0 (متن مستقل نوا — نمونهٔ آزمایشی)',
      dataTier: 'sample_fixture',
      entryOrigin: 'editorial',
      sourceCitations: [
        {
          id: 'cit-sample-sokhan-mehr',
          sourceId: 'ref-sokhan',
          sourceKind: 'sokhan',
          sourceTitle: 'فرهنگ سخن',
          authorOrInstitution: 'حسن انوری و همکاران',
          editionOrVersion: 'نمونهٔ ارجاع آزمایشی — نیازمند درج شمارهٔ چاپ و صفحه',
          pageOrLocator: '',
          sourceUrl: '',
          verifiedDate: '2027-01-01',
          usageRight: 'citation_only',
          verbatimCopyUsed: false,
          notes: 'ارجاع نمونه برای تفکیک هم‌نویسه‌ها بدون کپی متن.',
        },
      ],
    },
    'stage2-fixture-loader'
  );

  if (mehrRes.ok && mehrRes.data) {
    api.addPronunciationVariant({
      lexiconEntryId: mehrRes.data.id,
      headword: 'مِهر',
      style: 'standard',
      dialectCode: 'fa-IR-standard',
      diacriticizedForm: 'مِهر',
      ipa: '/ˈmehɾ/',
      syllables: ['مِهر'],
      primaryStressIndex: 0,
      secondaryStressIndex: null,
      ttsRespellingHint: 'مِهر',
      homographGroupId: 'hg-mehr-mohr',
      disambiguationCue: 'به معنای محبت، خورشید یا ماه مهر',
      originType: 'ai_suggested',
      sourceCitations: [],
      discrepancies: [],
      note: 'نمونهٔ هم‌نویسه — «تأییدنشده» تا بررسی متخصص.',
      verified: false,
      verifiedBy: null,
      verifiedAt: null,
      dataTier: 'sample_fixture',
    });

    api.addPronunciationVariant({
      lexiconEntryId: mehrRes.data.id,
      headword: 'مُهر',
      style: 'standard',
      dialectCode: 'fa-IR-standard',
      diacriticizedForm: 'مُهر',
      ipa: '/ˈmohɾ/',
      syllables: ['مُهر'],
      primaryStressIndex: 0,
      secondaryStressIndex: null,
      ttsRespellingHint: 'مُهر',
      homographGroupId: 'hg-mehr-mohr',
      disambiguationCue: 'به معنای نشان رسمی یا خاتم',
      originType: 'ai_suggested',
      sourceCitations: [],
      discrepancies: [],
      note: 'نمونهٔ هم‌نویسه — «تأییدنشده» تا بررسی متخصص.',
      verified: false,
      verifiedBy: null,
      verifiedAt: null,
      dataTier: 'sample_fixture',
    });

    api.recordDiscrepancyOnEntry(
      mehrRes.data.id,
      {
        field: 'meaning',
        summary: 'نمونهٔ اختلاف‌نظر ساختاری: ثبت تفکیک دو مدخل مستقل یا یک مدخل دوگانه برای هم‌نویسه‌ها.',
        positions: [
          {
            citationId: 'cit-sample-sokhan-mehr',
            sourceTitle: 'فرهنگ سخن',
            claimedValue: 'تفکیک دو مدخل مستقل بر پایهٔ مصوت نخست',
            note: 'نمونهٔ نمایشی برای سازوکار ثبت اختلاف.',
          },
          {
            citationId: 'cit-sample-editorial',
            sourceTitle: 'راهنمای آموزشی مبتدیان',
            claimedValue: 'نمایش کنار هم برای جلوگیری از خطای خوانش هم‌نویسه',
            note: 'نمونهٔ نمایشی برای سازوکار مقایسه.',
          },
        ],
        status: 'specialist_review',
      },
      'stage2-fixture-loader'
    );
  }

  api.submitContribution({
    kind: 'dialect_variant',
    proposedHeadword: 'نغمه',
    proposedPayload: { dialectCode: 'fa-IR-isfahan', note: 'نمونهٔ آزمایشی صف بررسی مشارکت کاربران' },
    rationale: 'پیشنهاد ثبت کاربرد و آهنگ تلفظ محلی برای آزمون صف بازبینی.',
    sourceReference: 'نمونهٔ آزمایشی — نیازمند بررسی گویش‌شناس',
    licenseConfirmedBySubmitter: true,
    submitterName: 'کاربر آزمایشی',
    submitterRole: 'user',
  });
}

// ============================================================================
// STAGE 3 — PUBLIC READ-ONLY API HANDLER & OPENAPI 3.1.0 SPECIFICATION
// Shared by both Express (server.ts) and Cloudflare Worker (worker.ts).
// Zero authentication required for read-only public endpoints; NEVER leaks
// sample_fixture or unverified AI pronunciations on default requests.
// ============================================================================

export type IsolatedLexiconEngine = ReturnType<typeof createIsolatedLexiconEngine>;

export interface PublicLexiconApiResult {
  status: number;
  headers: Record<string, string>;
  body: Record<string, unknown> | Uint8Array | null;
}

const VALID_LEXICON_CATEGORIES = new Set<string>(Object.keys(LEXICON_CATEGORY_LABELS));
const VALID_DIALECT_CODES = new Set<string>(PERSIAN_DIALECTS.map((d) => d.code));

function sanitizeOrigin(rawOrigin: string): string {
  try {
    const parsed = new URL(rawOrigin);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // Fallback to canonical production origin
  }
  return NAVA_LEXICON_CANONICAL_BASE_URL;
}

/**
 * مستند رسمی OpenAPI 3.1.0 برای فرهنگ جامع و بانک تلفظ فارسی نوا
 */
export function buildLexiconOpenApiSpec(baseUrl: string = NAVA_LEXICON_CANONICAL_BASE_URL): Record<string, unknown> {
  const safeBase = sanitizeOrigin(baseUrl);
  const servers: Array<{ url: string; description: string }> = [
    { url: safeBase, description: 'نشانی فعال سرویس فرهنگ و تلفظ نوا' },
  ];
  if (safeBase !== NAVA_LEXICON_CANONICAL_BASE_URL) {
    servers.push({
      url: NAVA_LEXICON_CANONICAL_BASE_URL,
      description: 'نشانی مرجع رسمی نوا',
    });
  }

  return {
    openapi: '3.1.0',
    info: {
      title: 'رابط عمومی فرهنگ جامع و بانک تلفظ فارسی نوا',
      version: '1.0.0',
      summary: 'دسترسی عمومی فقط‌خواندنی به مدخل‌های مستند فارسی، IPA، هجابندی، تکیه و ارجاع‌های علمی',
      description:
        'این رابط عمومی بدون نیاز به ورود به پنل مدیریت برای توسعه‌دهندگان، سایت‌ها و عامل‌های هوش مصنوعی طراحی شده است. به‌صورت پیش‌فرض فقط مدخل‌های تأییدشدهٔ متخصص با مجوز روشن و ارجاع علمی کامل بازگردانده می‌شوند. برای بررسی فنی نمونه‌های آزمایشی ایزوله از پارامتر preview_samples=1 استفاده کنید (این داده‌ها برچسب صریح «تأییدنشده» دارند و تلفظ قطعی محسوب نمی‌شوند). کپی بدون مجوز متن فرهنگ‌های دارای حق نشر مانند دهخدا، معین و سخن ممنوع است.',
      contact: {
        name: 'استودیو نوا',
        url: `${NAVA_LEXICON_CANONICAL_BASE_URL}/pronunciation`,
      },
    },
    servers,
    tags: [
      { name: 'Search', description: 'جست‌وجو در مدخل‌های فرهنگ فارسی نوا' },
      { name: 'Entries', description: 'دریافت جزئیات، تلفظ، منابع و اختلاف نظر هر مدخل' },
      { name: 'Sources', description: 'فهرست منابع معتبر زبان فارسی و سیاست حق نشر' },
      { name: 'AudioBank', description: 'بانک صوتی تلفظ، کنترل کیفیت، رضایت‌نامه و پخش جریانی امن' },
      { name: 'RadioBridge', description: 'پیش‌نمایش اتصال فرهنگ و تلفظ به استاد نوا و نواچی (بدون هزینهٔ تولید صوت)' },
    ],
    paths: {
      '/api/v1/lexicon/search': {
        get: {
          tags: ['Search'],
          operationId: 'searchLexiconEntries',
          summary: 'جست‌وجوی واژگان در فرهنگ فارسی نوا',
          parameters: [
            { name: 'q', in: 'query', schema: { type: 'string', maxLength: 100 }, description: 'عبارت جست‌وجو (نرمال‌سازی خودکار ی/ک و اعراب)' },
            {
              name: 'category',
              in: 'query',
              schema: { type: 'string', enum: Array.from(VALID_LEXICON_CATEGORIES) },
              description: 'فیلتر دستهٔ واژگانی',
            },
            {
              name: 'dialect',
              in: 'query',
              schema: { type: 'string', enum: Array.from(VALID_DIALECT_CODES) },
              description: 'فیلتر گونه یا گویش فارسی ایران',
            },
            { name: 'domain', in: 'query', schema: { type: 'string', maxLength: 80 }, description: 'فیلتر حوزهٔ تخصصی (مانند موسیقی ایرانی)' },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 20 } },
            { name: 'offset', in: 'query', schema: { type: 'integer', minimum: 0, default: 0 } },
            {
              name: 'preview_samples',
              in: 'query',
              schema: { type: 'string', enum: ['0', '1'] },
              description: 'صرفاً برای آزمون فنی محیط ایزوله؛ در حالت 1 نمونه‌های آزمایشی با برچسب تأییدنشده نمایش داده می‌شوند.',
            },
          ],
          responses: {
            '200': {
              description: 'فهرست نتایج جست‌وجو همراه با پیوند مستقیم به صفحهٔ مدخل و بستهٔ انتساب منبع',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
          },
        },
      },
      '/api/v1/lexicon/entries/{slug}': {
        get: {
          tags: ['Entries'],
          operationId: 'getLexiconEntryBySlug',
          summary: 'دریافت جزئیات کامل یک مدخل همراه با تلفظ‌ها، منابع، اختلاف نظر و انتساب منبع',
          parameters: [
            { name: 'slug', in: 'path', required: true, schema: { type: 'string' }, description: 'نشانهٔ یکتای مدخل (مانند نوا یا مهر)' },
            {
              name: 'preview_samples',
              in: 'query',
              schema: { type: 'string', enum: ['0', '1'] },
              description: 'برای آزمایش فنی داده‌های نمونهٔ ایزوله (همواره با برچسب صریح sample_fixture و تأییدنشده).',
            },
          ],
          responses: {
            '200': {
              description: 'مدخل کامل همراه با تلفظ‌های تفکیک‌شده بر پایهٔ معیار، محاوره‌ای، گویشی، ادبی و تخصصی',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
            '404': { description: 'مدخل تأییدشده با این نشانه یافت نشد.' },
          },
        },
      },
      '/api/v1/lexicon/sources': {
        get: {
          tags: ['Sources'],
          operationId: 'listLexiconReferenceSources',
          summary: 'فهرست منابع معتبر زبان فارسی و وضعیت حق نشر',
          responses: {
            '200': {
              description: 'فهرست منابع مرجع شامل دهخدا، معین، سخن، منابع زبان‌شناسی و پژوهش‌های دانشگاهی',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
          },
        },
      },
      '/api/v1/lexicon/openapi.json': {
        get: {
          tags: ['Sources'],
          operationId: 'getLexiconOpenApiSpec',
          summary: 'دریافت مستند ماشینی OpenAPI 3.1.0',
          responses: {
            '200': {
              description: 'سند کامل OpenAPI 3.1.0',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
          },
        },
      },
      '/api/v1/lexicon/audio/summary': {
        get: {
          tags: ['AudioBank'],
          operationId: 'getPronunciationAudioBankSummary',
          summary: 'گزارش آماری و سیاست‌های بانک صوتی تلفظ',
          parameters: [
            {
              name: 'preview_samples',
              in: 'query',
              schema: { type: 'string', enum: ['0', '1'] },
              description: 'در حالت 1 آمار نمونه‌های آزمایشی ایزوله نیز بازگردانده می‌شود.',
            },
          ],
          responses: {
            '200': {
              description: 'آمار پوشش صوتی، تفکیک ضبط انسانی و هوش مصنوعی، و وضعیت کنترل کیفیت',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
          },
        },
      },
      '/api/v1/lexicon/audio/{id}/stream': {
        get: {
          tags: ['AudioBank'],
          operationId: 'streamApprovedPronunciationAudio',
          summary: 'پخش جریانی فایل صوتی تأییدشدهٔ تلفظ (با پشتیبانی از بازهٔ بایتی)',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
            {
              name: 'preview_samples',
              in: 'query',
              schema: { type: 'string', enum: ['0', '1'] },
              description: 'فقط برای آزمون فایل صوتی آزمایشی محیط ایزوله.',
            },
          ],
          responses: {
            '200': { description: 'جریان کامل فایل صوتی تأییدشده' },
            '206': { description: 'پخش بخشی از فایل صوتی (پشتیبانی از جست‌وجو)' },
            '403': { description: 'فایل فاقد تأیید کنترل کیفیت، مجوز یا رضایت‌نامهٔ گوینده است.' },
            '404': { description: 'فایل صوتی یافت نشد.' },
          },
        },
      },
      '/api/v1/lexicon/radio-bridge/preview': {
        get: {
          tags: ['RadioBridge'],
          operationId: 'previewDualHostRadioEpisodeFromLexicon',
          summary: 'پیش‌نمایش گفت‌وگوی استاد نوا و نواچی و گزارش پیش‌پردازش تلفظ برای یک مدخل',
          parameters: [
            { name: 'slug', in: 'query', required: true, schema: { type: 'string' } },
            {
              name: 'format',
              in: 'query',
              schema: {
                type: 'string',
                enum: ['word_of_the_day', 'pronunciation_clinic', 'etymology_and_dialect'],
                default: 'word_of_the_day',
              },
            },
            {
              name: 'preview_samples',
              in: 'query',
              schema: { type: 'string', enum: ['0', '1'] },
            },
          ],
          responses: {
            '200': { description: 'پیش‌نویس گفت‌وگو، هشدارهای هم‌نویسه/تأییدنشده و گزارش آمادگی پیش از تولید صوت' },
            '400': { description: 'پارامترهای ورودی نامعتبر هستند.' },
            '404': { description: 'مدخل تأییدشده یافت نشد.' },
          },
        },
      },
      '/api/v1/lexicon/radio-bridge/daily-plan': {
        get: {
          tags: ['AutonomousRadio'],
          operationId: 'previewIsolatedAutonomousDailyRadioPlan',
          summary: 'پیش‌نمایش آزمایشی برنامهٔ روزانهٔ ۱۱گانهٔ رادیو نوا، گیت ایمنی و نقشهٔ زمان‌بندی فقط‌خواندنی',
          parameters: [
            {
              name: 'date',
              in: 'query',
              required: false,
              schema: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
              description: 'تاریخ مورد نظر با قالب سال-ماه-روز (مثلاً 2027-01-01).',
            },
            {
              name: 'kill_switch',
              in: 'query',
              required: false,
              schema: { type: 'string', enum: ['0', '1'], default: '0' },
              description: 'شبیه‌سازی فعال‌سازی کلید توقف اضطراری.',
            },
            {
              name: 'budget_cap',
              in: 'query',
              required: false,
              schema: { type: 'number', minimum: 0, maximum: 100 },
              description: 'سقف آزمایشی بودجهٔ روزانه به دلار (صفر تا صد).',
            },
          ],
          responses: {
            '200': { description: 'گزارش اجرای آزمایشی روزانه شامل ۱۱ بخش، وضعیت کلید ایمنی و نقشهٔ زمان‌بندی غیرفعال' },
            '400': { description: 'تاریخ یا سقف بودجه نامعتبر است.' },
            '405': { description: 'فقط درخواست‌های خواندنی مجاز هستند.' },
          },
        },
      },
      '/api/v1/lexicon/radio-bridge/control-center': {
        get: {
          tags: ['ControlCenter'],
          operationId: 'getIsolatedControlCenterSnapshot',
          summary: 'دریافت وضعیت مرکز کنترل ایزوله، کلید توقف اضطراری، بودجه، برنامهٔ روزانه و گزارش رویدادها',
          responses: {
            '200': { description: 'نمای کامل مرکز کنترل ایزوله' },
            '400': { description: 'تاریخ نامعتبر است.' },
          },
        },
      },
      '/api/v1/lexicon/radio-bridge/control-center/kill-switch': {
        post: {
          tags: ['ControlCenter'],
          operationId: 'setIsolatedControlCenterKillSwitch',
          summary: 'فعال یا غیرفعال‌سازی واقعی کلید توقف اضطراری در محیط ایزوله',
          responses: {
            '200': { description: 'وضعیت به‌روزشدهٔ کلید توقف اضطراری و جدول روزانه' },
            '400': { description: 'ورودی نامعتبر است.' },
          },
        },
      },
      '/api/v1/lexicon/radio-bridge/control-center/config': {
        post: {
          tags: ['ControlCenter'],
          operationId: 'updateIsolatedControlCenterConfig',
          summary: 'به‌روزرسانی سقف بودجه و سقف تولید روزانه در محیط ایزوله (سرویس پولی قفل است)',
          responses: {
            '200': { description: 'تنظیمات به‌روزشدهٔ کنترل مرکزی' },
            '400': { description: 'مقادیر بودجه یا تعداد اپیزود خارج از بازهٔ مجاز هستند.' },
          },
        },
      },
      '/api/v1/lexicon/radio-bridge/control-center/run-dry-cycle': {
        post: {
          tags: ['ControlCenter'],
          operationId: 'runIsolatedControlCenterDryCycle',
          summary: 'آزمون اجرای چرخهٔ روزانه که با فعال بودن کلید توقف اضطراری یا عبور از سقف بودجه متوقف می‌شود',
          responses: {
            '200': { description: 'اجرای آزمایشی با موفقیت انجام شد (بدون هزینه یا تماس خارجی).' },
            '423': { description: 'عملیات توسط کلید توقف اضطراری، سقف بودجه یا سقف تولید متوقف شد.' },
          },
        },
      },
      '/api/v1/lexicon/radio-bridge/control-center/reset': {
        post: {
          tags: ['ControlCenter'],
          operationId: 'resetIsolatedControlCenterState',
          summary: 'بازنشانی وضعیت آزمایشی مرکز کنترل ایزوله به حالت پیش‌فرض',
          responses: {
            '200': { description: 'وضعیت مرکز کنترل بازنشانی شد.' },
          },
        },
      },
    },
    'x-nava-policies': {
      rateLimitPublicReadOnlyPerMinute: DEFAULT_LEXICON_API_POLICIES.public_readonly.requestsPerMinute,
      attributionModel: 'fair_non_intrusive_with_direct_permalink',
      copyrightPolicy: 'کپی یا بازنشر عین متن مدخل‌های دارای حق نشر (از جمله دهخدا، معین و سخن) بدون مجوز رسمی ممنوع است.',
      aiPronunciationPolicy: 'تلفظ‌های پیشنهادی هوش مصنوعی تا زمان تأیید متخصص انسانی دارای برچسب «تأییدنشده» هستند.',
    },
  };
}

function buildPublicCorsHeaders(dataTierHeader: string, cacheControl: string): Record<string, string> {
  return {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Accept, Content-Type',
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    'X-Nava-Lexicon-API-Version': 'v1',
    'X-Nava-Lexicon-Data-Tier': dataTierHeader,
  };
}

function parseByteRangeHeader(
  rawHeader: string | null | undefined,
  totalSize: number
): { ok: true; range: { start: number; endInclusive: number } | null } | { ok: false } {
  if (!rawHeader || !rawHeader.trim()) return { ok: true, range: null };
  const match = rawHeader.trim().match(/^bytes=(\d*)-(\d*)$/i);
  if (!match) return { ok: false };
  const [, startStr, endStr] = match;
  if (!startStr && !endStr) return { ok: false };

  if (!startStr && endStr) {
    const suffix = Number(endStr);
    if (!Number.isFinite(suffix) || suffix <= 0) return { ok: false };
    const start = Math.max(0, totalSize - suffix);
    return { ok: true, range: { start, endInclusive: Math.max(0, totalSize - 1) } };
  }

  const start = Number(startStr);
  const end = endStr ? Number(endStr) : totalSize - 1;
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize || end < start) {
    return { ok: false };
  }
  return { ok: true, range: { start, endInclusive: Math.min(totalSize - 1, end) } };
}

/**
 * رسیدگی واحد و مشترک به تمام درخواست‌های عمومی /api/v1/lexicon/*
 * خروجی null یعنی مسیر به این سرویس مربوط نیست.
 */
export function handlePublicLexiconApiRequest(params: {
  url: URL;
  method: string;
  origin: string;
  engine: IsolatedLexiconEngine;
  rangeHeader?: string | null;
}): PublicLexiconApiResult | null {
  const { url, method, engine, rangeHeader } = params;
  const pathname = url.pathname;
  if (pathname !== '/api/v1/lexicon' && !pathname.startsWith('/api/v1/lexicon/')) {
    return null;
  }

  const safeOrigin = sanitizeOrigin(params.origin);
  if (method === 'OPTIONS') {
    return {
      status: 204,
      headers: buildPublicCorsHeaders('public_readonly', 'no-store'),
      body: null,
    };
  }
  if (method !== 'GET') {
    return {
      status: 405,
      headers: buildPublicCorsHeaders('public_readonly', 'no-store'),
      body: {
        apiVersion: 'v1',
        ok: false,
        data: null,
        error: 'فقط درخواست خواندنی GET روی رابط عمومی مجاز است.',
      },
    };
  }

  // 1. OpenAPI 3.1.0 spec
  if (pathname === '/api/v1/lexicon/openapi.json') {
    return {
      status: 200,
      headers: buildPublicCorsHeaders('openapi_spec', 'public, max-age=300'),
      body: buildLexiconOpenApiSpec(safeOrigin),
    };
  }

  // 2. Authoritative reference sources & copyright policy
  if (pathname === '/api/v1/lexicon/sources') {
    return {
      status: 200,
      headers: buildPublicCorsHeaders('reference_sources', 'public, max-age=300'),
      body: {
        apiVersion: 'v1',
        ok: true,
        data: {
          sources: engine.listReferenceSources(),
          dialects: PERSIAN_DIALECTS,
          categories: LEXICON_CATEGORY_LABELS,
          rateLimitPolicy: DEFAULT_LEXICON_API_POLICIES.public_readonly,
          copyrightNotice:
            'منابع دارای حق نشر مانند لغت‌نامه دهخدا، فرهنگ فارسی معین و فرهنگ سخن صرفاً برای ارجاع و مقایسهٔ علمی ثبت می‌شوند و کپی عین متن آن‌ها بدون مجوز رسمی ممنوع است.',
        },
      },
    };
  }

  const previewSamples = url.searchParams.get('preview_samples') === '1';
  const tierHeader = previewSamples ? 'sample_fixture_preview' : 'verified_canonical';
  const cacheHeader = previewSamples ? 'no-store' : 'public, max-age=60';

  // 2B. Audio Bank summary (read-only stats & copyright/consent policies)
  if (pathname === '/api/v1/lexicon/audio/summary') {
    const summary = engine.getAudioBankSummary(previewSamples ? 'sample_fixture' : 'verified_canonical');
    return {
      status: 200,
      headers: buildPublicCorsHeaders(tierHeader, cacheHeader),
      body: {
        apiVersion: 'v1',
        ok: true,
        data: {
          ...summary,
          allowedMimeTypes: ALLOWED_PRONUNCIATION_AUDIO_MIME_TYPES,
          sandboxNotice: previewSamples
            ? 'آمار پیش‌نمایش آزمایشی محیط ایزوله — فایل نمونه صرفاً سیگنال تست مصنوعی است.'
            : null,
        },
      },
    };
  }

  // 2C. Public approved pronunciation audio stream (supports HTTP Range / 206)
  const audioStreamMatch = pathname.match(/^\/api\/v1\/lexicon\/audio\/([^/]+)\/stream$/);
  if (audioStreamMatch) {
    let audioId = '';
    try {
      audioId = decodeURIComponent(audioStreamMatch[1]).trim();
    } catch {
      return {
        status: 400,
        headers: buildPublicCorsHeaders(tierHeader, 'no-store'),
        body: { apiVersion: 'v1', ok: false, data: null, error: 'شناسهٔ فایل صوتی نامعتبر است.' },
      };
    }
    if (!/^[a-zA-Z0-9_-]{3,64}$/.test(audioId)) {
      return {
        status: 400,
        headers: buildPublicCorsHeaders(tierHeader, 'no-store'),
        body: { apiVersion: 'v1', ok: false, data: null, error: 'قالب شناسهٔ فایل صوتی معتبر نیست.' },
      };
    }

    const fullRead = engine.readAudioAssetBytes(audioId, { allowSampleFixtures: previewSamples });
    if ('error' in fullRead) {
      return {
        status: fullRead.status,
        headers: buildPublicCorsHeaders(tierHeader, 'no-store'),
        body: { apiVersion: 'v1', ok: false, data: null, error: fullRead.error },
      };
    }

    const parsedRange = parseByteRangeHeader(rangeHeader, fullRead.totalSize);
    if (!parsedRange.ok) {
      return {
        status: 416,
        headers: {
          ...buildPublicCorsHeaders(tierHeader, 'no-store'),
          'Content-Range': `bytes */${fullRead.totalSize}`,
        },
        body: { apiVersion: 'v1', ok: false, data: null, error: 'بازهٔ درخواستی معتبر نیست.' },
      };
    }

    const streamRead = parsedRange.range
      ? engine.readAudioAssetBytes(audioId, { allowSampleFixtures: previewSamples, range: parsedRange.range })
      : fullRead;
    if ('error' in streamRead) {
      return {
        status: streamRead.status,
        headers: buildPublicCorsHeaders(tierHeader, 'no-store'),
        body: { apiVersion: 'v1', ok: false, data: null, error: streamRead.error },
      };
    }

    const headers: Record<string, string> = {
      'Content-Type': streamRead.asset.mimeType,
      'Content-Length': String(streamRead.bytes.byteLength),
      'Accept-Ranges': 'bytes',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Accept, Range',
      'Access-Control-Expose-Headers': 'Content-Range, Accept-Ranges, X-Nava-Audio-Source, X-Nava-Audio-Data-Tier',
      'Cache-Control': streamRead.asset.dataTier === 'sample_fixture' ? 'no-store' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
      'X-Nava-Lexicon-API-Version': 'v1',
      'X-Nava-Lexicon-Data-Tier': streamRead.asset.dataTier,
      'X-Nava-Audio-Source': streamRead.asset.sourceType,
      'X-Nava-Audio-Approval': streamRead.asset.approvalStatus,
    };
    if (streamRead.range) {
      headers['Content-Range'] = `bytes ${streamRead.range.start}-${streamRead.range.endInclusive}/${streamRead.totalSize}`;
      return { status: 206, headers, body: streamRead.bytes };
    }
    return { status: 200, headers, body: streamRead.bytes };
  }

  // 3. Public Search
  if (pathname === '/api/v1/lexicon/search' || pathname === '/api/v1/lexicon') {
    const q = (url.searchParams.get('q') || '').trim().slice(0, 100);
    const rawCat = (url.searchParams.get('category') || '').trim();
    const rawDialect = (url.searchParams.get('dialect') || '').trim();
    const domainTag = (url.searchParams.get('domain') || '').trim().slice(0, 80);
    const limitRaw = Number(url.searchParams.get('limit'));
    const offsetRaw = Number(url.searchParams.get('offset'));
    const limit = Number.isFinite(limitRaw) ? Math.max(1, Math.min(50, Math.floor(limitRaw))) : 20;
    const offset = Number.isFinite(offsetRaw) ? Math.max(0, Math.floor(offsetRaw)) : 0;

    if (rawCat && !VALID_LEXICON_CATEGORIES.has(rawCat)) {
      return {
        status: 400,
        headers: buildPublicCorsHeaders(tierHeader, 'no-store'),
        body: { apiVersion: 'v1', ok: false, data: [], error: 'مقدار پارامتر category معتبر نیست.' },
      };
    }
    if (rawDialect && !VALID_DIALECT_CODES.has(rawDialect)) {
      return {
        status: 400,
        headers: buildPublicCorsHeaders(tierHeader, 'no-store'),
        body: { apiVersion: 'v1', ok: false, data: [], error: 'مقدار پارامتر dialect معتبر نیست.' },
      };
    }

    const res = engine.searchEntries({
      q: q || undefined,
      category: rawCat ? (rawCat as LexiconCategory) : undefined,
      dialectCode: rawDialect ? (rawDialect as PersianDialectCode) : undefined,
      domainTag: domainTag || undefined,
      dataTier: previewSamples ? 'sample_fixture' : 'verified_canonical',
      includeOnlyApproved: !previewSamples,
      limit,
      offset,
    });

    const items = res.items.map((entry) => {
      const variants = engine.listVariantsForEntry(entry.id);
      const visibleVariants = previewSamples
        ? variants
        : variants.filter((v) => v.verificationLabel === 'تأییدشده');
      const attribution = buildNavaAttributionEnvelope(entry, safeOrigin);
      return {
        id: entry.id,
        slug: entry.slug,
        headword: entry.headword,
        diacriticizedHeadword: entry.diacriticizedHeadword,
        category: entry.category,
        categoryLabel: LEXICON_CATEGORY_LABELS[entry.category],
        partOfSpeech: entry.partOfSpeech,
        domainTag: entry.domainTag,
        summaryDefinition: entry.definitions[0] || '',
        dialectCode: entry.dialectCode,
        dataTier: entry.dataTier,
        verificationLabel: entry.verificationLabel,
        discrepancyCount: entry.discrepancies.length,
        sourceCount: entry.sourceCitations.length,
        pronunciationCount: visibleVariants.length,
        previewPronunciations: visibleVariants.slice(0, 3).map((v) => ({
          style: v.style,
          dialectCode: v.dialectCode,
          ipa: v.ipa,
          formattedSyllables: formatSyllablesWithStress(v.syllables, v.primaryStressIndex, v.secondaryStressIndex),
          verificationLabel: v.verificationLabel,
          originType: v.originType,
        })),
        permalink: buildLexiconEntryPermalink(entry.slug, safeOrigin),
        canonicalProductionUrl: buildLexiconEntryPermalink(entry.slug, NAVA_LEXICON_CANONICAL_BASE_URL),
        attribution,
      };
    });

    return {
      status: 200,
      headers: buildPublicCorsHeaders(tierHeader, cacheHeader),
      body: {
        apiVersion: 'v1',
        ok: true,
        data: items,
        meta: {
          total: res.total,
          limit: res.limit,
          offset: res.offset,
          dataTier: previewSamples ? 'sample_fixture' : 'verified_canonical',
          sandboxNotice: previewSamples
            ? 'دادهٔ آزمایشی محیط ایزوله — غیرقابل استناد به‌عنوان تلفظ یا تعریف قطعی.'
            : null,
          note:
            !previewSamples && res.total === 0
              ? 'هنوز مدخل تأییدشدهٔ متخصص برای نمایش عمومی ثبت نشده است. برای آزمون فنی ساختار با داده‌های نمونهٔ آزمایشی، پارامتر preview_samples=1 را اضافه کنید.'
              : null,
          openApiUrl: `${safeOrigin}/api/v1/lexicon/openapi.json`,
          webPageUrl: `${safeOrigin}/pronunciation`,
          pendingReviewCount: previewSamples ? null : engine.countPendingCanonicalEntries(),
          attribution: {
            sourceName: 'فرهنگ و بانک تلفظ نوا',
            url: NAVA_LEXICON_CANONICAL_BASE_URL,
          },
        },
      },
    };
  }

  // 4. Entry detail by slug
  const entryMatch = pathname.match(/^\/api\/v1\/lexicon\/entries\/([^/]+)$/);
  if (entryMatch) {
    let slug = '';
    try {
      slug = decodeURIComponent(entryMatch[1]).trim().slice(0, 140);
    } catch {
      return {
        status: 400,
        headers: buildPublicCorsHeaders(tierHeader, 'no-store'),
        body: { apiVersion: 'v1', ok: false, data: null, error: 'نشانهٔ مدخل نامعتبر است.' },
      };
    }

    const entry = engine.getEntryBySlug(slug);
    if (!entry) {
      return {
        status: 404,
        headers: buildPublicCorsHeaders(tierHeader, 'no-store'),
        body: { apiVersion: 'v1', ok: false, data: null, error: 'مدخل درخواستی یافت نشد.' },
      };
    }

    if (entry.dataTier === 'sample_fixture') {
      if (!previewSamples) {
        return {
          status: 404,
          headers: buildPublicCorsHeaders('verified_canonical', 'no-store'),
          body: {
            apiVersion: 'v1',
            ok: false,
            data: null,
            error: 'این مدخل در فهرست عمومی تأییدشده موجود نیست. داده‌های آزمایشی فقط با preview_samples=1 قابل پیش‌نمایش هستند.',
          },
        };
      }

      const variants = engine.listVariantsForEntry(entry.id);
      const byRegister: PublicApiLexiconEntryPayload['pronunciationsByRegister'] = {
        standard: [],
        colloquial: [],
        dialect: [],
        literary: [],
        technical: [],
      };
      for (const v of variants) {
        const assets = engine.listAudioAssets({ variantId: v.id, dataTier: 'sample_fixture' });
        const preferred = selectPreferredPronunciationAudio(assets) as LexiconStoredAudioAsset | null;
        const audioUrl = preferred?.publicAudioUrl
          ? `${preferred.publicAudioUrl}${preferred.publicAudioUrl.startsWith('/api/v1/lexicon/audio/') ? '?preview_samples=1' : ''}`
          : null;
        const preferredMeta: PublicApiAudioDisclosure | null =
          preferred && audioUrl && isSafePronunciationAudioUrl(preferred.publicAudioUrl)
            ? {
                id: preferred.id,
                url: audioUrl,
                sourceType: preferred.sourceType,
                sourceLabel: PRONUNCIATION_AUDIO_SOURCE_LABELS[preferred.sourceType],
                speakerName: preferred.speakerName,
                isFictionalAiVoice: preferred.isFictionalAiVoice,
                isSyntheticTestFixture: Boolean(preferred.isSyntheticTestFixture),
                dialectCode: preferred.dialectCode,
                mimeType: preferred.mimeType,
                durationSeconds: preferred.durationSeconds,
                sampleRate: preferred.sampleRate,
                licenseLabel: preferred.licenseLabel,
                sourceAttribution: preferred.sourceAttribution,
                consentDocumented: preferred.consentDocumented,
                qualityStatus: 'passed',
                approvalStatus: 'approved',
                version: preferred.version,
              }
            : null;
        byRegister[v.style].push({
          id: v.id,
          style: v.style,
          dialectCode: v.dialectCode,
          diacriticizedForm: v.diacriticizedForm,
          ipa: v.ipa,
          syllables: v.syllables,
          formattedSyllables: formatSyllablesWithStress(v.syllables, v.primaryStressIndex, v.secondaryStressIndex),
          primaryStressIndex: v.primaryStressIndex,
          secondaryStressIndex: v.secondaryStressIndex,
          homographGroupId: v.homographGroupId,
          disambiguationCue: v.disambiguationCue,
          originType: v.originType,
          verificationLabel: v.verificationLabel,
          verifiedBy: v.verifiedBy,
          preferredAudioUrl: preferredMeta?.url || null,
          preferredAudioMeta: preferredMeta,
          sourceCitations: v.sourceCitations,
          discrepancies: v.discrepancies,
        });
      }

      return {
        status: 200,
        headers: buildPublicCorsHeaders('sample_fixture_preview', 'no-store'),
        body: {
          apiVersion: 'v1',
          ok: true,
          data: {
            id: entry.id,
            slug: entry.slug,
            headword: entry.headword,
            diacriticizedHeadword: entry.diacriticizedHeadword,
            category: entry.category,
            partOfSpeech: entry.partOfSpeech,
            domainTag: entry.domainTag,
            definitions: entry.definitions,
            etymology: entry.etymology,
            rootNote: entry.rootNote,
            usageNotes: entry.usageNotes,
            examples: entry.examples,
            relatedTerms: entry.relatedTerms,
            synonyms: entry.synonyms,
            antonyms: entry.antonyms,
            dialectCode: entry.dialectCode,
            dataTier: 'sample_fixture',
            verificationLabel: 'تأییدنشده',
            sandboxNotice: 'دادهٔ آزمایشی محیط ایزوله — غیرقابل استناد به‌عنوان تلفظ یا تعریف قطعی.',
            contentAuthorship: entry.contentAuthorship,
            meaningComparisonNote: entry.meaningComparisonNote,
            sourceCitations: entry.sourceCitations,
            discrepancies: entry.discrepancies,
            pronunciationsByRegister: byRegister,
            version: entry.version,
            updatedAt: entry.updatedAt,
            permalink: buildLexiconEntryPermalink(entry.slug, safeOrigin),
            canonicalProductionUrl: buildLexiconEntryPermalink(entry.slug, NAVA_LEXICON_CANONICAL_BASE_URL),
            attribution: buildNavaAttributionEnvelope(entry, safeOrigin),
          },
        },
      };
    }

    const built = engine.buildPublicApiEntryResponse(slug);
    if (!built.ok || !built.data) {
      return {
        status: 404,
        headers: buildPublicCorsHeaders('verified_canonical', 'no-store'),
        body: { apiVersion: 'v1', ok: false, data: null, error: built.error || 'مدخل قابل انتشار نیست.' },
      };
    }

    return {
      status: 200,
      headers: buildPublicCorsHeaders('verified_canonical', cacheHeader),
      body: {
        apiVersion: 'v1',
        ok: true,
        data: {
          ...built.data,
          permalink: buildLexiconEntryPermalink(entry.slug, safeOrigin),
          canonicalProductionUrl: buildLexiconEntryPermalink(entry.slug, NAVA_LEXICON_CANONICAL_BASE_URL),
          attribution: buildNavaAttributionEnvelope(entry, safeOrigin),
        },
      },
    };
  }

  return {
    status: 404,
    headers: buildPublicCorsHeaders('public_readonly', 'no-store'),
    body: {
      apiVersion: 'v1',
      ok: false,
      data: null,
      error: 'مسیر درخواستی در رابط عمومی فرهنگ نوا وجود ندارد.',
    },
  };
}

/**
 * آداپتور خالص و یک‌طرفه برای ارسال مدخل به مصرف‌کنندگان بیرونی (مانند پل رادیو در مرحلهٔ ۵).
 * هیچ وابستگی معکوسی به ماژول‌های رادیو ایجاد نمی‌کند.
 */
export function lookupLexiconBridgeEntry(
  engine: IsolatedLexiconEngine,
  slug: string,
  origin: string,
  previewSamples: boolean
) {
  const safeOrigin = sanitizeOrigin(origin);
  const entry = engine.getEntryBySlug(slug);
  if (!entry) return null;
  if (entry.dataTier === 'sample_fixture' && !previewSamples) return null;
  if (entry.dataTier === 'verified_canonical' && !canExposeLexiconEntryInPublicApi(entry).allowed) {
    return null;
  }

  const variants = engine.listVariantsForEntry(entry.id).filter(
    (v) => previewSamples || v.verificationLabel === 'تأییدشده'
  );
  const attribution = buildNavaAttributionEnvelope(entry, safeOrigin);
  return {
    slug: entry.slug,
    headword: entry.headword,
    diacriticizedHeadword: entry.diacriticizedHeadword,
    definitions: entry.definitions,
    etymology: entry.etymology,
    meaningComparisonNote: entry.meaningComparisonNote,
    dataTier: entry.dataTier,
    verificationLabel: entry.verificationLabel,
    discrepancies: entry.discrepancies.map((d) => ({
      field: d.field,
      summary: d.summary,
      status: d.status,
    })),
    sourceCitations: entry.sourceCitations.map((c) => ({
      sourceTitle: c.sourceTitle,
      editionOrVersion: c.editionOrVersion,
      verifiedDate: c.verifiedDate,
    })),
    pronunciations: variants.map((v) => {
      const assets = engine.listAudioAssets({
        variantId: v.id,
        dataTier: entry.dataTier === 'sample_fixture' ? 'sample_fixture' : 'verified_canonical',
      });
      const preferred = selectPreferredPronunciationAudio(assets);
      const rawUrl = preferred?.publicAudioUrl || null;
      const audioUrl =
        rawUrl && isSafePronunciationAudioUrl(rawUrl)
          ? `${rawUrl}${entry.dataTier === 'sample_fixture' && rawUrl.startsWith('/api/v1/lexicon/audio/') ? '?preview_samples=1' : ''}`
          : null;
      return {
        headword: v.headword,
        style: v.style,
        dialectCode: v.dialectCode,
        diacriticizedForm: v.diacriticizedForm,
        ipa: v.ipa,
        formattedSyllables: formatSyllablesWithStress(
          v.syllables,
          v.primaryStressIndex,
          v.secondaryStressIndex
        ),
        ttsRespellingHint: v.ttsRespellingHint,
        homographGroupId: v.homographGroupId,
        disambiguationCue: v.disambiguationCue,
        verified: v.verified,
        verificationLabel: v.verificationLabel,
        originType: v.originType,
        preferredAudioUrl: audioUrl,
      };
    }),
    permalink: buildLexiconEntryPermalink(entry.slug, safeOrigin),
    attributionText: attribution.attributionText,
  };
}


