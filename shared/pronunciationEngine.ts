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

export function canApprovePronunciationAudio(asset: PronunciationAudioAsset): {
  allowed: boolean;
  blockers: string[];
} {
  const blockers: string[] = [];
  if (asset.qualityStatus !== 'passed') {
    blockers.push('فایل صوتی هنوز آزمون کنترل کیفیت را با موفقیت پشت سر نگذاشته است.');
  }
  if (asset.sourceType === 'human_recording' && !asset.consentDocumented) {
    blockers.push('برای صدای انسان، ثبت رضایت‌نامهٔ گوینده الزامی است.');
  }
  if (!asset.licenseLabel?.trim()) {
    blockers.push('مشخصات مجوز فایل صوتی ثبت نشده است.');
  }
  if (asset.durationSeconds <= 0) {
    blockers.push('مدت فایل صوتی نامعتبر است.');
  }
  return { allowed: blockers.length === 0, blockers };
}

/**
 * انتخاب بهترین فایل صوتی تأییدشده برای هر تلفظ:
 * اولویت همواره با ضبط انسانی تأییدشده است، سپس صوت هوش مصنوعی تأییدشده.
 * هیچ فایل ردشده، در انتظار یا فاقد رضایت هرگز برگردانده نمی‌شود.
 */
export function selectPreferredPronunciationAudio(
  assets: PronunciationAudioAsset[]
): PronunciationAudioAsset | null {
  const eligible = assets.filter(
    (a) =>
      a.approvalStatus === 'approved' &&
      a.qualityStatus === 'passed' &&
      Boolean(a.publicAudioUrl) &&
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
 * اعمال می‌کند و برای هم‌نویسه‌ها و مدخل‌های تأییدنشده هشدار بازبینی می‌سازد.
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
    const escaped = sample.headword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const wordRe = new RegExp(`(^|[\\s،؛.:!?«»()\\-])${escaped}(?=$|[\\s،؛.:!?«»()\\-])`, 'g');
    if (!wordRe.test(prepared)) continue;

    seenKeys.add(normKey);

    const originType: PronunciationOriginType = sample.originType || 'authoritative_source';
    const verificationLabel = getPronunciationVerificationLabel({
      verified: sample.verified,
      verifiedBy: sample.verified ? 'specialist' : null,
      originType,
    });
    const isVerified = verificationLabel === 'تأییدشده';

    if (variants.length > 1 || sample.homographGroupId) {
      homographWarnings.push(
        `واژهٔ هم‌نویسه «${sample.headword}» نیاز به انتخاب معنایی دقیق پیش از تولید صدا دارد.`
      );
      matchedTerms.push({
        headword: sample.headword,
        appliedForm: sample.headword,
        ipa: sample.ipa,
        preferredAudioUrl: sample.preferredAudioUrl,
        requiresHumanReview: true,
        reviewReason: 'دارای چند تلفظ احتمالی (هم‌نویسه)',
        verificationLabel,
        originType,
      });
      continue;
    }

    const appliedForm = sample.ttsRespellingHint.trim() || sample.diacriticizedForm.trim() || sample.headword;
    if (isVerified && appliedForm !== sample.headword) {
      const replaceRe = new RegExp(`(^|[\\s،؛.:!?«»()\\-])${escaped}(?=$|[\\s،؛.:!?«»()\\-])`, 'g');
      prepared = prepared.replace(replaceRe, `$1${appliedForm}`);
    } else if (!isVerified) {
      unverifiedCount += 1;
    }

    matchedTerms.push({
      headword: sample.headword,
      appliedForm: isVerified ? appliedForm : sample.headword,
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
