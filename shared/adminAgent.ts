export type AgentModerationRecommendation = 'approve' | 'review' | 'reject';
export type AgentCopyrightRisk = 'low' | 'medium' | 'high';
export type ContentSectionGroup = 'singing' | 'poetry' | 'epic' | 'media';

export interface DynamicPracticeItem {
  id: string;
  title: string;
  category: 'singing' | 'voiceover' | 'dialogue';
  sectionGroup: ContentSectionGroup;
  farsiCategory: string;
  text: string;
  author: string;
  difficulty: 'easy' | 'medium' | 'hard';
  farsiDifficulty: string;
  suggestedTempo: string;
  radioEligible: boolean;
  weekLabel?: string;
  isWeeklyPick?: boolean;
}

export interface WeeklyContentBundle {
  weekLabel: string;
  announcementText: string;
  weeklyTip: string;
  featuredChallenge: DynamicPracticeItem;
  sectionItems: DynamicPracticeItem[];
  generatedAt: string;
  publishedAt?: string;
}

export interface TrackAgentReview {
  trackId: string;
  recommendation: AgentModerationRecommendation;
  copyrightRisk: AgentCopyrightRisk;
  qualitySummary: string;
  copyrightReason: string;
  suggestedTitle: string;
  youtubeDescription: string;
  telegramCaption: string;
  hashtags: string[];
  reviewedAt: string;
  audioInspected: boolean;
}

export interface AgentWeeklyReport {
  headline: string;
  summary: string;
  highlights: string[];
  actionItems: string[];
  nextWeekIdea: string;
  generatedAt: string;
}

export interface AdminAgentState {
  reviews: Record<string, TrackAgentReview>;
  weeklyDraft: WeeklyContentBundle | null;
  lastReport: AgentWeeklyReport | null;
  lastRunAt: string;
}

export const EMPTY_AGENT_STATE: AdminAgentState = {
  reviews: {},
  weeklyDraft: null,
  lastReport: null,
  lastRunAt: '',
};

export interface VerifiedPoemEntry {
  bankId: string;
  title: string;
  author: string;
  sectionGroup: ContentSectionGroup;
  category: 'singing' | 'voiceover' | 'dialogue';
  farsiCategory: string;
  text: string;
  difficulty: 'easy' | 'medium' | 'hard';
}

// Verified authentic Persian literature & broadcast scripts so the AI agent
// selects verified texts instead of misquoting classical poets.
export const VERIFIED_POEM_BANK: VerifiedPoemEntry[] = [
  // singing
  {
    bankId: 'bank-sing-1',
    title: 'الا یا ایها الساقی - حافظ',
    author: 'حافظ شیرازی',
    sectionGroup: 'singing',
    category: 'singing',
    farsiCategory: 'آواز سنتی و غزل',
    text: 'الا یا ایها الساقی ادر کاسا و ناولها\nکه عشق آسان نمود اول ولی افتاد مشکل‌ها\nبه بوی نافه‌ای کآخر صبا زان طره بگشاید\nز تاب جعد مشکینش چه خون افتاد در دل‌ها',
    difficulty: 'hard',
  },
  {
    bankId: 'bank-sing-2',
    title: 'سلسله موی دوست - سعدی',
    author: 'سعدی شیرازی',
    sectionGroup: 'singing',
    category: 'singing',
    farsiCategory: 'آواز سنتی و تصنیف',
    text: 'سلسله موی دوست حلقه دام بلاست\nهر که در این حلقه نیست فارغ از این ماجراست\nگر بزنندم به تیغ در نظرش بی‌دریغ\nدیدن او یک نظر صد چو منش خونبهاست',
    difficulty: 'medium',
  },
  {
    bankId: 'bank-sing-3',
    title: 'بیا تا گل برافشانیم - حافظ',
    author: 'حافظ شیرازی',
    sectionGroup: 'singing',
    category: 'singing',
    farsiCategory: 'تصنیف و آواز ماهور',
    text: 'بیا تا گل برافشانیم و می در ساغر اندازیم\nفلک را سقف بشکافیم و طرحی نو دراندازیم\nاگر غم لشکر انگیزد که خون عاشقان ریزد\nمن و ساقی به هم سازیم و بنیادش براندازیم',
    difficulty: 'hard',
  },
  {
    bankId: 'bank-sing-4',
    title: 'بی‌همگان به سر شود - مولانا',
    author: 'مولانا جلال‌الدین بلخی',
    sectionGroup: 'singing',
    category: 'singing',
    farsiCategory: 'آواز عرفانی',
    text: 'بی‌همگان به سر شود بی‌تو به سر نمی‌شود\nداغ تو دارد این دلم جای دگر نمی‌شود\nدیده عقل مست تو چرخه چرخ پست تو\nگوش طرب به دست تو بی‌تو به سر نمی‌شود',
    difficulty: 'medium',
  },
  // poetry
  {
    bankId: 'bank-poet-1',
    title: 'در کوی نیکنامی - حافظ',
    author: 'حافظ شیرازی',
    sectionGroup: 'poetry',
    category: 'voiceover',
    farsiCategory: 'شعر و دکلمه کلاسیک',
    text: 'ما را به رندی افسانه کردند\nپیران جاهل شیخان گمراه\nاز دست زاهد کردیم توبه\nو از فعل عابد استغفرالله\nجان می‌فروشیم با باده نوشان\nباشد که یابیم در جمعشان راه',
    difficulty: 'medium',
  },
  {
    bankId: 'bank-poet-2',
    title: 'ابر می‌بارد - امیرخسرو دهلوی',
    author: 'امیرخسرو دهلوی',
    sectionGroup: 'poetry',
    category: 'voiceover',
    farsiCategory: 'دکلمه تغزلی',
    text: 'ابر می‌بارد و من می‌شوم از یار جدا\nچون کنم دل به چنین روز ز دلدار جدا\nابر و باران و من و یار ستاده به وداع\nمن جدا گریه کنان ابر جدا یار جدا',
    difficulty: 'easy',
  },
  {
    bankId: 'bank-poet-3',
    title: 'دوش دیدم که ملایک - حافظ',
    author: 'حافظ شیرازی',
    sectionGroup: 'poetry',
    category: 'voiceover',
    farsiCategory: 'دکلمه و خوانش ادبی',
    text: 'دوش دیدم که ملایک در میخانه زدند\nگل آدم بسرشتند و به پیمانه زدند\nساکنان حرم ستر و عفاف ملکوت\nبا من راه‌نشین باده مستانه زدند',
    difficulty: 'medium',
  },
  {
    bankId: 'bank-poet-4',
    title: 'گرچه پیرم تو شبی تنگ در آغوشم گیر - سعدی',
    author: 'سعدی شیرازی',
    sectionGroup: 'poetry',
    category: 'voiceover',
    farsiCategory: 'شعر و دکلمه احساسی',
    text: 'دیده دریا کنم و صبر به صحرا فکنم\nو اندر این کار دل خویش به دریا فکنم\nاز دل تنگ گنهکار برآرم آهی\nکآتش اندر گنه آدم و حوا فکنم',
    difficulty: 'medium',
  },
  // epic
  {
    bankId: 'bank-epic-1',
    title: 'آغاز نامه رستم و سهراب - فردوسی',
    author: 'ابوالقاسم فردوسی',
    sectionGroup: 'epic',
    category: 'voiceover',
    farsiCategory: 'حماسه و نقالی',
    text: 'اگر تندبادی برآید ز کنج\nبه خاک افکند نارسیده ترنج\nستمکاره خوانیمش ار دادگر\nهنرمند دانیمش ار بی‌هنر\nاگر مرگ دادست بیداد چیست\nز داد این همه بانگ و فریاد چیست',
    difficulty: 'hard',
  },
  {
    bankId: 'bank-epic-2',
    title: 'ستایش خرد - شاهنامه فردوسی',
    author: 'ابوالقاسم فردوسی',
    sectionGroup: 'epic',
    category: 'voiceover',
    farsiCategory: 'حماسه و شاهنامه‌خوانی',
    text: 'توانا بود هر که دانا بود\nز دانش دل پیر برنا بود\nاز این پرده برتر سخن‌گاه نیست\nز هستی مر اندیشه را راه نیست\nخرد رهنمای و خرد دلگشای\nخرد دست گیرد به هر دو سرای',
    difficulty: 'medium',
  },
  {
    bankId: 'bank-epic-3',
    title: 'بیداد و دادگری - فردوسی',
    author: 'ابوالقاسم فردوسی',
    sectionGroup: 'epic',
    category: 'voiceover',
    farsiCategory: 'نقالی و بیان حماسی',
    text: 'میفکن بد اندر جهان چون به دست\nز هر بد یکی دست یابد شکست\nچنان باش کاندر سرای سپنج\nز کار تو کس را نیاید به رنج\nکه گیتی نماند به کس پایدار\nبه نیکی شود نام تو یادگار',
    difficulty: 'medium',
  },
  // media
  {
    bankId: 'bank-media-1',
    title: 'مقدمه پادکست شبانه رادیو نوا',
    author: 'تحریریه استودیو نوا',
    sectionGroup: 'media',
    category: 'dialogue',
    farsiCategory: 'گویندگی رادیویی و پادکست',
    text: 'شب که آرام‌تر می‌شود، صداها معنای تازه‌ای می‌گیرند. اینجا جایی است که نفس، ریتم و واژه با هم یکی می‌شوند؛ فرقی نمی‌کند پشت میکروفون باشید یا کنار ساز خودتان، یک اجرای صمیمی همیشه ماندگارتر از یک اجرای بی‌نقص و سرد است.',
    difficulty: 'easy',
  },
  {
    bankId: 'bank-media-2',
    title: 'نریشن مستند صدای ماندگار',
    author: 'تحریریه استودیو نوا',
    sectionGroup: 'media',
    category: 'dialogue',
    farsiCategory: 'نریشن و مستندخوانی',
    text: 'از نخستین ضربه‌های دف در دشت‌های کهن تا نجوای آرام کمانچه در کوچه پس‌کوچه‌های شبانه، موسیقی و کلام همیشه حافظه زنده یک سرزمین بوده‌اند. امشب گوش بسپاریم به صداهایی که از دل برخاسته‌اند و بر جان می‌نشینند.',
    difficulty: 'medium',
  },
  {
    bankId: 'bank-media-3',
    title: 'مونولوگ صمیمی درباره شروع تازه',
    author: 'تحریریه استودیو نوا',
    sectionGroup: 'media',
    category: 'dialogue',
    farsiCategory: 'پادکست انگیزشی و بیان',
    text: 'بیشتر ما منتظر لحظه‌ای هستیم که همه‌چیز کامل باشد؛ میکروفون بهتر، اتاق آرام‌تر یا اعتمادبه‌نفس بیشتر. اما حقیقت این است که بهترین تمرین، همان تمرینی است که همین امروز ضبط می‌کنی و با گوش خودت صدای رشدت را می‌شنوی.',
    difficulty: 'easy',
  },
];

function cleanStr(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.replace(/\s+/g, ' ').trim().slice(0, maxLen) || fallback;
}

function cleanMultiline(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.replace(/\r\n/g, '\n').trim().slice(0, maxLen) || fallback;
}

export function sanitizeDynamicPracticeItem(
  raw: unknown,
  fallbackSection: ContentSectionGroup = 'poetry',
  weekLabel = ''
): DynamicPracticeItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const title = cleanStr(o.title, 120);
  const text = cleanMultiline(o.text, 1200);
  if (title.length < 3 || text.length < 20) return null;

  const sectionGroup: ContentSectionGroup =
    o.sectionGroup === 'singing' ||
    o.sectionGroup === 'poetry' ||
    o.sectionGroup === 'epic' ||
    o.sectionGroup === 'media'
      ? o.sectionGroup
      : fallbackSection;

  const category: 'singing' | 'voiceover' | 'dialogue' =
    o.category === 'singing' || o.category === 'dialogue' || o.category === 'voiceover'
      ? o.category
      : sectionGroup === 'singing'
        ? 'singing'
        : sectionGroup === 'media'
          ? 'dialogue'
          : 'voiceover';

  const difficulty: 'easy' | 'medium' | 'hard' =
    o.difficulty === 'easy' || o.difficulty === 'hard' ? o.difficulty : 'medium';

  return {
    id: cleanStr(o.id, 80, `weekly-${sectionGroup}-${Date.now()}`),
    title,
    category,
    sectionGroup,
    farsiCategory: cleanStr(o.farsiCategory, 60, 'منتخب هفته نوا'),
    text,
    author: cleanStr(o.author, 80, 'ادبیات فارسی'),
    difficulty,
    farsiDifficulty: cleanStr(
      o.farsiDifficulty,
      80,
      difficulty === 'hard' ? 'پیشرفته' : difficulty === 'easy' ? 'آسان' : 'متوسط'
    ),
    suggestedTempo: cleanStr(o.suggestedTempo, 120, 'آرام، شمرده و با تنفس دیافراگمی'),
    radioEligible: true,
    weekLabel: cleanStr(o.weekLabel, 60, weekLabel),
    isWeeklyPick: true,
  };
}

export function sanitizeWeeklyBundle(raw: unknown): WeeklyContentBundle | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const weekLabel = cleanStr(o.weekLabel, 60, 'منتخب هفته جدید');
  const featuredChallenge = sanitizeDynamicPracticeItem(o.featuredChallenge, 'poetry', weekLabel);
  if (!featuredChallenge) return null;

  const itemsRaw = Array.isArray(o.sectionItems) ? o.sectionItems : [];
  const sectionItems: DynamicPracticeItem[] = [];
  for (const item of itemsRaw) {
    const clean = sanitizeDynamicPracticeItem(item, 'poetry', weekLabel);
    if (clean) sectionItems.push(clean);
  }
  if (sectionItems.length === 0) return null;

  return {
    weekLabel,
    announcementText: cleanStr(
      o.announcementText,
      240,
      `محتوای جدید «${weekLabel}» در بخش‌های آواز، دکلمه، حماسه و گویندگی فعال شد.`
    ),
    weeklyTip: cleanStr(
      o.weeklyTip,
      260,
      'پیش از ضبط، دو دقیقه تمرین لرزش لب و تنفس دیافراگمی انجام دهید تا طنین صدای شما گرم و شفاف شود.'
    ),
    featuredChallenge,
    sectionItems: sectionItems.slice(0, 6),
    generatedAt: cleanStr(o.generatedAt, 60, new Date().toISOString()),
    ...(typeof o.publishedAt === 'string' && o.publishedAt ? { publishedAt: o.publishedAt } : {}),
  };
}

export function sanitizeTrackReview(trackId: string, raw: unknown, audioInspected = false): TrackAgentReview {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const recommendation: AgentModerationRecommendation =
    o.recommendation === 'approve' || o.recommendation === 'reject' ? o.recommendation : 'review';
  const copyrightRisk: AgentCopyrightRisk =
    o.copyrightRisk === 'low' || o.copyrightRisk === 'high' ? o.copyrightRisk : 'medium';

  const tagsRaw = Array.isArray(o.hashtags) ? o.hashtags : [];
  const hashtags = tagsRaw
    .map((t) => cleanStr(t, 40).replace(/\s+/g, '_'))
    .filter(Boolean)
    .map((t) => (t.startsWith('#') ? t : `#${t}`))
    .slice(0, 8);

  return {
    trackId,
    recommendation,
    copyrightRisk,
    qualitySummary: cleanStr(o.qualitySummary, 400, 'بررسی اولیه انجام شد؛ لطفاً پیش از تایید نهایی به فایل صوتی گوش دهید.'),
    copyrightReason: cleanStr(o.copyrightReason, 320, 'نیازمند بررسی انسانی برای اطمینان از نبود موسیقی پس‌زمینه دارای حق نشر.'),
    suggestedTitle: cleanStr(o.suggestedTitle, 120, 'اجرای منتخب رادیو نوا'),
    youtubeDescription: cleanMultiline(o.youtubeDescription, 900, 'اجرای برگزیده هنرجوی استودیوی هوشمند نوا — تنها نواست که می‌ماند.'),
    telegramCaption: cleanMultiline(o.telegramCaption, 900, 'اثر جدید در رادیو نوا منتشر شد. برای شنیدن به سایت سر بزنید.'),
    hashtags: hashtags.length > 0 ? hashtags : ['#رادیو_نوا', '#آواز', '#دکلمه'],
    reviewedAt: cleanStr(o.reviewedAt, 60, new Date().toISOString()),
    audioInspected,
  };
}

export function sanitizeWeeklyReport(raw: unknown): AgentWeeklyReport {
  const o = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const cleanList = (arr: unknown, maxItems = 5) =>
    Array.isArray(arr) ? arr.map((x) => cleanStr(x, 220)).filter(Boolean).slice(0, maxItems) : [];

  return {
    headline: cleanStr(o.headline, 120, 'گزارش هفتگی وضعیت استودیوی نوا'),
    summary: cleanMultiline(o.summary, 600, 'آمار کاربران و رادیو نوا جمع‌بندی شد.'),
    highlights: cleanList(o.highlights, 4),
    actionItems: cleanList(o.actionItems, 4),
    nextWeekIdea: cleanStr(o.nextWeekIdea, 280, 'برگزاری چالش خوانش غزل کلاسیک و ساخت یک شورتس مقایسه قبل و بعد.'),
    generatedAt: cleanStr(o.generatedAt, 60, new Date().toISOString()),
  };
}

export function sanitizeAdminAgentState(raw: unknown): AdminAgentState {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_AGENT_STATE, reviews: {} };
  const o = raw as Record<string, unknown>;
  const reviewsObj: Record<string, TrackAgentReview> = {};
  if (o.reviews && typeof o.reviews === 'object') {
    for (const [key, val] of Object.entries(o.reviews as Record<string, unknown>)) {
      if (key && val && typeof val === 'object') {
        const audioInspected = Boolean((val as Record<string, unknown>).audioInspected);
        reviewsObj[key] = sanitizeTrackReview(key, val, audioInspected);
      }
    }
  }
  return {
    reviews: reviewsObj,
    weeklyDraft: o.weeklyDraft ? sanitizeWeeklyBundle(o.weeklyDraft) : null,
    lastReport: o.lastReport ? sanitizeWeeklyReport(o.lastReport) : null,
    lastRunAt: typeof o.lastRunAt === 'string' ? o.lastRunAt : '',
  };
}

export function buildVerifiedWeeklyDraftFallback(
  excludeTitles: string[] = []
): {
  weekLabel: string;
  itemsBySection: Record<ContentSectionGroup, VerifiedPoemEntry>;
} {
  const excluded = new Set(excludeTitles.map((t) => t.trim()));
  const sections: ContentSectionGroup[] = ['singing', 'poetry', 'epic', 'media'];
  const itemsBySection = {} as Record<ContentSectionGroup, VerifiedPoemEntry>;

  for (const section of sections) {
    const pool = VERIFIED_POEM_BANK.filter((p) => p.sectionGroup === section);
    const fresh = pool.filter((p) => !excluded.has(p.title));
    const pickPool = fresh.length > 0 ? fresh : pool;
    itemsBySection[section] = pickPool[Math.floor(Math.random() * pickPool.length)];
  }

  const now = new Date();
  let weekLabel = 'منتخب هفته تازه';
  try {
    weekLabel = `هفته ${now.toLocaleDateString('fa-IR', { day: 'numeric', month: 'long' })}`;
  } catch {
    // Keep default label
  }

  return { weekLabel, itemsBySection };
}
