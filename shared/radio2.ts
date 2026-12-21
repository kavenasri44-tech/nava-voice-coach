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
    sortOrder: 8,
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

export const MAX_RADIO_EPISODE_AUDIO_BYTES = 12 * 1024 * 1024; // 12MB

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

export function resolveCurrentSchedulePlayback(
  schedule: RadioScheduleSlot[],
  episodes: RadioEpisode[],
  now: Date = new Date()
): {
  mode: RadioBroadcastMode;
  nowPlaying: { slot: RadioScheduleSlot | null; episode: RadioEpisode | null };
  nextUp: { slot: RadioScheduleSlot | null; episode: RadioEpisode | null };
} {
  const published = episodes.filter((e) => e.status === 'published' && e.audioUrl);
  const episodeById = new Map(episodes.map((e) => [e.id, e]));
  const activeSlots = schedule
    .filter((s) => s.isActive)
    .sort((a, b) => a.dayOfWeek * 1440 + a.startMinute - (b.dayOfWeek * 1440 + b.startMinute));

  const nowTotal = now.getDay() * 1440 + now.getHours() * 60 + now.getMinutes();

  for (let i = 0; i < activeSlots.length; i += 1) {
    const slot = activeSlots[i];
    const start = slot.dayOfWeek * 1440 + slot.startMinute;
    const end = start + Math.max(5, slot.durationMinutes);
    if (nowTotal >= start && nowTotal < end) {
      const nextSlot = activeSlots[(i + 1) % activeSlots.length] || null;
      const ep = slot.episodeId ? episodeById.get(slot.episodeId) || null : null;
      const nextEp = nextSlot?.episodeId ? episodeById.get(nextSlot.episodeId) || null : null;
      return {
        mode: slot.isLive ? 'live' : 'recorded',
        nowPlaying: { slot, episode: ep },
        nextUp: { slot: nextSlot, episode: nextEp },
      };
    }
  }

  // Find next upcoming slot
  const upcomingSlot =
    activeSlots.find((s) => s.dayOfWeek * 1440 + s.startMinute > nowTotal) || activeSlots[0] || null;
  const upcomingEp = upcomingSlot?.episodeId ? episodeById.get(upcomingSlot.episodeId) || null : null;

  if (published.length > 0) {
    return {
      mode: 'recorded',
      nowPlaying: { slot: null, episode: published[0] },
      nextUp: { slot: upcomingSlot, episode: upcomingEp || published[1] || null },
    };
  }

  return {
    mode: 'standby',
    nowPlaying: { slot: upcomingSlot, episode: null },
    nextUp: { slot: upcomingSlot, episode: null },
  };
}
