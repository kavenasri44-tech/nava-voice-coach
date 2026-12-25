export const TELEGRAM_CHANNEL_HANDLE = '@studonava';
export const TELEGRAM_CHANNEL_URL = 'https://t.me/studonava';
export const TELEGRAM_SUPPORT_HANDLE = '@studionavaa';
export const TELEGRAM_SUPPORT_URL = 'https://t.me/studionavaa';
export const YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@studio_nava';
export const INSTAGRAM_HANDLE = '@studio4nava';
export const INSTAGRAM_URL = 'https://www.instagram.com/studio4nava/';

// Must match deriveReferralCode in shared/aiManager.ts (server-side claim check).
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
export const PODCAST_RSS_PATH = '/api/radio/rss.xml';

