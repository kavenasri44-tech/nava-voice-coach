export type CommunityCategory = 'singing' | 'poetry' | 'voiceover' | 'instrument';
export type CommunityCategoryFilter = 'all' | CommunityCategory;
export type CommunityFeedTab = 'all' | 'following' | 'popular';
export type CommunityMediaType = 'audio' | 'video';
export type CommunityPostStatus = 'published' | 'hidden';
export type CommunityReportReason =
  | 'inappropriate'
  | 'spam'
  | 'copyright'
  | 'harassment'
  | 'other';

export interface CommunityAuthorSummary {
  id: string;
  displayName: string;
  avatarId: string;
  specialty: 'all' | 'singing' | 'voiceover' | 'instrument';
  favoriteInstrument: string;
}

export interface CommunityPost {
  id: string;
  userId: string;
  author: CommunityAuthorSummary;
  title: string;
  caption: string;
  category: CommunityCategory;
  mediaType: CommunityMediaType;
  mediaUrl: string;
  mimeType: string;
  durationSeconds: number;
  byteSize: number;
  likesCount: number;
  commentsCount: number;
  likedByMe: boolean;
  followedByMe: boolean;
  status: CommunityPostStatus;
  createdAt: string;
}

export interface CommunityComment {
  id: string;
  postId: string;
  userId: string;
  author: CommunityAuthorSummary;
  text: string;
  createdAt: string;
}

export interface CommunityArtistProfile {
  id: string;
  displayName: string;
  avatarId: string;
  specialty: 'all' | 'singing' | 'voiceover' | 'instrument';
  favoriteInstrument: string;
  bio: string;
  createdAt: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  totalLikes: number;
  isFollowing: boolean;
  posts: CommunityPost[];
}

export interface CommunityReportItem {
  id: string;
  postId: string;
  postTitle: string;
  postAuthorName: string;
  postStatus: CommunityPostStatus;
  postMediaType: CommunityMediaType;
  postMediaUrl: string;
  reporterUserId: string;
  reporterName: string;
  reason: CommunityReportReason;
  details: string;
  status: 'open' | 'dismissed' | 'actioned';
  createdAt: string;
}

export const COMMUNITY_MAX_AUDIO_BYTES = 4 * 1024 * 1024;
export const COMMUNITY_MAX_VIDEO_BYTES = 10 * 1024 * 1024;
export const COMMUNITY_D1_CHUNK_CHARS = 450_000;

export const COMMUNITY_CATEGORY_LABELS: Record<CommunityCategory, string> = {
  singing: 'آواز و خوانندگی',
  poetry: 'دکلمه و شعر',
  voiceover: 'گویندگی و فن بیان',
  instrument: 'ساز و موسیقی',
};

export const COMMUNITY_FILTER_OPTIONS: readonly { id: CommunityCategoryFilter; label: string }[] = [
  { id: 'all', label: 'همه اجراها' },
  { id: 'singing', label: 'آواز' },
  { id: 'poetry', label: 'دکلمه و شعر' },
  { id: 'voiceover', label: 'گویندگی' },
  { id: 'instrument', label: 'ساز و موسیقی' },
];

export const COMMUNITY_REPORT_REASONS: readonly { id: CommunityReportReason; label: string }[] = [
  { id: 'inappropriate', label: 'محتوای نامناسب' },
  { id: 'spam', label: 'اسپم یا تبلیغ' },
  { id: 'copyright', label: 'نقض حقوق اثر' },
  { id: 'harassment', label: 'توهین یا مزاحمت' },
  { id: 'other', label: 'سایر موارد' },
];

export const COMMUNITY_REPORT_REASON_LABELS: Record<CommunityReportReason, string> = {
  inappropriate: 'محتوای نامناسب',
  spam: 'اسپم یا تبلیغ',
  copyright: 'نقض حقوق اثر',
  harassment: 'توهین یا مزاحمت',
  other: 'سایر موارد',
};

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/webm',
  'audio/ogg',
  'audio/wav',
  'audio/x-wav',
  'audio/aac',
]);

const ALLOWED_VIDEO_MIMES = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
]);

export function sanitizeCommunityCategory(raw: unknown): CommunityCategory {
  if (raw === 'singing' || raw === 'poetry' || raw === 'voiceover' || raw === 'instrument') {
    return raw;
  }
  return 'singing';
}

export function sanitizeReportReason(raw: unknown): CommunityReportReason {
  if (
    raw === 'inappropriate' ||
    raw === 'spam' ||
    raw === 'copyright' ||
    raw === 'harassment' ||
    raw === 'other'
  ) {
    return raw;
  }
  return 'other';
}

export function normalizeCommunityMediaMime(
  rawMime: unknown,
  mediaType: CommunityMediaType
): string | null {
  if (typeof rawMime !== 'string') return null;
  const clean = rawMime.split(';')[0].trim().toLowerCase();
  if (mediaType === 'audio') {
    if (ALLOWED_AUDIO_MIMES.has(clean)) {
      return clean === 'audio/mp3' ? 'audio/mpeg' : clean === 'audio/m4a' || clean === 'audio/x-m4a' ? 'audio/mp4' : clean;
    }
    return null;
  }
  if (ALLOWED_VIDEO_MIMES.has(clean)) {
    return clean;
  }
  return null;
}

export function inferMediaExtension(mimeType: string, mediaType: CommunityMediaType): string {
  const clean = mimeType.toLowerCase();
  if (mediaType === 'video') {
    if (clean.includes('webm')) return 'webm';
    if (clean.includes('quicktime')) return 'mov';
    return 'mp4';
  }
  if (clean.includes('mpeg') || clean.includes('mp3')) return 'mp3';
  if (clean.includes('mp4') || clean.includes('m4a')) return 'm4a';
  if (clean.includes('ogg')) return 'ogg';
  if (clean.includes('wav')) return 'wav';
  if (clean.includes('aac')) return 'aac';
  return 'webm';
}

export function formatCommunityDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${s < 10 ? '0' : ''}${s}`;
}

export function formatCommunityRelativeTime(iso: string): string {
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const diffSec = Math.floor(diffMs / 1000);
    if (diffSec < 45) return 'همین الان';
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} دقیقه پیش`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} ساعت پیش`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 30) return `${diffDay} روز پیش`;
    return new Date(iso).toLocaleDateString('fa-IR');
  } catch {
    return 'به‌تازگی';
  }
}

export function parseByteRangeHeader(
  rangeHeader: string | null,
  totalLength: number
): { start: number; end: number } | null {
  if (!rangeHeader || !rangeHeader.startsWith('bytes=') || totalLength <= 0) return null;
  const spec = rangeHeader.replace('bytes=', '').split(',')[0].trim();
  const [rawStart, rawEnd] = spec.split('-');
  if (rawStart === '' && rawEnd !== '') {
    const suffix = parseInt(rawEnd, 10);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    return { start: Math.max(0, totalLength - suffix), end: totalLength - 1 };
  }
  const start = parseInt(rawStart, 10);
  const end = rawEnd ? parseInt(rawEnd, 10) : totalLength - 1;
  if (!Number.isFinite(start) || start < 0 || start >= totalLength) return null;
  const safeEnd = Number.isFinite(end) ? Math.min(end, totalLength - 1) : totalLength - 1;
  if (safeEnd < start) return null;
  return { start, end: safeEnd };
}
