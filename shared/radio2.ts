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
