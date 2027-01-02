import { VERIFIED_POEM_BANK } from './adminAgent.ts';

export type AiAgentId =
  | 'content'
  | 'radio'
  | 'youtube'
  | 'instagram'
  | 'telegram'
  | 'seo'
  | 'lyrics'
  | 'community';

export type AiAccessLevel = 1 | 2 | 3;

export type AiTaskStatus =
  | 'queued'
  | 'running'
  | 'awaiting_approval'
  | 'approved'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'expired';

export type AiApprovalStatus = 'pending' | 'approved' | 'rejected';

export type AiCalendarChannel = 'site' | 'radio' | 'youtube' | 'instagram' | 'telegram';

export type AiCalendarStatus = 'planned' | 'draft' | 'running' | 'awaiting_approval' | 'ready' | 'published' | 'failed' | 'cancelled' | 'expired';

export type PoemLicenseStatus =
  | 'public_domain'
  | 'licensed'
  | 'user_consented'
  | 'pending_review'
  | 'copyrighted';

export type PoemReviewStatus = 'proposed' | 'approved' | 'rejected';

export interface AiAgentSpec {
  id: AiAgentId;
  name: string;
  roleTitle: string;
  description: string;
  capabilities: string[];
  defaultAccessLevel: AiAccessLevel;
  accentClass: string;
  samplePrompts: string[];
}

export interface AiManagerTask {
  id: string;
  agentId: AiAgentId;
  title: string;
  instruction: string;
  sourceCommand: string;
  idempotencyKey: string;
  accessLevel: AiAccessLevel;
  status: AiTaskStatus;
  attempts: number;
  maxAttempts: number;
  outputText: string;
  outputSummary: string;
  errorMessage: string | null;
  scheduledFor: string | null;
  approvalId: string | null;
  createdAt: string;
  updatedAt: string;
}

export type AiApprovalTargetKind = 'task' | 'social_draft' | 'campaign';

export interface AiApprovalRequest {
  id: string;
  taskId: string | null;
  targetKind?: AiApprovalTargetKind | null;
  targetId?: string | null;
  agentId: AiAgentId;
  title: string;
  summary: string;
  payloadPreview: string;
  accessLevel: AiAccessLevel;
  status: AiApprovalStatus;
  decisionNote: string;
  createdAt: string;
  decidedAt: string | null;
}

export interface AiActivityLogEntry {
  id: string;
  actor: 'admin' | 'manager' | 'agent';
  agentId: AiAgentId | 'system';
  action: string;
  level: AiAccessLevel;
  status: 'info' | 'success' | 'warning' | 'error';
  details: string;
  createdAt: string;
}

export interface AiCalendarEntry {
  id: string;
  title: string;
  channel: AiCalendarChannel;
  scheduledDate: string;
  status: AiCalendarStatus;
  taskId: string | null;
  summary: string;
  createdAt: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'manager';
  text: string;
  createdTaskIds: string[];
  createdAt: string;
}

export interface ManagedPoemRecord {
  id: string;
  title: string;
  poet: string;
  era: string;
  style: string;
  topic: string;
  text: string;
  source: string;
  licenseStatus: PoemLicenseStatus;
  duplicateWarning: string | null;
  spellingNotes: string[];
  status: PoemReviewStatus;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationStatus {
  id: string;
  name: string;
  category: string;
  /** فقط یعنی کلید/تنظیمات روی سرور ثبت شده؛ به‌تنهایی اتصال یا انتشار را ثابت نمی‌کند. */
  configured: boolean;
  /** فقط وقتی فراخوانی واقعی سرویس موفق بوده یا قابلیت محلی مرورگر است. */
  verified: boolean;
  statusLabel: string;
  requiredEnvVars: string[];
  capabilities: string[];
  fallbackMode: string;
}

export interface SeoCheckItem {
  id: string;
  label: string;
  status: 'ok' | 'warning' | 'missing';
  detail: string;
  recommendation?: string;
}

export interface SeoAuditReport {
  siteOrigin: string;
  checkedAt: string;
  score: number;
  gscConnected: boolean;
  sitemapUrlCount: number;
  checks: SeoCheckItem[];
  keywordOpportunities: string[];
  weakPages: Array<{ path: string; issue: string; fix: string }>;
}

export interface AiManagerAnalyticsSummary {
  totalUsers: number;
  totalRadioTracks: number;
  totalCommunityPosts: number;
  totalRadio2Episodes: number;
  totalRadio2Plays: number;
  verifiedBankPoems: number;
  proposedPoems: number;
  approvedPoems: number;
  tasksByStatus: Record<AiTaskStatus, number>;
  tasksByAgent: Record<AiAgentId, number>;
  pendingApprovals: number;
  calendarCount: number;
}

export interface AiManagerDashboardResponse {
  tasks: AiManagerTask[];
  approvals: AiApprovalRequest[];
  logs: AiActivityLogEntry[];
  calendar: AiCalendarEntry[];
  chat: AiChatMessage[];
  poems: ManagedPoemRecord[];
  integrations: IntegrationStatus[];
  seoAudit: SeoAuditReport;
  analytics: AiManagerAnalyticsSummary;
  geminiConfigured: boolean;
}

export const AI_AGENTS: readonly AiAgentSpec[] = [
  {
    id: 'content',
    name: 'مدیر محتوا',
    roleTitle: 'تحریریه، آموزش موسیقی و سرگرمی',
    description: 'ایده‌پردازی، تحقیق، نگارش مقاله و درسنامه‌های موسیقی فارسی با ویرایش و برچسب‌گذاری دقیق.',
    capabilities: [
      'ایده‌پردازی و برنامه‌ریزی موضوعی',
      'نگارش مقاله آموزشی آواز و موسیقی',
      'تولید محتوای سرگرمی و آزمون‌ها',
      'ویرایش و بازبینی نگارش فارسی',
    ],
    defaultAccessLevel: 1,
    accentClass: 'from-[#9B6BE0]/30 to-[#292131]',
    samplePrompts: [
      '۱۰ ایده برای محتوای آموزشی آواز و صداسازی پیشنهاد بده',
      'یک مقاله کوتاه درباره کنترل نفس دیافراگمی بنویس',
    ],
  },
  {
    id: 'radio',
    name: 'مدیر رادیو و پادکست',
    roleTitle: 'برنامه‌ریزی و تولید محتوای صوتی نوا',
    description: 'طراحی ساختار قسمت‌ها، متن گویندگی، پیشنهاد موضوع جدید و هماهنگی جدول پخش هفتگی با استودیو رادیو نوا.',
    capabilities: [
      'طرح و متن گویندگی پادکست‌ها',
      'پیشنهاد موضوعات جدید و دو مجری',
      'تنظیم جدول پخش هفتگی',
      'هماهنگی با خط تولید رادیو هوشمند',
    ],
    defaultAccessLevel: 2,
    accentClass: 'from-[#D66BA6]/30 to-[#292131]',
    samplePrompts: [
      'برای این هفته ۴ طرح پادکست کوتاه برای صبح نوا و قصه یک آهنگ بنویس',
      'برنامه رادیو را برای هفته آینده تنظیم کن',
    ],
  },
  {
    id: 'youtube',
    name: 'مدیر یوتوب',
    roleTitle: 'سناریو، Shorts، زیرنویس و سئوی ویدیو',
    description: 'پیشنهاد موضوعات پرمخاطب، عنوان جذاب، توضیحات، متن تامبنیل، برچسب‌ها و استخراج ایده‌های ویدیوی کوتاه.',
    capabilities: [
      'پیشنهاد عنوان و زاویه دید جذاب',
      'سناریوی ویدیوهای بلند و کوتاه',
      'توضیحات استاندارد، تگ و ایده تصویر بندانگشتی',
      'استخراج ۳ برش عمودی از هر پادکست',
    ],
    defaultAccessLevel: 2,
    accentClass: 'from-rose-500/25 to-[#292131]',
    samplePrompts: [
      'از یک پادکست درباره ساز تار، ۳ ایده ویدیوی کوتاه عمودی بساز',
      'برای آموزش آواز مبتدی یک سناریو و توضیحات یوتوب بنویس',
    ],
  },
  {
    id: 'instagram',
    name: 'مدیر اینستاگرام',
    roleTitle: 'صفحه رسمی @studio4nava — کاروسل، ریلز و کپشن',
    description: 'مدیریت محتوای صفحه رسمی @studio4nava (instagram.com/studio4nava)، طراحی تقویم هفتگی، کاروسل، سناریوی ریلز، استوری و هشتگ‌های هدفمند.',
    capabilities: [
      'تقویم هفتگی پست، استوری و ریلز برای @studio4nava',
      'کپشن‌نویسی فارسی با دعوت به تعامل',
      'طراحی متن اسلایدهای کاروسل آموزشی',
      'پیشنهاد هشتگ‌های تخصصی موسیقی و شعر',
    ],
    defaultAccessLevel: 2,
    accentClass: 'from-[#F0A7C8]/25 to-[#292131]',
    samplePrompts: [
      'برای صفحه @studio4nava یک تقویم هفتگی محتوای موسیقی و دکلمه تهیه کن',
      'یک کاروسل ۵ اسلایدی درباره اشتباهات رایج در شروع خوانندگی برای @studio4nava طراحی کن',
    ],
  },
  {
    id: 'telegram',
    name: 'مدیر تلگرام',
    roleTitle: 'کانال رسمی، اطلاعیه‌ها و چالش‌ها',
    description: 'تولید پست‌های کوتاه و خواندنی برای کانال تلگرام نوا، معرفی پادکست‌ها و آماده‌سازی پیام‌های زمان‌بندی‌شده.',
    capabilities: [
      'پست‌های آماده برای کانال رسمی تلگرام',
      'اعلان انتشار پادکست و چالش هفتگی',
      'ارسال مستقیم پس از تایید مدیر (در صورت اتصال ربات)',
      'تولید متن‌های تعاملی برای جذب اعضا',
    ],
    defaultAccessLevel: 2,
    accentClass: 'from-sky-500/25 to-[#292131]',
    samplePrompts: [
      'یک پست کانال تلگرام برای معرفی رادیو نوا و دعوت به شرکت در چالش بنویس',
      'متن ۳ پیام زمان‌بندی‌شده برای معرفی قسمت‌های جدید آماده کن',
    ],
  },
  {
    id: 'seo',
    name: 'مدیر سئو',
    roleTitle: 'تحلیل فنی، کلمات کلیدی و دیده‌شدن در جست‌وجو',
    description: 'بررسی عنوان‌ها و توضیحات متا، نقشه سایت، فایل ربات‌ها، داده‌های ساختاریافته و پیشنهاد اصلاح ساختار محتوا.',
    capabilities: [
      'تحلیل وضعیت فنی صفحات و متاتگ‌ها',
      'پیشنهاد کلمات کلیدی موسیقی و آواز فارسی',
      'بررسی نقشه سایت، ربات‌ها و لینک‌های داخلی',
      'گزارش دوره‌ای سئو و آمادگی سرچ کنسول',
    ],
    defaultAccessLevel: 1,
    accentClass: 'from-emerald-500/25 to-[#292131]',
    samplePrompts: [
      'وضعیت سئوی سایت را بررسی کن و ۵ اصلاح اولویت‌دار پیشنهاد بده',
      'کلمات کلیدی مناسب برای جذب کاربران آواز و دکلمه فارسی استخراج کن',
    ],
  },
  {
    id: 'lyrics',
    name: 'مدیر اشعار و بانک موسیقی',
    roleTitle: 'پژوهش، راستی‌آزمایی و پایش حق نشر',
    description: 'بررسی شاعر، سبک، دوره و منبع اشعار، تشخیص شعرهای تکراری و غلط‌های نگارشی و جلوگیری از انتشار آثار بدون مجوز.',
    capabilities: [
      'پیشنهاد اشعار عمومی‌الملک و مجاز',
      'تشخیص تکراری‌بودن و غلط‌های نگارشی',
      'ثبت شاعر، سبک، دوره و وضعیت حقوقی',
      'ارسال به صف تایید مدیر پیش از افزودن به مخزن',
    ],
    defaultAccessLevel: 2,
    accentClass: 'from-amber-500/25 to-[#292131]',
    samplePrompts: [
      'چند شعر عمومی‌الملک از حافظ، سعدی و باباطاهر مناسب آواز پیشنهاد بده',
      'ساختار دسته‌بندی اشعار مخزن نوا را بر اساس دوره و سبک بهینه کن',
    ],
  },
  {
    id: 'community',
    name: 'مدیر جامعه نوا',
    roleTitle: 'چالش‌ها، استعدادها و تحلیل تعامل',
    description: 'طراحی چالش‌های موسیقی، پیشنهاد معرفی آثار برتر کاربران، برنامه استعدادهای نوا و پاسخ‌های محترمانه به دیدگاه‌ها.',
    capabilities: [
      'پیشنهاد چالش‌های هفتگی آواز و دکلمه',
      'الگوی معرفی آثار منتخب جامعه نوا',
      'پیشنهاد پاسخ هوشمند و صمیمی به نظرات',
      'تحلیل روند تعامل کاربران',
    ],
    defaultAccessLevel: 1,
    accentClass: 'from-indigo-500/25 to-[#292131]',
    samplePrompts: [
      'یک چالش هفتگی جذاب برای اعضای جامعه نوا طراحی کن',
      'برنامه معرفی استعدادهای نوا را برای ماه آینده طرح‌ریزی کن',
    ],
  },
];

export const ACCESS_LEVEL_META: Record<
  AiAccessLevel,
  { label: string; shortLabel: string; description: string; badgeClass: string }
> = {
  1: {
    label: 'سطح ۱: خودکار',
    shortLabel: 'خودکار',
    description: 'تحقیق، تحلیل، ایده‌پردازی، پیش‌نویس و گزارش‌گیری بدون انتشار عمومی.',
    badgeClass: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
  },
  2: {
    label: 'سطح ۲: نیازمند تایید مدیر',
    shortLabel: 'تایید مدیر',
    description: 'انتشار عمومی، ارسال پست شبکه‌ها، افزودن شعر یا تغییر صفحات سایت.',
    badgeClass: 'bg-amber-500/15 border-amber-500/35 text-amber-200',
  },
  3: {
    label: 'سطح ۳: مجوز ویژه',
    shortLabel: 'مجوز ویژه',
    description: 'حذف دائمی، تغییر تنظیمات امنیتی، تغییر دسترسی کاربران و عملیات غیرقابل بازگشت.',
    badgeClass: 'bg-rose-500/15 border-rose-500/35 text-rose-200',
  },
};

export const TASK_STATUS_LABELS: Record<AiTaskStatus, string> = {
  queued: 'در صف',
  running: 'در حال اجرا',
  awaiting_approval: 'منتظر تایید مدیر',
  approved: 'تاییدشده',
  completed: 'تکمیل‌شده',
  failed: 'ناموفق',
  cancelled: 'لغوشده',
  expired: 'منقضی‌شده (نیازمند بازبینی مدیر)',
};

export const POEM_LICENSE_LABELS: Record<PoemLicenseStatus, string> = {
  public_domain: 'عمومی‌الملک (مجاز)',
  licensed: 'دارای مجوز معتبر',
  user_consented: 'رضایت صاحب اثر',
  pending_review: 'نیازمند بررسی حقوقی',
  copyrighted: 'دارای حق نشر (انتشار مسدود)',
};

export const CHANNEL_LABELS: Record<AiCalendarChannel, string> = {
  site: 'وب‌سایت نوا',
  radio: 'رادیو نوا',
  youtube: 'یوتوب',
  instagram: 'اینستاگرام',
  telegram: 'تلگرام',
};

export const COMMAND_EXAMPLES: readonly string[] = [
  'برای این هفته ۴ پادکست تولید کن',
  'از هر پادکست ۳ ویدئوی کوتاه بساز',
  'برای اینستاگرام یک تقویم هفتگی تهیه کن',
  '۱۰ ایده برای محتوای موسیقی پیدا کن',
  'وضعیت سئوی سایت را بررسی کن',
  'اشعار جدید مجاز را برای مخزن پیشنهاد بده',
  'برنامه رادیو را برای هفته آینده تنظیم کن',
  'عملکرد محتوای ماه گذشته را تحلیل کن',
];

export function getAgentSpec(id: AiAgentId): AiAgentSpec {
  return AI_AGENTS.find((a) => a.id === id) || AI_AGENTS[0];
}

export function normalizePersianText(input: string): string {
  return String(input || '')
    .replace(/\u064a/g, 'ی')
    .replace(/\u0643/g, 'ک')
    .replace(/[\u064b-\u065f\u0670]/g, '')
    .replace(/[\u200c\u200d\u200e\u200f]/g, ' ')
    .replace(/[،؛:.!؟«»"'()[\]{}\-–—_/\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export function checkPoemDuplicate(
  title: string,
  text: string,
  extraExisting: Array<{ title: string; text: string }> = []
): string | null {
  const normText = normalizePersianText(text);
  const normTitle = normalizePersianText(title);
  if (!normText && !normTitle) return null;

  const firstLine = normText.split(' ').slice(0, 8).join(' ');
  const corpus = [
    ...VERIFIED_POEM_BANK.map((p) => ({ title: p.title, text: p.text, source: 'مخزن اصلی' })),
    ...extraExisting.map((p) => ({ title: p.title, text: p.text, source: 'صف پیشنهادی' })),
  ];

  for (const item of corpus) {
    const itemNormText = normalizePersianText(item.text);
    const itemNormTitle = normalizePersianText(item.title);
    if (normText.length > 20 && itemNormText === normText) {
      return `متن دقیقاً مشابه «${item.title}» در ${item.source} است.`;
    }
    if (firstLine.length > 16 && itemNormText.includes(firstLine)) {
      return `مطلع شعر بسیار شبیه «${item.title}» در ${item.source} است.`;
    }
    if (normTitle.length > 6 && itemNormTitle === normTitle) {
      return `عنوان شعر با «${item.title}» در ${item.source} تکراری است.`;
    }
  }
  return null;
}

export function checkPersianSpellingBasics(text: string): string[] {
  const notes: string[] = [];
  if (/\u064a/.test(text)) notes.push('وجود حرف «ي» عربی؛ پیشنهاد می‌شود با «ی» فارسی جایگزین شود.');
  if (/\u0643/.test(text)) notes.push('وجود حرف «ك» عربی؛ پیشنهاد می‌شود با «ک» فارسی جایگزین شود.');
  if (/ {2,}/.test(text)) notes.push('فاصله‌های متوالی اضافی در متن دیده می‌شود.');
  if (/\bمی\s+(روم|رود|شود|کنم|کند|گوید|ماند|دارد)\b/.test(text)) {
    notes.push('برخی فعل‌های پیشوندی با فاصله کامل نوشته شده‌اند؛ استفاده از نیم‌فاصله دقیق‌تر است.');
  }
  return notes;
}

export function buildIdempotencyKey(agentId: AiAgentId, title: string, instruction: string): string {
  const seed = `${agentId}|${normalizePersianText(title).slice(0, 60)}|${normalizePersianText(instruction).slice(0, 90)}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${agentId}_${(hash >>> 0).toString(16)}`;
}

export interface PlannedTaskDraft {
  agentId: AiAgentId;
  title: string;
  instruction: string;
  accessLevel: AiAccessLevel;
}

export function planTasksFromCommandFallback(command: string): PlannedTaskDraft[] {
  const clean = normalizePersianText(command);
  const drafts: PlannedTaskDraft[] = [];

  if (clean.includes('پادکست') || clean.includes('رادیو')) {
    drafts.push({
      agentId: 'radio',
      title: 'طراحی و برنامه‌ریزی محتوای رادیو و پادکست',
      instruction: command,
      accessLevel: 2,
    });
  }
  if (clean.includes('یوتوب') || clean.includes('ویدیو') || clean.includes('ویدئو') || clean.includes('کوتاه') || clean.includes('شورت')) {
    drafts.push({
      agentId: 'youtube',
      title: 'تولید سناریو و بسته انتشار ویدیوهای کوتاه یوتوب',
      instruction: command,
      accessLevel: 2,
    });
  }
  if (clean.includes('اینستاگرام') || clean.includes('کاروسل') || clean.includes('ریلز') || clean.includes('تقویم')) {
    drafts.push({
      agentId: 'instagram',
      title: 'تنظیم تقویم و بسته محتوایی اینستاگرام',
      instruction: command,
      accessLevel: 2,
    });
  }
  if (clean.includes('تلگرام') || clean.includes('کانال')) {
    drafts.push({
      agentId: 'telegram',
      title: 'آماده‌سازی پیام‌های کانال رسمی تلگرام',
      instruction: command,
      accessLevel: 2,
    });
  }
  if (clean.includes('سئو') || clean.includes('گوگل') || clean.includes('کلیدواژه') || clean.includes('کلمه کلیدی')) {
    drafts.push({
      agentId: 'seo',
      title: 'بررسی سئو و پیشنهاد اصلاحات اولویت‌دار',
      instruction: command,
      accessLevel: 1,
    });
  }
  if (clean.includes('شعر') || clean.includes('اشعار') || clean.includes('شاعر') || clean.includes('حافظ') || clean.includes('سعدی')) {
    drafts.push({
      agentId: 'lyrics',
      title: 'پیشنهاد و پایش حقوقی اشعار جدید برای مخزن',
      instruction: command,
      accessLevel: 2,
    });
  }
  if (clean.includes('چالش') || clean.includes('جامعه') || clean.includes('کاربر') || clean.includes('استعداد')) {
    drafts.push({
      agentId: 'community',
      title: 'برنامه‌ریزی تعامل و چالش‌های جامعه نوا',
      instruction: command,
      accessLevel: 1,
    });
  }
  if (drafts.length === 0 || clean.includes('ایده') || clean.includes('مقاله') || clean.includes('تحلیل') || clean.includes('عملکرد')) {
    drafts.push({
      agentId: 'content',
      title: clean.includes('تحلیل') || clean.includes('عملکرد') ? 'تهیه گزارش تحلیل عملکرد محتوا' : 'ایده‌پردازی و نگارش محتوای موسیقی نوا',
      instruction: command,
      accessLevel: 1,
    });
  }

  return drafts.slice(0, 4);
}

/** چک‌لیست ثابت بر اساس پیکربندی شناخته‌شده کد و شمارش داخلی؛ بررسی زنده سایت یا GSC نیست. */
export function buildLiveSeoAudit(params: {
  origin: string;
  approvedTracksCount: number;
  publishedEpisodesCount: number;
  gscConnected: boolean;
}): SeoAuditReport {
  const origin = (params.origin || 'https://studionava.ir').replace(/\/+$/, '');
  const sitemapUrlCount = 5 + Math.min(200, params.approvedTracksCount) + params.publishedEpisodesCount;

  const checks: SeoCheckItem[] = [
    {
      id: 'meta-core',
      label: 'عنوان و توضیحات اصلی فارسی',
      status: 'ok',
      detail: 'در پیکربندی شناخته‌شده کد، عنوان و توضیحات فارسی و جهت راست‌به‌چپ تعریف شده‌اند؛ این چک‌لیست صفحه زنده را واکشی نمی‌کند.',
    },
    {
      id: 'social-cards',
      label: 'کارت اشتراک‌گذاری شبکه‌ها',
      status: 'ok',
      detail: 'در پیکربندی شناخته‌شده کد، تگ‌های تصویر، عنوان و توضیح برای اشتراک‌گذاری تعریف شده‌اند.',
    },
    {
      id: 'schema-jsonld',
      label: 'داده‌های ساختاریافته',
      status: 'ok',
      detail: 'در پیکربندی شناخته‌شده کد، داده ساختاریافته برنامه وب و پادکست تعریف شده است.',
    },
    {
      id: 'robots-sitemap',
      label: 'نقشه سایت و فایل راهنمای خزنده‌ها',
      status: 'ok',
      detail: `برآورد داخلی چک‌لیست حدود ${sitemapUrlCount} نشانی است؛ نقشه سایت زنده در این بررسی واکشی نشده است.`,
    },
    {
      id: 'rss-feed',
      label: 'خوراک استاندارد پادکست',
      status: 'ok',
      detail: 'نشانی خوراک پادکست در پیکربندی شناخته‌شده کد معرفی شده است؛ محتوای زنده فید در این چک‌لیست بررسی نمی‌شود.',
    },
    {
      id: 'spa-routes',
      label: 'ساختار نشانی صفحات داخلی',
      status: 'warning',
      detail: 'بخشی از صفحات داخلی از پارامتر نشانی استفاده می‌کنند که نسبت به مسیرهای مستقل قدرت سئوی کمتری دارد.',
      recommendation: 'برای مقالات آموزشی، صفحه اختصاصی هر پادکست و معرفی شاعران، مسیرهای مستقل و متای اختصاصی ایجاد کنید.',
    },
    {
      id: 'episode-depth',
      label: 'حجم محتوای متنی قابل ایندکس',
      status: params.publishedEpisodesCount >= 3 ? 'ok' : 'warning',
      detail: `تعداد قسمت‌های منتشرشده پادکست با متن گفتار: ${params.publishedEpisodesCount}`,
      recommendation: 'انتشار منظم قسمت‌های رادیو همراه متن کامل گفتار و مقالات آموزشی، ترافیک جست‌وجوی ارگانیک را رشد می‌دهد.',
    },
    {
      id: 'gsc',
      label: 'اتصال به سرچ کنسول گوگل',
      status: params.gscConnected ? 'warning' : 'missing',
      detail: params.gscConnected
        ? 'کلیدهای سرچ کنسول روی سرور ثبت شده‌اند، اما این پنل هیچ فراخوانی واقعی به GSC انجام نمی‌دهد و داده کلیک/رتبه نمایش نمی‌دهد.'
        : 'کلید سرچ کنسول ثبت نشده و این گزارش فقط چک‌لیست ثابت پیکربندی و شمارش داخلی است.',
      recommendation: 'برای داده واقعی کلیک و رتبه، اتصال API سرچ کنسول باید جداگانه پیاده‌سازی و با یک فراخوانی موفق آزموده شود.',
    },
  ];

  const okCount = checks.filter((c) => c.status === 'ok').length;
  const score = Math.round((okCount / checks.length) * 100);

  return {
    siteOrigin: origin,
    checkedAt: new Date().toISOString(),
    score,
    gscConnected: params.gscConnected,
    sitemapUrlCount,
    checks,
    keywordOpportunities: [
      'آموزش آواز سنتی و پاپ آنلاین',
      'تمرین نفس دیافراگمی و گرم کردن صدا',
      'تست هوش مصنوعی صدا و گام خوانندگی',
      'دکلمه شعر فارسی و متن آماده گویندگی',
      'فال حافظ با تفسیر و خوانش صوتی',
      'آشنایی با سازهای ایرانی تار، سه‌تار و سنتور',
    ],
    weakPages: [
      {
        path: '/?tab=radio',
        issue: 'تکیه بر پارامتر نشانی برای صفحه رادیو و قسمت‌ها',
        fix: 'افزودن مسیر مستقل برای هر قسمت پادکست همراه عنوان و توضیح اختصاصی',
      },
      {
        path: '/?fun=hafez',
        issue: 'نبود صفحه توضیحی مستقل درباره غزل‌ها و خوانش صوتی',
        fix: 'تولید متن معرفی کوتاه و لینک‌سازی داخلی به اجراهای مرتبط کاربران',
      },
    ],
  };
}

// ============================================================================
// NAVA GROWTH ENGINE — Shared Types, Scoring & Anti-Fraud Helpers
// ============================================================================

export type GrowthOpportunityCategory =
  | 'directory'
  | 'startup'
  | 'blog'
  | 'forum'
  | 'media'
  | 'podcast'
  | 'community';

export type GrowthOpportunityStatus =
  | 'discovered'
  | 'contacted'
  | 'approved'
  | 'published'
  | 'measured'
  | 'declined';

export type GrowthCostType = 'free' | 'low_cost' | 'paid';

export type OutreachRole = 'instructor' | 'vocalist' | 'instrumentalist' | 'creator' | 'media';

export type OutreachStatus =
  | 'identified'
  | 'drafted'
  | 'awaiting_approval'
  | 'contacted'
  | 'replied'
  | 'partnered'
  | 'closed';

export type OutreachConsentStatus = 'pending' | 'opted_in' | 'declined';

export type GrowthCampaignStatus = 'draft' | 'awaiting_approval' | 'approved' | 'active' | 'paused' | 'completed';

export type GrowthSocialChannel = 'instagram' | 'youtube' | 'telegram';

export type GrowthEventType = 'visit' | 'signup' | 'activation' | 'return';

export type GrowthReferralStatus = 'clicked' | 'registered' | 'activated' | 'flagged_fraud';

export interface GrowthCampaign {
  id: string;
  name: string;
  channel: string;
  objective: string;
  utmCampaign: string;
  budgetLimitTomans: number;
  spentTomans: number;
  status: GrowthCampaignStatus;
  approvalRequired: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface PromotionOpportunity {
  id: string;
  title: string;
  sourceUrl: string;
  category: GrowthOpportunityCategory;
  audienceFit: number; // 1..10
  authority: number; // 1..10
  costType: GrowthCostType;
  estimatedReach: number; // 1..10
  score: number; // 0..100
  tailoredPitch: string;
  status: GrowthOpportunityStatus;
  resultNote: string;
  antiSpamChecked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface OutreachContact {
  id: string;
  name: string;
  role: OutreachRole;
  publicContactChannel: string;
  contactHandleOrUrl: string;
  audienceNote: string;
  tailoredMessage: string;
  consentStatus: OutreachConsentStatus;
  status: OutreachStatus;
  followUpDate: string | null;
  lastOutcome: string;
  createdAt: string;
  updatedAt: string;
}

export interface GrowthSocialDraft {
  id: string;
  sourceKind: 'site' | 'radio' | 'podcast' | 'challenge';
  sourceTitle: string;
  channel: GrowthSocialChannel;
  title: string;
  caption: string;
  hashtags: string[];
  thumbnailHint: string;
  contentHash: string;
  scheduledDate: string | null;
  status: 'draft' | 'awaiting_approval' | 'approved' | 'rejected' | 'published' | 'published_manual';
  duplicateWarning: string | null;
  createdAt: string;
}

export interface GrowthReferralRecord {
  id: string;
  referrerUserId: string;
  referrerCode: string;
  referredUserId: string;
  status: GrowthReferralStatus;
  fraudReason: string | null;
  pointsAwarded: number;
  createdAt: string;
}

export interface GrowthAttributionEvent {
  id: string;
  eventType: GrowthEventType;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  referralCode: string;
  path: string;
  userId: string | null;
  createdAt: string;
}

export interface GrowthReportRecord {
  id: string;
  period: 'daily' | 'weekly';
  headline: string;
  summary: string;
  nextActions: string[];
  metricsSnapshot: {
    visits: number;
    signups: number;
    activations: number;
    returns: number;
    validReferrals: number;
    opportunitiesPublished: number;
    partneredOutreach: number;
  };
  createdAt: string;
}

export interface AmbassadorSummary {
  userId: string;
  displayName: string;
  referralCode: string;
  tierLabel: string;
  totalReferred: number;
  activatedCount: number;
  flaggedCount: number;
  points: number;
}

export interface GrowthAttributionRow {
  key: string;
  visits: number;
  signups: number;
  activations: number;
  returns: number;
}

export interface GrowthDashboardResponse {
  campaigns: GrowthCampaign[];
  opportunities: PromotionOpportunity[];
  outreach: OutreachContact[];
  socialDrafts: GrowthSocialDraft[];
  referrals: GrowthReferralRecord[];
  ambassadors: AmbassadorSummary[];
  reports: GrowthReportRecord[];
  attributionBySource: GrowthAttributionRow[];
  attributionByCampaign: GrowthAttributionRow[];
  totals: {
    visits: number;
    signups: number;
    activations: number;
    returns: number;
    totalUsers: number;
    validReferrals: number;
    flaggedReferrals: number;
    totalBudgetTomans: number;
    totalSpentTomans: number;
    opportunitiesCount: number;
    opportunitiesPublished: number;
    partneredOutreach: number;
  };
  integrations: {
    telegram: boolean;
    youtube: boolean;
    instagram: boolean;
    gsc: boolean;
    gemini: boolean;
  };
}

export const OPPORTUNITY_CATEGORY_LABELS: Record<GrowthOpportunityCategory, string> = {
  directory: 'دایرکتوری سایت و اپلیکیشن',
  startup: 'معرفی استارتاپ',
  blog: 'وبلاگ تخصصی',
  forum: 'انجمن موسیقی',
  media: 'رسانه و نشریه',
  podcast: 'پادکست مرتبط',
  community: 'گروه و جامعه موسیقی',
};

export const OPPORTUNITY_STATUS_LABELS: Record<GrowthOpportunityStatus, string> = {
  discovered: 'کشف‌شده',
  contacted: 'تماس گرفته شده (ثبت دستی)',
  approved: 'تاییدشده',
  published: 'منتشرشده (ثبت دستی)',
  measured: 'نتیجه‌گیری‌شده (ثبت دستی)',
  declined: 'رد یا انصراف',
};

export const COST_TYPE_LABELS: Record<GrowthCostType, string> = {
  free: 'رایگان',
  low_cost: 'کم‌هزینه',
  paid: 'پولی (نیازمند سقف بودجه)',
};

export const OUTREACH_ROLE_LABELS: Record<OutreachRole, string> = {
  instructor: 'مدرس موسیقی یا آواز',
  vocalist: 'خواننده',
  instrumentalist: 'نوازنده',
  creator: 'تولیدکننده محتوا',
  media: 'رسانه و پادکست',
};

export const OUTREACH_STATUS_LABELS: Record<OutreachStatus, string> = {
  identified: 'شناسایی‌شده',
  drafted: 'پیش‌نویس آماده',
  awaiting_approval: 'منتظر تایید مدیر',
  contacted: 'ارسال‌شده (ثبت دستی)',
  replied: 'پاسخ دریافت شده (ثبت دستی)',
  partnered: 'همکاری فعال (ثبت دستی)',
  closed: 'بسته‌شده',
};

export const CAMPAIGN_STATUS_LABELS: Record<GrowthCampaignStatus, string> = {
  draft: 'پیش‌نویس',
  awaiting_approval: 'منتظر تایید بودجه',
  approved: 'بودجه تأییدشده (تبلیغی اجرا نشده)',
  active: 'فعال (ثبت دستی؛ تبلیغی اجرا نمی‌شود)',
  paused: 'متوقف (ثبت دستی)',
  completed: 'تکمیل‌شده (ثبت دستی)',
};

export const INITIAL_DISCOVERY_SOURCES: Array<{
  title: string;
  sourceUrl: string;
  category: GrowthOpportunityCategory;
  audienceFit: number;
  authority: number;
  costType: GrowthCostType;
  estimatedReach: number;
  resultNote: string;
}> = [
  {
    title: 'معرفی در دایرکتوری‌های فارسی استارتاپ و اپلیکیشن‌های وب',
    sourceUrl: 'https://studionava.ir/',
    category: 'directory',
    audienceFit: 7,
    authority: 7,
    costType: 'free',
    estimatedReach: 6,
    resultNote: 'فرصت پایه برای بررسی دستی و ثبت لینک رسمی و شفاف با توضیح اصیل نوا.',
  },
  {
    title: 'همکاری با وبلاگ‌ها و رسانه‌های آموزش موسیقی و آواز فارسی',
    sourceUrl: 'https://studionava.ir/?tab=radio',
    category: 'media',
    audienceFit: 9,
    authority: 8,
    costType: 'free',
    estimatedReach: 8,
    resultNote: 'معرفی ابزار تحلیل رایگان صدا و رادیو نوا به‌عنوان منبع کمکی برای هنرجویان.',
  },
  {
    title: 'پادکست‌های تخصصی موسیقی ایرانی و ادبیات معاصر',
    sourceUrl: 'https://studionava.ir/api/radio/rss.xml',
    category: 'podcast',
    audienceFit: 9,
    authority: 7,
    costType: 'free',
    estimatedReach: 7,
    resultNote: 'پیشنهاد گفت‌وگو یا معرفی متقابل با خوراک رسمی رادیو نوا.',
  },
];

export function computeOpportunityScore(
  audienceFit: number,
  authority: number,
  costType: GrowthCostType,
  estimatedReach: number
): number {
  const fit = Math.max(1, Math.min(10, Number(audienceFit) || 5));
  const auth = Math.max(1, Math.min(10, Number(authority) || 5));
  const reach = Math.max(1, Math.min(10, Number(estimatedReach) || 5));
  const costBonus = costType === 'free' ? 10 : costType === 'low_cost' ? 6 : 2;
  // Weighted: audience fit 40%, authority 25%, reach 25%, cost efficiency 10%
  return Math.round(fit * 4 + auth * 2.5 + reach * 2.5 + costBonus);
}

export function sanitizeUtmValue(raw: unknown, fallback = ''): string {
  const clean = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  return clean || fallback;
}

export function deriveReferralCode(userId: string): string {
  const input = String(userId || 'nava').trim();
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const token = (hash >>> 0).toString(36).toUpperCase().padStart(6, '0').slice(-6);
  return `NV-${token}`;
}

export function computeContentHash(text: string): string {
  const norm = normalizePersianText(text);
  let hash = 2166136261;
  for (let i = 0; i < norm.length; i += 1) {
    hash ^= norm.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function getAmbassadorTier(points: number): string {
  if (points >= 250) return 'سفیر ارشد نوا';
  if (points >= 100) return 'سفیر طلایی';
  if (points >= 40) return 'سفیر همراه';
  return 'عضو دعوت‌کننده';
}

// ============================================================================
// NAVA VOICE COMMANDER — Modular Voice Session, Orchestration & Safety Types
// ============================================================================

export type VoiceCommanderState =
  | 'ready'
  | 'listening'
  | 'transcribing'
  | 'analyzing'
  | 'executing'
  | 'speaking'
  | 'completed'
  | 'attention';

export type VoiceAssistantName = 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';

export type VoiceDetailLevel = 'concise' | 'balanced' | 'detailed';

export type VoiceLanguage = 'fa-IR' | 'en-US';

export type VoiceDomainId =
  | 'content'
  | 'radio'
  | 'podcast'
  | 'youtube'
  | 'instagram'
  | 'telegram'
  | 'seo'
  | 'growth'
  | 'promotion_hunter'
  | 'outreach'
  | 'lyrics'
  | 'community'
  | 'analytics';

export type VoiceActionType =
  | 'status_report'
  | 'create_tasks'
  | 'stop_task'
  | 'continue_task'
  | 'clarify'
  | 'create_calendar_entry'
  | 'sensitive_confirmation';

export interface VoicePendingConfirmation {
  id: string;
  sessionId: string;
  kind: 'financial_budget' | 'public_publish' | 'permanent_delete' | 'sensitive_change';
  title: string;
  summary: string;
  accessLevel: AiAccessLevel;
  payload: Record<string, unknown>;
  status: 'pending' | 'confirmed' | 'cancelled';
  approvalId: string | null;
  createdAt: string;
  decidedAt: string | null;
}

export interface VoiceTurnRecord {
  id: string;
  role: 'admin' | 'manager';
  text: string;
  spokenSummary: string;
  state: VoiceCommanderState;
  domains: VoiceDomainId[];
  createdTaskIds: string[];
  actionType: VoiceActionType;
  confirmationId: string | null;
  createdAt: string;
}

export interface VoiceSessionRecord {
  id: string;
  title: string;
  language: VoiceLanguage;
  contextSummary: string;
  activeDomain: VoiceDomainId | null;
  referencedTaskId: string | null;
  turns: VoiceTurnRecord[];
  pendingConfirmations: VoicePendingConfirmation[];
  createdAt: string;
  updatedAt: string;
}

export interface VoicePreferences {
  voiceName: VoiceAssistantName;
  speechRate: number; // 0.8 .. 1.4
  detailLevel: VoiceDetailLevel;
  language: VoiceLanguage;
  voiceReplyEnabled: boolean;
  enabled: boolean;
  sttMode: 'auto' | 'server' | 'browser';
}

export interface VoiceProvidersStatus {
  geminiStt: boolean;
  geminiTts: boolean;
  geminiOrchestrator: boolean;
  browserFallback: boolean;
}

export interface VoiceCommanderCommandResponse {
  session: VoiceSessionRecord;
  replyText: string;
  spokenSummary: string;
  state: VoiceCommanderState;
  actionType: VoiceActionType;
  domains: VoiceDomainId[];
  createdTaskIds: string[];
  cancelledTaskIds: string[];
  pendingConfirmation: VoicePendingConfirmation | null;
  providers: VoiceProvidersStatus;
  error?: string;
}

export const VOICE_STATE_META: Record<
  VoiceCommanderState,
  { label: string; hint: string; badgeClass: string; orbClass: string }
> = {
  ready: {
    label: 'آماده دریافت دستور',
    hint: 'برای شروع مکالمه صوتی، دکمه میکروفون را بزنید.',
    badgeClass: 'bg-[#292131] border-[#382D42] text-[#F7F3FA]',
    orbClass: 'from-[#9B6BE0]/30 to-[#D66BA6]/20 border-[#9B6BE0]/50',
  },
  listening: {
    label: 'در حال گوش دادن',
    hint: 'صحبت کنید؛ میکروفون فقط با اجازه شما فعال است.',
    badgeClass: 'bg-rose-500/20 border-rose-500/40 text-rose-200',
    orbClass: 'from-rose-500/45 to-[#D66BA6]/40 border-rose-400',
  },
  transcribing: {
    label: 'در حال تشخیص گفتار',
    hint: 'گفتار شما به متن فارسی تبدیل می‌شود.',
    badgeClass: 'bg-amber-500/20 border-amber-500/40 text-amber-200',
    orbClass: 'from-amber-500/35 to-[#9B6BE0]/35 border-amber-400',
  },
  analyzing: {
    label: 'در حال تحلیل دستور',
    hint: 'در حال بررسی منظور و حافظه مکالمه جاری.',
    badgeClass: 'bg-[#9B6BE0]/25 border-[#9B6BE0]/50 text-[#F0A7C8]',
    orbClass: 'from-[#9B6BE0]/45 to-indigo-500/35 border-[#9B6BE0]',
  },
  executing: {
    label: 'در حال اجرای وظیفه',
    hint: 'دستور به زیرایجنت تخصصی سپرده شد.',
    badgeClass: 'bg-sky-500/20 border-sky-500/40 text-sky-200',
    orbClass: 'from-sky-500/40 to-[#9B6BE0]/40 border-sky-400',
  },
  speaking: {
    label: 'در حال پاسخ‌گویی صوتی',
    hint: 'در حال پخش پاسخ صوتی مدیر هوشمند.',
    badgeClass: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200',
    orbClass: 'from-emerald-500/40 to-[#9B6BE0]/35 border-emerald-400',
  },
  completed: {
    label: 'تکمیل عملیات',
    hint: 'نتیجه واقعی در تاریخچه و صف وظایف ثبت شد.',
    badgeClass: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
    orbClass: 'from-emerald-500/25 to-[#9B6BE0]/25 border-emerald-400/60',
  },
  attention: {
    label: 'خطا یا نیاز به تأیید مدیر',
    hint: 'لطفاً پیام یا درخواست تأیید زیر را داخل پنل بررسی کنید.',
    badgeClass: 'bg-amber-500/20 border-amber-500/45 text-amber-200',
    orbClass: 'from-amber-500/35 to-rose-500/35 border-amber-400',
  },
};

export const VOICE_PERSONAS: ReadonlyArray<{
  id: VoiceAssistantName;
  label: string;
  tone: string;
}> = [
  { id: 'Kore', label: 'کُره (روشن و حرفه‌ای)', tone: 'واضح، متین و مناسب گزارش مدیریتی' },
  { id: 'Zephyr', label: 'زفیر (آرام و صمیمی)', tone: 'گرم و روان برای مکالمه پیوسته' },
  { id: 'Puck', label: 'پاک (پرانرژی)', tone: 'پویا و سریع برای ایده‌پردازی محتوا' },
  { id: 'Charon', label: 'شارون (عمیق و رسمی)', tone: 'آهنگ آرام و رسمی برای جمع‌بندی' },
  { id: 'Fenrir', label: 'فنریر (مصمم)', tone: 'قاطع و مستقیم برای فرمان‌های اجرایی' },
];

export const VOICE_DOMAIN_META: Record<
  VoiceDomainId,
  { label: string; agentId: AiAgentId }
> = {
  content: { label: 'مدیر محتوا', agentId: 'content' },
  radio: { label: 'مدیر رادیو', agentId: 'radio' },
  podcast: { label: 'مدیر پادکست', agentId: 'radio' },
  youtube: { label: 'مدیر یوتوب', agentId: 'youtube' },
  instagram: { label: 'مدیر اینستاگرام', agentId: 'instagram' },
  telegram: { label: 'مدیر تلگرام', agentId: 'telegram' },
  seo: { label: 'مدیر سئو', agentId: 'seo' },
  growth: { label: 'موتور رشد', agentId: 'content' },
  promotion_hunter: { label: 'شکارچی فرصت معرفی', agentId: 'content' },
  outreach: { label: 'ایجنت همکاری‌ها', agentId: 'community' },
  lyrics: { label: 'مدیر اشعار', agentId: 'lyrics' },
  community: { label: 'مدیر جامعه', agentId: 'community' },
  analytics: { label: 'ایجنت تحلیل', agentId: 'seo' },
};

export const DEFAULT_VOICE_PREFERENCES: VoicePreferences = {
  voiceName: 'Kore',
  speechRate: 1.0,
  detailLevel: 'balanced',
  language: 'fa-IR',
  voiceReplyEnabled: true,
  enabled: true,
  sttMode: 'auto',
};

export const VOICE_COMMAND_EXAMPLES: readonly string[] = [
  'نوا، پنج برنامه آموزشی درباره خوانندگی تولید کن.',
  'نوا، آرشیوهای موسیقی دارای مجوز آزاد را پیدا کن.',
  'نوا، سه گفت‌وگوی دو نفره درباره موسیقی ایرانی بساز.',
  'نوا، برنامه‌های صوتی جدید را از نظر نویز بررسی کن.',
  'نوا، جدول پخش فردا را با محتوای متنوع آماده کن.',
  'نوا، از محتوای تاییدشده یک برنامه رادیویی دو ساعته بساز.',
  'نوا، برای صفحه اینستاگرام نوا یک ریلز آموزشی آماده کن.',
  'نوا، پنج فرصت جدید برای معرفی سایت در انجمن‌های موسیقی پیدا کن.',
  'نوا، وضعیت بازدید سایت و سئو را بررسی کن و گزارش بده.',
];

export interface DetectedSensitiveIntent {
  kind: VoicePendingConfirmation['kind'];
  accessLevel: AiAccessLevel;
  title: string;
  summary: string;
  detectedBudgetTomans?: number;
}

export function detectSensitiveVoiceIntent(rawText: string): DetectedSensitiveIntent | null {
  const norm = normalizePersianText(rawText);
  if (!norm) return null;

  // Level 3: permanent delete
  if (
    /(حذف|پاک کردن|پاک کن|از بین ببر|نابود)/.test(norm) &&
    /(دایمی|کامل|همه|تاریخچه|پایگاه|دیتابیس|کاربران|اشعار|اکانت|محتوا|اطلاعات)/.test(norm)
  ) {
    return {
      kind: 'permanent_delete',
      accessLevel: 3,
      title: 'درخواست حذف دائمی اطلاعات',
      summary: 'این عملیات غیرقابل بازگشت است و فقط با تأیید ویژه داخل پنل مدیریت انجام می‌شود.',
    };
  }

  // Level 2/3: financial budget / ad spend
  const amountMatch = norm.match(/(\d[\d,]*)\s*(دلار|تومان|میلیون|هزار)/);
  if (
    /(بودجه|تبلیغ|تبلیغات|کمپین پولی|هزینه|پرداخت|شارژ|اسپانسر)/.test(norm) &&
    (amountMatch || /(دلار|تومان|پولی|هزینه دار)/.test(norm))
  ) {
    const rawNum = amountMatch ? Number(amountMatch[1].replace(/,/g, '')) : 0;
    const unit = amountMatch ? amountMatch[2] : '';
    const tomans =
      unit === 'دلار' ? rawNum * 90000 : unit === 'میلیون' ? rawNum * 1000000 : unit === 'هزار' ? rawNum * 1000 : rawNum;
    return {
      kind: 'financial_budget',
      accessLevel: 2,
      title: 'درخواست اجرای کمپین دارای بودجه مالی',
      summary: amountMatch
        ? `مبلغ پیشنهادی تشخیص داده‌شده: ${amountMatch[1]} ${unit}. اجرا منوط به تأیید صریح داخل پنل است.`
        : 'این دستور شامل تعهد مالی است و فقط با تأیید داخل پنل اجرا می‌شود.',
      detectedBudgetTomans: tomans > 0 ? Math.round(tomans) : undefined,
    };
  }

  // Level 2: public publish / broadcast
  if (
    /(منتشر کن|انتشار عمومی|پخش کن|ارسال همگانی|همین الان منتشر|پست کن)/.test(norm) &&
    /(یوتیوب|یوتوب|اینستاگرام|تلگرام|رادیو|سایت|عمومی|همه کاربران)/.test(norm)
  ) {
    return {
      kind: 'public_publish',
      accessLevel: 2,
      title: 'درخواست انتشار عمومی محتوا',
      summary: 'بر اساس سیاست امنیتی نوا، انتشار عمومی صرفاً با صدای تشخیص داده‌شده انجام نمی‌شود و نیازمند تأیید داخل پنل است.',
    };
  }

  return null;
}

export function buildVoiceFallbackDomains(rawText: string): VoiceDomainId[] {
  const norm = normalizePersianText(rawText);
  const found: VoiceDomainId[] = [];
  const push = (d: VoiceDomainId) => {
    if (!found.includes(d)) found.push(d);
  };
  if (/سئو|گوگل|رتبه|ایندکس|کلمه کلیدی|seo/.test(norm)) push('seo');
  if (/رادیو|پخش|آنتن|اپیزود رادیو|جدول پخش|نویز|مجوز|آرشیو|radio/.test(norm)) push('radio');
  if (/پادکست|اپیزود|قسمت|گفت و گو|گفتگو|میزگرد|podcast/.test(norm)) push('podcast');
  if (/یوتیوب|یوتوب|ویدیو کوتاه|شورت|youtube|shorts/.test(norm)) push('youtube');
  if (/اینستاگرام|ریلز|کپشن|استوری|studio4nava|instagram/.test(norm)) push('instagram');
  if (/تلگرام|کانال تلگرام|telegram/.test(norm)) push('telegram');
  if (/فرصت|انجمن|دایرکتوری|بک لینک|معرفی سایت/.test(norm)) push('promotion_hunter');
  if (/همکاری|مدرس|خواننده|نوازنده|مخاطب|استادان|outreach/.test(norm)) push('outreach');
  if (/کمپین|رشد|بازاریابی|جذب|سفیر|دعوت|growth/.test(norm)) push('growth');
  if (/شعر|اشعار|حافظ|مولانا|غزل|دکلمه/.test(norm)) push('lyrics');
  if (/جامعه|کاربر|پروفایل|کامنت|گزارش تخلف|community/.test(norm)) push('community');
  if (/بازدید|آمار|تحلیل|عملکرد|گزارش|وضعیت|analytics/.test(norm)) push('analytics');
  if (/محتوا|مقاله|آموزش|تقویم|خوانندگی|آواز|صدا|content/.test(norm)) push('content');
  if (found.length === 0) push('content');
  return found;
}


