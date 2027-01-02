import {
  applyPronunciationGlossary,
  PronunciationBridgeResult,
  PronunciationGlossaryTerm,
} from './pronunciationEngine.ts';

export type RadioJobStage =
  | 'draft'
  | 'research'
  | 'script'
  | 'audio_production'
  | 'review'
  | 'approved'
  | 'published';

export type RadioAiAgentRole =
  | 'editor'
  | 'researcher'
  | 'scriptwriter'
  | 'music_expert'
  | 'publisher';

export type RadioBroadcastMode = 'live' | 'recorded' | 'standby';

export type RadioLicenseScope = 'original' | 'licensed' | 'ai_generated' | 'user_consented' | 'pending_review';

export type YoutubePrivacyStatus = 'private' | 'unlisted' | 'public';

export type YoutubePublicationStatus = 'draft' | 'ready' | 'uploaded' | 'failed';

export interface RadioShow {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  hostName: string;
  hostPersona: string;
  categorySlug: string;
  categoryLabel: string;
  scheduleLabel: string;
  coverTone: string;
  coverImage?: string;
  youtubePlaylistId?: string;
  isActive: boolean;
  isFutureSlot?: boolean;
  episodesCount: number;
  totalPlays: number;
  sortOrder: number;
}

export interface RadioPollOption {
  id: string;
  label: string;
  votes: number;
}

export interface RadioEpisode {
  id: string;
  showId: string;
  showTitle?: string;
  episodeNumber: number;
  title: string;
  summary: string;
  description: string;
  transcript: string;
  hostName: string;
  categorySlug: string;
  categoryLabel: string;
  durationSeconds: number;
  audioUrl: string | null;
  mimeType: string;
  byteSize: number;
  coverTone: string;
  tags: string[];
  chapters: Array<{ timeSec: number; label: string }>;
  pollQuestion?: string;
  pollOptions?: RadioPollOption[];
  userVotedOptionId?: string | null;
  sources: Array<{ title: string; url: string; verified: boolean; note?: string }>;
  licenseId?: string | null;
  licenseLabel?: string;
  youtubeAllowed?: boolean;
  aiDisclosureRequired?: boolean;
  playsCount: number;
  likesCount: number;
  bookmarksCount: number;
  commentsCount: number;
  likedByMe?: boolean;
  bookmarkedByMe?: boolean;
  avgCompletionPct?: number;
  status: 'published' | 'archived' | 'draft';
  publishedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface RadioScheduleSlot {
  id: string;
  showId: string;
  showTitle: string;
  episodeId: string | null;
  episodeTitle?: string | null;
  episodeAudioUrl?: string | null;
  hostName: string;
  dayOfWeek: number; // 0=Sunday .. 6=Saturday
  startMinute: number; // 0..1439
  durationMinutes: number;
  isLive: boolean;
  isActive: boolean;
  sortOrder: number;
  gridBlockId?: string;
  gridTitle?: string;
  gridDescription?: string;
  fillSource?: 'stored' | 'category' | 'fallback' | 'repeated' | 'empty';
}

export interface PodcastComment {
  id: string;
  episodeId: string;
  userId: string;
  authorName: string;
  authorAvatarId?: string;
  text: string;
  createdAt: string;
}

export interface RadioContentSource {
  id: string;
  jobId: string;
  title: string;
  url: string;
  note: string;
  verified: boolean;
  isUncertain: boolean;
  createdAt: string;
}

export interface RadioContentJob {
  id: string;
  showId: string;
  showTitle?: string;
  title: string;
  topic: string;
  targetAudience: string;
  stage: RadioJobStage;
  editorNotes: string;
  researchSummary: string;
  scriptText: string;
  /** True when the admin pasted/approved the script manually; AI writer must not overwrite it without explicit confirmation. */
  scriptManual: boolean;
  /** Narrator/host name chosen by the admin for this episode (empty = show host). */
  presenterName: string;
  musicExpertNotes: string;
  presenterNotes: string;
  presenterDualHost: boolean;
  producerNotes: string;
  publisherTitle: string;
  publisherDescription: string;
  publisherTags: string[];
  shortClips: Array<{ title: string; startHint: string; hook: string }>;
  hasUncertainFacts: boolean;
  audioUrl: string | null;
  audioMimeType: string | null;
  audioByteSize: number;
  durationSeconds: number;
  /** Resumable long-form TTS progress (null/absent = not started or legacy). */
  ttsProgress?: {
    scriptFingerprint?: string;
    segmentsTotal: number;
    segmentsDone: number;
    complete: boolean;
    durationSeconds: number;
    byteSize: number;
  } | null;
  licenseId: string | null;
  publishedEpisodeId: string | null;
  aiDisclosureRequired: boolean;
  lastError: string | null;
  sources: RadioContentSource[];
  createdAt: string;
  updatedAt: string;
}

export interface MediaLicenseRecord {
  id: string;
  title: string;
  sourceName: string;
  sourceUrl: string;
  scope: RadioLicenseScope;
  siteAllowed: boolean;
  youtubeAllowed: boolean;
  aiGenerated: boolean;
  attributionText: string;
  notes: string;
  createdAt: string;
}

export interface YoutubePublicationRecord {
  id: string;
  episodeId: string | null;
  jobId: string | null;
  showId: string;
  title: string;
  description: string;
  tags: string[];
  playlistId: string;
  privacyStatus: YoutubePrivacyStatus;
  scheduledFor: string | null;
  status: YoutubePublicationStatus;
  youtubeVideoId: string | null;
  youtubeUrl: string | null;
  srtCaptions: string;
  aiDisclosureText: string;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RadioSuggestion {
  id: string;
  showId: string | null;
  showTitle?: string;
  kind: 'topic' | 'question';
  senderName: string;
  message: string;
  status: 'new' | 'reviewed' | 'converted';
  createdAt: string;
}

export interface Radio2Analytics {
  totalEpisodes: number;
  totalPlays: number;
  uniqueListeners: number;
  avgListenSeconds: number;
  avgCompletionPct: number;
  totalLikes: number;
  totalBookmarks: number;
  totalComments: number;
  topShowTitle: string;
  jobsByStage: Record<RadioJobStage, number>;
  approvedJobsCount: number;
  youtubeUploadedCount: number;
  youtubeReadyCount: number;
  youtubeFailedCount: number;
}

export interface Radio2OverviewResponse {
  shows: RadioShow[];
  episodes: RadioEpisode[];
  schedule: RadioScheduleSlot[];
  categories: Array<{ slug: string; label: string }>;
  mode: RadioBroadcastMode;
  nowPlaying: {
    slot: RadioScheduleSlot | null;
    episode: RadioEpisode | null;
  };
  nextUp: {
    slot: RadioScheduleSlot | null;
    episode: RadioEpisode | null;
  };
  storageMode: 'r2' | 'd1-chunks' | 'local';
  grid?: RadioWeeklyGrid;
  /** Today's date-seeded playout from the daily conductor (shared/radioConductor.ts). */
  conductor?: {
    date: string;
    nowIndex: number;
    offsetSeconds: number;
    upcoming: import('./radioConductor').ConductorItem[];
  };
}

export const RADIO_JOB_STAGES: readonly { id: RadioJobStage; label: string }[] = [
  { id: 'draft', label: 'پیش‌نویس' },
  { id: 'research', label: 'تحقیق و منابع' },
  { id: 'script', label: 'نگارش متن' },
  { id: 'audio_production', label: 'تولید صوت' },
  { id: 'review', label: 'بازبینی' },
  { id: 'approved', label: 'تایید مدیر' },
  { id: 'published', label: 'منتشرشده' },
];

export const RADIO_STAGE_LABELS: Record<RadioJobStage, string> = {
  draft: 'پیش‌نویس',
  research: 'تحقیق و منابع',
  script: 'نگارش متن',
  audio_production: 'تولید صوت',
  review: 'بازبینی',
  approved: 'تایید مدیر',
  published: 'منتشرشده',
};

export const RADIO_LICENSE_LABELS: Record<RadioLicenseScope, string> = {
  original: 'تولید اختصاصی نوا',
  licensed: 'دارای مجوز معتبر',
  ai_generated: 'تولیدشده با هوش مصنوعی',
  user_consented: 'اجرای کاربر با رضایت صریح',
  pending_review: 'نیازمند بررسی حقوقی',
};

export const RADIO_CATEGORIES: readonly { slug: string; label: string }[] = [
  { slug: 'all', label: 'همه برنامه‌ها' },
  { slug: 'morning', label: 'صبحگاهی و انگیزشی' },
  { slug: 'stories', label: 'قصه و تاریخ موسیقی' },
  { slug: 'instruments', label: 'سازشناسی' },
  { slug: 'vocal', label: 'صداسازی و آواز' },
  { slug: 'talk', label: 'گفت‌وگو و گپ' },
  { slug: 'challenge', label: 'چالش شنیداری' },
  { slug: 'night', label: 'شبانه و آرامش' },
  { slug: 'community', label: 'استعدادهای نوا' },
];

export const INITIAL_RADIO_SHOWS: Omit<RadioShow, 'episodesCount' | 'totalPlays'>[] = [
  {
    id: 'show-morning',
    slug: 'sobh-e-nava',
    title: 'صبح نوا',
    subtitle: 'شروع روز با موسیقی و نکته‌های کوتاه شنیداری',
    description: 'هر صبح چند دقیقه انرژی ملایم، نکات مراقبت از حنجره و یک پیشنهاد موسیقایی برای شروعی تازه.',
    hostName: 'گوینده هوشمند صبح نوا',
    hostPersona: 'پرانرژی، گرم، صمیمی و کوتاه‌گو',
    categorySlug: 'morning',
    categoryLabel: 'صبحگاهی و انگیزشی',
    scheduleLabel: 'روزانه · ۰۸:۰۰',
    coverTone: 'from-[#9B6BE0]/35 via-[#292131] to-[#D66BA6]/25',
    isActive: true,
    sortOrder: 1,
  },
  {
    id: 'show-song-story',
    slug: 'ghesseh-yek-ahang',
    title: 'قصه یک آهنگ',
    subtitle: 'پشت‌پرده، ساختار و داستان آثار ماندگار',
    description: 'تحلیل ساده و دقیق فرم، سبک، ریشه تاریخی و شعر آثاری که با آن‌ها خاطره ساخته‌ایم.',
    hostName: 'راوی هوشمند موسیقی',
    hostPersona: 'روایت‌گر دقیق، شاعرانه و مستند',
    categorySlug: 'stories',
    categoryLabel: 'قصه و تاریخ موسیقی',
    scheduleLabel: 'دوشنبه‌ها · ۱۹:۰۰',
    coverTone: 'from-[#D66BA6]/35 via-[#211B29] to-[#9B6BE0]/20',
    isActive: true,
    sortOrder: 2,
  },
  {
    id: 'show-instruments',
    slug: 'saz-shenasi-nava',
    title: 'سازشناسی نوا',
    subtitle: 'آشنایی با صدا، تاریخچه و کاربرد سازها',
    description: 'از تار و سه‌تار و سنتور تا پیانو و ویولن؛ هر قسمت یک ساز با زبان ساده و دقیق معرفی می‌شود.',
    hostName: 'استاد نواساز (هوشمند)',
    hostPersona: 'آموزشی، منظم و دقیق در اصطلاحات سازی',
    categorySlug: 'instruments',
    categoryLabel: 'سازشناسی',
    scheduleLabel: 'سه‌شنبه‌ها · ۱۸:۳۰',
    coverTone: 'from-[#7B52C7]/35 via-[#211B29] to-[#382D42]',
    isActive: true,
    sortOrder: 3,
  },
  {
    id: 'show-better-voice',
    slug: 'sedaye-behtar',
    title: 'صدای بهتر',
    subtitle: 'تمرین‌های کاربردی آواز، بیان و کنترل نفس',
    description: 'درس‌های کوتاه و قابل اجرا برای گرم‌کردن صدا، رفع تنش فک، وضوح گفتار و مدیریت نفس.',
    hostName: 'دکتر صداساز (هوشمند)',
    hostPersona: 'علمی، آرام، گام‌به‌گام و اطمینان‌بخش',
    categorySlug: 'vocal',
    categoryLabel: 'صداسازی و آواز',
    scheduleLabel: 'چهارشنبه‌ها · ۱۷:۳۰',
    coverTone: 'from-[#9B6BE0]/30 via-[#211B29] to-[#5F3C9A]/30',
    isActive: true,
    sortOrder: 4,
  },
  {
    id: 'show-music-talk',
    slug: 'gap-e-musighai',
    title: 'گپ موسیقایی',
    subtitle: 'گفت‌وگوی دو مجری هوشمند با دیدگاه‌های متفاوت',
    description: 'مباحثه دوستانه درباره سنت و مدرنیته، گوش‌دادن آگاهانه، تولید محتوا و تجربه موسیقی فارسی.',
    hostName: 'آوا و رادین (دو مجری)',
    hostPersona: 'گفت‌وگومحور، دو دیدگاه مکمل و پویا',
    categorySlug: 'talk',
    categoryLabel: 'گفت‌وگو و گپ',
    scheduleLabel: 'پنجشنبه‌ها · ۲۰:۰۰',
    coverTone: 'from-[#D66BA6]/30 via-[#292131] to-[#9B6BE0]/30',
    isActive: true,
    sortOrder: 5,
  },
  {
    id: 'show-listening-challenge',
    slug: 'chalesh-shenidari',
    title: 'چالش شنیداری',
    subtitle: 'آزمون تشخیص ساز، ریتم و اطلاعات موسیقی',
    description: 'در هر قسمت سه پرسش جذاب برای تقویت گوش موسیقایی با پاسخ تحلیلی و نظرسنجی شنوندگان.',
    hostName: 'میزبان چالش نوا',
    hostPersona: 'تعاملی، پرهیجان و دقیق',
    categorySlug: 'challenge',
    categoryLabel: 'چالش شنیداری',
    scheduleLabel: 'جمعه‌ها · ۱۶:۰۰',
    coverTone: 'from-[#F0A7C8]/25 via-[#211B29] to-[#9B6BE0]/35',
    isActive: true,
    sortOrder: 6,
  },
  {
    id: 'show-night',
    slug: 'nava-dar-shab',
    title: 'نوا در شب',
    subtitle: 'روایت‌های آرام و شنیدنی‌های شبانه',
    description: 'فضایی ساکت و لطیف با شعرخوانی، روایت کوتاه درباره موسیقی شب و آرام‌سازی پیش از خواب.',
    hostName: 'راوی شب نوا',
    hostPersona: 'بسیار آرام، شمرده و لطیف',
    categorySlug: 'night',
    categoryLabel: 'شبانه و آرامش',
    scheduleLabel: 'شبانه · ۲۲:۳۰',
    coverTone: 'from-[#292131] via-[#15121B] to-[#9B6BE0]/25',
    isActive: true,
    sortOrder: 7,
  },
  {
    id: 'show-night-story',
    slug: 'ghesseh-shab',
    title: 'قصه شب',
    subtitle: 'قصه بلند ۲۰ تا ۳۰ دقیقه‌ای؛ اصیل یا حکایت کلاسیک با ذکر منبع',
    description: 'هر شب یک قصه بلند ۲۰ تا ۳۰ دقیقه‌ای برای پایان روز؛ قصه اصیل یا حکایت کلاسیک با ذکر منبع، بدون بازنشر متن کتاب.',
    hostName: 'راوی شب نوا',
    hostPersona: 'بسیار آرام، شمرده و قصه‌گو',
    categorySlug: 'night',
    categoryLabel: 'شبانه و آرامش',
    scheduleLabel: 'شبانه · ۲۱:۰۰ تا ۰۰:۰۰ در شب نوا',
    coverTone: 'from-[#292131] via-[#15121B] to-[#7B52C7]/30',
    isActive: true,
    sortOrder: 8,
  },
  {
    id: 'show-book-summary',
    slug: 'kholaseh-ketab',
    title: 'خلاصه کتاب',
    subtitle: 'معرفی و خلاصه شنیدنی ۲۰ تا ۳۰ دقیقه‌ای کتاب‌های ماندگار',
    description: 'خلاصه و معرفی کتاب، نه بازنشر متن آن؛ ایده اصلی، چرا خواندنی است و برای چه کسی مناسب است.',
    hostName: 'راوی شب نوا',
    hostPersona: 'آرام، دقیق و کتاب‌دوست',
    categorySlug: 'stories',
    categoryLabel: 'قصه و تاریخ موسیقی',
    scheduleLabel: 'شبانه · در شب نوا',
    coverTone: 'from-[#382D42] via-[#211B29] to-[#D66BA6]/25',
    isActive: true,
    sortOrder: 9,
  },
  {
    id: 'show-poet-week',
    slug: 'shaer-hafteh',
    title: 'شاعر هفته',
    subtitle: 'هر هفته یک شاعر؛ زندگی، جهان شعری و آثارش',
    description: 'معرفی شاعر هفته با اطلاعات درست و بدون جعل شعر؛ دوشنبه‌ها در گفتگو و داستان و تکرار جمعه.',
    hostName: 'راوی هوشمند موسیقی',
    hostPersona: 'روایت‌گر دقیق، شاعرانه و مستند',
    categorySlug: 'stories',
    categoryLabel: 'قصه و تاریخ موسیقی',
    scheduleLabel: 'دوشنبه‌ها · ۱۵:۰۰ تا ۱۸:۰۰ و تکرار جمعه',
    coverTone: 'from-[#D66BA6]/30 via-[#292131] to-[#9B6BE0]/25',
    isActive: true,
    sortOrder: 10,
  },
  {
    id: 'show-talents',
    slug: 'estedadhaye-nava',
    title: 'استعدادهای نوا',
    subtitle: 'ویژه اجراهای منتخب جامعه با رضایت هنرمند',
    description: 'جایگاه ویژه آینده برای معرفی صداها، سازنوازان و مصاحبه با هنرمندان عضو نوا — فقط با اجازه صریح صاحب اثر.',
    hostName: 'تیم تحریریه نوا',
    hostPersona: 'حامی، منصفانه و حرفه‌ای',
    categorySlug: 'community',
    categoryLabel: 'استعدادهای نوا',
    scheduleLabel: 'به‌زودی از جامعه نوا',
    coverTone: 'from-[#D66BA6]/25 via-[#211B29] to-[#F0A7C8]/20',
    isActive: true,
    isFutureSlot: true,
    sortOrder: 11,
  },
];

export const ALLOWED_RADIO_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/webm',
  'audio/mp4',
  'audio/aac',
  'audio/x-m4a',
]);

// 24MB: a 30-min long-form episode at 48kbps MP3 is ~11MB; headroom for uploads.
export const MAX_RADIO_EPISODE_AUDIO_BYTES = 24 * 1024 * 1024;

export const PERSIAN_WEEKDAYS = [
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنجشنبه',
  'جمعه',
  'شنبه',
] as const;

export function formatScheduleTime(minutesFromMidnight: number): string {
  const safe = ((Math.floor(minutesFromMidnight) % 1440) + 1440) % 1440;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

export function formatRadioDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function isValidRadioAudioMime(mime: string): boolean {
  const clean = (mime || '').split(';')[0].trim().toLowerCase();
  return ALLOWED_RADIO_AUDIO_MIMES.has(clean) || clean.startsWith('audio/');
}

function toSrtTimestamp(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = Math.floor(safe % 60);
  const ms = Math.floor((safe - Math.floor(safe)) * 1000);
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s
    .toString()
    .padStart(2, '0')},${ms.toString().padStart(3, '0')}`;
}

export function buildSrtSubtitlesFromScript(script: string, durationSeconds: number): string {
  const cleanLines = (script || '')
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (cleanLines.length === 0) return '';

  const chunks: string[] = [];
  for (const line of cleanLines) {
    if (line.length <= 92) {
      chunks.push(line);
    } else {
      const words = line.split(/\s+/);
      let current = '';
      for (const word of words) {
        if ((current + ' ' + word).trim().length > 84 && current.length > 0) {
          chunks.push(current.trim());
          current = word;
        } else {
          current = (current + ' ' + word).trim();
        }
      }
      if (current.trim()) chunks.push(current.trim());
    }
  }

  const totalSec = Math.max(chunks.length * 4, durationSeconds || chunks.length * 5);
  const slice = totalSec / chunks.length;

  return chunks
    .map((text, idx) => {
      const start = idx * slice;
      const end = Math.min(totalSec, (idx + 1) * slice - 0.15);
      return `${idx + 1}\n${toSrtTimestamp(start)} --> ${toSrtTimestamp(Math.max(start + 1, end))}\n${text}`;
    })
    .join('\n\n');
}

export function buildYouTubeMetadataPackage(params: {
  title: string;
  showTitle?: string;
  description: string;
  tags: string[];
  aiDisclosureRequired?: boolean;
}) {
  const disclosure = params.aiDisclosureRequired
    ? 'این برنامه با کمک ابزارهای هوش مصنوعی نوا تولید و پیش از انتشار توسط تحریریه بازبینی شده است.'
    : '';
  const fullDescription = [
    params.description.trim(),
    params.showTitle ? `برنامه: ${params.showTitle} | رادیو نوا` : 'رادیو نوا',
    disclosure,
    'شنیدن نسخه کامل و تمرین در وب‌سایت نوا: https://studionava.ir',
  ]
    .filter(Boolean)
    .join('\n\n');

  const safeTags = Array.from(
    new Set([
      ...params.tags.map((t) => t.trim()).filter(Boolean),
      'رادیو نوا',
      'موسیقی فارسی',
      'پادکست موسیقی',
    ])
  ).slice(0, 15);

  return {
    title: params.title.trim().slice(0, 95),
    description: fullDescription.slice(0, 4800),
    tags: safeTags,
    aiDisclosureText: disclosure,
  };
}

export const RADIO_TIME_ZONE = 'Asia/Tehran';

const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
};

/** Current weekday/minute in Asia/Tehran, independent of the host timezone. */
export function getTehranNowParts(now: Date = new Date()): { dayOfWeek: number; minuteOfDay: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: RADIO_TIME_ZONE,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: string) => parts.find((part) => part.type === type)?.value || '';
  const dayOfWeek = WEEKDAY_INDEX[get('weekday')] ?? 0;
  const hour = Number(get('hour')) % 24;
  const minute = Number(get('minute')) || 0;
  return { dayOfWeek, minuteOfDay: hour * 60 + minute };
}

function preferredCategoryForMinute(minute: number): string {
  if (minute < 300) return 'night'; // 00:00-05:00 دکلمه و شب
  if (minute < 480) return 'morning'; // 05:00-08:00 صبح نوا
  if (minute < 660) return 'vocal'; // 08:00-11:00 آموزش صدا
  if (minute < 780) return 'instruments'; // 11:00-13:00 سازشناسی
  if (minute < 960) return 'talk'; // 13:00-16:00 گپ موسیقایی
  if (minute < 1080) return 'challenge'; // 16:00-18:00 چالش شنیداری
  if (minute < 1260) return 'stories'; // 18:00-21:00 قصه یک آهنگ
  return 'night'; // 21:00-24:00 نوا در شب
}

/**
 * Build an effective 24/7 schedule: every day covers exactly 1440 minutes
 * with no gaps and no overlaps. Valid stored slots are preserved (overlaps
 * trimmed); gaps are filled with hourly rotation slots chosen by Tehran
 * daypart from the published episodes, so the antenna never goes silent.
 */
export function buildContinuousRadioSchedule(params: {
  schedule: RadioScheduleSlot[];
  shows?: Array<Pick<RadioShow, 'id' | 'title' | 'hostName' | 'categorySlug' | 'isActive'>>;
  episodes: RadioEpisode[];
}): RadioScheduleSlot[] {
  const published = params.episodes.filter((e) => e.status === 'published' && e.audioUrl);
  const episodeById = new Map(params.episodes.map((e) => [e.id, e]));
  const showPool = (params.shows && params.shows.length > 0 ? params.shows : INITIAL_RADIO_SHOWS).filter(
    (s) => s.isActive !== false
  );
  const showById = new Map(showPool.map((s) => [s.id, s]));

  // 7-day anti-repeat: an episode is not replayed while fresh alternatives
  // exist; when the pool is exhausted the least-recently-played returns.
  const lastPlayedSeq = new Map<string, number>();
  let playSeq = 0;
  const pickFromPool = (pool: RadioEpisode[]): { episode: RadioEpisode; repeated: boolean } | null => {
    if (pool.length === 0) return null;
    const fresh = pool.filter((e) => !lastPlayedSeq.has(e.id));
    if (fresh.length > 0) return { episode: fresh[0], repeated: false };
    const lru = [...pool].sort(
      (a, b) => (lastPlayedSeq.get(a.id) ?? -1) - (lastPlayedSeq.get(b.id) ?? -1)
    )[0];
    return { episode: lru, repeated: true };
  };
  const pickEpisode = (showId: string, _seed: number): RadioEpisode | null => {
    if (published.length === 0) return null;
    const own = published.filter((e) => e.showId === showId);
    const picked = pickFromPool(own.length > 0 ? own : published);
    if (picked) { playSeq += 1; lastPlayedSeq.set(picked.episode.id, playSeq); }
    return picked?.episode || null;
  };

  const enrich = (slot: RadioScheduleSlot, seed: number): RadioScheduleSlot => {
    const show = showById.get(slot.showId);
    let episode = slot.episodeId ? episodeById.get(slot.episodeId) || null : null;
    if (!episode || !episode.audioUrl) episode = pickEpisode(slot.showId, seed);
    const { block, program } = resolveGridCell(slot.dayOfWeek, slot.startMinute);
    return {
      ...slot,
      gridBlockId: block.id,
      gridTitle: program.title,
      gridDescription: program.description,
      fillSource: 'stored' as const,
      showTitle: slot.showTitle || show?.title || episode?.showTitle || 'رادیو نوا',
      episodeId: episode?.id || null,
      episodeTitle: episode?.title || null,
      episodeAudioUrl: episode?.audioUrl || null,
      hostName: slot.hostName || episode?.hostName || show?.hostName || '',
    };
  };

  const filler = (day: number, start: number, end: number): RadioScheduleSlot => {
    // Gap filling follows the weekly grid (کنداکتور): the block owning this
    // Tehran minute decides the program title and content categories.
    const { block, program } = resolveGridCell(day, start);
    const byShow = published.filter((e) => program.showIds.includes(e.showId));
    const byCategory = published.filter(
      (e) => program.categories.includes(e.categorySlug) && !byShow.includes(e)
    );
    let picked = pickFromPool([...byShow, ...byCategory]);
    let fillSource: RadioScheduleSlot['fillSource'] = picked ? (picked.repeated ? 'repeated' : 'category') : 'empty';
    if (!picked) {
      picked = pickFromPool(published.filter((e) => program.fallbackCategories.includes(e.categorySlug))) ||
        pickFromPool(published);
      fillSource = picked ? (picked.repeated ? 'repeated' : 'fallback') : 'empty';
    }
    const episode = picked?.episode || null;
    if (episode) { playSeq += 1; lastPlayedSeq.set(episode.id, playSeq); }
    const show = showPool.find((sh) => sh.id === episode?.showId) ||
      showPool.find((sh) => program.showIds.includes(sh.id));
    return {
      id: `auto-24-7-${day}-${start}`,
      showId: episode?.showId || show?.id || 'radio-nava',
      showTitle: program.title,
      episodeId: episode?.id || null,
      episodeTitle: episode?.title || null,
      episodeAudioUrl: episode?.audioUrl || null,
      hostName: episode?.hostName || show?.hostName || '',
      dayOfWeek: day,
      startMinute: start,
      durationMinutes: end - start,
      isLive: false,
      isActive: true,
      sortOrder: day * 1440 + start,
      gridBlockId: block.id,
      gridTitle: program.title,
      gridDescription: program.description,
      fillSource,
    };
  };

  const result: RadioScheduleSlot[] = [];
  for (let day = 0; day < 7; day += 1) {
    const stored = params.schedule
      .filter((s) => s.isActive && s.dayOfWeek === day && s.durationMinutes > 0 && s.startMinute < 1440)
      .sort((a, b) => a.startMinute - b.startMinute || a.sortOrder - b.sortOrder);
    let cursor = 0;
    const fillGap = (until: number) => {
      while (cursor < until) {
        const nextHour = (Math.floor(cursor / 60) + 1) * 60;
        const end = Math.min(until, nextHour > cursor ? nextHour : cursor + 60);
        result.push(filler(day, cursor, end));
        cursor = end;
      }
    };
    for (const slot of stored) {
      const start = Math.max(0, Math.floor(slot.startMinute));
      const end = Math.min(1440, start + Math.floor(slot.durationMinutes));
      if (end <= cursor) continue; // fully overlapped duplicate
      if (start > cursor) fillGap(start);
      const effectiveStart = Math.max(start, cursor);
      result.push(
        enrich(
          { ...slot, startMinute: effectiveStart, durationMinutes: end - effectiveStart },
          day * 24 + Math.floor(effectiveStart / 60)
        )
      );
      cursor = end;
    }
    fillGap(1440);
  }
  return result.sort((a, b) => a.dayOfWeek * 1440 + a.startMinute - (b.dayOfWeek * 1440 + b.startMinute));
}

export function resolveCurrentSchedulePlayback(
  schedule: RadioScheduleSlot[],
  episodes: RadioEpisode[],
  now: Date = new Date(),
  shows?: Array<Pick<RadioShow, 'id' | 'title' | 'hostName' | 'categorySlug' | 'isActive'>>
): {
  mode: RadioBroadcastMode;
  nowPlaying: { slot: RadioScheduleSlot | null; episode: RadioEpisode | null };
  nextUp: { slot: RadioScheduleSlot | null; episode: RadioEpisode | null };
} {
  const effective = buildContinuousRadioSchedule({ schedule, shows, episodes });
  const episodeById = new Map(episodes.map((e) => [e.id, e]));
  const { dayOfWeek, minuteOfDay } = getTehranNowParts(now);
  const nowTotal = dayOfWeek * 1440 + minuteOfDay;

  const idx = effective.findIndex((slot) => {
    const start = slot.dayOfWeek * 1440 + slot.startMinute;
    return nowTotal >= start && nowTotal < start + slot.durationMinutes;
  });
  const slot = idx >= 0 ? effective[idx] : effective[0] || null;
  const nextSlot = effective.length > 0 ? effective[(idx + 1 + effective.length) % effective.length] : null;
  const episode = slot?.episodeId ? episodeById.get(slot.episodeId) || null : null;
  const nextEpisode = nextSlot?.episodeId ? episodeById.get(nextSlot.episodeId) || null : null;

  return {
    mode: episode ? (slot?.isLive ? 'live' : 'recorded') : 'standby',
    nowPlaying: { slot, episode },
    nextUp: { slot: nextSlot, episode: nextEpisode },
  };
}

// ============================================================================
// WEEKLY GRID (کنداکتور هفتگی) — fixed daily skeleton, day themes, auto-fill
// ============================================================================

export type RadioGridBlockId =
  | 'morning'
  | 'education'
  | 'music'
  | 'talk'
  | 'challenge'
  | 'night'
  | 'dawn';

/**
 * Kave's radio rhythm standard (2026-12-26): main programmes 10–30 min,
 * interludes 1–3 min, archival music / user performances between mains.
 * قصه شب/خلاصه کتاب 20–30; talk/poet/instruments 15–20; voice/rhythm
 * education 10–15 with a practical exercise. Existing short episodes are
 * interludes, not discarded.
 */
export type RadioDurationClass = 'main' | 'interlude' | 'music';

export const RADIO_DURATION_CLASS_LABELS: Record<RadioDurationClass, string> = {
  main: 'برنامه اصلی',
  interlude: 'میان‌برنامه',
  music: 'موسیقی آرشیو',
};

export interface RadioShowDurationTarget {
  durationClass: RadioDurationClass;
  minMinutes: number;
  maxMinutes: number;
  label: string;
}

export const RADIO_SHOW_DURATION_TARGETS: Record<string, RadioShowDurationTarget> = {
  'show-night-story': { durationClass: 'main', minMinutes: 20, maxMinutes: 30, label: 'برنامه اصلی · ۲۰ تا ۳۰ دقیقه' },
  'show-book-summary': { durationClass: 'main', minMinutes: 20, maxMinutes: 30, label: 'برنامه اصلی · ۲۰ تا ۳۰ دقیقه' },
  'show-poet-week': { durationClass: 'main', minMinutes: 15, maxMinutes: 20, label: 'برنامه اصلی · ۱۵ تا ۲۰ دقیقه' },
  'show-music-talk': { durationClass: 'main', minMinutes: 15, maxMinutes: 20, label: 'برنامه اصلی · ۱۵ تا ۲۰ دقیقه' },
  'show-instruments': { durationClass: 'main', minMinutes: 15, maxMinutes: 20, label: 'برنامه اصلی · ۱۵ تا ۲۰ دقیقه' },
  'show-song-story': { durationClass: 'main', minMinutes: 15, maxMinutes: 20, label: 'برنامه اصلی · ۱۵ تا ۲۰ دقیقه' },
  'show-better-voice': { durationClass: 'main', minMinutes: 10, maxMinutes: 15, label: 'برنامه اصلی · ۱۰ تا ۱۵ دقیقه با تمرین عملی' },
  'show-morning': { durationClass: 'interlude', minMinutes: 1, maxMinutes: 3, label: 'میان‌برنامه · ۱ تا ۳ دقیقه' },
  'show-listening-challenge': { durationClass: 'interlude', minMinutes: 1, maxMinutes: 3, label: 'میان‌برنامه · ۱ تا ۳ دقیقه' },
  'show-night': { durationClass: 'interlude', minMinutes: 1, maxMinutes: 3, label: 'میان‌برنامه · ۱ تا ۳ دقیقه' },
  'show-talents': { durationClass: 'music', minMinutes: 0, maxMinutes: 0, label: 'موسیقی و اجرای کاربر' },
};

/** Classify an existing episode by real duration: >=10min main, else interlude. */
export function classifyEpisodeDuration(durationSeconds: number): RadioDurationClass {
  return durationSeconds >= 600 ? 'main' : 'interlude';
}

export interface RadioGridSegment {
  kind: RadioDurationClass;
  label: string;
}

export interface RadioGridBlock {
  id: RadioGridBlockId;
  title: string;
  startMinute: number; // Tehran
  endMinute: number; // exclusive; 1440 = midnight
  description: string;
  /** Episode categories that belong in this block, best first. */
  categories: string[];
  /** Nearest categories used when the block has no matching content. */
  fallbackCategories: string[];
  showIds: string[];
  /** Spoken blocks get fresh draft episodes in the weekly production queue. */
  spoken: boolean;
  /** User performances (approved tracks) outrank archive episodes here. */
  preferUserTracks: boolean;
  /** Hourly rhythm inside the block: main -> interlude -> music. */
  pattern: RadioGridSegment[];
  /** Target length of the block's main programme, for honest display. */
  mainTargetLabel: string;
}

export const RADIO_GRID_BLOCKS: readonly RadioGridBlock[] = [
  {
    id: 'morning', title: 'صبح نوا', startMinute: 360, endMinute: 540,
    description: 'تمرین صدا، شعر صبحگاهی و شروع پرانرژی روز',
    categories: ['morning', 'vocal'], fallbackCategories: ['talk', 'stories'],
    showIds: ['show-morning', 'show-better-voice'], spoken: true, preferUserTracks: false,
    pattern: [{ kind: 'main', label: 'برنامه اصلی صبح و آموزش صدا (۱۰ تا ۱۵ دقیقه)' }, { kind: 'interlude', label: 'میان‌برنامه شعر روز و نکته صدا (۱ تا ۳ دقیقه)' }, { kind: 'music', label: 'موسیقی آرشیو' }],
    mainTargetLabel: 'برنامه اصلی · ۱۰ تا ۱۵ دقیقه',
  },
  {
    id: 'education', title: 'آموزش نوا', startMinute: 540, endMinute: 720,
    description: 'تکنیک آواز، ریتم و سازشناسی',
    categories: ['vocal', 'instruments'], fallbackCategories: ['morning', 'talk'],
    showIds: ['show-better-voice', 'show-instruments'], spoken: true, preferUserTracks: false,
    pattern: [{ kind: 'main', label: 'آموزش صدا و ریتم با تمرین عملی (۱۰ تا ۱۵ دقیقه) یا سازشناسی (۱۵ تا ۲۰ دقیقه)' }, { kind: 'interlude', label: 'میان‌برنامه نکته صدا (۱ تا ۳ دقیقه)' }, { kind: 'music', label: 'موسیقی آرشیو و اجرای کاربر' }],
    mainTargetLabel: 'برنامه اصلی · ۱۰ تا ۲۰ دقیقه',
  },
  {
    id: 'music', title: 'موسیقی و اجرا', startMinute: 720, endMinute: 900,
    description: 'قطعه‌های آرشیو و اجراهای کاربران؛ اولویت با صدای شما',
    categories: ['community'], fallbackCategories: ['morning', 'stories', 'talk', 'night'],
    showIds: ['show-talents'], spoken: false, preferUserTracks: true,
    pattern: [{ kind: 'music', label: 'موسیقی آرشیو و اجراهای کاربران' }, { kind: 'interlude', label: 'میان‌برنامه معرفی چالش و کارت صدا (۱ تا ۳ دقیقه)' }, { kind: 'music', label: 'موسیقی آرشیو' }],
    mainTargetLabel: 'موسیقی و اجرا',
  },
  {
    id: 'talk', title: 'گفتگو و داستان', startMinute: 900, endMinute: 1080,
    description: 'تاریخ موسیقی، قصه و گفتگو',
    categories: ['stories', 'talk'], fallbackCategories: ['instruments', 'night'],
    showIds: ['show-song-story', 'show-music-talk', 'show-poet-week'], spoken: true, preferUserTracks: false,
    pattern: [{ kind: 'main', label: 'گفتگو، شاعر هفته و داستان موسیقی (۱۵ تا ۲۰ دقیقه)' }, { kind: 'interlude', label: 'میان‌برنامه شعر روز (۱ تا ۳ دقیقه)' }, { kind: 'music', label: 'موسیقی آرشیو' }],
    mainTargetLabel: 'برنامه اصلی · ۱۵ تا ۲۰ دقیقه',
  },
  {
    id: 'challenge', title: 'چالش و تعامل', startMinute: 1080, endMinute: 1260,
    description: 'چالش هفته، فال حافظ و کارت صدا',
    categories: ['challenge'], fallbackCategories: ['talk', 'morning', 'community'],
    showIds: ['show-listening-challenge'], spoken: false, preferUserTracks: false,
    pattern: [{ kind: 'interlude', label: 'میان‌برنامه چالش، فال حافظ و کارت صدا (۱ تا ۳ دقیقه)' }, { kind: 'music', label: 'موسیقی آرشیو و اجرای کاربر' }, { kind: 'interlude', label: 'میان‌برنامه اعلام برنامه بعدی (۱ تا ۳ دقیقه)' }],
    mainTargetLabel: 'میان‌برنامه · ۱ تا ۳ دقیقه',
  },
  {
    id: 'night', title: 'شب نوا', startMinute: 1260, endMinute: 1440,
    description: 'قصه شب و خلاصه کتاب ۲۰ تا ۳۰ دقیقه‌ای، میان‌برنامه دکلمه و موسیقی آرام',
    categories: ['night', 'stories'], fallbackCategories: ['talk', 'morning'],
    showIds: ['show-night-story', 'show-book-summary', 'show-night'], spoken: true, preferUserTracks: false,
    pattern: [{ kind: 'main', label: 'قصه شب یا خلاصه کتاب (۲۰ تا ۳۰ دقیقه)' }, { kind: 'interlude', label: 'میان‌برنامه دکلمه و شعر آرام (۱ تا ۳ دقیقه)' }, { kind: 'music', label: 'موسیقی آرام آرشیو' }],
    mainTargetLabel: 'برنامه اصلی · ۲۰ تا ۳۰ دقیقه',
  },
  {
    id: 'dawn', title: 'بامداد نوا', startMinute: 0, endMinute: 360,
    description: 'موسیقی آرام آرشیو و تکرار قصه شب',
    categories: ['night'], fallbackCategories: ['stories', 'morning', 'talk'],
    showIds: ['show-night'], spoken: false, preferUserTracks: false,
    pattern: [{ kind: 'music', label: 'موسیقی آرام آرشیو' }, { kind: 'interlude', label: 'میان‌برنامه آرام (۱ تا ۳ دقیقه)' }, { kind: 'main', label: 'تکرار قصه شب یا خلاصه کتاب' }],
    mainTargetLabel: 'موسیقی آرام و تکرار قصه',
  },
];

/** Day theme by JS weekday (0=Sunday .. 6=Saturday), Persian week order. */
export const RADIO_GRID_DAY_THEMES: Record<number, { title: string; description: string }> = {
  6: { title: 'چالش تازه هفته', description: 'شنبه با چالش شنیداری تازه هفته شروع می‌شود.' },
  0: { title: 'سازشناسی', description: 'یکشنبه روز آشنایی با یک ساز و صدای آن است.' },
  1: { title: 'شاعر هفته', description: 'دوشنبه در گفتگو و داستان، شاعر هفته معرفی می‌شود.' },
  2: { title: 'تکنیک آواز', description: 'سه‌شنبه آموزش نوا روی تکنیک آواز تمرکز دارد.' },
  3: { title: 'داستان موسیقی', description: 'چهارشنبه قصه و تاریخ موسیقی در گفتگو و داستان.' },
  4: { title: 'فال حافظ و شب شعر', description: 'پنجشنبه شب شعر و فال حافظ در شب نوا.' },
  5: { title: 'بهترین‌های هفته', description: 'جمعه تکرار شاعر هفته و بهترین‌های هفته و اجراهای کاربران.' },
};

export const RADIO_POETS_OF_WEEK: readonly string[] = [
  'حافظ', 'سعدی', 'مولانا', 'فردوسی', 'خیام', 'عطار', 'نظامی', 'رودکی',
  'فروغ فرخزاد', 'احمد شاملو', 'سهراب سپهری', 'پروین اعتصامی',
];

/** Tehran calendar date parts for a Date, host-timezone independent. */
export function getTehranDateParts(now: Date = new Date()): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: RADIO_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0);
  return { year: get('year'), month: get('month'), day: get('day') };
}

/** Whole weeks since epoch for the Tehran date — stable poet rotation key. */
export function tehranWeekIndex(now: Date = new Date()): number {
  const { year, month, day } = getTehranDateParts(now);
  const days = Math.floor(Date.UTC(year, month - 1, day) / 86400000);
  return Math.floor(days / 7);
}

export function poetOfWeek(now: Date = new Date()): string {
  const idx = ((tehranWeekIndex(now) % RADIO_POETS_OF_WEEK.length) + RADIO_POETS_OF_WEEK.length) %
    RADIO_POETS_OF_WEEK.length;
  return RADIO_POETS_OF_WEEK[idx];
}

export interface RadioGridCellProgram {
  blockId: RadioGridBlockId;
  title: string;
  description: string;
  categories: string[];
  fallbackCategories: string[];
  showIds: string[];
  spoken: boolean;
  preferUserTracks: boolean;
  pattern: RadioGridSegment[];
  mainTargetLabel: string;
}

/**
 * The program that owns a grid cell. Day themes reshape specific blocks:
 * Monday talk = شاعر هفته, Friday talk = تکرار شاعر هفته + بهترین‌ها,
 * Thursday night = فال حافظ و شب شعر, other nights alternate قصه شب /
 * خلاصه کتاب so both chosen programs appear every week.
 */
export function gridCellProgram(dayOfWeek: number, block: RadioGridBlock, now: Date = new Date()): RadioGridCellProgram {
  const base: RadioGridCellProgram = {
    blockId: block.id, title: block.title, description: block.description,
    categories: [...block.categories], fallbackCategories: [...block.fallbackCategories],
    showIds: [...block.showIds], spoken: block.spoken, preferUserTracks: block.preferUserTracks,
    pattern: block.pattern, mainTargetLabel: block.mainTargetLabel,
  };
  if (block.id === 'talk' && dayOfWeek === 1) {
    return { ...base, title: 'شاعر هفته', description: `معرفی ${poetOfWeek(now)}؛ زندگی، جهان شعری و آثارش`, showIds: ['show-poet-week', ...base.showIds] };
  }
  if (block.id === 'talk' && dayOfWeek === 5) {
    return { ...base, title: 'بهترین‌های هفته', description: `تکرار شاعر هفته (${poetOfWeek(now)}) و بهترین‌های هفته`, showIds: ['show-poet-week', ...base.showIds], preferUserTracks: true };
  }
  if (block.id === 'night' && dayOfWeek === 4) {
    return { ...base, title: 'شب نوا — فال حافظ و شب شعر', description: 'فال حافظ، شب شعر و دکلمه آرام پنجشنبه' };
  }
  if (block.id === 'night') {
    // Persian week order Sat..Fri; alternate the two chosen night programs.
    const persianOrder = [6, 0, 1, 2, 3, 5]; // Thursday handled above
    const pos = persianOrder.indexOf(dayOfWeek);
    if (pos % 2 === 0) {
      return { ...base, title: 'شب نوا — قصه شب', description: 'قصه بلند اصیل یا حکایت کلاسیک با ذکر منبع (۲۰ تا ۳۰ دقیقه)، میان‌برنامه دکلمه و موسیقی آرام', showIds: ['show-night-story', 'show-night', 'show-book-summary'] };
    }
    return { ...base, title: 'شب نوا — خلاصه کتاب', description: 'معرفی و خلاصه بلند یک کتاب ماندگار (۲۰ تا ۳۰ دقیقه)، میان‌برنامه دکلمه و موسیقی آرام', showIds: ['show-book-summary', 'show-night', 'show-night-story'] };
  }
  if (block.id === 'challenge' && dayOfWeek === 6) {
    return { ...base, title: 'چالش تازه هفته', description: 'چالش شنیداری تازه هفته، فال حافظ و کارت صدا' };
  }
  if (block.id === 'education' && dayOfWeek === 0) {
    return { ...base, title: 'آموزش نوا — سازشناسی', description: 'آشنایی با یک ساز، صدا و کاربرد آن', categories: ['instruments', 'vocal'], showIds: ['show-instruments', 'show-better-voice'] };
  }
  if (block.id === 'education' && dayOfWeek === 2) {
    return { ...base, title: 'آموزش نوا — تکنیک آواز', description: 'تمرین و تکنیک کاربردی آواز و صداسازی', categories: ['vocal', 'instruments'], showIds: ['show-better-voice', 'show-instruments'] };
  }
  if (block.id === 'talk' && dayOfWeek === 3) {
    return { ...base, title: 'داستان موسیقی', description: 'قصه و تاریخ موسیقی و آثار ماندگار' };
  }
  return base;
}

/** Grid cell (block + day program) owning a Tehran minute. */
export function resolveGridCell(dayOfWeek: number, minuteOfDay: number, now: Date = new Date()):
  { block: RadioGridBlock; program: RadioGridCellProgram } {
  const minute = ((Math.floor(minuteOfDay) % 1440) + 1440) % 1440;
  const block = RADIO_GRID_BLOCKS.find((b) => minute >= b.startMinute && minute < b.endMinute) || RADIO_GRID_BLOCKS[6];
  return { block, program: gridCellProgram(dayOfWeek, block, now) };
}

export interface RadioGridTrack {
  id: string;
  title: string;
  performerName: string;
  category?: string;
  audioUrl: string;
  durationSeconds?: number;
}

export type RadioGridFillSource = 'stored' | 'user' | 'category' | 'fallback' | 'repeated' | 'empty';

export interface RadioGridCell {
  dayOfWeek: number;
  dayLabel: string;
  dayTheme: string;
  blockId: RadioGridBlockId;
  title: string;
  description: string;
  startMinute: number;
  endMinute: number;
  spoken: boolean;
  contentKind: 'episode' | 'track' | null;
  contentId: string | null;
  contentTitle: string | null;
  contentAudioUrl: string | null;
  contentDurationSeconds: number;
  /** Real class of the selected content (short episodes are interludes). */
  contentClass: RadioDurationClass | null;
  /** Hourly rhythm: main -> interlude -> music. */
  pattern: RadioGridSegment[];
  mainTargetLabel: string;
  fillSource: RadioGridFillSource;
  /** True when the cell has no matching fresh content and needs production. */
  lowContent: boolean;
}

export interface RadioWeeklyGrid {
  poetOfWeek: string;
  cells: RadioGridCell[];
  current: RadioGridCell | null;
  next: RadioGridCell | null;
  lowContentCount: number;
  emptyCount: number;
}

/**
 * Fill the 7×7 weekly grid. Stored schedule slots win; then user tracks
 * where preferred; then episodes matching the cell categories; then the
 * nearest fallback categories. An episode/track is not reused within the
 * week while fresh alternatives exist (7-day anti-repeat); when the pool
 * is exhausted the least-recently-used item returns and the cell is
 * honestly marked 'repeated'. Cells stay 'empty' only with no audio at all.
 */
export function buildWeeklyGrid(params: {
  episodes: RadioEpisode[];
  tracks?: RadioGridTrack[];
  schedule?: RadioScheduleSlot[];
  now?: Date;
}): RadioWeeklyGrid {
  const now = params.now || new Date();
  const published = params.episodes.filter((e) => e.status === 'published' && e.audioUrl);
  const tracks = params.tracks || [];
  const stored = (params.schedule || []).filter((s) => s.isActive && s.episodeId);
  const episodeById = new Map(published.map((e) => [e.id, e]));

  // Week order starts Saturday (Persian week) so anti-repeat LRU is stable.
  const dayOrder = [6, 0, 1, 2, 3, 4, 5];
  const lastUsedAt = new Map<string, number>(); // content key -> cell sequence
  let seq = 0;
  const cells: RadioGridCell[] = [];

  const pickFresh = <T extends { id: string }>(pool: T[], kind: string): { item: T; repeated: boolean } | null => {
    if (pool.length === 0) return null;
    const fresh = pool.filter((i) => !lastUsedAt.has(`${kind}:${i.id}`));
    if (fresh.length > 0) return { item: fresh[0], repeated: false };
    const lru = [...pool].sort(
      (a, b) => (lastUsedAt.get(`${kind}:${a.id}`) ?? -1) - (lastUsedAt.get(`${kind}:${b.id}`) ?? -1)
    )[0];
    return { item: lru, repeated: true };
  };

  for (const day of dayOrder) {
    for (const block of [...RADIO_GRID_BLOCKS].sort((a, b) => a.startMinute - b.startMinute)) {
      seq += 1;
      const program = gridCellProgram(day, block, now);
      let contentKind: RadioGridCell['contentKind'] = null;
      let contentId: string | null = null;
      let contentTitle: string | null = null;
      let contentAudioUrl: string | null = null;
      let contentDurationSeconds = 0;
      let fillSource: RadioGridFillSource = 'empty';

      const storedSlot = stored.find(
        (s) => s.dayOfWeek === day && s.startMinute >= block.startMinute && s.startMinute < block.endMinute &&
          episodeById.has(s.episodeId as string)
      );
      if (storedSlot) {
        const ep = episodeById.get(storedSlot.episodeId as string) as RadioEpisode;
        contentKind = 'episode'; contentId = ep.id; contentTitle = ep.title;
        contentAudioUrl = ep.audioUrl; contentDurationSeconds = ep.durationSeconds || 0; fillSource = 'stored';
      } else if (program.preferUserTracks && tracks.length > 0) {
        const picked = pickFresh(tracks, 'track');
        if (picked) {
          contentKind = 'track'; contentId = picked.item.id;
          contentTitle = `${picked.item.title} — ${picked.item.performerName}`;
          contentAudioUrl = picked.item.audioUrl;
          contentDurationSeconds = picked.item.durationSeconds || 0;
          fillSource = picked.repeated ? 'repeated' : 'user';
        }
      }
      if (!contentId) {
        const byShow = published.filter((e) => program.showIds.includes(e.showId));
        const byCategory = published.filter(
          (e) => program.categories.includes(e.categorySlug) && !byShow.includes(e)
        );
        const matching = [...byShow, ...byCategory];
        const wantMain = program.spoken && program.pattern[0]?.kind === 'main';
        const mains = matching.filter((e) => classifyEpisodeDuration(e.durationSeconds || 0) === 'main');
        // A main block gets a main-length episode even if it repeats,
        // before falling back to a fresh short interlude.
        const picked = wantMain && mains.length > 0
          ? pickFresh(mains, 'episode')
          : pickFresh(matching, 'episode');
        if (picked) {
          contentKind = 'episode'; contentId = picked.item.id; contentTitle = picked.item.title;
          contentAudioUrl = picked.item.audioUrl; contentDurationSeconds = picked.item.durationSeconds || 0;
          fillSource = picked.repeated ? 'repeated' : 'category';
        }
      }
      if (!contentId) {
        const fallbackPool = published.filter((e) => program.fallbackCategories.includes(e.categorySlug));
        const picked = pickFresh(fallbackPool, 'episode') || pickFresh(published, 'episode');
        if (picked) {
          contentKind = 'episode'; contentId = picked.item.id; contentTitle = picked.item.title;
          contentAudioUrl = picked.item.audioUrl; contentDurationSeconds = picked.item.durationSeconds || 0;
          fillSource = picked.repeated ? 'repeated' : 'fallback';
        } else if (tracks.length > 0) {
          const picked = pickFresh(tracks, 'track');
          if (picked) {
            contentKind = 'track'; contentId = picked.item.id;
            contentTitle = `${picked.item.title} — ${picked.item.performerName}`;
            contentAudioUrl = picked.item.audioUrl;
            contentDurationSeconds = picked.item.durationSeconds || 0;
            fillSource = picked.repeated ? 'repeated' : 'fallback';
          }
        }
      }
      if (contentId && contentKind) lastUsedAt.set(`${contentKind}:${contentId}`, seq);

      cells.push({
        dayOfWeek: day,
        dayLabel: PERSIAN_WEEKDAYS[day],
        dayTheme: RADIO_GRID_DAY_THEMES[day]?.title || '',
        blockId: block.id,
        title: program.title,
        description: program.description,
        startMinute: block.startMinute,
        endMinute: block.endMinute,
        spoken: program.spoken,
        contentKind, contentId, contentTitle, contentAudioUrl, contentDurationSeconds,
        contentClass: !contentKind ? null : contentKind === 'track' ? 'music' : classifyEpisodeDuration(contentDurationSeconds),
        pattern: program.pattern,
        mainTargetLabel: program.mainTargetLabel,
        fillSource,
        // Honest low-content: a spoken main block filled only by a short
        // interlude still needs a 10–30 minute main programme produced.
        lowContent:
          fillSource === 'empty' || fillSource === 'fallback' || fillSource === 'repeated' ||
          (program.spoken && program.pattern[0]?.kind === 'main' &&
            contentKind === 'episode' && classifyEpisodeDuration(contentDurationSeconds) !== 'main'),
      });
    }
  }

  const { dayOfWeek, minuteOfDay } = getTehranNowParts(now);
  const current =
    cells.find((c) => c.dayOfWeek === dayOfWeek && minuteOfDay >= c.startMinute && minuteOfDay < c.endMinute) || null;
  let next: RadioGridCell | null = null;
  if (current) {
    const idx = cells.indexOf(current);
    next = cells[(idx + 1) % cells.length] || null;
  }
  return {
    poetOfWeek: poetOfWeek(now),
    cells,
    current,
    next,
    lowContentCount: cells.filter((c) => c.lowContent).length,
    emptyCount: cells.filter((c) => c.fillSource === 'empty').length,
  };
}

// ---- Weekly spoken-content production plan (drafts only, admin approves) ----

export type RadioGridDraftKind = 'night-story' | 'book-summary' | 'poet-week' | 'education' | 'interlude';

export interface RadioGridDraftItem {
  key: string;
  kind: RadioGridDraftKind;
  showId: string;
  title: string;
  topic: string;
  prompt: string;
  /** Kave's standard: قصه شب / خلاصه کتاب are 20–30 minutes (~530 chars/min). */
  targetMinutes: { min: number; max: number };
  targetChars: { min: number; max: number };
  /** Long scripts are written in sequential parts so one model call stays bounded. */
  scriptParts: number;
}

const NIGHT_STORY_THEMES = [
  'حکایتی کلاسیک از گلستان سعدی با ذکر منبع و پیام آن برای امروز',
  'قصه‌ای اصیل و بلند درباره یک نوازنده پیر و شاگرد جوانش',
  'حکایتی از مثنوی مولانا با ذکر منبع، به زبان ساده و آرام',
  'قصه‌ای اصیل درباره دختری که صدای شهر خاموش را دوباره پیدا می‌کند',
  'حکایتی از کلیله و دمنه با ذکر منبع و پیام آن',
  'قصه‌ای اصیل درباره نگهبان فانوس و مسافران شب',
  'حکایتی از منطق‌الطیر عطار با ذکر منبع، روایت ساده و آرام',
  'قصه‌ای اصیل درباره سازسازی که برای هر دل، سازی جدا می‌ساخت',
];
const BOOK_SUMMARY_THEMES = [
  'معرفی و خلاصه «شازده کوچولو» اثر آنتوان دو سنت‌اگزوپری',
  'معرفی و خلاصه «کیمیاگر» اثر پائولو کوئیلو',
  'معرفی و خلاصه «پیرمرد و دریا» اثر ارنست همینگوی',
  'معرفی و خلاصه «انسان در جستجوی معنا» اثر ویکتور فرانکل',
  'معرفی و خلاصه «بادبادک‌باز» اثر خالد حسینی',
  'معرفی و خلاصه «صد سال تنهایی» اثر گابریل گارسیا مارکز',
  'معرفی و خلاصه «عادت‌های اتمی» اثر جیمز کلیر',
  'معرفی و خلاصه «ملت عشق» اثر الیف شافاک',
];
const EDUCATION_THEMES = [
  'تکنیک صدا: تنفس درست پیش از خواندن، تمرین گام‌به‌گام',
  'غلط رایج خوانندگی: فشار به گلو و راه اصلاح آن',
  'ریتم‌خوانی با مترونوم؛ قدم‌های صدا روی ضرب',
  'گرم‌کردن صدا پیش از تمرین؛ برنامه ده دقیقه‌ای ایمن',
  'شناخت دستگاه شور برای خواننده تازه‌کار',
  'کنترل دینامیک: از نجوا تا اوج بدون فریاد',
];

const LONGFORM = { targetMinutes: { min: 20, max: 30 }, targetChars: { min: 10600, max: 15900 }, scriptParts: 4 };
/** Talk/poet/instruments main programmes: 15–20 min. */
const TALK_MAIN = { targetMinutes: { min: 15, max: 20 }, targetChars: { min: 7950, max: 10600 }, scriptParts: 3 };
/** Voice/rhythm education main programmes: 10–15 min with practical exercise. */
const EDUCATION_MAIN = { targetMinutes: { min: 10, max: 15 }, targetChars: { min: 5300, max: 7950 }, scriptParts: 2 };
/** Interludes between mains: 1–3 min. */
const INTERLUDE = { targetMinutes: { min: 1, max: 3 }, targetChars: { min: 530, max: 1590 }, scriptParts: 1 };
const INTERLUDE_THEMES = [
  { showId: 'show-morning', title: 'میان‌برنامه: شعر روز', theme: 'شعر روز؛ معرفی کوتاه یک شاعر و فضای شعر او، بدون جعل بیت و بدون نقل بیت نامطمئن' },
  { showId: 'show-listening-challenge', title: 'میان‌برنامه: فال حافظ', theme: 'دعوت به فال حافظ در سایت و ربات تلگرام؛ بدون ساختن غزل یا بیت جعلی' },
  { showId: 'show-better-voice', title: 'میان‌برنامه: نکته صدا', theme: 'یک نکته کوتاه و ایمن صدا برای امروز، با یک تمرین یک دقیقه‌ای' },
  { showId: 'show-listening-challenge', title: 'میان‌برنامه: معرفی چالش هفته', theme: 'معرفی چالش شنیداری هفته و دعوت به شرکت در سایت و تلگرام' },
  { showId: 'show-morning', title: 'میان‌برنامه: کارت صدا', theme: 'معرفی کارت صدا و دعوت شنونده به ساخت کارت صدای خودش در سایت' },
  { showId: 'show-night', title: 'میان‌برنامه: اعلام برنامه بعدی', theme: 'اعلام آرام برنامه بعدی رادیو نوا و دعوت به ماندن با رادیو' },
];

/**
 * Prompt for one part of a draft script. Long-form قصه شب / خلاصه کتاب are
 * written in 4 sequential parts (~2,700–4,000 chars each) with the previous
 * tail as continuity context; the parts join into one 20–30 minute script.
 */
export function buildDraftScriptPartPrompt(
  item: RadioGridDraftItem,
  partIndex: number,
  previousTail: string
): string {
  if (item.scriptParts <= 1) return item.prompt;
  const perPartMin = Math.round(item.targetChars.min / item.scriptParts);
  const perPartMax = Math.round(item.targetChars.max / item.scriptParts);
  const where =
    partIndex === 0
      ? 'این بخش آغازین است: با معرفی آرام برنامه شروع کن و شنونده را وارد فضا کن؛ پایان‌بندی نکن.'
      : partIndex === item.scriptParts - 1
        ? 'این بخش پایانی است: روایت را کامل و رضایت‌بخش ببند و با خداحافظی آرام برنامه تمام کن.'
        : 'این بخش میانی است: روایت را عمیق‌تر کن، صحنه و گفت‌وگو بساز و پایان‌بندی نکن.';
  const continuity = previousTail
    ? `\n\nپایان بخش قبلی (برای پیوستگی، تکرارش نکن):\n«${previousTail.slice(-600)}»`
    : '';
  return `${item.prompt}\n\nاین بخش ${partIndex + 1} از ${item.scriptParts} متن است و باید بین ${perPartMin} تا ${perPartMax} نویسه باشد؛ مجموع متن نهایی ${item.targetChars.min} تا ${item.targetChars.max} نویسه (${item.targetMinutes.min} تا ${item.targetMinutes.max} دقیقه گویندگی) است. ${where} فقط متن گویندگی همین بخش را برگردان، بدون عنوان و بدون توضیح اضافه.${continuity}`;
}

/**
 * Draft episodes for next week's spoken cells. Scripts are prepared by
 * Gemini and land in the admin review queue — never auto-published.
 * قصه شب and خلاصه کتاب follow Kave's 20–30 minute standard; book
 * summaries are introduction/summary only (no book text, no invented
 * quotes, no ending spoilers); night stories are original or classic
 * tales with source; poet-of-week must not fabricate verses.
 */
export function buildNextWeekDraftPlan(now: Date = new Date()): { weekKey: string; poet: string; items: RadioGridDraftItem[] } {
  const nextWeek = new Date(now.getTime() + 7 * 86400000);
  const weekKey = `grid-${tehranWeekIndex(nextWeek)}`;
  const poet = poetOfWeek(nextWeek);
  const rotate = <T,>(arr: T[], offset: number): T => arr[Math.abs(offset) % arr.length];
  const wk = tehranWeekIndex(nextWeek);
  const items: RadioGridDraftItem[] = [];
  for (let i = 0; i < 3; i += 1) {
    const theme = rotate(NIGHT_STORY_THEMES, wk + i);
    items.push({
      key: `${weekKey}:night-story:${i}`, kind: 'night-story', showId: 'show-night-story',
      title: `قصه شب — قسمت ${i + 1} هفته آینده`,
      topic: `[${weekKey}] ${theme}`,
      prompt: `تو قصه‌گوی آرام «قصه شب» رادیو نوا هستی. یک قصه بلند فارسی آماده گویندگی بنویس (۲۰ تا ۳۰ دقیقه خواندن) با موضوع: ${theme}. قصه باید صحنه، شخصیت و گفت‌وگوی درون روایت داشته باشد و شنونده را تا پایان نگه دارد. اگر حکایت کلاسیک است منبع را در آغاز یا پایان ذکر کن و متن را کاملاً به زبان خودت بازگو و گسترش بده؛ متن هیچ کتاب یا اثر دارای حق نشری را بازنشر نکن و نقل‌قول جعلی از شاعر یا نویسنده واقعی نیاور. قصه اصیل باید ساخته خودت باشد. بدون ادعای پخش زنده.`,
      ...LONGFORM,
    });
  }
  for (let i = 0; i < 2; i += 1) {
    const theme = rotate(BOOK_SUMMARY_THEMES, wk + i);
    items.push({
      key: `${weekKey}:book-summary:${i}`, kind: 'book-summary', showId: 'show-book-summary',
      title: `خلاصه کتاب — قسمت ${i + 1} هفته آینده`,
      topic: `[${weekKey}] ${theme}`,
      prompt: `تو مجری «خلاصه کتاب» رادیو نوا هستی. یک متن گویندگی فارسی بلند و آرام بنویس (۲۰ تا ۳۰ دقیقه) برای ${theme}. ساختار: معرفی نویسنده و فضای کتاب، ایده و پرسش اصلی، مسیر کلی داستان یا فصل‌ها بدون لو دادن پایان، چرا خواندنی است، برای چه کسی مناسب است و جمع‌بندی. فقط معرفی و خلاصه با زبان خودت؛ هیچ جمله‌ای از متن کتاب نقل نکن، نقل‌قول جعلی نساز و پایان داستان را لو نده.`,
      ...LONGFORM,
    });
  }
  items.push({
    key: `${weekKey}:poet-week:0`, kind: 'poet-week', showId: 'show-poet-week',
    title: `شاعر هفته — ${poet}`,
    topic: `[${weekKey}] معرفی ${poet}؛ زندگی، جهان شعری و آثارش`,
    prompt: `تو مجری «شاعر هفته» رادیو نوا هستی. یک متن گویندگی فارسی بلند و آماده اجرا بنویس (۱۵ تا ۲۰ دقیقه) درباره ${poet}: زندگی، جهان شعری، جایگاه در ادبیات فارسی و معرفی آثارش. اطلاعات باید درست و مشهور باشد؛ اگر از نکته‌ای مطمئن نیستی آن را نیاور. هیچ بیتی جعل نکن و شعر تازه‌ای به نام او نساز؛ اگر بیت می‌آوری فقط بیت بسیار مشهور با انتساب درست باشد و اگر مطمئن نیستی اصلاً بیت نیاور. فقط متن گویندگی را برگردان.`,
    ...TALK_MAIN,
  });
  for (let i = 0; i < 2; i += 1) {
    const theme = rotate(EDUCATION_THEMES, wk + i);
    items.push({
      key: `${weekKey}:education:${i}`, kind: 'education', showId: 'show-better-voice',
      title: `آموزش نوا — قسمت ${i + 1} هفته آینده`,
      topic: `[${weekKey}] ${theme}`,
      prompt: `تو مربی صدای «آموزش نوا» هستی. یک متن گویندگی فارسی کاربردی و بلند بنویس (۱۰ تا ۱۵ دقیقه) با موضوع: ${theme}. بخش پایانی حتماً تمرین عملی گام‌به‌گام با زمان‌بندی و تکرار همراه شنونده باشد. تمرین باید ایمن باشد و هشدار بده اگر درد یا گرفتگی صدا هست تمرین متوقف شود. ادعای پزشکی قطعی نکن. فقط متن گویندگی را برگردان.`,
      ...EDUCATION_MAIN,
    });
  }
  for (let i = 0; i < 2; i += 1) {
    const theme = rotate(INTERLUDE_THEMES, wk + i);
    items.push({
      key: `${weekKey}:interlude:${i}`, kind: 'interlude', showId: theme.showId,
      title: `${theme.title} — هفته آینده`,
      topic: `[${weekKey}] ${theme.theme}`,
      prompt: `تو گوینده میان‌برنامه رادیو نوا هستی. یک متن گویندگی فارسی کوتاه و گرم بنویس (۱ تا ۳ دقیقه، بین برنامه‌های اصلی پخش می‌شود) با موضوع: ${theme.theme}. کوتاه، روشن و دعوت‌کننده باشد؛ نقل‌قول یا بیت جعلی نیاور. فقط متن گویندگی را برگردان.`,
      ...INTERLUDE,
    });
  }
  return { weekKey, poet, items };
}

// ============================================================================
// NAVA RADIO INTELLIGENCE — Discovery, License Gate, AI Studios, QC & Scheduler
// ============================================================================

export const OFFICIAL_INSTAGRAM_HANDLE = 'studio4nava';
export const OFFICIAL_INSTAGRAM_URL = 'https://www.instagram.com/studio4nava/';

export type RadioIntelSourceKind =
  | 'historical_archive'
  | 'public_domain_hub'
  | 'university_archive'
  | 'library_archive'
  | 'artist_teacher_site'
  | 'creative_commons'
  | 'education_publisher';

export type RadioIntelContentKind =
  | 'music'
  | 'educational'
  | 'talk_show'
  | 'podcast'
  | 'history_culture'
  | 'user_highlight'
  | 'artist_exclusive';

export type RadioIntelLicenseType =
  | 'public_domain'
  | 'cc0'
  | 'cc-by'
  | 'cc-by-sa'
  | 'cc-by-nc'
  | 'cc-by-nd'
  | 'cc-by-nc-nd'
  | 'written_permission'
  | 'ai_original'
  | 'copyrighted'
  | 'unknown';

export type RadioIntelRightStatus =
  | 'public_domain'
  | 'licensed'
  | 'permission_granted'
  | 'ai_original'
  | 'restricted'
  | 'unknown';

export type RadioIntelApprovalStatus = 'pending' | 'approved' | 'rejected' | 'blocked';

export type RadioDaypart = 'morning' | 'afternoon' | 'evening' | 'night';

export type RadioSchedulePlanKind = 'daily' | 'weekly' | 'two_hour';

export interface RadioIntelSource {
  id: string;
  name: string;
  url: string;
  kind: RadioIntelSourceKind;
  description: string;
  requiresPerFileCheck: boolean;
  verifiedStatus: 'cataloged' | 'verified' | 'paused' | 'blocked';
  notes: string;
  lastCheckedAt: string | null;
  createdAt: string;
}

export interface RadioIntelLicense {
  id: string;
  contentId: string | null;
  workTitle: string;
  composer: string;
  lyricist: string;
  performer: string;
  releaseYear: string;
  recordingYear: string;
  rightsHolder: string;
  licenseType: RadioIntelLicenseType;
  compositionRights: RadioIntelRightStatus;
  lyricsRights: RadioIntelRightStatus;
  performanceRights: RadioIntelRightStatus;
  recordingRights: RadioIntelRightStatus;
  publicDomainWork: boolean;
  publicDomainRecording: boolean;
  streamingAllowed: boolean;
  commercialUseAllowed: boolean;
  editingAllowed: boolean;
  podcastAllowed: boolean;
  attributionRequired: boolean;
  attributionText: string;
  sourceUrl: string;
  geoRestrictions: string;
  expiresAt: string | null;
  permissionDocumented: boolean;
  permissionGrantedAt: string | null;
  permissionNotes: string;
  complianceStatus: 'compliant' | 'review_required' | 'blocked';
  complianceWarnings: string[];
  complianceBlockers: string[];
  createdAt: string;
  updatedAt: string;
}

export interface RadioIntelContent {
  id: string;
  sourceId: string | null;
  licenseId: string | null;
  title: string;
  kind: RadioIntelContentKind;
  topic: string;
  creatorName: string;
  contactPageUrl: string;
  audioUrl: string | null;
  processedAudioUrl: string | null;
  mimeType: string;
  durationSeconds: number;
  summary: string;
  sourcesCited: string[];
  isTeacherSubmission: boolean;
  permissionRequested: boolean;
  permissionGranted: boolean;
  permissionNote: string;
  qualityStatus: 'unchecked' | 'passed' | 'failed';
  status: 'discovered' | 'review_required' | 'approved' | 'rejected' | 'published';
  createdAt: string;
  updatedAt: string;
}

export interface RadioIntelSpeaker {
  id: string;
  name: string;
  roleTitle: string;
  tone: string;
  geminiVoice: 'Kore' | 'Zephyr' | 'Puck' | 'Charon' | 'Fenrir';
  bio: string;
  isFictionalAiPersona: boolean;
  createdAt: string;
}

export interface RadioIntelScript {
  id: string;
  mode: 'educational' | 'talk_show';
  topicId: string;
  formatId: string;
  title: string;
  speakers: string[];
  outline: string;
  scriptText: string;
  researchNotes: string;
  sourcesCited: string[];
  uncertainClaims: string[];
  coverPrompt: string;
  description: string;
  audioUrl: string | null;
  durationSeconds: number;
  qualityCheckId: string | null;
  approvalId: string | null;
  status: 'draft' | 'script_ready' | 'audio_ready' | 'approved' | 'rejected' | 'published';
  createdAt: string;
  updatedAt: string;
}

export interface RadioIntelQualityCheck {
  id: string;
  targetType: 'content' | 'script' | 'episode';
  targetId: string;
  targetTitle: string;
  presetId: string;
  durationSeconds: number;
  sampleRate: number;
  channels: number;
  rmsDb: number;
  peakDb: number;
  noiseFloorDb: number;
  estimatedSnrDb: number;
  clippingRatioPct: number;
  silenceRatioPct: number;
  passed: boolean;
  issues: string[];
  recommendations: string[];
  checkedAt: string;
}

export interface RadioIntelProgram {
  id: string;
  title: string;
  planKind: RadioSchedulePlanKind;
  daypart: RadioDaypart;
  dayOfWeek: number;
  startMinute: number;
  durationMinutes: number;
  contentKind: RadioIntelContentKind;
  itemRefId: string | null;
  itemTitle: string;
  isFallback: boolean;
  licenseVerified: boolean;
  qualityVerified: boolean;
  createdAt: string;
}

export interface RadioIntelPlayHistory {
  id: string;
  itemRefId: string;
  itemTitle: string;
  contentKind: RadioIntelContentKind;
  playedAt: string;
  durationSeconds: number;
}

export interface RadioIntelApproval {
  id: string;
  targetType: 'content' | 'script' | 'license' | 'program';
  targetId: string;
  title: string;
  summary: string;
  licenseStatus: 'compliant' | 'review_required' | 'blocked';
  qualityStatus: 'unchecked' | 'passed' | 'failed';
  status: RadioIntelApprovalStatus;
  decisionNote: string;
  createdAt: string;
  decidedAt: string | null;
}

export interface RadioIntelStore {
  sources: RadioIntelSource[];
  content: RadioIntelContent[];
  licenses: RadioIntelLicense[];
  speakers: RadioIntelSpeaker[];
  scripts: RadioIntelScript[];
  qualityChecks: RadioIntelQualityCheck[];
  programs: RadioIntelProgram[];
  playHistory: RadioIntelPlayHistory[];
  approvals: RadioIntelApproval[];
}

export interface RadioComplianceResult {
  allowedForBroadcast: boolean;
  allowedCommercial: boolean;
  allowedEditing: boolean;
  requiresHumanReview: boolean;
  status: 'compliant' | 'review_required' | 'blocked';
  warnings: string[];
  blockers: string[];
}

export const INITIAL_ARCHIVE_SOURCES: ReadonlyArray<{
  id: string;
  name: string;
  url: string;
  kind: RadioIntelSourceKind;
  description: string;
  notes: string;
}> = [
  {
    id: 'src_internet_archive',
    name: 'آرشیو اینترنت',
    url: 'https://archive.org/details/audio',
    kind: 'historical_archive',
    description: 'مجموعه‌های تاریخی صوتی و ضبط‌های قدیمی که وضعیت مجوز هر فایل باید جداگانه بررسی شود.',
    notes: 'پیش از هر پخش، مالکیت عمومی یا مجوز دقیق فایل و ضبط را تایید کنید.',
  },
  {
    id: 'src_wikimedia_commons',
    name: 'ویکی‌مدیا کامنز',
    url: 'https://commons.wikimedia.org/wiki/Category:Audio_files_of_music',
    kind: 'creative_commons',
    description: 'فایل‌های صوتی و آموزشی دارای برچسب‌های مجوز آزاد و مالکیت عمومی همراه لینک منبع.',
    notes: 'نوع دقیق مجوز و الزام ذکر نام پدیدآورنده را در هر پرونده ثبت کنید.',
  },
  {
    id: 'src_musopen',
    name: 'موسوپن',
    url: 'https://musopen.org/music/',
    kind: 'public_domain_hub',
    description: 'مرجع ضبط‌های کلاسیک در مالکیت عمومی و دارای مجوز بازنشر آزاد.',
    notes: 'همیشه تفاوت بین مالکیت عمومی اثر و مالکیت عمومی ضبط را کنترل کنید.',
  },
  {
    id: 'src_fma',
    name: 'آرشیو موسیقی آزاد',
    url: 'https://freemusicarchive.org/',
    kind: 'creative_commons',
    description: 'مجموعه‌ای از آثار مستقل با مجوزهای متنوع کریتیو کامنز.',
    notes: 'آثار دارای محدودیت غیرتجاری یا عدم تغییر برای استفاده تجاری یا ویرایش مجاز نیستند.',
  },
  {
    id: 'src_librivox',
    name: 'لیبری‌واکس',
    url: 'https://librivox.org/',
    kind: 'library_archive',
    description: 'کتاب‌های صوتی و متون کلاسیک خوانش‌شده در مالکیت عمومی.',
    notes: 'فایل‌ها با بررسی تاریخ و مجوز برای برنامه‌های تاریخ و ادبیات موسیقی مناسب‌اند.',
  },
  {
    id: 'src_loc_national_jukebox',
    name: 'آرشیو کتابخانه کنگره',
    url: 'https://www.loc.gov/collections/national-jukebox/',
    kind: 'library_archive',
    description: 'ضبط‌های تاریخی و اسناد صوتی دانشگاهی و کتابخانه‌ای با توضیح حقوقی.',
    notes: 'محدودیت‌های جغرافیایی و شرایط بازنشر هر اثر را بررسی کنید.',
  },
  {
    id: 'src_europeana_sounds',
    name: 'آرشیو صوتی یوروپیانا',
    url: 'https://www.europeana.eu/en/collections/topic/186-music',
    kind: 'university_archive',
    description: 'میراث صوتی موزه‌ها، دانشگاه‌ها و کتابخانه‌های معتبر بین‌المللی.',
    notes: 'فقط مواردی که برچسب صریح پخش عمومی دارند پذیرفته شوند.',
  },
  {
    id: 'src_teacher_direct',
    name: 'ثبت مستقیم استادان و آموزشگاه‌ها',
    url: 'https://studionava.ir/',
    kind: 'artist_teacher_site',
    description: 'پرتال ثبت همکاری با استادان موسیقی، خوانندگان و تولیدکنندگان آموزشی با اجازه کتبی.',
    notes: 'هیچ اثری بدون ثبت اجازه کتبی و نام صاحب اثر منتشر نمی‌شود.',
  },
];

export const EDUCATIONAL_TOPICS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'singing', label: 'خوانندگی' },
  { id: 'breathing', label: 'تنفس در آواز' },
  { id: 'warmup', label: 'گرم کردن صدا' },
  { id: 'voice_control', label: 'کنترل صدا' },
  { id: 'ear_training', label: 'تربیت شنیداری' },
  { id: 'rhythm', label: 'ریتم‌شناسی' },
  { id: 'basic_composition', label: 'آهنگ‌سازی مقدماتی' },
  { id: 'music_theory', label: 'تئوری موسیقی' },
  { id: 'instruments', label: 'معرفی سازها' },
  { id: 'guitar', label: 'آموزش گیتار' },
  { id: 'piano', label: 'آموزش پیانو' },
  { id: 'violin', label: 'آموزش ویولن' },
  { id: 'iranian_music', label: 'موسیقی ایرانی' },
  { id: 'classical', label: 'موسیقی کلاسیک' },
  { id: 'jazz', label: 'موسیقی جاز' },
  { id: 'pop', label: 'موسیقی پاپ' },
  { id: 'world_styles', label: 'سبک‌های موسیقی جهان' },
  { id: 'history', label: 'تاریخ موسیقی' },
  { id: 'notable_artists', label: 'معرفی هنرمندان مطرح' },
];

export const TALK_SHOW_FORMATS: ReadonlyArray<{ id: string; label: string; description: string }> = [
  { id: 'gap_music', label: 'گپ موسیقایی', description: 'گفت‌وگوی صمیمی و پرکشش درباره دنیای موسیقی و اجرا.' },
  { id: 'master_student', label: 'استاد و هنرجو', description: 'پرسش‌های واقعی هنرجویان و پاسخ آموزشی گام‌به‌گام.' },
  { id: 'debate', label: 'مناظره موسیقایی', description: 'نگاه دو دیدگاه متفاوت و محترمانه به یک موضوع تخصصی.' },
  { id: 'behind_the_music', label: 'پشت پرده موسیقی', description: 'بررسی داستان ساخت آثار، آرایش صدا و فضای تاریخی.' },
  { id: 'qa', label: 'پرسش و پاسخ موسیقی', description: 'پاسخ دقیق به پرسش‌های پرتکرار آواز، ساز و تمرین.' },
  { id: 'roundtable', label: 'میزگرد نوا', description: 'هم‌اندیشی چند مجری با تخصص‌های مکمل.' },
  { id: 'music_tech', label: 'موسیقی و تکنولوژی', description: 'تلاقی ضبط مدرن، هوش مصنوعی و خلاقیت انسانی.' },
];

export const DEFAULT_RADIO_SPEAKERS: ReadonlyArray<RadioIntelSpeaker> = [
  {
    id: 'spk_ava',
    name: 'آوا',
    roleTitle: 'مجری اصلی و راهنمای آواز',
    tone: 'گرم، روشن و آموزشی',
    geminiVoice: 'Kore',
    bio: 'شخصیت مصنوعی اصلی رادیو نوا برای معرفی مفاهیم آواز، تنفس و تربیت شنیداری.',
    isFictionalAiPersona: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'spk_radin',
    name: 'رادین',
    roleTitle: 'کارشناس تاریخ و تحلیل موسیقی',
    tone: 'آرام، دقیق و پژوهشگر',
    geminiVoice: 'Charon',
    bio: 'شخصیت مصنوعی متخصص تاریخ موسیقی، دستگاه‌ها و داستان آثار کلاسیک.',
    isFictionalAiPersona: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'spk_negar',
    name: 'نگار',
    roleTitle: 'هنرجوی کنجکاو و مجری گفت‌وگو',
    tone: 'پرانرژی، صمیمی و پرسشگر',
    geminiVoice: 'Zephyr',
    bio: 'شخصیت مصنوعی نماینده شنوندگان برای طرح پرسش‌های کاربردی و شفاف.',
    isFictionalAiPersona: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'spk_parsa',
    name: 'پارسا',
    roleTitle: 'متخصص ریتم و فناوری صدا',
    tone: 'پویا، شفاف و مدرن',
    geminiVoice: 'Puck',
    bio: 'شخصیت مصنوعی برای بررسی ریتم، ضبط خانگی و فناوری‌های نوین موسیقی.',
    isFictionalAiPersona: true,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

export const AUDIO_PROCESSING_PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  targetRmsDb: number;
  maxPeakDb: number;
  minSnrDb: number;
  maxClippingPct: number;
  maxSilencePct: number;
  eqNote: string;
}> = [
  {
    id: 'speech_warm',
    label: 'گفتار گرم رادیویی',
    targetRmsDb: -16,
    maxPeakDb: -1,
    minSnrDb: 18,
    maxClippingPct: 0.5,
    maxSilencePct: 55,
    eqNote: 'کاهش فرکانس‌های بم ناخواسته زیر ۸۰ هرتز، تقویت ملایم وضوح گفتار و یکسان‌سازی بلندی صدا.',
  },
  {
    id: 'education_clear',
    label: 'آموزش شفاف',
    targetRmsDb: -15,
    maxPeakDb: -1,
    minSnrDb: 20,
    maxClippingPct: 0.3,
    maxSilencePct: 48,
    eqNote: 'فشرده‌سازی ملایم برای شنیدن جزئیات آموزشی روی تلفن همراه و هدفون.',
  },
  {
    id: 'music_balanced',
    label: 'موسیقی متعادل',
    targetRmsDb: -14,
    maxPeakDb: -0.5,
    minSnrDb: 16,
    maxClippingPct: 0.4,
    maxSilencePct: 40,
    eqNote: 'حفظ پویایی طبیعی سازها با سقف اوج ایمن برای جلوگیری از اعوجاج.',
  },
];

export const RADIO_INTEL_CONTENT_LABELS: Record<RadioIntelContentKind, string> = {
  music: 'موسیقی مجاز',
  educational: 'برنامه آموزشی',
  talk_show: 'گفت‌وگوی چندنفره',
  podcast: 'پادکست',
  history_culture: 'تاریخ و فرهنگ',
  user_highlight: 'اثر منتخب کاربران',
  artist_exclusive: 'برنامه اختصاصی هنرمند',
};

export const RADIO_INTEL_LICENSE_LABELS: Record<RadioIntelLicenseType, string> = {
  public_domain: 'مالکیت عمومی',
  cc0: 'کریتیو کامنز بدون شرط',
  'cc-by': 'کریتیو کامنز با ذکر نام',
  'cc-by-sa': 'کریتیو کامنز با ذکر نام و اشتراک مشابه',
  'cc-by-nc': 'کریتیو کامنز غیرتجاری',
  'cc-by-nd': 'کریتیو کامنز بدون تغییر',
  'cc-by-nc-nd': 'کریتیو کامنز غیرتجاری و بدون تغییر',
  written_permission: 'اجازه کتبی صاحب اثر',
  ai_original: 'تولید اختصاصی هوش مصنوعی نوا',
  copyrighted: 'دارای حق نشر محدود',
  unknown: 'نامشخص — نیازمند بررسی انسانی',
};

export function isSafeExternalHttpUrl(raw: string): boolean {
  const value = (raw || '').trim();
  if (!value) return false;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === '0.0.0.0' ||
      host === '::1' ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function evaluateRadioLicenseCompliance(
  input: Partial<RadioIntelLicense> & {
    intendedCommercial?: boolean;
    intendedEditing?: boolean;
    freeDownloadOnly?: boolean;
  }
): RadioComplianceResult {
  const warnings: string[] = [];
  const blockers: string[] = [];
  const licenseType = input.licenseType || 'unknown';
  const intendedCommercial = Boolean(input.intendedCommercial ?? input.commercialUseAllowed);
  const intendedEditing = Boolean(input.intendedEditing ?? input.editingAllowed);

  // Rule 1: PD composition ≠ PD recording
  if (input.publicDomainWork && !input.publicDomainRecording && input.recordingRights === 'unknown') {
    warnings.push('مالکیت عمومی بودن اثر به معنای آزاد بودن ضبط صوتی نیست؛ حقوق اجرا و ضبط باید جداگانه تایید شود.');
    blockers.push('حقوق ضبط صوتی این اثر مشخص نشده است.');
  }

  // Rule 2: Separate layers check
  const rightLayers: Array<[string, RadioIntelRightStatus | undefined]> = [
    ['آهنگسازی', input.compositionRights],
    ['شعر یا متن', input.lyricsRights],
    ['اجرا', input.performanceRights],
    ['ضبط صوتی', input.recordingRights],
  ];
  for (const [label, status] of rightLayers) {
    if (status === 'restricted') {
      blockers.push(`بخش «${label}» دارای محدودیت حق نشر است.`);
    } else if (!status || status === 'unknown') {
      warnings.push(`وضعیت حقوقی بخش «${label}» هنوز بررسی نشده است.`);
    }
  }

  // Rule 8: Free download ≠ broadcast license
  if (input.freeDownloadOnly) {
    blockers.push('قابلیت دانلود رایگان مجوز پخش رادیویی یا بازنشر محسوب نمی‌شود.');
  }

  // Rule 7: Unknown / copyrighted without written permission
  if (licenseType === 'unknown') {
    blockers.push('نوع مجوز نامشخص است و پرونده برای بررسی انسانی مسدود می‌شود.');
  }
  if (licenseType === 'copyrighted' && !input.permissionDocumented) {
    blockers.push('اثر دارای حق نشر است و اجازه کتبی معتبر ثبت نشده است.');
  }
  if (licenseType === 'written_permission' && !input.permissionDocumented) {
    blockers.push('برای استفاده از مجوز کتبی باید اطلاعات سند و تاریخ اجازه ثبت شود.');
  }

  // Rule 3–6: CC subtype checks
  if ((licenseType === 'cc-by-nc' || licenseType === 'cc-by-nc-nd') && intendedCommercial) {
    blockers.push('مجوز غیرتجاری برای استفاده تجاری یا همراه تبلیغات مجاز نیست.');
  }
  if ((licenseType === 'cc-by-nd' || licenseType === 'cc-by-nc-nd') && intendedEditing) {
    blockers.push('مجوز بدون تغییر اجازه ویرایش، برش یا ترکیب در برنامه را نمی‌دهد.');
  }
  if (licenseType === 'cc-by-sa') {
    warnings.push('در مجوز اشتراک مشابه باید شرایط یکسان برای بخش اقتباسی حفظ و ذکر شود.');
  }
  if (licenseType === 'cc-by' || licenseType === 'cc-by-sa' || licenseType === 'cc-by-nc' || licenseType === 'cc-by-nd' || licenseType === 'cc-by-nc-nd') {
    if (!input.attributionText?.trim()) {
      warnings.push('متن ذکر نام پدیدآورنده ثبت نشده است.');
    }
    if (!input.sourceUrl?.trim()) {
      warnings.push('نشانی منبع اصلی برای ارجاع قانونی ثبت نشده است.');
    }
  }

  // Streaming / expiry check
  if (input.streamingAllowed === false) {
    blockers.push('اجازه پخش آنلاین برای این فایل فعال نشده است.');
  }
  if (input.expiresAt) {
    const exp = new Date(input.expiresAt).getTime();
    if (Number.isFinite(exp) && exp < Date.now()) {
      blockers.push('اعتبار زمانی این مجوز به پایان رسیده است.');
    }
  }

  const allowedForBroadcast = blockers.length === 0;
  const allowedCommercial =
    allowedForBroadcast &&
    licenseType !== 'cc-by-nc' &&
    licenseType !== 'cc-by-nc-nd' &&
    Boolean(input.commercialUseAllowed || licenseType === 'public_domain' || licenseType === 'cc0' || licenseType === 'ai_original');
  const allowedEditing =
    allowedForBroadcast &&
    licenseType !== 'cc-by-nd' &&
    licenseType !== 'cc-by-nc-nd' &&
    Boolean(input.editingAllowed || licenseType === 'public_domain' || licenseType === 'cc0' || licenseType === 'ai_original');

  const requiresHumanReview = blockers.length > 0 || warnings.length > 0;
  const status: 'compliant' | 'review_required' | 'blocked' =
    blockers.length > 0 ? 'blocked' : warnings.length > 0 ? 'review_required' : 'compliant';

  return {
    allowedForBroadcast,
    allowedCommercial,
    allowedEditing,
    requiresHumanReview,
    status,
    warnings,
    blockers,
  };
}

export function resolveDaypart(startMinute: number): RadioDaypart {
  const m = ((Math.floor(startMinute) % 1440) + 1440) % 1440;
  if (m >= 300 && m < 720) return 'morning';
  if (m >= 720 && m < 1020) return 'afternoon';
  if (m >= 1020 && m < 1320) return 'evening';
  return 'night';
}

export function buildSmartRadioSchedule(params: {
  planKind: RadioSchedulePlanKind;
  contents: RadioIntelContent[];
  scripts: RadioIntelScript[];
  playHistory: RadioIntelPlayHistory[];
  startDayOfWeek?: number;
  startMinute?: number;
}): RadioIntelProgram[] {
  const nowIso = new Date().toISOString();
  const approvedItems: Array<{
    id: string;
    title: string;
    kind: RadioIntelContentKind;
    durationMinutes: number;
    licenseVerified: boolean;
    qualityVerified: boolean;
  }> = [];

  for (const c of params.contents) {
    if (c.status === 'approved' || c.status === 'published') {
      approvedItems.push({
        id: c.id,
        title: c.title,
        kind: c.kind,
        durationMinutes: Math.max(10, Math.min(60, Math.round((c.durationSeconds || 900) / 60))),
        licenseVerified: true,
        qualityVerified: c.qualityStatus === 'passed',
      });
    }
  }
  for (const s of params.scripts) {
    if (s.status === 'approved' || s.status === 'published') {
      approvedItems.push({
        id: s.id,
        title: s.title,
        kind: s.mode === 'talk_show' ? 'talk_show' : 'educational',
        durationMinutes: Math.max(10, Math.min(45, Math.round((s.durationSeconds || 900) / 60))),
        licenseVerified: true,
        qualityVerified: Boolean(s.qualityCheckId),
      });
    }
  }

  const recentSet = new Set(params.playHistory.slice(0, 10).map((h) => h.itemRefId));
  const pool = approvedItems.sort((a, b) => Number(recentSet.has(a.id)) - Number(recentSet.has(b.id)));

  const dayList =
    params.planKind === 'weekly'
      ? [0, 1, 2, 3, 4, 5, 6]
      : [typeof params.startDayOfWeek === 'number' ? params.startDayOfWeek % 7 : new Date().getDay()];

  const slotTemplates =
    params.planKind === 'two_hour'
      ? [
          { startMinute: params.startMinute ?? 1080, durationMinutes: 25, preferred: 'music' as RadioIntelContentKind, label: 'گشایش با موسیقی مجاز' },
          { startMinute: (params.startMinute ?? 1080) + 25, durationMinutes: 30, preferred: 'educational' as RadioIntelContentKind, label: 'آموزش تخصصی نوا' },
          { startMinute: (params.startMinute ?? 1080) + 55, durationMinutes: 30, preferred: 'talk_show' as RadioIntelContentKind, label: 'گپ موسیقایی' },
          { startMinute: (params.startMinute ?? 1080) + 85, durationMinutes: 20, preferred: 'history_culture' as RadioIntelContentKind, label: 'تاریخ و داستان موسیقی' },
          { startMinute: (params.startMinute ?? 1080) + 105, durationMinutes: 15, preferred: 'user_highlight' as RadioIntelContentKind, label: 'جمع‌بندی و منتخب شنوندگان' },
        ]
      : [
          { startMinute: 480, durationMinutes: 45, preferred: 'music' as RadioIntelContentKind, label: 'آغاز روز با موسیقی مجاز' },
          { startMinute: 600, durationMinutes: 30, preferred: 'educational' as RadioIntelContentKind, label: 'کلاس صبحگاهی آواز و ساز' },
          { startMinute: 780, durationMinutes: 45, preferred: 'talk_show' as RadioIntelContentKind, label: 'گپ نیمروز نوا' },
          { startMinute: 960, durationMinutes: 30, preferred: 'podcast' as RadioIntelContentKind, label: 'پادکست تخصصی نوا' },
          { startMinute: 1140, durationMinutes: 45, preferred: 'history_culture' as RadioIntelContentKind, label: 'شب‌های تاریخ و فرهنگ موسیقی' },
          { startMinute: 1260, durationMinutes: 30, preferred: 'user_highlight' as RadioIntelContentKind, label: 'آثار منتخب جامعه نوا' },
        ];

  const usedIds = new Set<string>();
  const output: RadioIntelProgram[] = [];
  let seq = 1;

  for (const day of dayList) {
    let lastKind: RadioIntelContentKind | null = null;
    for (const tpl of slotTemplates) {
      const candidate =
        pool.find((item) => item.kind === tpl.preferred && !usedIds.has(item.id)) ||
        pool.find((item) => item.kind !== lastKind && !usedIds.has(item.id)) ||
        pool.find((item) => !usedIds.has(item.id)) ||
        null;

      if (candidate) {
        usedIds.add(candidate.id);
        lastKind = candidate.kind;
        output.push({
          id: `prg_${Date.now()}_${seq++}`,
          title: tpl.label,
          planKind: params.planKind,
          daypart: resolveDaypart(tpl.startMinute),
          dayOfWeek: day,
          startMinute: tpl.startMinute % 1440,
          durationMinutes: tpl.durationMinutes,
          contentKind: candidate.kind,
          itemRefId: candidate.id,
          itemTitle: candidate.title,
          isFallback: false,
          licenseVerified: candidate.licenseVerified,
          qualityVerified: candidate.qualityVerified,
          createdAt: nowIso,
        });
      } else {
        lastKind = tpl.preferred;
        output.push({
          id: `prg_${Date.now()}_${seq++}`,
          title: tpl.label,
          planKind: params.planKind,
          daypart: resolveDaypart(tpl.startMinute),
          dayOfWeek: day,
          startMinute: tpl.startMinute % 1440,
          durationMinutes: tpl.durationMinutes,
          contentKind: tpl.preferred,
          itemRefId: null,
          itemTitle: 'نوبت رزرو — نیازمند محتوای تاییدشده و مجاز',
          isFallback: true,
          licenseVerified: false,
          qualityVerified: false,
          createdAt: nowIso,
        });
      }
    }
  }

  return output;
}



/**
 * Resolve a job script update exactly as the admin sent it.
 * Manual text is stored verbatim (no trimming/rewriting) so TTS reads
 * precisely the approved wording. Providing scriptText marks it manual
 * unless scriptManual is explicitly false.
 */
export function resolveJobScriptUpdate(
  existing: { scriptText: string; scriptManual: boolean },
  body: { scriptText?: unknown; scriptManual?: unknown }
): { scriptText: string; scriptManual: boolean } {
  if (typeof body.scriptText !== 'string') {
    return {
      scriptText: existing.scriptText,
      scriptManual: typeof body.scriptManual === 'boolean' ? body.scriptManual : existing.scriptManual,
    };
  }
  return {
    scriptText: body.scriptText.slice(0, 22000),
    scriptManual: typeof body.scriptManual === 'boolean' ? body.scriptManual : body.scriptText.trim().length > 0,
  };
}

/** AI scriptwriter may only replace a manual script after explicit admin confirmation. */
export function canAiOverwriteScript(
  job: { scriptText: string; scriptManual: boolean },
  confirmOverwrite: unknown
): boolean {
  if (!job.scriptManual || !job.scriptText.trim()) return true;
  return confirmOverwrite === true;
}
// ============================================================================
// STAGE 1 — AUTONOMOUS RADIO ENGINE: Permanent Dual Hosts, 11 Programs,
// Lifecycle, Replay Policy, Content Mix, 11 Agents & Lexicon Bridge Contract
// (Additive definitions only — existing runtime stores remain untouched.)
// ============================================================================

export type RadioEpisodeLifecycleStatus =
  | 'draft'
  | 'researching'
  | 'producing'
  | 'quality_check'
  | 'awaiting_approval'
  | 'approved'
  | 'scheduled'
  | 'on_air'
  | 'archived'
  | 'suspended';

export interface PermanentRadioHostProfile {
  id: 'ostad_nava' | 'navachi';
  name: string;
  roleTitle: string;
  personaSummary: string;
  voiceId: 'Charon' | 'Zephyr' | 'Kore' | 'Puck' | 'Fenrir';
  language: 'fa-IR';
  speechRate: number;
  tone: string;
  humorStyle: string;
  vocabularyStyle: string;
  interactionRules: string[];
  roleDuties: string[];
  energyByProgramType: {
    morning: number; // 1..10
    educational: number;
    talkShow: number;
    story: number;
    night: number;
    shortTip: number;
  };
  isFictionalAiPersona: true;
  impersonationForbidden: true;
}

export const OSTAD_NAVA_PROFILE: PermanentRadioHostProfile = {
  id: 'ostad_nava',
  name: 'استاد نوا',
  roleTitle: 'مجری متخصص و دقیق',
  personaSummary: 'شخصیتی حرفه‌ای، مطلع، آرام، دقیق و قابل اعتماد که مفاهیم پیچیدهٔ موسیقی و زبان فارسی را ساده و کاربردی توضیح می‌دهد.',
  voiceId: 'Charon',
  language: 'fa-IR',
  speechRate: 0.96,
  tone: 'آرام، گرم، علمی و اطمینان‌بخش',
  humorStyle: 'لبخند ملایم، کنایه‌های هوشمندانهٔ کوتاه و همیشه محترمانه',
  vocabularyStyle: 'فارسی معیار روشن همراه با اصطلاحات تخصصی که بلافاصله به زبان ساده توضیح داده می‌شوند',
  interactionRules: [
    'هرگز وارد سخنرانی طولانی و یک‌طرفه نمی‌شود و هر چند جمله به نواچی مجال واکنش می‌دهد.',
    'به شوخی‌های نواچی واکنش صمیمی و طبیعی نشان می‌دهد، نه خشک و رسمی.',
    'تلفظ درست واژه‌های تخصصی و فارسی را بر اساس فرهنگ تأییدشدهٔ نوا رعایت می‌کند.',
    'ادعاهای تاریخی یا پزشکی نامطمئن را به‌صراحت مشروط یا نیازمند بازبینی انسانی اعلام می‌کند.',
  ],
  roleDuties: [
    'ارائهٔ اطلاعات تخصصی و معتبر',
    'توضیح مفاهیم دشوار با زبان ساده و مثال‌های کاربردی',
    'اصلاح اشتباهات و برداشت‌های نادرست',
    'حفظ کیفیت علمی و آموزشی برنامه و پاسخ به پرسش‌های نواچی',
  ],
  energyByProgramType: {
    morning: 7,
    educational: 6,
    talkShow: 7,
    story: 5,
    night: 3,
    shortTip: 7,
  },
  isFictionalAiPersona: true,
  impersonationForbidden: true,
};

export const NAVACHI_PROFILE: PermanentRadioHostProfile = {
  id: 'navachi',
  name: 'نواچی',
  roleTitle: 'مجری کنجکاو و شوخ‌طبع',
  personaSummary: 'شخصیتی صمیمی، پرانرژی، کنجکاو، بازیگوش و پرسشگر که نمایندهٔ ذهن شنونده است و برنامه را زنده و شنیدنی نگه می‌دارد.',
  voiceId: 'Zephyr',
  language: 'fa-IR',
  speechRate: 1.04,
  tone: 'پرانرژی، صمیمی، کنجکاو و سرزنده',
  humorStyle: 'شوخی‌های کوتاه، غیرتکراری و متناسب با موضوع، بدون تمسخر یا لودگی',
  vocabularyStyle: 'فارسی روان، طبیعی و امروزی همراه با واژگان روزمرهٔ قابل فهم',
  interactionRules: [
    'صرفاً فهرست سؤال از پیش نوشته‌شده نمی‌خواند و بر اساس پاسخ لحظه‌ای استاد نوا واکنش نشان می‌دهد.',
    'هرجا توضیح تخصصی سخت شود، با مثال یا شوخی کوتاه درخواست شفاف‌سازی می‌کند.',
    'با به چالش کشیدن دوستانهٔ استاد نوا، بحث را پویا و جذاب نگه می‌دارد.',
    'در برنامه‌های شبانه انرژی و شوخی را ملایم‌تر می‌کند تا آرامش فضا حفظ شود.',
  ],
  roleDuties: [
    'پرسیدن سؤال‌هایی که شنونده در ذهن دارد',
    'طرح پرسش‌های غیرمنتظره و ایجاد شوخی‌های متناسب',
    'درخواست مثال و توضیح بیشتر',
    'جلوگیری از تبدیل برنامه به سخنرانی خشک',
  ],
  energyByProgramType: {
    morning: 9,
    educational: 8,
    talkShow: 9,
    story: 6,
    night: 4,
    shortTip: 9,
  },
  isFictionalAiPersona: true,
  impersonationForbidden: true,
};

export const PERMANENT_DUAL_HOSTS: readonly PermanentRadioHostProfile[] = [
  OSTAD_NAVA_PROFILE,
  NAVACHI_PROFILE,
];

export interface AutonomousProgramDefinition {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  categorySlug: string;
  productionCadence: 'daily' | 'weekly' | 'biweekly' | 'event';
  targetDurationMinutes: number;
  replayIntervalMinDays: number;
  replayIntervalMaxDays: number;
  defaultDualHost: boolean;
  ostadEnergy: number;
  navachiEnergy: number;
  lexiconFocus: boolean; // آیا برنامه به‌طور ویژه به فرهنگ و تلفظ فارسی متصل است
  isExistingShow: boolean;
}

/**
 * سه برنامهٔ جدید درخواستی در طرح جامع که در کنار هشت برنامهٔ فعلی
 * مجموعاً یازده برنامه را تشکیل می‌دهند (بدون تغییر خودکار در فروشگاه فعلی).
 */
export const STAGE1_NEW_RADIO_SHOWS: Omit<RadioShow, 'episodesCount' | 'totalPlays'>[] = [
  {
    id: 'show-music-world',
    slug: 'donyaye-musighi',
    title: 'دنیای موسیقی',
    subtitle: 'سفر میان سبک‌ها، فرهنگ‌ها و رویدادهای موسیقی جهان',
    description: 'معرفی سبک‌های موسیقی جهان، تاریخچهٔ جریان‌های ماندگار و گفت‌وگو دربارهٔ پیوند فرهنگ‌ها با استاد نوا و نواچی.',
    hostName: 'استاد نوا و نواچی',
    hostPersona: 'گفت‌وگومحور، مستند، پرکشش و مقایسهٔ فرهنگی',
    categorySlug: 'stories',
    categoryLabel: 'قصه و تاریخ موسیقی',
    scheduleLabel: 'هفتگی · یکشنبه‌ها ۲۰:۰۰',
    coverTone: 'from-[#9B6BE0]/30 via-[#211B29] to-[#F0A7C8]/20',
    isActive: true,
    sortOrder: 9,
  },
  {
    id: 'show-one-minute-music',
    slug: 'yek-daghigheh-musighi',
    title: 'یک دقیقه موسیقی',
    subtitle: 'نکتهٔ سریع روزانه دربارهٔ صدا، موسیقی و تلفظ درست',
    description: 'اپیزودهای کوتاه و پرانرژی با استاد نوا و نواچی برای یادگیری یک نکتهٔ کاربردی، یک اصطلاح موسیقایی یا یک واژهٔ فارسی در یک دقیقه.',
    hostName: 'استاد نوا و نواچی',
    hostPersona: 'کوتاه، دقیق، سرگرم‌کننده و به‌یادماندنی',
    categorySlug: 'morning',
    categoryLabel: 'صبحگاهی و انگیزشی',
    scheduleLabel: 'روزانه · ۱۲:۰۰',
    coverTone: 'from-[#F0A7C8]/30 via-[#292131] to-[#9B6BE0]/25',
    isActive: true,
    sortOrder: 10,
  },
  {
    id: 'show-daily-practice',
    slug: 'tamrine-rooz',
    title: 'تمرین روز',
    subtitle: 'یک تمرین عملی و کوتاه روزانه برای صدا، ریتم و بیان فارسی',
    description: 'راهنمای گام‌به‌گام روزانه برای گرم‌کردن صدا، کنترل نفس، تربیت شنیداری و تلفظ دقیق واژه‌ها همراه با مثال صوتی.',
    hostName: 'استاد نوا و نواچی',
    hostPersona: 'عملی، دقیق، انگیزه‌بخش و گام‌به‌گام',
    categorySlug: 'vocal',
    categoryLabel: 'صداسازی و آواز',
    scheduleLabel: 'روزانه · ۱۶:۳۰',
    coverTone: 'from-[#7B52C7]/35 via-[#211B29] to-[#D66BA6]/25',
    isActive: true,
    sortOrder: 11,
  },
];

export const ALL_AUTONOMOUS_RADIO_PROGRAMS: readonly AutonomousProgramDefinition[] = [
  {
    id: 'show-morning',
    slug: 'sobh-e-nava',
    title: 'صبح نوا',
    subtitle: 'شروع روز با موسیقی و نکته‌های کوتاه شنیداری',
    description: 'آغاز روز با انرژی ملایم، مراقبت از حنجره و یک پیشنهاد موسیقایی.',
    categorySlug: 'morning',
    productionCadence: 'daily',
    targetDurationMinutes: 8,
    replayIntervalMinDays: 7,
    replayIntervalMaxDays: 10,
    defaultDualHost: true,
    ostadEnergy: 7,
    navachiEnergy: 9,
    lexiconFocus: true,
    isExistingShow: true,
  },
  {
    id: 'show-song-story',
    slug: 'ghesseh-yek-ahang',
    title: 'قصه یک آهنگ',
    subtitle: 'پشت‌پرده، ساختار و داستان آثار ماندگار',
    description: 'تحلیل مستند فرم، شعر و داستان شکل‌گیری آثار ماندگار.',
    categorySlug: 'stories',
    productionCadence: 'weekly',
    targetDurationMinutes: 15,
    replayIntervalMinDays: 14,
    replayIntervalMaxDays: 21,
    defaultDualHost: true,
    ostadEnergy: 5,
    navachiEnergy: 6,
    lexiconFocus: true,
    isExistingShow: true,
  },
  {
    id: 'show-better-voice',
    slug: 'sedaye-behtar',
    title: 'صدای بهتر',
    subtitle: 'تمرین‌های کاربردی آواز، بیان و کنترل نفس',
    description: 'درس‌های تخصصی صداسازی، تنفس، بیان و وضوح تلفظ فارسی.',
    categorySlug: 'vocal',
    productionCadence: 'weekly',
    targetDurationMinutes: 14,
    replayIntervalMinDays: 14,
    replayIntervalMaxDays: 21,
    defaultDualHost: true,
    ostadEnergy: 6,
    navachiEnergy: 8,
    lexiconFocus: true,
    isExistingShow: true,
  },
  {
    id: 'show-music-talk',
    slug: 'gap-e-musighai',
    title: 'گپ موسیقایی',
    subtitle: 'گفت‌وگوی زنده و شوخ‌طبعانهٔ دو مجری هوشمند',
    description: 'گپ و مباحثهٔ دوستانهٔ استاد نوا و نواچی دربارهٔ دنیای موسیقی و هنر.',
    categorySlug: 'talk',
    productionCadence: 'daily',
    targetDurationMinutes: 16,
    replayIntervalMinDays: 10,
    replayIntervalMaxDays: 14,
    defaultDualHost: true,
    ostadEnergy: 7,
    navachiEnergy: 9,
    lexiconFocus: false,
    isExistingShow: true,
  },
  {
    id: 'show-instruments',
    slug: 'saz-shenasi-nava',
    title: 'سازشناسی نوا',
    subtitle: 'آشنایی با صدا، تاریخچه و کاربرد سازها',
    description: 'معرفی دقیق سازهای ایرانی و جهانی همراه با اصطلاحات درست آن‌ها.',
    categorySlug: 'instruments',
    productionCadence: 'weekly',
    targetDurationMinutes: 12,
    replayIntervalMinDays: 14,
    replayIntervalMaxDays: 21,
    defaultDualHost: true,
    ostadEnergy: 6,
    navachiEnergy: 7,
    lexiconFocus: true,
    isExistingShow: true,
  },
  {
    id: 'show-night',
    slug: 'nava-dar-shab',
    title: 'نوا در شب',
    subtitle: 'روایت‌های آرام و شنیدنی‌های شبانه',
    description: 'روایت آرام، شعرخوانی با تلفظ معیار و فضای آرامش‌بخش شبانه.',
    categorySlug: 'night',
    productionCadence: 'daily',
    targetDurationMinutes: 12,
    replayIntervalMinDays: 10,
    replayIntervalMaxDays: 14,
    defaultDualHost: true,
    ostadEnergy: 3,
    navachiEnergy: 4,
    lexiconFocus: true,
    isExistingShow: true,
  },
  {
    id: 'show-music-world',
    slug: 'donyaye-musighi',
    title: 'دنیای موسیقی',
    subtitle: 'سفر میان سبک‌ها، فرهنگ‌ها و رویدادهای موسیقی جهان',
    description: 'بررسی سبک‌ها، جغرافیای موسیقی و تازه‌های فرهنگی جهان.',
    categorySlug: 'stories',
    productionCadence: 'weekly',
    targetDurationMinutes: 15,
    replayIntervalMinDays: 14,
    replayIntervalMaxDays: 21,
    defaultDualHost: true,
    ostadEnergy: 6,
    navachiEnergy: 8,
    lexiconFocus: true,
    isExistingShow: false,
  },
  {
    id: 'show-one-minute-music',
    slug: 'yek-daghigheh-musighi',
    title: 'یک دقیقه موسیقی',
    subtitle: 'نکتهٔ سریع روزانه دربارهٔ صدا، موسیقی و تلفظ درست',
    description: 'بستهٔ سریع یک‌دقیقه‌ای دربارهٔ موسیقی، ریشه‌شناسی یا تلفظ درست یک واژهٔ فارسی.',
    categorySlug: 'morning',
    productionCadence: 'daily',
    targetDurationMinutes: 1,
    replayIntervalMinDays: 7,
    replayIntervalMaxDays: 10,
    defaultDualHost: true,
    ostadEnergy: 7,
    navachiEnergy: 9,
    lexiconFocus: true,
    isExistingShow: false,
  },
  {
    id: 'show-daily-practice',
    slug: 'tamrine-rooz',
    title: 'تمرین روز',
    subtitle: 'یک تمرین عملی و کوتاه روزانه برای صدا، ریتم و بیان فارسی',
    description: 'تمرین روزانهٔ آواز، تنفس، گوش موسیقایی و ادای دقیق واژه‌ها.',
    categorySlug: 'vocal',
    productionCadence: 'daily',
    targetDurationMinutes: 5,
    replayIntervalMinDays: 7,
    replayIntervalMaxDays: 12,
    defaultDualHost: true,
    ostadEnergy: 6,
    navachiEnergy: 8,
    lexiconFocus: true,
    isExistingShow: false,
  },
  {
    id: 'show-talents',
    slug: 'estedadhaye-nava',
    title: 'استعدادهای نوا',
    subtitle: 'ویژه اجراهای منتخب جامعه با رضایت هنرمند',
    description: 'معرفی آثار و اجراهای کاربران نوا تنها پس از دریافت رضایت صریح پخش.',
    categorySlug: 'community',
    productionCadence: 'weekly',
    targetDurationMinutes: 15,
    replayIntervalMinDays: 10,
    replayIntervalMaxDays: 14,
    defaultDualHost: true,
    ostadEnergy: 6,
    navachiEnergy: 8,
    lexiconFocus: false,
    isExistingShow: true,
  },
  {
    id: 'show-listening-challenge',
    slug: 'chalesh-shenidari',
    title: 'چالش شنیداری',
    subtitle: 'آزمون تشخیص ساز، ریتم و تلفظ واژه‌ها',
    description: 'آزمون تعاملی تقویت گوش موسیقایی و تشخیص تلفظ درست فارسی.',
    categorySlug: 'challenge',
    productionCadence: 'weekly',
    targetDurationMinutes: 10,
    replayIntervalMinDays: 7,
    replayIntervalMaxDays: 14,
    defaultDualHost: true,
    ostadEnergy: 7,
    navachiEnergy: 9,
    lexiconFocus: true,
    isExistingShow: true,
  },
];

export const RADIO_EPISODE_LIFECYCLE: ReadonlyArray<{
  status: RadioEpisodeLifecycleStatus;
  label: string;
}> = [
  { status: 'draft', label: 'پیش‌نویس' },
  { status: 'researching', label: 'در حال پژوهش' },
  { status: 'producing', label: 'در حال تولید' },
  { status: 'quality_check', label: 'کنترل کیفیت' },
  { status: 'awaiting_approval', label: 'در انتظار تأیید' },
  { status: 'approved', label: 'تأییدشده' },
  { status: 'scheduled', label: 'زمان‌بندی‌شده' },
  { status: 'on_air', label: 'در حال پخش' },
  { status: 'archived', label: 'آرشیو دائمی' },
  { status: 'suspended', label: 'معلق‌شده' },
];

export const DEFAULT_REPLAY_POLICY_DAYS = {
  short: { minDays: 7, maxDays: 10 },
  talkShow: { minDays: 10, maxDays: 14 },
  longEducational: { minDays: 14, maxDays: 21 },
  occasionBound: { minDays: 30, maxDays: 365 },
} as const;

export const DEFAULT_DAILY_CONTENT_MIX_PCT = {
  educational: 30,
  dualHostTalk: 20,
  licensedMusicAndArchive: 20,
  entertainmentAndStory: 15,
  userConsentedContent: 10,
  specialOccasions: 5,
} as const;

export const AUTONOMOUS_RADIO_AGENTS: ReadonlyArray<{
  id: string;
  name: string;
  responsibility: string;
}> = [
  { id: 'radio_manager', name: 'مدیر رادیو نوا', responsibility: 'مدیریت کل رادیو، برنامه‌ها، صف پخش و آرشیو دائمی' },
  { id: 'podcast_manager', name: 'مدیر پادکست نوا', responsibility: 'تولید اپیزودهای بلند، گفت‌وگوها و پادکست‌های تخصصی' },
  { id: 'education_agent', name: 'ایجنت آموزش نوا', responsibility: 'تولید آموزش‌های آواز، ساز، تئوری موسیقی، ریتم و زبان فارسی' },
  { id: 'topic_discovery', name: 'ایجنت کشف موضوع', responsibility: 'یافتن موضوعات تازه و جلوگیری از تکرار با بانک موضوعات' },
  { id: 'scriptwriter', name: 'ایجنت سناریونویس', responsibility: 'نگارش گفت‌وگوی طبیعی و زنده برای استاد نوا و نواچی' },
  { id: 'voice_production', name: 'ایجنت تولید صدا', responsibility: 'تولید صدای مستقل دو مجری با حفظ هویت صوتی و راهنمای تلفظ' },
  { id: 'audio_quality', name: 'ایجنت کیفیت صوت', responsibility: 'بررسی نویز، بلندی، اعوجاج، سکوت و استاندارد پخش' },
  { id: 'archive_manager', name: 'مدیر آرشیو نوا', responsibility: 'نگهداری دائمی تمام اپیزودها، نسخه‌ها و سابقهٔ پخش' },
  { id: 'scheduler_agent', name: 'ایجنت زمان‌بندی', responsibility: 'ساخت جدول پخش متنوع، فاصلهٔ تکرار و پشتیبان اضطراری' },
  { id: 'copyright_agent', name: 'ایجنت حق نشر', responsibility: 'بررسی مجوز آهنگسازی، شعر، ضبط و رضایت‌نامهٔ کاربران' },
  { id: 'analytics_agent', name: 'ایجنت تحلیل نوا', responsibility: 'تحلیل شنیده‌شدن، نرخ تکمیل و پیشنهاد بهبود روزانه' },
];

/**
 * پل اتصال سست‌جفت (کم‌وابسته) بین رادیو و هستهٔ مستقل فرهنگ و تلفظ فارسی:
 * پیش از تولید صدای استاد نوا و نواچی، متن از نظر تلفظ و هم‌نویسه‌ها آماده می‌شود.
 */
export function prepareScriptWithLexiconBridge(
  scriptText: string,
  glossary: PronunciationGlossaryTerm[]
): PronunciationBridgeResult {
  return applyPronunciationGlossary(scriptText, glossary);
}

// ============================================================================
// STAGE 5 — DUAL-HOST PRE-TTS PRONUNCIATION PIPELINE & EDUCATIONAL SHOWS
// Connects verified Persian Lexicon & Pronunciation Audio Bank into استاد نوا
// (Charon) and نواچی (Zephyr) strictly as a downstream consumer.
// Paid external TTS calls remain DISABLED by default (dry-run blueprint only).
// ============================================================================

export type EducationalLexiconShowFormat =
  | 'word_of_the_day'
  | 'pronunciation_clinic'
  | 'etymology_and_dialect';

export interface EducationalShowFormatDescriptor {
  id: EducationalLexiconShowFormat;
  title: string;
  programId: string;
  programTitle: string;
  targetDurationSeconds: number;
  description: string;
}

export const LEXICON_EDUCATIONAL_SHOW_FORMATS: ReadonlyArray<EducationalShowFormatDescriptor> = [
  {
    id: 'word_of_the_day',
    title: 'واژهٔ روز',
    programId: 'show-one-minute-music',
    programTitle: 'یک دقیقه موسیقی',
    targetDurationSeconds: 75,
    description: 'معرفی سریع یک واژه یا اصطلاح موسیقی و ادبی همراه با معنی، تلفظ و ارجاع به فرهنگ نوا.',
  },
  {
    id: 'pronunciation_clinic',
    title: 'تمرین تلفظ و بیان',
    programId: 'show-daily-practice',
    programTitle: 'تمرین روز',
    targetDurationSeconds: 180,
    description: 'تمرین عملی ادای صحیح هجاها، تکیه، تفاوت معیار و محاوره‌ای و هشدار هم‌نویسه‌ها.',
  },
  {
    id: 'etymology_and_dialect',
    title: 'ریشه و گویش',
    programId: 'show-music-world',
    programTitle: 'دنیای موسیقی',
    targetDurationSeconds: 240,
    description: 'بررسی ریشه، مقایسهٔ منابع معتبر فارسی و آشنایی با تنوع گویش‌ها بدون پنهان‌کردن اختلاف نظرها.',
  },
];

export interface DualHostDialogueTurn {
  speaker: 'ostad_nava' | 'navachi';
  text: string;
  pauseAfterMs?: number;
  focusAudioUrl?: string | null;
}

export interface PreparedDualHostTtsTurn {
  index: number;
  speaker: 'ostad_nava' | 'navachi';
  speakerName: string;
  voiceId: PermanentRadioHostProfile['voiceId'];
  speechRate: number;
  energyLevel: number;
  originalText: string;
  preparedTextForTts: string;
  pauseAfterMs: number;
  characterCount: number;
  estimatedSeconds: number;
  matchedTerms: PronunciationBridgeResult['matchedTerms'];
  homographWarnings: string[];
  unverifiedCount: number;
  audioClipHints: string[];
}

export interface DualHostTtsPipelineResult {
  programId: string;
  programTitle: string;
  turns: PreparedDualHostTtsTurn[];
  totalCharacters: number;
  estimatedDurationSeconds: number;
  totalMatchedTerms: number;
  totalUnverifiedTerms: number;
  homographWarnings: string[];
  audioClipHints: string[];
  readyForTtsProduction: boolean;
  blockers: string[];
  externalCallsEnabled: false;
  paidTtsTriggered: false;
  aiDisclosureText: string;
}

export interface LexiconBridgeEntryInput {
  slug: string;
  headword: string;
  diacriticizedHeadword: string;
  definitions: string[];
  etymology: string;
  meaningComparisonNote: string;
  dataTier: 'sample_fixture' | 'verified_canonical';
  verificationLabel: 'تأییدشده' | 'تأییدنشده';
  discrepancies: Array<{
    field: string;
    summary: string;
    status: string;
  }>;
  sourceCitations: Array<{
    sourceTitle: string;
    editionOrVersion: string;
    verifiedDate: string;
  }>;
  pronunciations: Array<{
    headword: string;
    style: 'standard' | 'colloquial' | 'literary' | 'technical' | 'dialect';
    dialectCode: string;
    diacriticizedForm: string;
    ipa: string;
    formattedSyllables: string;
    ttsRespellingHint: string;
    homographGroupId: string | null;
    disambiguationCue: string;
    verified: boolean;
    verificationLabel: 'تأییدشده' | 'تأییدنشده';
    originType: 'authoritative_source' | 'linguist_verified' | 'human_speaker_verified' | 'ai_suggested';
    preferredAudioUrl: string | null;
  }>;
  permalink: string;
  attributionText: string;
}

export interface EducationalLexiconEpisodeDraft {
  format: EducationalLexiconShowFormat;
  formatTitle: string;
  programId: string;
  programTitle: string;
  headword: string;
  slug: string;
  title: string;
  description: string;
  dataTier: 'sample_fixture' | 'verified_canonical';
  isSandboxPreview: boolean;
  readyForBroadcast: boolean;
  broadcastBlockers: string[];
  permalink: string;
  attributionText: string;
  sourcesSummary: string[];
  discrepancyDisclosed: boolean;
  unverifiedPronunciationDisclosed: boolean;
  pipeline: DualHostTtsPipelineResult;
}

function getProgramEnergy(
  program: AutonomousProgramDefinition
): { ostadEnergy: number; navachiEnergy: number } {
  return {
    ostadEnergy: program.ostadEnergy,
    navachiEnergy: program.navachiEnergy,
  };
}

/**
 * پیش‌پردازش کامل گفت‌وگوی دو مجری دائمی (استاد نوا و نواچی) پیش از تولید صوت:
 * - تنها تلفظ‌های تأییدشده را اعمال می‌کند.
 * - برای هر هم‌نویسه یا تلفظ تأییدنشده تولید نهایی را مسدود و به بازبینی انسانی ارجاع می‌دهد.
 * - هیچ تماس شبکه یا سرویس پولی برقرار نمی‌کند (صرفاً نقشهٔ آمادهٔ تولید صوت).
 */
export function prepareDualHostScriptForTts(params: {
  programId: string;
  turns: DualHostDialogueTurn[];
  glossary: PronunciationGlossaryTerm[];
  allowUnverifiedPronunciations?: boolean;
}): DualHostTtsPipelineResult {
  const program =
    ALL_AUTONOMOUS_RADIO_PROGRAMS.find((p) => p.id === params.programId) ||
    ALL_AUTONOMOUS_RADIO_PROGRAMS[0];
  const { ostadEnergy, navachiEnergy } = getProgramEnergy(program);
  const allowUnverified = Boolean(params.allowUnverifiedPronunciations);

  const blockers: string[] = [];
  const allHomographWarnings: string[] = [];
  const allAudioHints = new Set<string>();
  const preparedTurns: PreparedDualHostTtsTurn[] = [];

  let totalCharacters = 0;
  let totalEstimatedSeconds = 0;
  let totalMatchedTerms = 0;
  let totalUnverifiedTerms = 0;

  params.turns.forEach((turn, idx) => {
    const cleanText = (turn.text || '').trim();
    if (!cleanText) return;

    const host = turn.speaker === 'ostad_nava' ? OSTAD_NAVA_PROFILE : NAVACHI_PROFILE;
    const bridge = applyPronunciationGlossary(cleanText, params.glossary);
    const pauseAfterMs = Math.max(120, Math.min(2500, turn.pauseAfterMs ?? 380));
    const charCount = bridge.preparedTextForTts.length;
    const estSec = Math.round(((charCount / (13 * host.speechRate)) + pauseAfterMs / 1000) * 10) / 10;

    const clipHints = Array.from(
      new Set(
        [
          turn.focusAudioUrl || null,
          ...bridge.matchedTerms.map((m) => m.preferredAudioUrl || null),
        ].filter((u): u is string => Boolean(u))
      )
    );
    clipHints.forEach((u) => allAudioHints.add(u));

    bridge.homographWarnings.forEach((w) => {
      if (!allHomographWarnings.includes(w)) allHomographWarnings.push(w);
    });

    totalCharacters += charCount;
    totalEstimatedSeconds += estSec;
    totalMatchedTerms += bridge.matchedTerms.length;
    totalUnverifiedTerms += bridge.unverifiedCount;

    preparedTurns.push({
      index: idx,
      speaker: turn.speaker,
      speakerName: host.name,
      voiceId: host.voiceId,
      speechRate: host.speechRate,
      energyLevel: turn.speaker === 'ostad_nava' ? ostadEnergy : navachiEnergy,
      originalText: cleanText,
      preparedTextForTts: bridge.preparedTextForTts,
      pauseAfterMs,
      characterCount: charCount,
      estimatedSeconds: estSec,
      matchedTerms: bridge.matchedTerms,
      homographWarnings: bridge.homographWarnings,
      unverifiedCount: bridge.unverifiedCount,
      audioClipHints: clipHints,
    });
  });

  if (preparedTurns.length === 0) {
    blockers.push('متن گفت‌وگوی دو مجری خالی است.');
  }
  if (allHomographWarnings.length > 0) {
    blockers.push(
      `تعداد ${allHomographWarnings.length} هشدار هم‌نویسه وجود دارد؛ پیش از تولید صوت، معنای دقیق باید توسط انسان مشخص شود.`
    );
  }
  if (totalUnverifiedTerms > 0 && !allowUnverified) {
    blockers.push(
      `تعداد ${totalUnverifiedTerms} واژه دارای تلفظ «تأییدنشده» در متن است و تا تأیید متخصص اجازهٔ تولید نهایی صوت ندارد.`
    );
  }

  return {
    programId: program.id,
    programTitle: program.title,
    turns: preparedTurns,
    totalCharacters,
    estimatedDurationSeconds: Math.round(totalEstimatedSeconds * 10) / 10,
    totalMatchedTerms,
    totalUnverifiedTerms,
    homographWarnings: allHomographWarnings,
    audioClipHints: Array.from(allAudioHints),
    readyForTtsProduction: blockers.length === 0,
    blockers,
    externalCallsEnabled: false,
    paidTtsTriggered: false,
    aiDisclosureText:
      'این برنامه با شخصیت‌های مصنوعی استاد نوا و نواچی و با تکیه بر فرهنگ و بانک تلفظ نوا تهیه و پیش از انتشار بازبینی انسانی می‌شود.',
  };
}

/**
 * ساخت پیش‌نویس گفت‌وگوی آموزشی دو نفره (استاد نوا و نواچی) بر پایهٔ مدخل واقعی فرهنگ نوا.
 * - اختلاف نظر منابع را پنهان نمی‌کند.
 * - تلفظ تأییدنشده یا آزمایشی را هرگز به‌عنوان تلفظ قطعی اعلام نمی‌کند.
 * - نشانی مستقیم مدخل و انتساب منصفانه به نوا را در توضیحات اپیزود ثبت می‌کند.
 */
export function buildEducationalLexiconEpisodeDraft(params: {
  entry: LexiconBridgeEntryInput;
  format: EducationalLexiconShowFormat;
}): EducationalLexiconEpisodeDraft {
  const { entry, format } = params;
  const descriptor =
    LEXICON_EDUCATIONAL_SHOW_FORMATS.find((f) => f.id === format) ||
    LEXICON_EDUCATIONAL_SHOW_FORMATS[0];

  const primaryPron =
    entry.pronunciations.find((p) => p.style === 'standard') ||
    entry.pronunciations[0] ||
    null;
  const colloquialPron = entry.pronunciations.find((p) => p.style === 'colloquial') || null;
  const dialectPron = entry.pronunciations.find((p) => p.style === 'dialect') || null;
  const isHomograph =
    entry.pronunciations.filter((p) => Boolean(p.homographGroupId)).length > 1;
  const hasUnverified = entry.pronunciations.some((p) => p.verificationLabel !== 'تأییدشده');
  const hasDiscrepancies = entry.discrepancies.length > 0;
  const firstDef = entry.definitions[0] || 'تعریف این مدخل در فرهنگ نوا نیازمند تکمیل است.';
  const sourcesSummary = entry.sourceCitations.map(
    (c) => `${c.sourceTitle} (${c.editionOrVersion} · ${c.verifiedDate})`
  );

  const turns: DualHostDialogueTurn[] = [];
  if (format === 'word_of_the_day') {
    turns.push({
      speaker: 'navachi',
      text: `سلام به شنونده‌های خوب یک دقیقه موسیقی! استاد نوا، امروز سراغ چه واژه‌ای رفتیم؟`,
      pauseAfterMs: 320,
    });
    turns.push({
      speaker: 'ostad_nava',
      text: `سلام نواچی عزیز. امروز واژهٔ «${entry.headword}» را بررسی می‌کنیم: ${firstDef}`,
      pauseAfterMs: 420,
    });
    if (primaryPron) {
      turns.push({
        speaker: 'navachi',
        text: `این واژه را در فارسی معیار چطور بخوانیم که اشتباه نشود؟`,
        pauseAfterMs: 300,
      });
      turns.push({
        speaker: 'ostad_nava',
        text:
          primaryPron.verificationLabel === 'تأییدشده'
            ? `صورت معیار و تأییدشدهٔ آن «${primaryPron.diacriticizedForm || entry.headword}» با هجابندی ${primaryPron.formattedSyllables} است.`
            : `صورت پیشنهادی فعلی «${primaryPron.diacriticizedForm || entry.headword}» است، اما فعلاً برچسب «تأییدنشده» دارد و تا بررسی نهایی متخصص نباید به‌عنوان تلفظ قطعی یاد گرفته شود.`,
        pauseAfterMs: 420,
        focusAudioUrl: primaryPron.preferredAudioUrl,
      });
    }
    if (hasDiscrepancies) {
      turns.push({
        speaker: 'ostad_nava',
        text: `نکتهٔ علمی مهم این است که منابع دربارهٔ این مدخل اختلاف نظر ثبت‌شده دارند: ${entry.discrepancies[0].summary}`,
        pauseAfterMs: 400,
      });
    }
    turns.push({
      speaker: 'navachi',
      text: `چه خوب که با شفافیت می‌گوییم! برای دیدن منابع و جزئیات مدخل «${entry.headword}»، به صفحهٔ فرهنگ فارسی نوا سر بزنید.`,
      pauseAfterMs: 300,
    });
  } else if (format === 'pronunciation_clinic') {
    turns.push({
      speaker: 'navachi',
      text: `وقت تمرین روز است! استاد نوا، من همیشه روی تلفظ «${entry.headword}» مکث می‌کنم؛ بیایید هجابه‌هجا تمرینش کنیم.`,
      pauseAfterMs: 340,
    });
    if (isHomograph) {
      const cues = entry.pronunciations
        .map((p) => `${p.diacriticizedForm}${p.disambiguationCue ? ` یعنی ${p.disambiguationCue}` : ''}`)
        .join(' و ');
      turns.push({
        speaker: 'ostad_nava',
        text: `دقیقاً انتخاب خوبی کردی، چون «${entry.headword}» هم‌نویسه است! یعنی بسته به معنا خوانش عوض می‌شود: ${cues}.`,
        pauseAfterMs: 480,
      });
    } else if (primaryPron) {
      turns.push({
        speaker: 'ostad_nava',
        text: `با آرامش همراه من تکرار کنید: هجابندی «${primaryPron.formattedSyllables}». ${
          primaryPron.verificationLabel === 'تأییدشده'
            ? 'این تلفظ توسط متخصص تأیید شده است.'
            : 'یادآوری می‌کنم این نمونه هنوز در صف تأیید متخصص است و با برچسب «تأییدنشده» ثبت شده است.'
        }`,
        pauseAfterMs: 450,
        focusAudioUrl: primaryPron.preferredAudioUrl,
      });
    }
    if (colloquialPron) {
      turns.push({
        speaker: 'navachi',
        text: `تلفظ روزمرهٔ تهران هم با فارسی معیار فرق دارد؟`,
        pauseAfterMs: 300,
      });
      turns.push({
        speaker: 'ostad_nava',
        text: `بله، در گفتار محاوره‌ای صورت «${colloquialPron.diacriticizedForm}» را جداگانه از صورت معیار ثبت کرده‌ایم تا این دو با هم اشتباه نشوند.`,
        pauseAfterMs: 400,
        focusAudioUrl: colloquialPron.preferredAudioUrl,
      });
    }
    turns.push({
      speaker: 'navachi',
      text: `عالی شد! دو بار آهسته و یک بار روان تکرار کنید تا روی زبان بنشیند.`,
      pauseAfterMs: 300,
    });
  } else {
    turns.push({
      speaker: 'navachi',
      text: `در بخش ریشه و گویش دنیای موسیقی هستیم. استاد نوا، واژهٔ «${entry.headword}» از کجا آمده است؟`,
      pauseAfterMs: 340,
    });
    turns.push({
      speaker: 'ostad_nava',
      text: entry.etymology
        ? `${entry.etymology}`
        : `ریشه‌شناسی دقیق واژهٔ «${entry.headword}» نیازمند تکمیل ارجاع صفحه‌به‌صفحه از منابع تخصصی است.`,
      pauseAfterMs: 420,
    });
    if (entry.meaningComparisonNote) {
      turns.push({
        speaker: 'ostad_nava',
        text: `در مقایسهٔ منابع معتبر فارسی: ${entry.meaningComparisonNote}`,
        pauseAfterMs: 400,
      });
    }
    if (dialectPron) {
      turns.push({
        speaker: 'navachi',
        text: `در گویش‌های منطقه‌ای ایران هم صورت خاصی برای آن ثبت شده است؟`,
        pauseAfterMs: 300,
      });
      turns.push({
        speaker: 'ostad_nava',
        text: `بله، در فرهنگ نوا نمونهٔ گویشی جداگانه ثبت می‌شود تا کنار فارسی معیار و محاوره‌ای قابل مقایسه باشد؛ ${
          dialectPron.verificationLabel === 'تأییدشده'
            ? 'این صورت گویشی تأیید شده است.'
            : 'این مورد هنوز نیازمند بررسی گویش‌شناس و گویشور بومی است.'
        }`,
        pauseAfterMs: 420,
        focusAudioUrl: dialectPron.preferredAudioUrl,
      });
    }
    if (hasDiscrepancies) {
      turns.push({
        speaker: 'navachi',
        text: `یعنی وقتی فرهنگ‌ها نظر یکسان ندارند، نوا هیچ اختلافی را پنهان نمی‌کند؟`,
        pauseAfterMs: 300,
      });
      turns.push({
        speaker: 'ostad_nava',
        text: `دقیقاً! اختلاف ثبت‌شده این است: ${entry.discrepancies[0].summary}`,
        pauseAfterMs: 420,
      });
    }
  }

  const glossary: PronunciationGlossaryTerm[] = entry.pronunciations.map((p) => ({
    headword: p.headword,
    normalizedKey: '',
    diacriticizedForm: p.diacriticizedForm,
    ipa: p.ipa,
    ttsRespellingHint: p.ttsRespellingHint,
    preferredAudioUrl: p.preferredAudioUrl,
    homographGroupId: p.homographGroupId,
    disambiguationCue: p.disambiguationCue,
    verified: p.verificationLabel === 'تأییدشده',
    originType: p.originType,
    style: p.style,
    dialectCode: p.dialectCode as PronunciationGlossaryTerm['dialectCode'],
  }));

  const pipeline = prepareDualHostScriptForTts({
    programId: descriptor.programId,
    turns,
    glossary,
    allowUnverifiedPronunciations: false,
  });

  const broadcastBlockers: string[] = [...pipeline.blockers];
  if (entry.dataTier === 'sample_fixture') {
    broadcastBlockers.unshift('این پیش‌نویس بر پایهٔ دادهٔ آزمایشی محیط ایزوله ساخته شده و اجازهٔ پخش عمومی ندارد.');
  }
  if (entry.verificationLabel !== 'تأییدشده') {
    broadcastBlockers.push('مدخل اصلی هنوز به تأیید نهایی متخصص نرسیده است.');
  }

  return {
    format,
    formatTitle: descriptor.title,
    programId: descriptor.programId,
    programTitle: descriptor.programTitle,
    headword: entry.headword,
    slug: entry.slug,
    title: `${descriptor.title}: واژهٔ «${entry.headword}»`,
    description: `${firstDef}\n\n${entry.attributionText}`,
    dataTier: entry.dataTier,
    isSandboxPreview: entry.dataTier === 'sample_fixture',
    readyForBroadcast: broadcastBlockers.length === 0,
    broadcastBlockers,
    permalink: entry.permalink,
    attributionText: entry.attributionText,
    sourcesSummary,
    discrepancyDisclosed: hasDiscrepancies,
    unverifiedPronunciationDisclosed: hasUnverified,
    pipeline,
  };
}

const VALID_EDUCATIONAL_FORMATS = new Set<string>(
  LEXICON_EDUCATIONAL_SHOW_FORMATS.map((f) => f.id)
);

/**
 * مسیر فقط‌خواندنی و ایزولهٔ پیش‌نمایش اتصال فرهنگ فارسی به دو مجری دائمی رادیو:
 * GET /api/v1/lexicon/radio-bridge/preview?slug=...&format=...&preview_samples=1
 * - هرگز تماس بیرونی یا هزینهٔ TTS ایجاد نمی‌کند.
 * - دادهٔ آزمایشی را در حالت پیش‌فرض مسدود می‌کند (۴۰۴).
 */
export function handleStage5RadioBridgePreview(params: {
  url: URL;
  method: string;
  lookupEntry: (slug: string, previewSamples: boolean) => LexiconBridgeEntryInput | null;
  controlCenter?: IsolatedControlCenterStore;
}): { status: number; headers: Record<string, string>; body: Record<string, unknown> | null } | null {
  const { url, method, lookupEntry, controlCenter } = params;
  if (url.pathname !== '/api/v1/lexicon/radio-bridge/preview') {
    return null;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Accept, Content-Type',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Nava-Lexicon-API-Version': 'v1',
  };

  if (method === 'OPTIONS') {
    return { status: 204, headers, body: null };
  }
  if (method !== 'GET') {
    return {
      status: 405,
      headers,
      body: {
        apiVersion: 'v1',
        ok: false,
        data: null,
        error: 'فقط درخواست خواندنی GET روی پیش‌نمایش پل رادیو مجاز است.',
      },
    };
  }

  if (controlCenter?.getState().killSwitchActive) {
    controlCenter.recordBlockedOperation(
      'operation_blocked_by_kill_switch',
      'مسیر پیش‌نمایش گفت‌وگوی رادیویی به‌دلیل فعال بودن کلید توقف اضطراری متوقف شد.'
    );
    return {
      status: 503,
      headers: {
        ...headers,
        'X-Nava-Kill-Switch': 'active',
      },
      body: {
        apiVersion: 'v1',
        ok: false,
        blockedBy: 'kill_switch',
        data: null,
        error: 'کلید توقف اضطراری فعال است؛ ساخت پیش‌نمایش گفت‌وگو و آماده‌سازی صوتی متوقف شد.',
      },
    };
  }

  const rawSlug = (url.searchParams.get('slug') || '').trim().slice(0, 140);
  if (!rawSlug) {
    return {
      status: 400,
      headers,
      body: {
        apiVersion: 'v1',
        ok: false,
        data: null,
        error: 'پارامتر slug برای ساخت پیش‌نمایش گفت‌وگو الزامی است.',
      },
    };
  }

  const rawFormat = (url.searchParams.get('format') || 'word_of_the_day').trim();
  if (!VALID_EDUCATIONAL_FORMATS.has(rawFormat)) {
    return {
      status: 400,
      headers,
      body: {
        apiVersion: 'v1',
        ok: false,
        data: null,
        error: 'قالب برنامه نامعتبر است. مقادیر مجاز: word_of_the_day, pronunciation_clinic, etymology_and_dialect.',
      },
    };
  }

  const previewSamples = url.searchParams.get('preview_samples') === '1';
  const entry = lookupEntry(rawSlug, previewSamples);
  if (!entry) {
    return {
      status: 404,
      headers: {
        ...headers,
        'X-Nava-Lexicon-Data-Tier': previewSamples ? 'sample_fixture_preview' : 'verified_canonical',
      },
      body: {
        apiVersion: 'v1',
        ok: false,
        data: null,
        error: previewSamples
          ? 'مدخل درخواستی برای پیش‌نمایش یافت نشد.'
          : 'مدخل تأییدشدهٔ متخصص با این نشانه در دسترس نیست. برای آزمون فنی نمونه‌های آزمایشی، preview_samples=1 را اضافه کنید.',
      },
    };
  }

  const draft = buildEducationalLexiconEpisodeDraft({
    entry,
    format: rawFormat as EducationalLexiconShowFormat,
  });

  return {
    status: 200,
    headers: {
      ...headers,
      'X-Nava-Lexicon-Data-Tier': entry.dataTier,
    },
    body: {
      apiVersion: 'v1',
      ok: true,
      data: {
        ...draft,
        availableFormats: LEXICON_EDUCATIONAL_SHOW_FORMATS,
        sandboxNotice: draft.isSandboxPreview
          ? 'پیش‌نمایش آزمایشی محیط ایزوله — بر پایهٔ دادهٔ غیرتأییدشده؛ اجازهٔ تولید صوت یا پخش عمومی ندارد.'
          : null,
      },
    },
  };
}

// ============================================================================
// STAGE 6 — AUTONOMOUS RADIO DAILY ENGINE (ISOLATED DRY-RUN & CRON BLUEPRINT)
// Pure planning, safety gates, replay cooldown, and 11-program 24h scheduling.
// NO live Cloudflare Cron triggers deployed, NO wrangler.toml mutations,
// NO production D1 writes, NO paid external API calls triggered.
// ============================================================================

const ALLOWED_LIFECYCLE_TRANSITIONS: Record<
  RadioEpisodeLifecycleStatus,
  readonly RadioEpisodeLifecycleStatus[]
> = {
  draft: ['researching', 'suspended'],
  researching: ['producing', 'draft', 'suspended'],
  producing: ['quality_check', 'researching', 'suspended'],
  quality_check: ['awaiting_approval', 'producing', 'suspended'],
  awaiting_approval: ['approved', 'producing', 'suspended'],
  approved: ['scheduled', 'archived', 'suspended'],
  scheduled: ['on_air', 'approved', 'suspended'],
  on_air: ['archived', 'suspended'],
  archived: ['scheduled', 'suspended'],
  suspended: ['draft', 'awaiting_approval', 'archived'],
};

export function canTransitionEpisodeLifecycle(
  from: RadioEpisodeLifecycleStatus,
  to: RadioEpisodeLifecycleStatus
): { allowed: boolean; reason: string } {
  if (from === to) {
    return { allowed: true, reason: 'وضعیت بدون تغییر است.' };
  }
  const nextList = ALLOWED_LIFECYCLE_TRANSITIONS[from] || [];
  if (nextList.includes(to)) {
    return { allowed: true, reason: 'انتقال چرخهٔ عمر مجاز است.' };
  }
  return {
    allowed: false,
    reason: `انتقال مستقیم از وضعیت «${from}» به «${to}» مجاز نیست و باید مراحل بازبینی و کنترل کیفیت طی شوند.`,
  };
}

export interface AutonomousRadioSafetyConfig {
  killSwitchActive: boolean;
  dailyBudgetCapUsd: number;
  spentTodayUsd: number;
  estimatedRunCostUsd: number;
  maxEpisodesPerDay: number;
  episodesProducedToday: number;
  paidExternalServicesEnabled: false;
}

export interface AutonomousSafetyGateResult {
  allowed: boolean;
  killSwitchActive: boolean;
  budgetExceeded: boolean;
  episodeCapReached: boolean;
  remainingBudgetUsd: number;
  blockers: string[];
}

export function evaluateAutonomousSafetyGate(
  config: AutonomousRadioSafetyConfig
): AutonomousSafetyGateResult {
  const blockers: string[] = [];
  const cap = Math.max(0, Number.isFinite(config.dailyBudgetCapUsd) ? config.dailyBudgetCapUsd : 0);
  const spent = Math.max(0, Number.isFinite(config.spentTodayUsd) ? config.spentTodayUsd : 0);
  const est = Math.max(0, Number.isFinite(config.estimatedRunCostUsd) ? config.estimatedRunCostUsd : 0);
  const remainingBudgetUsd = Math.round(Math.max(0, cap - spent) * 10000) / 10000;

  if (config.killSwitchActive) {
    blockers.push('کلید توقف اضطراری رادیوی خودکار فعال است؛ تمام تولید و زمان‌بندی خودکار متوقف شد.');
  }
  const budgetExceeded = spent + est > cap;
  if (budgetExceeded) {
    blockers.push(
      `سقف بودجهٔ روزانه (${cap.toFixed(2)} دلار) برای اجرای برآوردی کافی نیست؛ باقیمانده: ${remainingBudgetUsd.toFixed(2)} دلار.`
    );
  }
  const episodeCapReached = config.episodesProducedToday >= Math.max(0, config.maxEpisodesPerDay);
  if (episodeCapReached) {
    blockers.push(`سقف تولید روزانه (${config.maxEpisodesPerDay} اپیزود) تکمیل شده است.`);
  }

  return {
    allowed: blockers.length === 0,
    killSwitchActive: config.killSwitchActive,
    budgetExceeded,
    episodeCapReached,
    remainingBudgetUsd,
    blockers,
  };
}

export interface AutonomousEpisodeCandidate {
  id: string;
  programId: string;
  title: string;
  topicKey: string;
  mixBucket: keyof typeof DEFAULT_DAILY_CONTENT_MIX_PCT;
  durationMinutes: number;
  lifecycleStatus: RadioEpisodeLifecycleStatus;
  licenseVerified: boolean;
  qualityVerified: boolean;
  lexiconVerified: boolean;
  isOccasionBound?: boolean;
  lastPlayedAt?: string | null;
}

export function getReplayCooldownDays(
  program: AutonomousProgramDefinition,
  isOccasionBound = false
): number {
  if (isOccasionBound) return DEFAULT_REPLAY_POLICY_DAYS.occasionBound.minDays;
  return Math.max(DEFAULT_REPLAY_POLICY_DAYS.short.minDays, program.replayIntervalMinDays);
}

export function isEpisodeEligibleForReplay(params: {
  candidate: AutonomousEpisodeCandidate;
  program: AutonomousProgramDefinition;
  referenceDateMs: number;
}): { eligible: boolean; reason: string; cooldownDaysRemaining: number } {
  const { candidate, program, referenceDateMs } = params;
  if (candidate.lifecycleStatus === 'suspended') {
    return { eligible: false, reason: 'اپیزود معلق شده است.', cooldownDaysRemaining: 0 };
  }
  if (
    candidate.lifecycleStatus !== 'approved' &&
    candidate.lifecycleStatus !== 'scheduled' &&
    candidate.lifecycleStatus !== 'archived'
  ) {
    return { eligible: false, reason: 'اپیزود هنوز به تأیید نهایی نرسیده است.', cooldownDaysRemaining: 0 };
  }
  if (!candidate.licenseVerified) {
    return { eligible: false, reason: 'وضعیت مجوز و حق نشر اپیزود تأیید نشده است.', cooldownDaysRemaining: 0 };
  }
  if (!candidate.qualityVerified) {
    return { eligible: false, reason: 'اپیزود کنترل کیفیت صوتی را نگذرانده است.', cooldownDaysRemaining: 0 };
  }
  if (program.lexiconFocus && !candidate.lexiconVerified) {
    return { eligible: false, reason: 'واژه‌ها و تلفظ این برنامه هنوز در فرهنگ نوا تأیید نشده‌اند.', cooldownDaysRemaining: 0 };
  }
  if (!candidate.lastPlayedAt) {
    return { eligible: true, reason: 'آمادهٔ پخش (بدون سابقهٔ پخش اخیر).', cooldownDaysRemaining: 0 };
  }
  const lastMs = new Date(candidate.lastPlayedAt).getTime();
  if (!Number.isFinite(lastMs)) {
    return { eligible: true, reason: 'آمادهٔ پخش.', cooldownDaysRemaining: 0 };
  }
  const cooldownDays = getReplayCooldownDays(program, candidate.isOccasionBound);
  const elapsedDays = (referenceDateMs - lastMs) / (1000 * 60 * 60 * 24);
  if (elapsedDays < cooldownDays) {
    const remaining = Math.ceil(cooldownDays - elapsedDays);
    return {
      eligible: false,
      reason: `در دورهٔ منع تکرار (${remaining} روز باقی‌مانده).`,
      cooldownDaysRemaining: remaining,
    };
  }
  return { eligible: true, reason: 'فاصلهٔ مجاز تکرار رعایت شده است.', cooldownDaysRemaining: 0 };
}

export interface AutonomousDailySlot {
  slotIndex: number;
  startMinute: number;
  timeLabel: string;
  daypart: RadioDaypart;
  durationMinutes: number;
  programId: string;
  programTitle: string;
  mixBucket: keyof typeof DEFAULT_DAILY_CONTENT_MIX_PCT;
  episodeId: string | null;
  episodeTitle: string;
  isFallback: boolean;
  fallbackReason: string;
  licenseVerified: boolean;
  qualityVerified: boolean;
  lexiconVerified: boolean;
  hostIds: ['ostad_nava', 'navachi'];
}

export interface AutonomousCronBlueprintItem {
  id: string;
  cronExpressionUtc: string;
  description: string;
  liveDeployed: false;
}

export const ISOLATED_CRON_TRIGGER_BLUEPRINT: ReadonlyArray<AutonomousCronBlueprintItem> = [
  {
    id: 'daily_plan_build',
    cronExpressionUtc: '0 3 * * *',
    description: 'ساخت جدول پخش روزانهٔ ۱۱ برنامه با بررسی مجوز، کنترل کیفیت و فاصلهٔ تکرار (فقط پس از تأیید استقرار).',
    liveDeployed: false,
  },
  {
    id: 'queue_and_health_check',
    cronExpressionUtc: '*/30 * * * *',
    description: 'پایش سلامت صف پخش، کلید توقف اضطراری و بودجهٔ روزانه بدون ایجاد هزینهٔ اضافه.',
    liveDeployed: false,
  },
  {
    id: 'daily_summary_report',
    cronExpressionUtc: '0 21 * * *',
    description: 'تولید گزارش خلاصهٔ روزانه برای داشبورد مدیریت نوا (مرحلهٔ هفتم).',
    liveDeployed: false,
  },
];

export interface AutonomousDailyReport {
  dateKey: string;
  dryRun: true;
  externalCallsEnabled: false;
  paidTtsTriggered: false;
  cronLiveEnabled: false;
  safety: AutonomousSafetyGateResult;
  totalSlots: number;
  filledApprovedSlots: number;
  fallbackReserveSlots: number;
  blockedByReplayCount: number;
  blockedByComplianceCount: number;
  targetMixPct: typeof DEFAULT_DAILY_CONTENT_MIX_PCT;
  actualMixPct: Record<keyof typeof DEFAULT_DAILY_CONTENT_MIX_PCT, number>;
  programCoverageCount: number;
  totalAutonomousPrograms: number;
  slots: AutonomousDailySlot[];
  replayExclusions: Array<{ episodeId: string; title: string; reason: string; cooldownDaysRemaining: number }>;
  cronBlueprint: ReadonlyArray<AutonomousCronBlueprintItem>;
  alerts: string[];
}

const DAILY_11_PROGRAM_TEMPLATE: ReadonlyArray<{
  startMinute: number;
  durationMinutes: number;
  programId: string;
  mixBucket: keyof typeof DEFAULT_DAILY_CONTENT_MIX_PCT;
}> = [
  { startMinute: 480, durationMinutes: 25, programId: 'show-morning', mixBucket: 'educational' },
  { startMinute: 540, durationMinutes: 15, programId: 'show-one-minute-music', mixBucket: 'educational' },
  { startMinute: 600, durationMinutes: 40, programId: 'show-instruments', mixBucket: 'educational' },
  { startMinute: 690, durationMinutes: 35, programId: 'show-music-world', mixBucket: 'licensedMusicAndArchive' },
  { startMinute: 780, durationMinutes: 45, programId: 'show-music-talk', mixBucket: 'dualHostTalk' },
  { startMinute: 870, durationMinutes: 30, programId: 'show-daily-practice', mixBucket: 'educational' },
  { startMinute: 960, durationMinutes: 35, programId: 'show-listening-challenge', mixBucket: 'entertainmentAndStory' },
  { startMinute: 1050, durationMinutes: 40, programId: 'show-better-voice', mixBucket: 'educational' },
  { startMinute: 1140, durationMinutes: 45, programId: 'show-song-story', mixBucket: 'entertainmentAndStory' },
  { startMinute: 1230, durationMinutes: 35, programId: 'show-talents', mixBucket: 'userConsentedContent' },
  { startMinute: 1320, durationMinutes: 45, programId: 'show-night', mixBucket: 'specialOccasions' },
];

export function runIsolatedAutonomousDailyPlan(params: {
  dateKey: string;
  candidates: AutonomousEpisodeCandidate[];
  safetyConfig: AutonomousRadioSafetyConfig;
}): AutonomousDailyReport {
  const safeDateKey = /^\d{4}-\d{2}-\d{2}$/.test(params.dateKey)
    ? params.dateKey
    : '2027-01-01';
  const refMs = new Date(`${safeDateKey}T08:00:00Z`).getTime();
  const safety = evaluateAutonomousSafetyGate(params.safetyConfig);
  const programById = new Map(ALL_AUTONOMOUS_RADIO_PROGRAMS.map((p) => [p.id, p]));
  const alerts: string[] = [...safety.blockers];

  const replayExclusions: AutonomousDailyReport['replayExclusions'] = [];
  let blockedByReplayCount = 0;
  let blockedByComplianceCount = 0;
  const usedEpisodeIds = new Set<string>();
  const usedTopics = new Set<string>();

  const slots: AutonomousDailySlot[] = [];
  const coveredPrograms = new Set<string>();
  const bucketMinutes: Record<keyof typeof DEFAULT_DAILY_CONTENT_MIX_PCT, number> = {
    educational: 0,
    dualHostTalk: 0,
    licensedMusicAndArchive: 0,
    entertainmentAndStory: 0,
    userConsentedContent: 0,
    specialOccasions: 0,
  };

  let lastProgramId: string | null = null;
  for (let idx = 0; idx < DAILY_11_PROGRAM_TEMPLATE.length; idx += 1) {
    const tpl = DAILY_11_PROGRAM_TEMPLATE[idx];
    const program = programById.get(tpl.programId) || ALL_AUTONOMOUS_RADIO_PROGRAMS[0];
    coveredPrograms.add(program.id);
    bucketMinutes[tpl.mixBucket] += tpl.durationMinutes;

    if (!safety.allowed) {
      slots.push({
        slotIndex: idx + 1,
        startMinute: tpl.startMinute,
        timeLabel: formatScheduleTime(tpl.startMinute),
        daypart: resolveDaypart(tpl.startMinute),
        durationMinutes: tpl.durationMinutes,
        programId: program.id,
        programTitle: program.title,
        mixBucket: tpl.mixBucket,
        episodeId: null,
        episodeTitle: 'نوبت رزرو ایمن — متوقف‌شده توسط کنترل ایمنی',
        isFallback: true,
        fallbackReason: safety.blockers[0] || 'ایمنی فعال است.',
        licenseVerified: false,
        qualityVerified: false,
        lexiconVerified: false,
        hostIds: ['ostad_nava', 'navachi'],
      });
      continue;
    }

    let picked: AutonomousEpisodeCandidate | null = null;
    for (const cand of params.candidates) {
      if (cand.programId !== program.id) continue;
      if (usedEpisodeIds.has(cand.id) || usedTopics.has(cand.topicKey)) continue;
      if (lastProgramId === program.id) continue;
      const eligibility = isEpisodeEligibleForReplay({
        candidate: cand,
        program,
        referenceDateMs: refMs,
      });
      if (!eligibility.eligible) {
        if (eligibility.cooldownDaysRemaining > 0) {
          blockedByReplayCount += 1;
          replayExclusions.push({
            episodeId: cand.id,
            title: cand.title,
            reason: eligibility.reason,
            cooldownDaysRemaining: eligibility.cooldownDaysRemaining,
          });
        } else {
          blockedByComplianceCount += 1;
        }
        continue;
      }
      picked = cand;
      break;
    }

    if (picked) {
      usedEpisodeIds.add(picked.id);
      usedTopics.add(picked.topicKey);
      lastProgramId = program.id;
      slots.push({
        slotIndex: idx + 1,
        startMinute: tpl.startMinute,
        timeLabel: formatScheduleTime(tpl.startMinute),
        daypart: resolveDaypart(tpl.startMinute),
        durationMinutes: tpl.durationMinutes,
        programId: program.id,
        programTitle: program.title,
        mixBucket: tpl.mixBucket,
        episodeId: picked.id,
        episodeTitle: picked.title,
        isFallback: false,
        fallbackReason: '',
        licenseVerified: picked.licenseVerified,
        qualityVerified: picked.qualityVerified,
        lexiconVerified: picked.lexiconVerified,
        hostIds: ['ostad_nava', 'navachi'],
      });
    } else {
      lastProgramId = program.id;
      slots.push({
        slotIndex: idx + 1,
        startMinute: tpl.startMinute,
        timeLabel: formatScheduleTime(tpl.startMinute),
        daypart: resolveDaypart(tpl.startMinute),
        durationMinutes: tpl.durationMinutes,
        programId: program.id,
        programTitle: program.title,
        mixBucket: tpl.mixBucket,
        episodeId: null,
        episodeTitle: `نوبت رزرو ایمن — ${program.title}`,
        isFallback: true,
        fallbackReason: 'اپیزود تأییدشده، مجاز و خارج از دورهٔ منع تکرار در دسترس نیست.',
        licenseVerified: false,
        qualityVerified: false,
        lexiconVerified: false,
        hostIds: ['ostad_nava', 'navachi'],
      });
    }
  }

  const totalMin = Object.values(bucketMinutes).reduce((s, v) => s + v, 0) || 1;
  const actualMixPct: Record<keyof typeof DEFAULT_DAILY_CONTENT_MIX_PCT, number> = {
    educational: Math.round((bucketMinutes.educational / totalMin) * 100),
    dualHostTalk: Math.round((bucketMinutes.dualHostTalk / totalMin) * 100),
    licensedMusicAndArchive: Math.round((bucketMinutes.licensedMusicAndArchive / totalMin) * 100),
    entertainmentAndStory: Math.round((bucketMinutes.entertainmentAndStory / totalMin) * 100),
    userConsentedContent: Math.round((bucketMinutes.userConsentedContent / totalMin) * 100),
    specialOccasions: Math.round((bucketMinutes.specialOccasions / totalMin) * 100),
  };

  const filledApprovedSlots = slots.filter((s) => !s.isFallback).length;
  const fallbackReserveSlots = slots.length - filledApprovedSlots;
  if (fallbackReserveSlots > 0 && safety.allowed) {
    alerts.push(
      `تعداد ${fallbackReserveSlots} نوبت در حالت رزرو ایمن قرار گرفت؛ هیچ محتوای بدون مجوز یا تأییدنشده‌ای وارد جدول پخش نشد.`
    );
  }

  return {
    dateKey: safeDateKey,
    dryRun: true,
    externalCallsEnabled: false,
    paidTtsTriggered: false,
    cronLiveEnabled: false,
    safety,
    totalSlots: slots.length,
    filledApprovedSlots,
    fallbackReserveSlots,
    blockedByReplayCount,
    blockedByComplianceCount,
    targetMixPct: DEFAULT_DAILY_CONTENT_MIX_PCT,
    actualMixPct,
    programCoverageCount: coveredPrograms.size,
    totalAutonomousPrograms: ALL_AUTONOMOUS_RADIO_PROGRAMS.length,
    slots,
    replayExclusions,
    cronBlueprint: ISOLATED_CRON_TRIGGER_BLUEPRINT,
    alerts,
  };
}

/**
 * مسیر فقط‌خواندنی پیش‌نمایش برنامهٔ روزانهٔ خودکار رادیو (مرحلهٔ ۶ — محیط ایزوله):
 * GET /api/v1/lexicon/radio-bridge/daily-plan?date=YYYY-MM-DD&kill_switch=0&budget_cap=0.50
 */
export function handleStage6DailyPlanPreview(params: {
  url: URL;
  method: string;
  controlCenter?: IsolatedControlCenterStore;
}): { status: number; headers: Record<string, string>; body: Record<string, unknown> | null } | null {
  const { url, method, controlCenter } = params;
  if (url.pathname !== '/api/v1/lexicon/radio-bridge/daily-plan') {
    return null;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Accept, Content-Type',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Nava-Lexicon-API-Version': 'v1',
    'X-Nava-Radio-Engine-Mode': 'isolated_dry_run',
  };

  if (method === 'OPTIONS') {
    return { status: 204, headers, body: null };
  }
  if (method !== 'GET') {
    return {
      status: 405,
      headers,
      body: {
        apiVersion: 'v1',
        ok: false,
        data: null,
        error: 'فقط درخواست خواندنی GET روی پیش‌نمایش جدول روزانه مجاز است.',
      },
    };
  }

  const rawDate = (url.searchParams.get('date') || new Date().toISOString().slice(0, 10)).trim();
  const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? new Date(`${rawDate}T00:00:00.000Z`) : null;
  if (!parsedDate || Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== rawDate) {
    return {
      status: 400,
      headers,
      body: {
        apiVersion: 'v1',
        ok: false,
        data: null,
        error: 'پارامتر date باید یک تاریخ معتبر در قالب YYYY-MM-DD باشد.',
      },
    };
  }

  const storeState = controlCenter?.getState();
  const queryKillSwitch = url.searchParams.get('kill_switch') === '1';
  const killSwitchActive = Boolean(queryKillSwitch || storeState?.killSwitchActive);
  const rawCap = url.searchParams.get('budget_cap');
  const trimmedCap = rawCap !== null ? rawCap.trim() : null;
  const defaultCap = storeState ? storeState.dailyBudgetCapUsd : 0.5;
  const budgetCap = trimmedCap !== null ? (trimmedCap === '' ? NaN : Number(trimmedCap)) : defaultCap;
  if (!Number.isFinite(budgetCap) || budgetCap < 0 || budgetCap > 100) {
    return {
      status: 400,
      headers,
      body: {
        apiVersion: 'v1',
        ok: false,
        data: null,
        error: 'مقدار budget_cap باید عددی بین ۰ تا ۱۰۰ باشد.',
      },
    };
  }

  if (storeState?.killSwitchActive && controlCenter) {
    controlCenter.recordBlockedOperation(
      'operation_blocked_by_kill_switch',
      `برنامه‌ریزی روزانهٔ ${rawDate} به‌دلیل فعال بودن کلید توقف اضطراری متوقف شد.`
    );
  }

  // در محیط ایزوله هیچ اپیزود غیرتأییدشده‌ای به‌عنوان پخش قطعی وارد جدول نمی‌شود
  const report = runIsolatedAutonomousDailyPlan({
    dateKey: rawDate,
    candidates: [],
    safetyConfig: {
      killSwitchActive,
      dailyBudgetCapUsd: budgetCap,
      spentTodayUsd: storeState ? storeState.spentTodayUsd : 0,
      estimatedRunCostUsd: storeState ? storeState.estimatedNextRunCostUsd : 0,
      maxEpisodesPerDay: storeState ? storeState.maxEpisodesPerDay : 6,
      episodesProducedToday: storeState ? storeState.episodesProducedToday : 0,
      paidExternalServicesEnabled: false,
    },
  });

  if (killSwitchActive) {
    headers['X-Nava-Kill-Switch'] = 'active';
  }

  return {
    status: 200,
    headers,
    body: {
      apiVersion: 'v1',
      ok: true,
      data: report,
    },
  };
}

// ============================================================================
// STAGE 7 — UNIFIED CONTROL CENTER & REAL WORKING KILL SWITCH (ISOLATED ONLY)
// In-memory sandbox control plane. NOT production approval, NOT live Cron,
// NO paid external API activation, NO production D1/R2/wrangler.toml mutations.
// ============================================================================

export type ControlCenterAuditAction =
  | 'kill_switch_enabled'
  | 'kill_switch_disabled'
  | 'budget_config_updated'
  | 'dry_cycle_executed'
  | 'operation_blocked_by_kill_switch'
  | 'operation_blocked_by_budget'
  | 'operation_blocked_by_episode_cap'
  | 'state_reset';

export interface ControlCenterAuditEntry {
  id: string;
  at: string;
  action: ControlCenterAuditAction;
  actor: string;
  reason: string;
  outcome: 'allowed' | 'blocked' | 'updated';
}

export interface IsolatedControlCenterState {
  killSwitchActive: boolean;
  killSwitchReason: string;
  killSwitchUpdatedAt: string | null;
  killSwitchUpdatedBy: string | null;
  dailyBudgetCapUsd: number;
  spentTodayUsd: number;
  estimatedNextRunCostUsd: number;
  maxEpisodesPerDay: number;
  episodesProducedToday: number;
  paidExternalServicesEnabled: false;
  cronLiveEnabled: false;
  productionApproved: false;
  blockedOperationsCount: number;
  successfulDryCyclesCount: number;
  lastDryCycleAt: string | null;
  auditLog: ControlCenterAuditEntry[];
}

export interface ControlCenterAudioSummaryInput {
  totalAssets: number;
  humanRecordings: number;
  aiGeneratedAssets: number;
  approvedPublicAssets: number;
  pendingReviewAssets: number;
  sampleFixtureAssets: number;
  totalEstimatedCostUsd: number;
}

export interface ControlCenterSnapshot {
  state: IsolatedControlCenterState;
  safety: AutonomousSafetyGateResult;
  dailyPlan: AutonomousDailyReport;
  audioSummary: ControlCenterAudioSummaryInput | null;
  cronBlueprint: ReadonlyArray<AutonomousCronBlueprintItem>;
  stageBoundaries: {
    isolatedOnly: true;
    priorStagesProductionApproved: false;
    liveDeploymentEnabled: false;
    cronLiveEnabled: false;
    paidExternalServicesEnabled: false;
    notice: string;
  };
}

export interface IsolatedControlCenterStore {
  getState: () => IsolatedControlCenterState;
  setKillSwitch: (params: { active: boolean; actor: string; reason: string }) => IsolatedControlCenterState;
  updateBudgetConfig: (params: {
    dailyBudgetCapUsd?: number;
    spentTodayUsd?: number;
    estimatedNextRunCostUsd?: number;
    maxEpisodesPerDay?: number;
    episodesProducedToday?: number;
    actor: string;
  }) => IsolatedControlCenterState;
  recordBlockedOperation: (action: ControlCenterAuditAction, reason: string) => void;
  runDryCycle: (params: { dateKey: string; actor: string }) => {
    allowed: boolean;
    blockedBy: 'kill_switch' | 'budget_cap' | 'episode_cap' | null;
    error: string | null;
    dailyPlan: AutonomousDailyReport;
    state: IsolatedControlCenterState;
    safety: AutonomousSafetyGateResult;
  };
  buildSnapshot: (params: {
    dateKey: string;
    audioSummary?: ControlCenterAudioSummaryInput | null;
  }) => ControlCenterSnapshot;
  reset: (actor?: string) => IsolatedControlCenterState;
}

const MAX_CONTROL_AUDIT_ENTRIES = 40;

function sanitizeControlText(value: unknown, fallback: string, maxLen: number): string {
  if (typeof value !== 'string') return fallback;
  const cleaned = value.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, maxLen);
}

function roundUsd(value: number): number {
  return Math.round(value * 10000) / 10000;
}

function createInitialControlCenterState(): IsolatedControlCenterState {
  return {
    killSwitchActive: false,
    killSwitchReason: '',
    killSwitchUpdatedAt: null,
    killSwitchUpdatedBy: null,
    dailyBudgetCapUsd: 0.5,
    spentTodayUsd: 0,
    estimatedNextRunCostUsd: 0,
    maxEpisodesPerDay: 6,
    episodesProducedToday: 0,
    paidExternalServicesEnabled: false,
    cronLiveEnabled: false,
    productionApproved: false,
    blockedOperationsCount: 0,
    successfulDryCyclesCount: 0,
    lastDryCycleAt: null,
    auditLog: [],
  };
}

export function createIsolatedControlCenterStore(): IsolatedControlCenterStore {
  let state: IsolatedControlCenterState = createInitialControlCenterState();
  let seq = 1;

  function appendAudit(
    action: ControlCenterAuditAction,
    actor: string,
    reason: string,
    outcome: 'allowed' | 'blocked' | 'updated'
  ): void {
    const entry: ControlCenterAuditEntry = {
      id: `cc-audit-${Date.now()}-${seq++}`,
      at: new Date().toISOString(),
      action,
      actor: sanitizeControlText(actor, 'بازبین محیط ایزوله', 80),
      reason: sanitizeControlText(reason, 'ثبت رویداد کنترل مرکزی', 240),
      outcome,
    };
    state = {
      ...state,
      auditLog: [entry, ...state.auditLog].slice(0, MAX_CONTROL_AUDIT_ENTRIES),
    };
  }

  function cloneState(): IsolatedControlCenterState {
    return {
      ...state,
      auditLog: state.auditLog.map((item) => ({ ...item })),
    };
  }

  function buildSafety(): AutonomousSafetyGateResult {
    return evaluateAutonomousSafetyGate({
      killSwitchActive: state.killSwitchActive,
      dailyBudgetCapUsd: state.dailyBudgetCapUsd,
      spentTodayUsd: state.spentTodayUsd,
      estimatedRunCostUsd: state.estimatedNextRunCostUsd,
      maxEpisodesPerDay: state.maxEpisodesPerDay,
      episodesProducedToday: state.episodesProducedToday,
      paidExternalServicesEnabled: false,
    });
  }

  return {
    getState: cloneState,

    setKillSwitch({ active, actor, reason }) {
      const now = new Date().toISOString();
      const safeActor = sanitizeControlText(actor, 'اپراتور آزمایشی', 80);
      const safeReason = sanitizeControlText(
        reason,
        active ? 'توقف اضطراری از طریق مرکز کنترل ایزوله' : 'رفع توقف اضطراری پس از بررسی آزمایشی',
        240
      );
      state = {
        ...state,
        killSwitchActive: Boolean(active),
        killSwitchReason: Boolean(active) ? safeReason : '',
        killSwitchUpdatedAt: now,
        killSwitchUpdatedBy: safeActor,
        paidExternalServicesEnabled: false,
        cronLiveEnabled: false,
        productionApproved: false,
      };
      appendAudit(
        Boolean(active) ? 'kill_switch_enabled' : 'kill_switch_disabled',
        safeActor,
        safeReason,
        'updated'
      );
      return cloneState();
    },

    updateBudgetConfig(params) {
      const nextCap =
        params.dailyBudgetCapUsd !== undefined ? roundUsd(params.dailyBudgetCapUsd) : state.dailyBudgetCapUsd;
      const nextSpent =
        params.spentTodayUsd !== undefined ? roundUsd(params.spentTodayUsd) : state.spentTodayUsd;
      const nextEst =
        params.estimatedNextRunCostUsd !== undefined
          ? roundUsd(params.estimatedNextRunCostUsd)
          : state.estimatedNextRunCostUsd;
      const nextMaxEp =
        params.maxEpisodesPerDay !== undefined ? Math.trunc(params.maxEpisodesPerDay) : state.maxEpisodesPerDay;
      const nextProdEp =
        params.episodesProducedToday !== undefined
          ? Math.trunc(params.episodesProducedToday)
          : state.episodesProducedToday;

      state = {
        ...state,
        dailyBudgetCapUsd: nextCap,
        spentTodayUsd: nextSpent,
        estimatedNextRunCostUsd: nextEst,
        maxEpisodesPerDay: nextMaxEp,
        episodesProducedToday: nextProdEp,
        paidExternalServicesEnabled: false,
        cronLiveEnabled: false,
        productionApproved: false,
      };
      appendAudit(
        'budget_config_updated',
        params.actor,
        `سقف بودجه: ${nextCap.toFixed(2)} دلار · هزینهٔ امروز: ${nextSpent.toFixed(2)} دلار · سقف اپیزود: ${nextMaxEp}`,
        'updated'
      );
      return cloneState();
    },

    recordBlockedOperation(action, reason) {
      state = {
        ...state,
        blockedOperationsCount: state.blockedOperationsCount + 1,
      };
      appendAudit(action, 'نگهبان ایمنی', reason, 'blocked');
    },

    runDryCycle({ dateKey, actor }) {
      const safety = buildSafety();
      const dailyPlan = runIsolatedAutonomousDailyPlan({
        dateKey,
        candidates: [],
        safetyConfig: {
          killSwitchActive: state.killSwitchActive,
          dailyBudgetCapUsd: state.dailyBudgetCapUsd,
          spentTodayUsd: state.spentTodayUsd,
          estimatedRunCostUsd: state.estimatedNextRunCostUsd,
          maxEpisodesPerDay: state.maxEpisodesPerDay,
          episodesProducedToday: state.episodesProducedToday,
          paidExternalServicesEnabled: false,
        },
      });

      if (!safety.allowed) {
        let blockedBy: 'kill_switch' | 'budget_cap' | 'episode_cap' = 'kill_switch';
        let auditAction: ControlCenterAuditAction = 'operation_blocked_by_kill_switch';
        if (safety.killSwitchActive) {
          blockedBy = 'kill_switch';
          auditAction = 'operation_blocked_by_kill_switch';
        } else if (safety.budgetExceeded) {
          blockedBy = 'budget_cap';
          auditAction = 'operation_blocked_by_budget';
        } else if (safety.episodeCapReached) {
          blockedBy = 'episode_cap';
          auditAction = 'operation_blocked_by_episode_cap';
        }
        state = {
          ...state,
          blockedOperationsCount: state.blockedOperationsCount + 1,
        };
        const errorMsg = safety.blockers[0] || 'اجرای چرخهٔ روزانه توسط کنترل ایمنی متوقف شد.';
        appendAudit(auditAction, actor, errorMsg, 'blocked');
        return {
          allowed: false,
          blockedBy,
          error: errorMsg,
          dailyPlan,
          state: cloneState(),
          safety,
        };
      }

      const now = new Date().toISOString();
      state = {
        ...state,
        successfulDryCyclesCount: state.successfulDryCyclesCount + 1,
        lastDryCycleAt: now,
      };
      appendAudit(
        'dry_cycle_executed',
        actor,
        `اجرای آزمایشی جدول ۱۱ برنامه برای تاریخ ${dailyPlan.dateKey} انجام شد (بدون تماس خارجی یا هزینه).`,
        'allowed'
      );
      return {
        allowed: true,
        blockedBy: null,
        error: null,
        dailyPlan,
        state: cloneState(),
        safety,
      };
    },

    buildSnapshot({ dateKey, audioSummary = null }) {
      const safety = buildSafety();
      const dailyPlan = runIsolatedAutonomousDailyPlan({
        dateKey,
        candidates: [],
        safetyConfig: {
          killSwitchActive: state.killSwitchActive,
          dailyBudgetCapUsd: state.dailyBudgetCapUsd,
          spentTodayUsd: state.spentTodayUsd,
          estimatedRunCostUsd: state.estimatedNextRunCostUsd,
          maxEpisodesPerDay: state.maxEpisodesPerDay,
          episodesProducedToday: state.episodesProducedToday,
          paidExternalServicesEnabled: false,
        },
      });
      return {
        state: cloneState(),
        safety,
        dailyPlan,
        audioSummary,
        cronBlueprint: ISOLATED_CRON_TRIGGER_BLUEPRINT,
        stageBoundaries: {
          isolatedOnly: true,
          priorStagesProductionApproved: false,
          liveDeploymentEnabled: false,
          cronLiveEnabled: false,
          paidExternalServicesEnabled: false,
          notice:
            'این مرکز کنترل فقط در محیط ایزوله اجرا می‌شود و به‌معنای تأیید نهایی مراحل قبل، انتشار عملیاتی یا فعال‌سازی زمان‌بندها نیست.',
        },
      };
    },

    reset(actor = 'اپراتور آزمایشی') {
      state = createInitialControlCenterState();
      appendAudit('state_reset', actor, 'وضعیت مرکز کنترل ایزوله به حالت پیش‌فرض بازنشانی شد.', 'updated');
      return cloneState();
    },
  };
}

function isValidCalendarDateString(raw: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  const parsed = new Date(`${raw}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === raw;
}

function parseOptionalBoundedNumber(
  obj: Record<string, unknown>,
  key: string,
  min: number,
  max: number,
  integerOnly: boolean
): { ok: boolean; value?: number; error?: string } {
  if (!(key in obj) || obj[key] === undefined) return { ok: true, value: undefined };
  const val = obj[key];
  if (typeof val !== 'number' || !Number.isFinite(val)) {
    return { ok: false, error: `مقدار ${key} باید عدد معتبر باشد.` };
  }
  if (integerOnly && !Number.isInteger(val)) {
    return { ok: false, error: `مقدار ${key} باید عدد صحیح باشد.` };
  }
  if (val < min || val > max) {
    return { ok: false, error: `مقدار ${key} باید بین ${min} تا ${max} باشد.` };
  }
  return { ok: true, value: val };
}

/**
 * مسیرهای مرکز کنترل یکپارچه و کلید توقف اضطراری واقعی (مرحلهٔ ۷ — فقط محیط ایزوله):
 * - GET  /api/v1/lexicon/radio-bridge/control-center
 * - POST /api/v1/lexicon/radio-bridge/control-center/kill-switch
 * - POST /api/v1/lexicon/radio-bridge/control-center/config
 * - POST /api/v1/lexicon/radio-bridge/control-center/run-dry-cycle
 * - POST /api/v1/lexicon/radio-bridge/control-center/reset
 */
export function handleStage7ControlCenter(params: {
  url: URL;
  method: string;
  body?: unknown;
  store: IsolatedControlCenterStore;
  audioSummary?: ControlCenterAudioSummaryInput | null;
}): { status: number; headers: Record<string, string>; body: Record<string, unknown> | null } | null {
  const { url, method, body, store, audioSummary = null } = params;
  const basePath = '/api/v1/lexicon/radio-bridge/control-center';
  if (url.pathname !== basePath && !url.pathname.startsWith(`${basePath}/`)) {
    return null;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Accept, Content-Type',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Nava-Lexicon-API-Version': 'v1',
    'X-Nava-Control-Center-Mode': 'isolated_sandbox_only',
  };

  if (method === 'OPTIONS') {
    return { status: 204, headers, body: null };
  }

  const rawDate = (url.searchParams.get('date') || new Date().toISOString().slice(0, 10)).trim();
  if (!isValidCalendarDateString(rawDate)) {
    return {
      status: 400,
      headers,
      body: {
        apiVersion: 'v1',
        ok: false,
        data: null,
        error: 'پارامتر date باید یک تاریخ معتبر در قالب YYYY-MM-DD باشد.',
      },
    };
  }

  if (url.pathname === basePath) {
    if (method !== 'GET') {
      return {
        status: 405,
        headers,
        body: {
          apiVersion: 'v1',
          ok: false,
          data: null,
          error: 'فقط درخواست خواندنی GET روی گزارش مرکز کنترل مجاز است.',
        },
      };
    }
    const snapshot = store.buildSnapshot({ dateKey: rawDate, audioSummary });
    if (snapshot.state.killSwitchActive) {
      headers['X-Nava-Kill-Switch'] = 'active';
    }
    return {
      status: 200,
      headers,
      body: {
        apiVersion: 'v1',
        ok: true,
        data: snapshot,
      },
    };
  }

  const payload = body && typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  if (method !== 'POST') {
    return {
      status: 405,
      headers,
      body: {
        apiVersion: 'v1',
        ok: false,
        data: null,
        error: 'این عملیات مرکز کنترل فقط از طریق درخواست POST پشتیبانی می‌شود.',
      },
    };
  }

  if (url.pathname === `${basePath}/kill-switch`) {
    if (!payload || typeof payload.active !== 'boolean') {
      return {
        status: 400,
        headers,
        body: {
          apiVersion: 'v1',
          ok: false,
          data: null,
          error: 'فیلد active به‌صورت مقدار منطقی الزامی است.',
        },
      };
    }
    store.setKillSwitch({
      active: payload.active,
      actor: sanitizeControlText(payload.actor, 'اپراتور آزمایشی', 80),
      reason: sanitizeControlText(payload.reason, '', 240),
    });
    const snapshot = store.buildSnapshot({ dateKey: rawDate, audioSummary });
    if (snapshot.state.killSwitchActive) {
      headers['X-Nava-Kill-Switch'] = 'active';
    }
    return {
      status: 200,
      headers,
      body: {
        apiVersion: 'v1',
        ok: true,
        data: snapshot,
      },
    };
  }

  if (url.pathname === `${basePath}/config`) {
    if (!payload) {
      return {
        status: 400,
        headers,
        body: {
          apiVersion: 'v1',
          ok: false,
          data: null,
          error: 'بدنهٔ درخواست تنظیمات نامعتبر است.',
        },
      };
    }
    const capRes = parseOptionalBoundedNumber(payload, 'dailyBudgetCapUsd', 0, 100, false);
    const spentRes = parseOptionalBoundedNumber(payload, 'spentTodayUsd', 0, 100, false);
    const estRes = parseOptionalBoundedNumber(payload, 'estimatedNextRunCostUsd', 0, 100, false);
    const maxEpRes = parseOptionalBoundedNumber(payload, 'maxEpisodesPerDay', 0, 24, true);
    const prodEpRes = parseOptionalBoundedNumber(payload, 'episodesProducedToday', 0, 24, true);
    for (const check of [capRes, spentRes, estRes, maxEpRes, prodEpRes]) {
      if (!check.ok) {
        return {
          status: 400,
          headers,
          body: {
            apiVersion: 'v1',
            ok: false,
            data: null,
            error: check.error,
          },
        };
      }
    }
    store.updateBudgetConfig({
      dailyBudgetCapUsd: capRes.value,
      spentTodayUsd: spentRes.value,
      estimatedNextRunCostUsd: estRes.value,
      maxEpisodesPerDay: maxEpRes.value,
      episodesProducedToday: prodEpRes.value,
      actor: sanitizeControlText(payload.actor, 'اپراتور آزمایشی', 80),
    });
    const snapshot = store.buildSnapshot({ dateKey: rawDate, audioSummary });
    if (snapshot.state.killSwitchActive) {
      headers['X-Nava-Kill-Switch'] = 'active';
    }
    return {
      status: 200,
      headers,
      body: {
        apiVersion: 'v1',
        ok: true,
        data: snapshot,
      },
    };
  }

  if (url.pathname === `${basePath}/run-dry-cycle`) {
    const actor = payload ? sanitizeControlText(payload.actor, 'اپراتور آزمایشی', 80) : 'اپراتور آزمایشی';
    const cycleDate =
      payload && typeof payload.date === 'string' && isValidCalendarDateString(payload.date.trim())
        ? payload.date.trim()
        : rawDate;
    const outcome = store.runDryCycle({ dateKey: cycleDate, actor });
    const snapshot = store.buildSnapshot({ dateKey: cycleDate, audioSummary });
    if (snapshot.state.killSwitchActive) {
      headers['X-Nava-Kill-Switch'] = 'active';
    }
    if (!outcome.allowed) {
      return {
        status: 423,
        headers,
        body: {
          apiVersion: 'v1',
          ok: false,
          blockedBy: outcome.blockedBy,
          error: outcome.error,
          data: snapshot,
        },
      };
    }
    return {
      status: 200,
      headers,
      body: {
        apiVersion: 'v1',
        ok: true,
        blockedBy: null,
        data: snapshot,
      },
    };
  }

  if (url.pathname === `${basePath}/reset`) {
    const actor = payload ? sanitizeControlText(payload.actor, 'اپراتور آزمایشی', 80) : 'اپراتور آزمایشی';
    store.reset(actor);
    const snapshot = store.buildSnapshot({ dateKey: rawDate, audioSummary });
    return {
      status: 200,
      headers,
      body: {
        apiVersion: 'v1',
        ok: true,
        data: snapshot,
      },
    };
  }

  return {
    status: 404,
    headers,
    body: {
      apiVersion: 'v1',
      ok: false,
      data: null,
      error: 'مسیر درخواستی در مرکز کنترل یافت نشد.',
    },
  };
}





