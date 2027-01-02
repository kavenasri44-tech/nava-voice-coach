// ============================================================================
// NAVA PERSIAN LEXICON CORE — Independent Domain Module (Stage 1)
// Zero dependency on Radio or UI. Designed for reuse by:
// - Standalone /pronunciation page
// - Public versioned API (/api/v1/lexicon/*)
// - Pronunciation & Audio Bank Engine
// - Any editorial, educational, or AI consumer (including Nava Radio)
// ============================================================================

export type LexiconCategory =
  | 'general'
  | 'technical'
  | 'scientific'
  | 'literary'
  | 'colloquial'
  | 'idiom'
  | 'dialect';

export type LexiconPartOfSpeech =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'pronoun'
  | 'preposition'
  | 'conjunction'
  | 'interjection'
  | 'phrase'
  | 'idiom'
  | 'music_term';

export type LexiconStatus =
  | 'draft'
  | 'pending_review'
  | 'approved'
  | 'needs_revision'
  | 'rejected'
  | 'archived';

export type LexiconLicenseKind =
  | 'public_domain'
  | 'open_license'
  | 'nava_original'
  | 'expert_consented'
  | 'user_consented'
  | 'restricted'
  | 'unknown';

export type PersianDialectCode =
  | 'fa-IR-standard'
  | 'fa-IR-tehran-colloquial'
  | 'fa-IR-khorasan'
  | 'fa-IR-isfahan'
  | 'fa-IR-shiraz'
  | 'fa-IR-yazd'
  | 'fa-IR-kerman'
  | 'fa-IR-bushehr'
  | 'fa-IR-sistan'
  | 'fa-IR-caspian-accent'
  | 'fa-IR-azerbaijan-accent';

export interface PersianDialectDescriptor {
  code: PersianDialectCode;
  label: string;
  region: string;
  varietyType: 'standard' | 'colloquial' | 'regional_dialect' | 'regional_accent';
  description: string;
}

export interface LexiconExample {
  sentence: string;
  register: 'formal' | 'colloquial' | 'literary' | 'technical';
  note?: string;
}

export type LexiconReferenceSourceKind =
  | 'dehkhoda'
  | 'moin'
  | 'sokhan'
  | 'contemporary_dictionary'
  | 'linguistics_phonetics'
  | 'dialectology'
  | 'academic_research'
  | 'corpus_or_archive'
  | 'editorial_original';

export type LexiconCitationUsageRight =
  | 'citation_only'
  | 'licensed_reuse'
  | 'open_license'
  | 'public_domain'
  | 'nava_original'
  | 'restricted_no_copy';

export type LexiconContentAuthorship =
  | 'nava_original_synthesis'
  | 'public_domain_text'
  | 'open_licensed_text'
  | 'permission_licensed_text'
  | 'verbatim_restricted';

export interface LexiconReferenceSourceRecord {
  id: string;
  kind: LexiconReferenceSourceKind;
  title: string;
  authorOrInstitution: string;
  defaultEditionNote: string;
  officialUrl: string;
  defaultUsageRight: LexiconCitationUsageRight;
  verbatimCopyAllowed: boolean;
  requiresLicenseCheck: boolean;
  scholarlyNote: string;
}

/**
 * سند ارجاع علمی برای هر مدخل یا تلفظ — برای ثبت دقیق پیشینهٔ علمی و بررسی حقوق نشر.
 */
export interface LexiconSourceCitation {
  id: string;
  sourceId: string | null;
  sourceKind: LexiconReferenceSourceKind;
  sourceTitle: string; // نام منبع
  authorOrInstitution: string; // مؤلف یا مؤسسه
  editionOrVersion: string; // نسخه یا چاپ
  pageOrLocator: string; // شماره صفحه یا نشانی دقیق مدخل در صورت دسترسی
  sourceUrl: string; // نشانی منبع (اختیاری)
  verifiedDate: string; // تاریخ بررسی (YYYY-MM-DD)
  usageRight: LexiconCitationUsageRight;
  verbatimCopyUsed: boolean; // باید برای منابع دارای حق نشر (مانند دهخدا، معین، سخن) false باشد
  notes: string; // خلاصهٔ برداشت مستقل به زبان خود نوا (نه کپی عین متن)
}

export type LexiconDiscrepancyField =
  | 'meaning'
  | 'pronunciation'
  | 'etymology'
  | 'part_of_speech'
  | 'dialect'
  | 'spelling';

export interface LexiconSourcePosition {
  citationId: string;
  sourceTitle: string;
  claimedValue: string;
  note: string;
}

/**
 * ثبت شفاف اختلاف نظر میان منابع معتبر فارسی — هیچ اختلافی پنهان نمی‌شود.
 */
export interface LexiconSourceDiscrepancy {
  id: string;
  field: LexiconDiscrepancyField;
  summary: string;
  positions: LexiconSourcePosition[];
  status: 'open' | 'specialist_review' | 'consensus_recorded' | 'dual_view_published';
  resolutionNote: string;
  resolvedBy: string | null;
  resolvedAt: string | null;
}

export interface LexiconEntry {
  id: string;
  slug: string;
  headword: string; // نمایش اصلی واژه (بدون اجبار به حذف اعراب)
  normalizedKey: string; // کلید نرمال‌شده برای جست‌وجوی دقیق و جلوگیری از تکرار
  diacriticizedHeadword: string; // صورت اعراب‌گذاری‌شده
  category: LexiconCategory;
  partOfSpeech: LexiconPartOfSpeech;
  domainTag: string; // مثل موسیقی، پزشکی، ادبیات، فناوری
  definitions: string[];
  etymology: string;
  rootNote: string;
  usageNotes: string;
  examples: LexiconExample[];
  relatedTerms: string[];
  synonyms: string[];
  antonyms: string[];
  dialectCode: PersianDialectCode;
  sourceName: string;
  sourceUrl: string;
  sourceCitations: LexiconSourceCitation[]; // ارجاع‌های مستند به منابع معتبر فارسی
  meaningComparisonNote: string; // یادداشت مقایسهٔ معنی‌ها میان منابع مختلف
  discrepancies: LexiconSourceDiscrepancy[]; // ثبت اختلاف نظر منابع دربارهٔ معنی، تلفظ، ریشه و غیره
  contentAuthorship: LexiconContentAuthorship; // نحوهٔ تدوین متن (منع کپی بدون مجوز از فرهنگ‌های دارای حق نشر)
  licenseKind: LexiconLicenseKind;
  publicApiLicenseLabel: string; // برچسب صریح مجوز قابل ثبت برای انتشار در API عمومی
  consentDocumented: boolean;
  contributorType: 'editorial' | 'expert' | 'community_user' | 'open_source';
  contributorName: string;
  status: LexiconStatus;
  version: number;
  reviewNotes: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LexiconContribution {
  id: string;
  targetEntryId: string | null; // null برای پیشنهاد واژه جدید
  kind: 'new_entry' | 'definition_edit' | 'etymology_note' | 'pronunciation_fix' | 'dialect_variant';
  proposedHeadword: string;
  proposedPayload: Record<string, unknown>;
  rationale: string;
  sourceReference: string;
  licenseConfirmedBySubmitter: boolean;
  submitterName: string;
  submitterRole: 'user' | 'linguist' | 'teacher' | 'artist';
  status: 'pending' | 'approved' | 'needs_revision' | 'rejected';
  moderatorNote: string;
  createdAt: string;
  decidedAt: string | null;
}

export interface LexiconVersionRecord {
  id: string;
  entryId: string;
  version: number;
  changeSummary: string;
  snapshotJson: string;
  editorActor: string;
  createdAt: string;
}

export interface LexiconSearchQuery {
  q?: string;
  category?: LexiconCategory;
  dialectCode?: PersianDialectCode;
  domainTag?: string;
  includeOnlyApproved?: boolean;
  limit?: number;
  offset?: number;
}

export interface LexiconApiResponse<T> {
  apiVersion: 'v1';
  ok: boolean;
  data: T;
  meta?: {
    total: number;
    limit: number;
    offset: number;
  };
  error?: string;
}

export interface LexiconApiKeyPolicy {
  tier: 'public_readonly' | 'developer' | 'internal_agent';
  requestsPerMinute: number;
  allowedScopes: Array<'lexicon:read' | 'pronunciation:read' | 'audio:read'>;
  requiresKey: boolean;
}

export const LEXICON_CATEGORY_LABELS: Record<LexiconCategory, string> = {
  general: 'عمومی',
  technical: 'تخصصی',
  scientific: 'علمی',
  literary: 'ادبی',
  colloquial: 'محاوره‌ای',
  idiom: 'اصطلاح و ضرب‌المثل',
  dialect: 'گویشی و منطقه‌ای',
};

export const LEXICON_STATUS_LABELS: Record<LexiconStatus, string> = {
  draft: 'پیش‌نویس',
  pending_review: 'در صف بررسی',
  approved: 'تأییدشده',
  needs_revision: 'نیازمند اصلاح',
  rejected: 'ردشده',
  archived: 'بایگانی‌شده',
};

export const LEXICON_LICENSE_LABELS: Record<LexiconLicenseKind, string> = {
  public_domain: 'مالکیت عمومی',
  open_license: 'مجوز آزاد معتبر',
  nava_original: 'تدوین اختصاصی نوا',
  expert_consented: 'مشارکت متخصص با رضایت ثبت‌شده',
  user_consented: 'مشارکت کاربر با رضایت صریح',
  restricted: 'دارای حق نشر محدود — غیرمجاز برای انتشار',
  unknown: 'نامشخص — نیازمند بررسی انسانی',
};

export const PERSIAN_DIALECTS: ReadonlyArray<PersianDialectDescriptor> = [
  {
    code: 'fa-IR-standard',
    label: 'فارسی معیار',
    region: 'سراسر ایران',
    varietyType: 'standard',
    description: 'صورت رسمی و آموزشی مورد استفاده در رسانه، کتابت و آموزش.',
  },
  {
    code: 'fa-IR-tehran-colloquial',
    label: 'محاوره‌ای تهران',
    region: 'تهران و رسانه‌های روزمره',
    varietyType: 'colloquial',
    description: 'گفتار روزمره و رایج معاصر در مکالمات غیررسمی.',
  },
  {
    code: 'fa-IR-khorasan',
    label: 'گویش خراسانی',
    region: 'خراسان',
    varietyType: 'regional_dialect',
    description: 'ویژگی‌های آوایی و واژگانی فارسی شرق و شمال‌شرق ایران.',
  },
  {
    code: 'fa-IR-isfahan',
    label: 'گویش اصفهانی',
    region: 'اصفهان',
    varietyType: 'regional_dialect',
    description: 'آهنگ گفتار، کشش مصوت‌ها و اصطلاحات ویژهٔ فارسی اصفهان.',
  },
  {
    code: 'fa-IR-shiraz',
    label: 'گویش شیرازی',
    region: 'فارس و شیراز',
    varietyType: 'regional_dialect',
    description: 'تفاوت‌های تلفظی و واژگان رایج فارسی در منطقهٔ فارس.',
  },
  {
    code: 'fa-IR-yazd',
    label: 'گویش یزدی',
    region: 'یزد',
    varietyType: 'regional_dialect',
    description: 'صورت‌های محلی و سنتی فارسی در استان یزد.',
  },
  {
    code: 'fa-IR-kerman',
    label: 'گویش کرمانی',
    region: 'کرمان',
    varietyType: 'regional_dialect',
    description: 'الگوهای تکیه و مصوت‌های ویژهٔ فارسی کرمان.',
  },
  {
    code: 'fa-IR-bushehr',
    label: 'گویش بوشهری و جنوبی',
    region: 'بوشهر و جنوب',
    varietyType: 'regional_dialect',
    description: 'واژه‌ها و آهنگ گفتاری فارسی رایج در نوار جنوبی ایران.',
  },
  {
    code: 'fa-IR-sistan',
    label: 'گویش سیستانی',
    region: 'سیستان',
    varietyType: 'regional_dialect',
    description: 'گونه‌ای کهن از فارسی در شرق ایران با واژگان ویژه.',
  },
  {
    code: 'fa-IR-caspian-accent',
    label: 'لهجهٔ فارسی مناطق شمالی',
    region: 'حاشیهٔ خزر',
    varietyType: 'regional_accent',
    description: 'تفاوت‌های آهنگ و تلفظ هنگام گفتار به زبان فارسی (متمایز از زبان‌های بومی مستقل).',
  },
  {
    code: 'fa-IR-azerbaijan-accent',
    label: 'لهجهٔ فارسی مناطق شمال‌غرب',
    region: 'آذربایجان',
    varietyType: 'regional_accent',
    description: 'تفاوت‌های آوایی و تکیه هنگام گفتار به زبان فارسی (متمایز از زبان ترکی).',
  },
];

export const LEXICON_REFERENCE_SOURCE_KIND_LABELS: Record<LexiconReferenceSourceKind, string> = {
  dehkhoda: 'لغت‌نامه دهخدا و مؤسسه دهخدا',
  moin: 'فرهنگ فارسی معین',
  sokhan: 'فرهنگ سخن',
  contemporary_dictionary: 'فرهنگ‌های معتبر معاصر فارسی',
  linguistics_phonetics: 'منابع زبان‌شناسی و آواشناسی فارسی',
  dialectology: 'منابع گویش‌شناسی فارسی',
  academic_research: 'منابع دانشگاهی و پژوهش‌های علمی معتبر',
  corpus_or_archive: 'پیکره و آرشیو مستند زبان فارسی',
  editorial_original: 'تدوین تحریریه و متخصصان نوا',
};

export const LEXICON_DISCREPANCY_FIELD_LABELS: Record<LexiconDiscrepancyField, string> = {
  meaning: 'معنی',
  pronunciation: 'تلفظ',
  etymology: 'ریشه‌شناسی',
  part_of_speech: 'نقش دستوری',
  dialect: 'گویش و کاربرد منطقه‌ای',
  spelling: 'املا و رسم‌الخط',
};

/**
 * فهرست مرجع منابع معتبر زبان فارسی برای ارجاع‌دهی علمی و پایش حق نشر.
 * بازنشر عین متن مدخل‌های دارای حق نشر (مانند دهخدا، معین و سخن) بدون مجوز ممنوع است.
 */
export const AUTHORITATIVE_PERSIAN_REFERENCE_SOURCES: ReadonlyArray<LexiconReferenceSourceRecord> = [
  {
    id: 'ref-dehkhoda',
    kind: 'dehkhoda',
    title: 'لغت‌نامه دهخدا',
    authorOrInstitution: 'علی‌اکبر دهخدا — مؤسسه لغت‌نامه دهخدا و مرکز بین‌المللی آموزش زبان فارسی، دانشگاه تهران',
    defaultEditionNote: 'ثبت شمارهٔ جلد، چاپ یا نسخهٔ دیجیتال رسمی مؤسسه دهخدا الزامی است.',
    officialUrl: 'https://dehkhoda.ut.ac.ir/',
    defaultUsageRight: 'citation_only',
    verbatimCopyAllowed: false,
    requiresLicenseCheck: true,
    scholarlyNote: 'مرجع اصلی بررسی سابقهٔ تاریخی، شواهد ادبی و قرائت‌های کهن؛ تنها ارجاع علمی مجاز است و کپی متن بدون مجوز ممنوع است.',
  },
  {
    id: 'ref-moin',
    kind: 'moin',
    title: 'فرهنگ فارسی معین',
    authorOrInstitution: 'محمد معین (به‌کوشش جعفر شهیدی در ویرایش‌های بعدی)',
    defaultEditionNote: 'ذکر شمارهٔ جلد، چاپ، ناشر و صفحه الزامی است.',
    officialUrl: '',
    defaultUsageRight: 'citation_only',
    verbatimCopyAllowed: false,
    requiresLicenseCheck: true,
    scholarlyNote: 'مرجع معتبر برای معنی‌های معیار، تلفظ‌های پیشنهادی و اعلام؛ بدون مجوز کتبی صرفاً به‌عنوان منبع ارجاع و مقایسه ثبت می‌شود.',
  },
  {
    id: 'ref-sokhan',
    kind: 'sokhan',
    title: 'فرهنگ سخن',
    authorOrInstitution: 'حسن انوری و همکاران (انتشارات سخن)',
    defaultEditionNote: 'ذکر نسخه (بزرگ، فشرده، یا املایی)، سال چاپ و صفحه الزامی است.',
    officialUrl: '',
    defaultUsageRight: 'citation_only',
    verbatimCopyAllowed: false,
    requiresLicenseCheck: true,
    scholarlyNote: 'مرجع معتبر معاصر برای کاربردهای امروزی، گونه‌های محاوره‌ای و اصطلاحات؛ بازنشر عین متن مدخل بدون مجوز ممنوع است.',
  },
  {
    id: 'ref-linguistics-phonetics',
    kind: 'linguistics_phonetics',
    title: 'منابع معتبر زبان‌شناسی، آواشناسی و گویش‌شناسی فارسی',
    authorOrInstitution: 'پژوهشگران و مؤسسات تخصصی زبان‌شناسی، آواشناسی و فرهنگستان زبان و ادب فارسی',
    defaultEditionNote: 'نام دقیق کتاب یا مقاله، مؤلف، سال انتشار، ناشر یا نشریه و شمارهٔ صفحه ثبت شود.',
    officialUrl: '',
    defaultUsageRight: 'citation_only',
    verbatimCopyAllowed: false,
    requiresLicenseCheck: true,
    scholarlyNote: 'مرجع علمی برای آوانگاری دقیق، ساختار هجا، جایگاه تکیه و تفکیک فارسی معیار، محاوره‌ای و گویش‌ها.',
  },
  {
    id: 'ref-academic-research',
    kind: 'academic_research',
    title: 'منابع دانشگاهی و پژوهش‌های علمی داوری‌شده',
    authorOrInstitution: 'دانشگاه‌ها، پژوهشگاه‌ها و نشریات علمی معتبر فارسی و بین‌المللی',
    defaultEditionNote: 'عنوان مقاله یا رساله، نویسنده، نام نشریه یا دانشگاه، سال، صفحه یا شناسهٔ دیجیتال ثبت شود.',
    officialUrl: '',
    defaultUsageRight: 'citation_only',
    verbatimCopyAllowed: false,
    requiresLicenseCheck: true,
    scholarlyNote: 'مستندسازی دیدگاه‌های نوین و اختلاف نظرهای پژوهشی دربارهٔ تلفظ، ریشه‌شناسی و معنای واژه‌ها.',
  },
  {
    id: 'ref-manatts',
    kind: 'corpus_or_archive',
    title: 'پیکرهٔ گفتاری ManaTTS (مجلهٔ نسل مانا)',
    authorOrInstitution: 'Mahta Fetrat Qharabagh, Zahra Dehghanian, Hamid R. Rabiee — با سپاس از مجلهٔ نسل مانا (جامعهٔ نابینایان ایران)',
    defaultEditionNote: 'ManaTTS Persian: a recipe for creating TTS datasets for lower resource languages, NAACL 2025, pp. 9177–9206. داده: CC0 1.0؛ کد پردازش: MIT. https://huggingface.co/datasets/MahtaFetrat/Mana-TTS',
    officialUrl: 'https://github.com/MahtaFetrat/ManaTTS-Persian-Speech-Dataset',
    defaultUsageRight: 'public_domain',
    verbatimCopyAllowed: true,
    requiresLicenseCheck: false,
    scholarlyNote: 'بیش از ۱۱۴ ساعت گفتار تک‌گوینده. کاربرد در نوا: فهرست بسامد واژه‌ها، نمونهٔ «خوانش در جمله» و آزمون دروازهٔ صدا. مرجع تلفظ معیار نیست (یک گوینده، متن بدون اعراب)؛ استفاده برای تقلید صدا ممنوع است.',
  },
];

export const DEFAULT_LEXICON_API_POLICIES: Record<LexiconApiKeyPolicy['tier'], LexiconApiKeyPolicy> = {
  public_readonly: {
    tier: 'public_readonly',
    requestsPerMinute: 30,
    allowedScopes: ['lexicon:read', 'pronunciation:read', 'audio:read'],
    requiresKey: false,
  },
  developer: {
    tier: 'developer',
    requestsPerMinute: 120,
    allowedScopes: ['lexicon:read', 'pronunciation:read', 'audio:read'],
    requiresKey: true,
  },
  internal_agent: {
    tier: 'internal_agent',
    requestsPerMinute: 300,
    allowedScopes: ['lexicon:read', 'pronunciation:read', 'audio:read'],
    requiresKey: true,
  },
};

const PERSIAN_DIACRITICS_RE = /[\u064B-\u065F\u0670\u0640]/g;

/**
 * نرمال‌سازی کلید جست‌وجو و جلوگیری از تکرار مدخل‌ها.
 * صورت نوشتاری اصلی و اعراب‌گذاری‌شده دست‌نخورده نگه داشته می‌شوند.
 */
export function normalizePersianLexiconKey(raw: string): string {
  return (raw || '')
    .trim()
    .replace(/ي/g, 'ی')
    .replace(/ى/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/ة/g, 'ه')
    .replace(PERSIAN_DIACRITICS_RE, '')
    .replace(/\u200c+/g, '\u200c')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function buildLexiconSlug(headword: string, dialectCode: PersianDialectCode = 'fa-IR-standard'): string {
  const norm = normalizePersianLexiconKey(headword)
    .replace(/\u200c/g, '-')
    .replace(/[^a-z0-9\u0600-\u06ff-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  const suffix = dialectCode === 'fa-IR-standard' ? '' : `-${dialectCode.replace('fa-IR-', '')}`;
  return `${norm || 'entry'}${suffix}`.slice(0, 120);
}

export interface LexiconValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export function validateLexiconSourceCitation(citation: Partial<LexiconSourceCitation>): LexiconValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!citation.sourceTitle?.trim()) {
    errors.push('نام منبع علمی الزامی است.');
  }
  if (!citation.authorOrInstitution?.trim()) {
    errors.push('نام مؤلف یا مؤسسهٔ ناشر منبع الزامی است.');
  }
  if (!citation.editionOrVersion?.trim()) {
    errors.push('نسخه یا چاپ منبع باید ثبت شود.');
  }
  if (!citation.verifiedDate?.trim()) {
    errors.push('تاریخ بررسی منبع باید ثبت شود.');
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(citation.verifiedDate.trim())) {
    errors.push('تاریخ بررسی منبع باید با قالب YYYY-MM-DD ثبت شود.');
  }
  if (citation.sourceUrl?.trim()) {
    try {
      const parsed = new URL(citation.sourceUrl.trim());
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        errors.push('نشانی منبع فقط باید با پروتکل امن http یا https ثبت شود.');
      }
    } catch {
      errors.push('نشانی منبع قالب معتبر اینترنتی ندارد.');
    }
  }
  if (!citation.pageOrLocator?.trim() && !citation.sourceUrl?.trim()) {
    warnings.push('شمارهٔ صفحه یا نشانی دقیق مدخل در منبع هنوز ثبت نشده است.');
  }
  if (
    citation.verbatimCopyUsed &&
    (citation.usageRight === 'citation_only' ||
      citation.usageRight === 'restricted_no_copy' ||
      citation.sourceKind === 'dehkhoda' ||
      citation.sourceKind === 'moin' ||
      citation.sourceKind === 'sokhan')
  ) {
    errors.push('کپی و بازنشر عین متن مدخل‌های دارای حق نشر (مانند دهخدا، معین و سخن) بدون مجوز رسمی غیرمجاز است.');
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateLexiconEntryInput(input: Partial<LexiconEntry>): LexiconValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  const headword = (input.headword || '').trim();
  if (!headword || headword.length < 1 || headword.length > 100) {
    errors.push('عنوان واژه باید بین ۱ تا ۱۰۰ نویسه باشد.');
  }
  const defs = (input.definitions || []).map((d) => d.trim()).filter(Boolean);
  if (defs.length === 0) {
    errors.push('ثبت حداقل یک تعریف معتبر الزامی است.');
  }
  if (!input.licenseKind || input.licenseKind === 'unknown') {
    warnings.push('وضعیت مجوز منبع مشخص نشده است و مدخل پیش از بررسی انسانی منتشر نمی‌شود.');
  }
  if (input.licenseKind === 'restricted') {
    errors.push('مدخل دارای حق نشر محدود بدون مجوز رسمی قابل انتشار در فرهنگ عمومی نیست.');
  }
  if (input.contentAuthorship === 'verbatim_restricted') {
    errors.push('متن کپی‌شده از فرهنگ‌های دارای حق نشر مجاز به ثبت یا انتشار نیست؛ باید تدوین مستقل نوا با ارجاع علمی باشد.');
  }
  if ((input.licenseKind === 'expert_consented' || input.licenseKind === 'user_consented') && !input.consentDocumented) {
    errors.push('برای مشارکت کاربران یا متخصصان، ثبت رضایت‌نامه الزامی است.');
  }
  if (!input.diacriticizedHeadword?.trim()) {
    warnings.push('صورت اعراب‌گذاری‌شده واژه هنوز تکمیل نشده است.');
  }

  const citations = input.sourceCitations || [];
  if (citations.length === 0) {
    warnings.push('هیچ ارجاع مستندی به منابع معتبر فارسی (مانند دهخدا، معین، سخن یا منابع زبان‌شناسی) ثبت نشده است.');
  } else {
    citations.forEach((cit, idx) => {
      const citRes = validateLexiconSourceCitation(cit);
      citRes.errors.forEach((err) => errors.push(`ارجاع ${idx + 1}: ${err}`));
      citRes.warnings.forEach((w) => warnings.push(`ارجاع ${idx + 1}: ${w}`));
    });
    if (citations.length === 1) {
      warnings.push('برای مقایسهٔ دقیق‌تر معنی و تلفظ، توصیه می‌شود حداقل دو منبع معتبر بررسی و مقایسه شوند.');
    }
  }
  if (!input.sourceName?.trim() && citations.length === 0) {
    warnings.push('نام منبع تدوین یا مرجع علمی ثبت نشده است.');
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function canPublishLexiconEntry(entry: LexiconEntry): { allowed: boolean; blockers: string[] } {
  const blockers: string[] = [];
  if (entry.status !== 'approved') {
    blockers.push('مدخل هنوز به تأیید انسانی نرسیده است.');
  }
  if (entry.licenseKind === 'restricted' || entry.licenseKind === 'unknown') {
    blockers.push('وضعیت مجوز منبع برای انتشار عمومی مجاز یا شفاف نیست.');
  }
  if (entry.contentAuthorship === 'verbatim_restricted') {
    blockers.push('بازنشر عین متن منابع دارای حق نشر بدون مجوز رسمی مسدود است.');
  }
  if ((entry.licenseKind === 'expert_consented' || entry.licenseKind === 'user_consented') && !entry.consentDocumented) {
    blockers.push('رضایت‌نامهٔ صاحب محتوا ثبت نشده است.');
  }
  if (!entry.definitions || entry.definitions.length === 0) {
    blockers.push('مدخل فاقد تعریف معتبر است.');
  }
  const citations = entry.sourceCitations || [];
  if (citations.length === 0) {
    blockers.push('ثبت حداقل یک ارجاع علمی کامل (نام منبع، مؤلف/مؤسسه، نسخه/چاپ و تاریخ بررسی) پیش از انتشار الزامی است.');
  } else {
    for (const cit of citations) {
      const res = validateLexiconSourceCitation(cit);
      if (!res.valid) {
        blockers.push(...res.errors);
      }
    }
  }
  return { allowed: blockers.length === 0, blockers };
}

/**
 * دروازهٔ انتشار در API عمومی نسخه‌دار:
 * افزون بر تأیید انسانی و مستندسازی منابع، ثبت شفاف مجوز قابل‌ارائه به توسعه‌دهندگان الزامی است
 * و اختلاف‌نظرهای منابع نیز به‌صورت صریح در پاسخ بازگردانده می‌شوند (پنهان نمی‌مانند).
 */
export function canExposeLexiconEntryInPublicApi(entry: LexiconEntry): {
  allowed: boolean;
  blockers: string[];
  discrepancyCount: number;
  hasOpenDiscrepancies: boolean;
} {
  const base = canPublishLexiconEntry(entry);
  const blockers = [...base.blockers];
  if (!entry.publicApiLicenseLabel?.trim()) {
    blockers.push('برچسب مجوز روشن و قابل ثبت برای انتشار در رابط عمومی مشخص نشده است.');
  }
  const discrepancies = entry.discrepancies || [];
  const hasOpenDiscrepancies = discrepancies.some(
    (d) => d.status === 'open' || d.status === 'specialist_review'
  );
  return {
    allowed: blockers.length === 0,
    blockers,
    discrepancyCount: discrepancies.length,
    hasOpenDiscrepancies,
  };
}
