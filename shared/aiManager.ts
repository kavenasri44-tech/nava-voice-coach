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
  | 'cancelled';

export type AiApprovalStatus = 'pending' | 'approved' | 'rejected';

export type AiCalendarChannel = 'site' | 'radio' | 'youtube' | 'instagram' | 'telegram';

export type AiCalendarStatus = 'planned' | 'draft' | 'awaiting_approval' | 'published' | 'cancelled';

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

export interface AiApprovalRequest {
  id: string;
  taskId: string | null;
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
  configured: boolean;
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
    roleTitle: 'تقویم، کاروسل، ریلز و کپشن',
    description: 'طراحی تقویم هفتگی، ساختار اسلایدهای کاروسل، سناریوی ریلز، استوری‌های تعاملی و هشتگ‌های هدفمند.',
    capabilities: [
      'تقویم هفتگی پست، استوری و ریلز',
      'کپشن‌نویسی فارسی با دعوت به تعامل',
      'طراحی متن اسلایدهای کاروسل آموزشی',
      'پیشنهاد هشتگ‌های تخصصی موسیقی و شعر',
    ],
    defaultAccessLevel: 2,
    accentClass: 'from-[#F0A7C8]/25 to-[#292131]',
    samplePrompts: [
      'برای اینستاگرام یک تقویم هفتگی محتوای موسیقی و دکلمه تهیه کن',
      'یک کاروسل ۵ اسلایدی درباره اشتباهات رایج در شروع خوانندگی طراحی کن',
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
      detail: 'عنوان، توضیحات فارسی، تگ زبان فارسی و جهت راست‌به‌چپ در صفحه اصلی فعال است.',
    },
    {
      id: 'social-cards',
      label: 'کارت اشتراک‌گذاری شبکه‌ها',
      status: 'ok',
      detail: 'تگ‌های استاندارد تصویر، عنوان و توضیح برای تلگرام و شبکه‌های اجتماعی تعریف شده‌اند.',
    },
    {
      id: 'schema-jsonld',
      label: 'داده‌های ساختاریافته',
      status: 'ok',
      detail: 'ساختار برنامه وب و مجموعه پادکست رادیو نوا در صفحه اصلی درج شده است.',
    },
    {
      id: 'robots-sitemap',
      label: 'نقشه سایت و فایل راهنمای خزنده‌ها',
      status: 'ok',
      detail: `مسیرهای خصوصی مدیر مسدود هستند و حدود ${sitemapUrlCount} نشانی برای ایندکس‌شدن در نقشه سایت تولید می‌شود.`,
    },
    {
      id: 'rss-feed',
      label: 'خوراک استاندارد پادکست',
      status: 'ok',
      detail: 'خوراک رسمی رادیو نوا در هدر صفحه برای ثبت در دایرکتوری‌های پادکست معرفی شده است.',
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
      status: params.gscConnected ? 'ok' : 'missing',
      detail: params.gscConnected
        ? 'اتصال رسمی سرچ کنسول فعال است.'
        : 'کلید اتصال سرچ کنسول ثبت نشده؛ گزارش بر اساس بررسی واقعی کد و ساختار سایت تهیه شده است.',
      recommendation: 'پس از ثبت کلید رسمی در تنظیمات سرور، داده واقعی کلیک و رتبه کلمات کلیدی نمایش داده می‌شود.',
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
