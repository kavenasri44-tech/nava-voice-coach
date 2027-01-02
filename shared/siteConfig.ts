export interface SiteConfig {
  adBannerEnabled: boolean;
  adLeaderboardText: string;
  adSponsorTitle: string;
  adContactHandle: string;
  adContactUrl: string;
  adImageUrl: string;
  youtubeChannelUrl: string;
  announcementEnabled: boolean;
  announcementText: string;
  updatedAt: string;
}

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  adBannerEnabled: true,
  adLeaderboardText:
    'برای درج تبلیغات آموزشگاه‌ها، تجهیزات صدا و ساز با آیدی تلگرام @studionavaa تماس بگیرید.',
  adSponsorTitle:
    'برای تبلیغات تجهیزات استودیویی، سازها و آموزشگاه‌های موسیقی و بیان با آیدی تلگرام @studionavaa تماس بگیرید',
  adContactHandle: '@studionavaa',
  adContactUrl: 'https://t.me/studionavaa',
  adImageUrl: '',
  youtubeChannelUrl: 'https://www.youtube.com/@studio_nava',
  announcementEnabled: false,
  announcementText: '',
  updatedAt: '',
};

export function sanitizeSafeUrl(raw: unknown, fallback = ''): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().slice(0, 400);
  if (!trimmed) return '';
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    // Reject invalid URLs
  }
  return fallback;
}

function sanitizeHandle(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim().slice(0, 64);
  if (!trimmed) return fallback;
  return trimmed.startsWith('@') ? trimmed : `@${trimmed}`;
}

function sanitizeText(raw: unknown, fallback: string, maxLen = 280): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.replace(/\s+/g, ' ').trim().slice(0, maxLen);
  return trimmed;
}

export function sanitizeSiteConfig(input: unknown, base: SiteConfig = DEFAULT_SITE_CONFIG): SiteConfig {
  const obj = input && typeof input === 'object' ? (input as Record<string, unknown>) : {};

  const adBannerEnabled =
    typeof obj.adBannerEnabled === 'boolean' ? obj.adBannerEnabled : base.adBannerEnabled;

  const adLeaderboardText =
    typeof obj.adLeaderboardText === 'string' && obj.adLeaderboardText.trim()
      ? sanitizeText(obj.adLeaderboardText, base.adLeaderboardText, 240)
      : base.adLeaderboardText;

  const adSponsorTitle =
    typeof obj.adSponsorTitle === 'string' && obj.adSponsorTitle.trim()
      ? sanitizeText(obj.adSponsorTitle, base.adSponsorTitle, 240)
      : base.adSponsorTitle;

  const adContactHandle = sanitizeHandle(obj.adContactHandle, base.adContactHandle);
  const adContactUrl = sanitizeSafeUrl(obj.adContactUrl, base.adContactUrl) || base.adContactUrl;
  const adImageUrl = typeof obj.adImageUrl === 'string' ? sanitizeSafeUrl(obj.adImageUrl, '') : base.adImageUrl;
  const youtubeChannelUrl =
    sanitizeSafeUrl(obj.youtubeChannelUrl, base.youtubeChannelUrl) || base.youtubeChannelUrl;

  const announcementEnabled =
    typeof obj.announcementEnabled === 'boolean'
      ? obj.announcementEnabled
      : base.announcementEnabled;

  const announcementText =
    typeof obj.announcementText === 'string'
      ? sanitizeText(obj.announcementText, '', 260)
      : base.announcementText;

  return {
    adBannerEnabled,
    adLeaderboardText,
    adSponsorTitle,
    adContactHandle,
    adContactUrl,
    adImageUrl,
    youtubeChannelUrl,
    announcementEnabled: announcementEnabled && Boolean(announcementText),
    announcementText,
    updatedAt: typeof obj.updatedAt === 'string' ? obj.updatedAt : base.updatedAt,
  };
}

export const TELEGRAM_CHANNEL_URL = 'https://t.me/+0MZoMlulyj8zZGM0';
export const TELEGRAM_SUPPORT_HANDLE = '@studionavaa';
export const TELEGRAM_SUPPORT_URL = 'https://t.me/studionavaa';
export const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@studio_nava';
export const PODCAST_RSS_PATH = '/api/radio/rss.xml';

