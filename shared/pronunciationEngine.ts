// ============================================================================
// NAVA PRONUNCIATION & AUDIO BANK CORE — Independent Domain Module (Stage 1)
// Zero dependency on Radio. Consumes only pure read-only types/helpers from
// ./persianLexicon.ts so ANY product (Radio, /pronunciation, Voice Coach,
// public API v1, AI agents) can use verified Persian pronunciations.
// ============================================================================

import {
  LexiconSourceCitation,
  LexiconSourceDiscrepancy,
  normalizePersianLexiconKey,
  PersianDialectCode,
  validateLexiconSourceCitation,
} from './persianLexicon.ts';

export type PronunciationStyle =
  | 'standard'
  | 'colloquial'
  | 'literary'
  | 'technical'
  | 'dialect';

/**
 * منشأ تولید دادهٔ تلفظ:
 * تلفظ‌های تولیدشده با هوش مصنوعی تا زمان تأیید متخصص حتماً با برچسب «تأییدنشده» علامت می‌خورند.
 */
export type PronunciationOriginType =
  | 'authoritative_source'
  | 'linguist_verified'
  | 'human_speaker_verified'
  | 'ai_suggested';

export type PronunciationVerificationLabel = 'تأییدشده' | 'تأییدنشده';

export type PronunciationAudioSourceType = 'human_recording' | 'ai_tts';

export type PronunciationAudioApprovalStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface PronunciationVariant {
  id: string;
  lexiconEntryId: string;
  headword: string;
  style: PronunciationStyle;
  dialectCode: PersianDialectCode;
  diacriticizedForm: string; // صورت اعراب‌گذاری‌شدهٔ دقیق برای خوانش
  ipa: string; // آوانگاری بین‌المللی (مانند /mɔːsiːˈɢiː/)
  syllables: string[]; // هجابندی (مانند ['مو', 'سی', 'قی'])
  primaryStressIndex: number; // اندیس هجای دارای تکیه اصلی (از صفر)
  secondaryStressIndex: number | null;
  ttsRespellingHint: string; // راهنمای تلفظ فارسی برای موتور تبدیل متن به گفتار
  homographGroupId: string | null; // شناسهٔ گروه هم‌نویسه‌ها (مثل مِهر / مُهر)
  disambiguationCue: string; // نشانهٔ معنایی برای تشخیص تلفظ درست هم‌نویسه
  originType: PronunciationOriginType; // منبع علمی، تأیید متخصص، گویشور یا پیشنهاد هوش مصنوعی
  sourceCitations: LexiconSourceCitation[]; // ارجاع‌های مستند (آواشناسی، دهخدا، معین، گویش‌شناسی و...)
  discrepancies: LexiconSourceDiscrepancy[]; // ثبت شفاف اختلاف نظر منابع دربارهٔ تلفظ
  note: string;
  verified: boolean;
  verifiedBy: string | null;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PronunciationAudioAsset {
  id: string;
  variantId: string;
  lexiconEntryId: string;
  sourceType: PronunciationAudioSourceType;
  speakerName: string;
  speakerId: string | null;
  isFictionalAiVoice: boolean;
  dialectCode: PersianDialectCode;
  storageKey: string; // الگوی مسیر ابری مثل lexicon-audio/human/... یا lexicon-audio/ai/...
  publicAudioUrl: string | null;
  mimeType: string;
  byteSize: number;
  durationSeconds: number;
  sampleRate: number;
  sourceAttribution: string;
  licenseLabel: string;
  consentDocumented: boolean;
  qualityStatus: 'unchecked' | 'passed' | 'failed';
  approvalStatus: PronunciationAudioApprovalStatus;
  rejectionReason: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

/**
 * قرارداد سبک پل ارتباطی تلفظ برای هر مصرف‌کنندهٔ بیرونی (رادیو، مربی آواز، و غیره)
 */
export interface PronunciationGlossaryTerm {
  headword: string;
  normalizedKey: string;
  diacriticizedForm: string;
  ipa: string;
  ttsRespellingHint: string;
  preferredAudioUrl: string | null;
  homographGroupId: string | null;
  disambiguationCue: string;
  verified: boolean;
  originType?: PronunciationOriginType;
  style?: PronunciationStyle;
  dialectCode?: PersianDialectCode;
}

export interface PronunciationAppliedMatch {
  headword: string;
  appliedForm: string;
  ipa: string;
  preferredAudioUrl: string | null;
  requiresHumanReview: boolean;
  reviewReason: string;
  verificationLabel: PronunciationVerificationLabel;
  originType: PronunciationOriginType;
}

export interface PronunciationBridgeResult {
  originalText: string;
  preparedTextForTts: string;
  matchedTerms: PronunciationAppliedMatch[];
  homographWarnings: string[];
  unverifiedCount: number;
}

export const PRONUNCIATION_STYLE_LABELS: Record<PronunciationStyle, string> = {
  standard: 'تلفظ معیار',
  colloquial: 'تلفظ محاوره‌ای',
  literary: 'تلفظ ادبی',
  technical: 'تلفظ تخصصی',
  dialect: 'تلفظ گویشی',
};

export const PRONUNCIATION_REGISTER_DISTINCTION_NOTES: Record<'standard' | 'colloquial' | 'dialect', string> = {
  standard: 'تلفظ رسمی و آموزشی فارسی معیار بر پایهٔ منابع معتبر آواشناسی و فرهنگ‌های مرجع.',
  colloquial: 'تلفظ رایج گفتار روزمره (مانند کاهش یا تغییر برخی مصوت‌ها)؛ متمایز از صورت معیار و کتابی.',
  dialect: 'تلفظ ثبت‌شده در گویش منطقه‌ای مشخص؛ همواره همراه با شناسهٔ گویش و منبع گویش‌شناسی.',
};

export const PRONUNCIATION_ORIGIN_LABELS: Record<PronunciationOriginType, string> = {
  authoritative_source: 'مستند به منبع معتبر زبان فارسی',
  linguist_verified: 'تأییدشده توسط متخصص زبان‌شناسی/آواشناسی',
  human_speaker_verified: 'تأییدشده با گویشور انسانی دارای رضایت‌نامه',
  ai_suggested: 'پیشنهاد هوش مصنوعی — نیازمند تأیید متخصص',
};

export const PRONUNCIATION_AUDIO_SOURCE_LABELS: Record<PronunciationAudioSourceType, string> = {
  human_recording: 'ضبط صدای انسان',
  ai_tts: 'تولید هوش مصنوعی',
};

/**
 * تعیین برچسب صریح تأیید برای هر تلفظ:
 * هر تلفظ پیشنهادی هوش مصنوعی تا پیش از تأیید انسانی متخصص حتماً «تأییدنشده» است.
 */
export function getPronunciationVerificationLabel(input: {
  verified: boolean;
  verifiedBy?: string | null;
  originType?: PronunciationOriginType;
}): PronunciationVerificationLabel {
  if (!input.verified) return 'تأییدنشده';
  if (input.originType === 'ai_suggested' && !input.verifiedBy?.trim()) {
    return 'تأییدنشده';
  }
  return 'تأییدشده';
}

/**
 * ساخت کلید استاندارد ذخیره‌سازی ابری برای فایل‌های صوتی بانک تلفظ
 */
export function buildPronunciationAudioStorageKey(params: {
  sourceType: PronunciationAudioSourceType;
  dialectCode: PersianDialectCode;
  entryId: string;
  version: number;
  ext: 'wav' | 'mp3' | 'ogg' | 'm4a';
}): string {
  const folder = params.sourceType === 'human_recording' ? 'human' : 'ai';
  const safeId = params.entryId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48) || 'item';
  const safeDialect = params.dialectCode.replace(/[^a-zA-Z0-9-]/g, '');
  const ver = Math.max(1, Math.floor(params.version));
  return `lexicon-audio/${folder}/${safeDialect}/${safeId}-v${ver}.${params.ext}`;
}

export function validatePronunciationVariant(input: Partial<PronunciationVariant>): {
  valid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!input.headword?.trim()) errors.push('عنوان واژه برای ثبت تلفظ الزامی است.');
  if (!input.ipa?.trim()) errors.push('آوانگاری بین‌المللی الزامی است.');
  const syllables = (input.syllables || []).map((s) => s.trim()).filter(Boolean);
  if (syllables.length === 0) {
    errors.push('حداقل یک هجا باید مشخص شود.');
  } else {
    const idx = typeof input.primaryStressIndex === 'number' ? input.primaryStressIndex : -1;
    if (idx < 0 || idx >= syllables.length) {
      errors.push('جایگاه تکیه اصلی باید درون محدودهٔ هجاها باشد.');
    }
  }
  if (!input.diacriticizedForm?.trim()) {
    warnings.push('صورت اعراب‌گذاری‌شده برای کمک به دقت خوانش ثبت نشده است.');
  }
  if (input.homographGroupId && !input.disambiguationCue?.trim()) {
    warnings.push('برای واژه‌های هم‌نویسه بهتر است نشانهٔ تشخیص معنایی ثبت شود.');
  }
  if (input.style === 'dialect' && (!input.dialectCode || input.dialectCode === 'fa-IR-standard' || input.dialectCode === 'fa-IR-tehran-colloquial')) {
    errors.push('برای تلفظ گویشی باید شناسهٔ دقیق گویش منطقه‌ای (متمایز از معیار و محاوره‌ای تهران) انتخاب شود.');
  }
  if (input.style === 'colloquial' && input.dialectCode === 'fa-IR-standard') {
    warnings.push('تلفظ محاوره‌ای نباید با گونهٔ فارسی معیار یکسان برچسب‌گذاری شود.');
  }

  const originType: PronunciationOriginType = input.originType || 'ai_suggested';
  if (originType === 'ai_suggested') {
    warnings.push('این تلفظ توسط هوش مصنوعی پیشنهاد شده و تا زمان تأیید متخصص دارای برچسب «تأییدنشده» است.');
    if (input.verified && !input.verifiedBy?.trim()) {
      errors.push('تلفظ پیشنهادی هوش مصنوعی بدون ثبت نام متخصص تأییدکننده مجاز به علامت «تأییدشده» نیست.');
    }
  } else if ((input.sourceCitations || []).length === 0) {
    warnings.push('برای تلفظ‌های مستند باید ارجاع علمی (نام منبع، مؤلف/مؤسسه، نسخه و تاریخ بررسی) ثبت شود.');
  }

  (input.sourceCitations || []).forEach((cit, idx) => {
    const res = validateLexiconSourceCitation(cit);
    res.errors.forEach((e) => errors.push(`ارجاع تلفظ ${idx + 1}: ${e}`));
    res.warnings.forEach((w) => warnings.push(`ارجاع تلفظ ${idx + 1}: ${w}`));
  });

  return { valid: errors.length === 0, errors, warnings };
}

/**
 * گیت تأیید نهایی تلفظ: هیچ تلفظ حدسی هوش مصنوعی بدون تأیید متخصص مجاز به علامت «تأییدشده» نیست.
 */
export function canMarkPronunciationVerified(variant: PronunciationVariant): {
  allowed: boolean;
  blockers: string[];
} {
  const blockers: string[] = [];
  if (!variant.verifiedBy?.trim()) {
    blockers.push('نام متخصص تأییدکننده ثبت نشده است.');
  }
  const hasValidCitation = (variant.sourceCitations || []).some((c) => validateLexiconSourceCitation(c).valid);
  if (variant.originType === 'ai_suggested' && !hasValidCitation) {
    blockers.push('برای تأیید پیشنهاد هوش مصنوعی، ثبت حداقل یک ارجاع علمی معتبر و کامل الزامی است.');
  }
  if (variant.originType === 'authoritative_source' && !hasValidCitation) {
    blockers.push('ارجاع علمی معتبر و کامل برای این تلفظ ثبت نشده است.');
  }
  const baseValidation = validatePronunciationVariant({ ...variant, verified: true });
  if (!baseValidation.valid) {
    blockers.push(...baseValidation.errors);
  }
  return { allowed: blockers.length === 0, blockers };
}

export const ALLOWED_PRONUNCIATION_AUDIO_MIME_TYPES: ReadonlyArray<string> = [
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/ogg',
  'audio/mp4',
  'audio/aac',
  'audio/webm',
];

export const MAX_PRONUNCIATION_AUDIO_BYTES = 2 * 1024 * 1024; // 2 MB cap per word/phrase pronunciation clip
export const MAX_PRONUNCIATION_AUDIO_DURATION_SECONDS = 30;
export const MIN_PRONUNCIATION_AUDIO_SAMPLE_RATE = 8000;
export const MAX_PRONUNCIATION_AUDIO_SAMPLE_RATE = 96000;

export const PRONUNCIATION_AUDIO_BANK_POLICIES = {
  humanRecordingPriorityOverAi: true,
  consentRequiredForHumanRecordings: true,
  qcRequiredBeforeApproval: true,
  paidExternalTtsEnabledByDefault: false,
  maxBytesPerClip: MAX_PRONUNCIATION_AUDIO_BYTES,
  maxDurationSeconds: MAX_PRONUNCIATION_AUDIO_DURATION_SECONDS,
  allowedMimeTypes: ALLOWED_PRONUNCIATION_AUDIO_MIME_TYPES,
  storageLayoutPrefix: 'lexicon-audio/',
  r2BindingTargetName: 'LEXICON_AUDIO_BUCKET',
} as const;

export interface PronunciationAudioQcReport {
  checkedAt: string;
  passed: boolean;
  checks: Array<{
    name: string;
    passed: boolean;
    detail: string;
  }>;
  detectedFormat: string | null;
  peakAmplitudeRatio: number | null;
  silenceRatio: number | null;
}

export interface AudioStorageObject {
  key: string;
  bytes: Uint8Array;
  mimeType: string;
  byteSize: number;
  updatedAt: string;
}

/**
 * قرارداد استاندارد ذخیره‌سازی صوتی بانک تلفظ — قابل اتصال مستقیم به Cloudflare R2
 * در مراحل تأییدشدهٔ آینده بدون تغییر منطق دامنه.
 */
export interface PronunciationAudioStorageAdapter {
  put: (key: string, bytes: Uint8Array, mimeType: string) => { ok: boolean; error?: string };
  get: (key: string) => AudioStorageObject | null;
  getRange: (key: string, start: number, endInclusive: number) => {
    object: AudioStorageObject;
    slice: Uint8Array;
    start: number;
    endInclusive: number;
  } | null;
  exists: (key: string) => boolean;
  delete: (key: string) => boolean;
  listKeys: (prefix?: string) => string[];
}

export function validatePronunciationAudioStorageKey(storageKey: string): {
  valid: boolean;
  error: string | null;
} {
  const key = (storageKey || '').trim();
  if (!key) return { valid: false, error: 'کلید ذخیره‌سازی صوتی خالی است.' };
  if (key.includes('..') || key.includes('\\') || key.includes('\0') || key.startsWith('/')) {
    return { valid: false, error: 'کلید ذخیره‌سازی صوتی دارای نویسه یا مسیر غیرمجاز است.' };
  }
  if (!key.startsWith('lexicon-audio/human/') && !key.startsWith('lexicon-audio/ai/')) {
    return {
      valid: false,
      error: 'کلید ذخیره‌سازی باید درون مسیر lexicon-audio/human/ یا lexicon-audio/ai/ قرار گیرد.',
    };
  }
  if (!/^lexicon-audio\/(human|ai)\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9._-]+\.(wav|mp3|ogg|m4a|aac|webm)$/.test(key)) {
    return { valid: false, error: 'قالب کلید ذخیره‌سازی صوتی استاندارد نیست.' };
  }
  return { valid: true, error: null };
}

export function isSafePronunciationAudioUrl(raw: string | null | undefined): boolean {
  if (!raw || !raw.trim()) return false;
  const trimmed = raw.trim();
  if (trimmed.startsWith('/api/v1/lexicon/audio/') && !trimmed.includes('..') && !trimmed.includes('\\')) {
    return true;
  }
  try {
    const u = new URL(trimmed);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export function detectAudioMagicFormat(bytes: Uint8Array): 'wav' | 'mp3' | 'ogg' | 'm4a' | 'webm' | null {
  if (!bytes || bytes.length < 12) return null;
  // RIFF....WAVE
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x41 && bytes[10] === 0x56 && bytes[11] === 0x45
  ) {
    return 'wav';
  }
  // ID3 or MPEG ADTS sync
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) return 'mp3';
  if (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) return 'mp3';
  // OggS
  if (bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53) return 'ogg';
  // MP4/M4A ftyp
  if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) return 'm4a';
  // WebM EBML header
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return 'webm';
  return null;
}

export function createMemoryAudioStorageAdapter(): PronunciationAudioStorageAdapter {
  const store = new Map<string, AudioStorageObject>();
  return {
    put(key, bytes, mimeType) {
      const keyCheck = validatePronunciationAudioStorageKey(key);
      if (!keyCheck.valid) return { ok: false, error: keyCheck.error || 'کلید ذخیره‌سازی نامعتبر است.' };
      if (!ALLOWED_PRONUNCIATION_AUDIO_MIME_TYPES.includes(mimeType)) {
        return { ok: false, error: 'نوع فایل صوتی پشتیبانی نمی‌شود.' };
      }
      if (bytes.byteLength <= 0 || bytes.byteLength > MAX_PRONUNCIATION_AUDIO_BYTES) {
        return { ok: false, error: 'حجم فایل صوتی خارج از محدودهٔ مجاز است.' };
      }
      const copy = new Uint8Array(bytes.byteLength);
      copy.set(bytes);
      store.set(key, {
        key,
        bytes: copy,
        mimeType,
        byteSize: copy.byteLength,
        updatedAt: new Date().toISOString(),
      });
      return { ok: true };
    },
    get(key) {
      const found = store.get(key);
      if (!found) return null;
      return found;
    },
    getRange(key, start, endInclusive) {
      const found = store.get(key);
      if (!found) return null;
      const safeStart = Math.max(0, Math.floor(start));
      const safeEnd = Math.min(found.byteSize - 1, Math.floor(endInclusive));
      if (safeStart > safeEnd || safeStart >= found.byteSize) return null;
      return {
        object: found,
        slice: found.bytes.subarray(safeStart, safeEnd + 1),
        start: safeStart,
        endInclusive: safeEnd,
      };
    },
    exists(key) {
      return store.has(key);
    },
    delete(key) {
      return store.delete(key);
    },
    listKeys(prefix = '') {
      return Array.from(store.keys()).filter((k) => k.startsWith(prefix));
    },
  };
}

export function validatePronunciationAudioAssetInput(input: {
  sourceType: PronunciationAudioSourceType;
  speakerName: string;
  dialectCode: PersianDialectCode;
  storageKey: string;
  publicAudioUrl: string | null;
  mimeType: string;
  byteSize: number;
  durationSeconds: number;
  sampleRate: number;
  sourceAttribution: string;
  licenseLabel: string;
  consentDocumented: boolean;
  isFictionalAiVoice: boolean;
}): { valid: boolean; errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!input.speakerName?.trim()) errors.push('نام گوینده یا عنوان صدای هوش مصنوعی الزامی است.');
  if (!input.sourceAttribution?.trim()) errors.push('اطلاعات انتساب منبع صوتی الزامی است.');
  if (!input.licenseLabel?.trim()) errors.push('برچسب مجوز فایل صوتی الزامی است.');
  if (!ALLOWED_PRONUNCIATION_AUDIO_MIME_TYPES.includes(input.mimeType)) {
    errors.push('فرمت صوتی در فهرست فرمت‌های مجاز نیست.');
  }
  const keyCheck = validatePronunciationAudioStorageKey(input.storageKey);
  if (!keyCheck.valid && keyCheck.error) {
    errors.push(keyCheck.error);
  }
  if (input.sourceType === 'human_recording' && !input.storageKey.startsWith('lexicon-audio/human/')) {
    errors.push('مسیر ذخیره‌سازی ضبط انسانی باید با lexicon-audio/human/ آغاز شود.');
  }
  if (input.sourceType === 'ai_tts' && !input.storageKey.startsWith('lexicon-audio/ai/')) {
    errors.push('مسیر ذخیره‌سازی صدای هوش مصنوعی باید با lexicon-audio/ai/ آغاز شود.');
  }
  if (input.publicAudioUrl && !isSafePronunciationAudioUrl(input.publicAudioUrl)) {
    errors.push('نشانی فایل صوتی نامعتبر یا غیرایمن است.');
  }
  if (!Number.isFinite(input.byteSize) || input.byteSize <= 0 || input.byteSize > MAX_PRONUNCIATION_AUDIO_BYTES) {
    errors.push(`حجم فایل صوتی باید بین ۱ بایت تا ${MAX_PRONUNCIATION_AUDIO_BYTES} بایت باشد.`);
  }
  if (
    !Number.isFinite(input.durationSeconds) ||
    input.durationSeconds <= 0 ||
    input.durationSeconds > MAX_PRONUNCIATION_AUDIO_DURATION_SECONDS
  ) {
    errors.push(`مدت فایل صوتی باید بین ۰ تا ${MAX_PRONUNCIATION_AUDIO_DURATION_SECONDS} ثانیه باشد.`);
  }
  if (
    !Number.isFinite(input.sampleRate) ||
    input.sampleRate < MIN_PRONUNCIATION_AUDIO_SAMPLE_RATE ||
    input.sampleRate > MAX_PRONUNCIATION_AUDIO_SAMPLE_RATE
  ) {
    errors.push('نرخ نمونه‌برداری صوتی خارج از محدودهٔ استاندارد است.');
  }
  if (input.sourceType === 'human_recording' && !input.consentDocumented) {
    errors.push('برای ضبط صدای انسان، ثبت رضایت‌نامهٔ صریح گوینده الزامی است.');
  }
  if (input.sourceType === 'ai_tts' && !input.isFictionalAiVoice) {
    warnings.push('برای شفافیت شنوندگان، بهتر است صدای تولیدی هوش مصنوعی به‌صورت صریح به‌عنوان صدای مصنوعی نشانه‌گذاری شود.');
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function evaluatePronunciationAudioQc(params: {
  asset: Pick<PronunciationAudioAsset, 'mimeType' | 'byteSize' | 'durationSeconds' | 'sampleRate' | 'sourceType' | 'consentDocumented' | 'licenseLabel' | 'sourceAttribution' | 'speakerName' | 'storageKey'>;
  bytes?: Uint8Array | null;
  peakAmplitudeRatio?: number | null;
  silenceRatio?: number | null;
}): PronunciationAudioQcReport {
  const { asset, bytes } = params;
  const checks: PronunciationAudioQcReport['checks'] = [];

  const mimeOk = ALLOWED_PRONUNCIATION_AUDIO_MIME_TYPES.includes(asset.mimeType);
  checks.push({ name: 'mime_type', passed: mimeOk, detail: mimeOk ? asset.mimeType : `فرمت غیرمجاز: ${asset.mimeType}` });

  const sizeOk = Number.isFinite(asset.byteSize) && asset.byteSize > 0 && asset.byteSize <= MAX_PRONUNCIATION_AUDIO_BYTES;
  checks.push({ name: 'byte_size', passed: sizeOk, detail: `${asset.byteSize} بایت` });

  const durationOk =
    Number.isFinite(asset.durationSeconds) &&
    asset.durationSeconds >= 0.15 &&
    asset.durationSeconds <= MAX_PRONUNCIATION_AUDIO_DURATION_SECONDS;
  checks.push({ name: 'duration', passed: durationOk, detail: `${asset.durationSeconds.toFixed(2)} ثانیه` });

  const sampleRateOk =
    Number.isFinite(asset.sampleRate) &&
    asset.sampleRate >= MIN_PRONUNCIATION_AUDIO_SAMPLE_RATE &&
    asset.sampleRate <= MAX_PRONUNCIATION_AUDIO_SAMPLE_RATE;
  checks.push({ name: 'sample_rate', passed: sampleRateOk, detail: `${asset.sampleRate} هرتز` });

  const keyRes = validatePronunciationAudioStorageKey(asset.storageKey);
  checks.push({ name: 'storage_key', passed: keyRes.valid, detail: keyRes.valid ? 'مسیر استاندارد' : (keyRes.error || 'نامعتبر') });

  const rightsOk =
    Boolean(asset.licenseLabel.trim()) &&
    Boolean(asset.sourceAttribution.trim()) &&
    (asset.sourceType === 'ai_tts' || asset.consentDocumented);
  checks.push({
    name: 'rights_and_consent',
    passed: rightsOk,
    detail: rightsOk ? 'مجوز و رضایت ثبت‌شده' : 'مجوز، انتساب یا رضایت گوینده ناقص است',
  });

  let detectedFormat: string | null = null;
  if (bytes && bytes.byteLength > 0) {
    detectedFormat = detectAudioMagicFormat(bytes);
    const mimeMatchesFormat =
      (detectedFormat === 'wav' && (asset.mimeType === 'audio/wav' || asset.mimeType === 'audio/x-wav')) ||
      (detectedFormat === 'mp3' && asset.mimeType === 'audio/mpeg') ||
      (detectedFormat === 'ogg' && asset.mimeType === 'audio/ogg') ||
      (detectedFormat === 'm4a' && (asset.mimeType === 'audio/mp4' || asset.mimeType === 'audio/aac')) ||
      (detectedFormat === 'webm' && asset.mimeType === 'audio/webm');
    checks.push({
      name: 'magic_bytes',
      passed: Boolean(detectedFormat && mimeMatchesFormat),
      detail: detectedFormat ? `سرآیند واقعی فایل: ${detectedFormat}` : 'سرآیند فایل صوتی شناسایی نشد',
    });
  }

  const peak = typeof params.peakAmplitudeRatio === 'number' ? params.peakAmplitudeRatio : null;
  if (peak !== null) {
    const noClipping = peak > 0.01 && peak <= 0.99;
    checks.push({
      name: 'peak_level',
      passed: noClipping,
      detail: noClipping ? `سطح دامنه سالم (${peak.toFixed(2)})` : `سطح دامنه نامناسب یا بریدگی (${peak.toFixed(2)})`,
    });
  }

  const silence = typeof params.silenceRatio === 'number' ? params.silenceRatio : null;
  if (silence !== null) {
    const silenceOk = silence >= 0 && silence <= 0.65;
    checks.push({
      name: 'silence_ratio',
      passed: silenceOk,
      detail: silenceOk ? `نسبت سکوت قابل قبول (${(silence * 100).toFixed(0)}%)` : `سکوت بیش از حد مجاز (${(silence * 100).toFixed(0)}%)`,
    });
  }

  return {
    checkedAt: new Date().toISOString(),
    passed: checks.every((c) => c.passed),
    checks,
    detectedFormat,
    peakAmplitudeRatio: peak,
    silenceRatio: silence,
  };
}

export interface PronunciationTtsBatchItem {
  variantId: string;
  lexiconEntryId: string;
  headword: string;
  diacriticizedForm: string;
  ttsInputText: string;
  dialectCode: PersianDialectCode;
  style: PronunciationStyle;
  characterCount: number;
  status: 'planned_dry_run' | 'skipped_existing_audio' | 'blocked_unverified';
  reason: string;
}

export interface PronunciationTtsBatchJob {
  id: string;
  voiceProfile: 'ostad_nava_charon' | 'navachi_zephyr' | 'neutral_lexicon_voice';
  dialectCode: PersianDialectCode | 'all';
  dryRun: true;
  externalCallsEnabled: false;
  items: PronunciationTtsBatchItem[];
  totalPlannedItems: number;
  totalSkippedItems: number;
  totalBlockedUnverifiedItems: number;
  totalCharacters: number;
  estimatedDurationSeconds: number;
  estimatedCostUsd: number;
  status: 'planned' | 'dry_run_completed';
  costNote: string;
  createdAt: string;
  completedAt: string | null;
}

/**
 * برآورد صرفاً خشک (بدون هیچ تماس شبکه یا هزینهٔ واقعی) برای تولید دسته‌ای صدای تلفظ
 */
export function estimateTtsBatchCost(items: PronunciationTtsBatchItem[]): {
  totalCharacters: number;
  estimatedDurationSeconds: number;
  estimatedCostUsd: number;
} {
  const planned = items.filter((i) => i.status === 'planned_dry_run');
  const totalCharacters = planned.reduce((sum, i) => sum + i.characterCount, 0);
  // متوسط تقریبی ۱۲ کاراکتر در ثانیه برای واژگان کوتاه فارسی با مکث ابتدا/انتها
  const estimatedDurationSeconds = Math.round(planned.reduce((sum, i) => sum + Math.max(0.8, i.characterCount / 12 + 0.4), 0) * 10) / 10;
  // نرخ برآوردی محافظه‌کارانه برای برنامه‌ریزی بودجه (هیچ تماس واقعی انجام نمی‌شود)
  const estimatedCostUsd = Math.round((totalCharacters / 1000) * 0.015 * 10000) / 10000;
  return { totalCharacters, estimatedDurationSeconds, estimatedCostUsd };
}

export function canApprovePronunciationAudio(asset: PronunciationAudioAsset): {
  allowed: boolean;
  blockers: string[];
} {
  const blockers: string[] = [];
  if (asset.qualityStatus !== 'passed') {
    blockers.push('فایل صوتی هنوز آزمون کنترل کیفیت را با موفقیت پشت سر نگذاشته است.');
  }
  const inputCheck = validatePronunciationAudioAssetInput({
    sourceType: asset.sourceType,
    speakerName: asset.speakerName,
    dialectCode: asset.dialectCode,
    storageKey: asset.storageKey,
    publicAudioUrl: asset.publicAudioUrl,
    mimeType: asset.mimeType,
    byteSize: asset.byteSize,
    durationSeconds: asset.durationSeconds,
    sampleRate: asset.sampleRate,
    sourceAttribution: asset.sourceAttribution,
    licenseLabel: asset.licenseLabel,
    consentDocumented: asset.consentDocumented,
    isFictionalAiVoice: asset.isFictionalAiVoice,
  });
  if (!inputCheck.valid) {
    blockers.push(...inputCheck.errors);
  }
  return { allowed: blockers.length === 0, blockers };
}

/**
 * انتخاب بهترین فایل صوتی تأییدشده برای هر تلفظ:
 * اولویت همواره با ضبط انسانی تأییدشده است، سپس صوت هوش مصنوعی تأییدشده.
 * هیچ فایل ردشده، معلق، در انتظار یا فاقد رضایت هرگز برگردانده نمی‌شود.
 */
export function selectPreferredPronunciationAudio(
  assets: PronunciationAudioAsset[]
): PronunciationAudioAsset | null {
  const eligible = assets.filter(
    (a) =>
      a.approvalStatus === 'approved' &&
      a.qualityStatus === 'passed' &&
      Boolean(a.publicAudioUrl) &&
      isSafePronunciationAudioUrl(a.publicAudioUrl) &&
      (a.sourceType === 'ai_tts' || a.consentDocumented)
  );
  if (eligible.length === 0) return null;

  eligible.sort((a, b) => {
    const rankA = a.sourceType === 'human_recording' ? 2 : 1;
    const rankB = b.sourceType === 'human_recording' ? 2 : 1;
    if (rankA !== rankB) return rankB - rankA;
    return b.version - a.version;
  });
  return eligible[0];
}

/**
 * پل پیش‌پردازش تلفظ قبل از تبدیل متن به گفتار:
 * واژه‌های دارای تلفظ تأییدشده را شناسایی می‌کند، اعراب‌گذاری یا راهنمای خوانش را
 * اعمال می‌کند و برای هم‌نویسه‌ها (حتی در متن‌های بدون اعراب) و مدخل‌های تأییدنشده هشدار بازبینی می‌سازد.
 */
export function applyPronunciationGlossary(
  rawText: string,
  glossary: PronunciationGlossaryTerm[]
): PronunciationBridgeResult {
  const originalText = rawText || '';
  if (!originalText.trim() || glossary.length === 0) {
    return {
      originalText,
      preparedTextForTts: originalText,
      matchedTerms: [],
      homographWarnings: [],
      unverifiedCount: 0,
    };
  }

  // مرتب‌سازی از بلندترین عبارت به کوتاه‌ترین تا ترکیب‌های چندواژه‌ای اولویت بگیرند
  const sorted = [...glossary].sort((a, b) => b.headword.length - a.headword.length);
  const byKey = new Map<string, PronunciationGlossaryTerm[]>();
  for (const term of sorted) {
    const k = term.normalizedKey || normalizePersianLexiconKey(term.headword);
    const list = byKey.get(k) || [];
    list.push(term);
    byKey.set(k, list);
  }

  let prepared = originalText;
  const matchedTerms: PronunciationAppliedMatch[] = [];
  const homographWarnings: string[] = [];
  const seenKeys = new Set<string>();
  let unverifiedCount = 0;

  for (const [normKey, variants] of byKey.entries()) {
    if (!normKey || seenKeys.has(normKey)) continue;
    const sample = variants[0];
    const surfaceForms = Array.from(
      new Set([...variants.map((v) => v.headword.trim()), normKey].filter(Boolean))
    );
    let matchedSurface: string | null = null;
    for (const surface of surfaceForms) {
      const escaped = surface.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const wordRe = new RegExp(`(^|[\\s،؛.:!?«»()\\-])${escaped}(?=$|[\\s،؛.:!?«»()\\-])`, 'g');
      if (wordRe.test(prepared)) {
        matchedSurface = surface;
        break;
      }
    }
    if (!matchedSurface) continue;

    seenKeys.add(normKey);

    const originType: PronunciationOriginType = sample.originType || 'authoritative_source';
    const verificationLabel = getPronunciationVerificationLabel({
      verified: sample.verified,
      verifiedBy: sample.verified ? 'specialist' : null,
      originType,
    });
    const isVerified = verificationLabel === 'تأییدشده';

    if (variants.length > 1 || sample.homographGroupId) {
      const cues = variants
        .map((v) => `${v.diacriticizedForm || v.headword}${v.disambiguationCue ? ` (${v.disambiguationCue})` : ''}`)
        .join(' / ');
      homographWarnings.push(
        `واژهٔ هم‌نویسه «${matchedSurface}» نیاز به انتخاب معنایی دقیق پیش از تولید صدا دارد${cues ? `: ${cues}` : '.'}`
      );
      matchedTerms.push({
        headword: matchedSurface,
        appliedForm: matchedSurface,
        ipa: sample.ipa,
        preferredAudioUrl: sample.preferredAudioUrl,
        requiresHumanReview: true,
        reviewReason: cues ? `دارای چند تلفظ احتمالی (هم‌نویسه): ${cues}` : 'دارای چند تلفظ احتمالی (هم‌نویسه)',
        verificationLabel,
        originType,
      });
      continue;
    }

    const appliedForm = sample.ttsRespellingHint.trim() || sample.diacriticizedForm.trim() || sample.headword;
    if (isVerified && appliedForm !== matchedSurface) {
      const escaped = matchedSurface.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const replaceRe = new RegExp(`(^|[\\s،؛.:!?«»()\\-])${escaped}(?=$|[\\s،؛.:!?«»()\\-])`, 'g');
      prepared = prepared.replace(replaceRe, `$1${appliedForm}`);
    } else if (!isVerified) {
      unverifiedCount += 1;
    }

    matchedTerms.push({
      headword: matchedSurface,
      appliedForm: isVerified ? appliedForm : matchedSurface,
      ipa: sample.ipa,
      preferredAudioUrl: sample.preferredAudioUrl,
      requiresHumanReview: !isVerified,
      reviewReason: isVerified
        ? ''
        : originType === 'ai_suggested'
        ? 'پیشنهاد هوش مصنوعی — دارای برچسب «تأییدنشده» تا تأیید متخصص'
        : 'تلفظ این مدخل هنوز به تأیید انسانی نرسیده است',
      verificationLabel,
      originType,
    });
  }

  return {
    originalText,
    preparedTextForTts: prepared,
    matchedTerms,
    homographWarnings,
    unverifiedCount,
  };
}
