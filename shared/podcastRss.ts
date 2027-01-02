export const DEFAULT_PODCAST_OWNER_EMAIL = 'kave.nasri44@gmail.com';
export const DEFAULT_YOUTUBE_CHANNEL_URL = 'https://www.youtube.com/@studio_nava';

export interface PodcastRssTrackItem {
  id: string;
  performerName: string;
  title: string;
  author: string;
  farsiCategory: string;
  category?: string;
  scoreOverall: number;
  coachFeedback: string;
  durationSeconds: number;
  mimeType: string;
  byteSize?: number;
  createdAt: string;
}

export interface PodcastRssEpisodeItem {
  id: string;
  title: string;
  description: string;
  hostName: string;
  categoryLabel?: string;
  durationSeconds: number;
  mimeType: string;
  byteSize?: number;
  publishedAt: string;
}

export interface PodcastRssBuildOptions {
  origin: string;
  ownerEmail?: string;
  tracks: PodcastRssTrackItem[];
  episodes?: PodcastRssEpisodeItem[];
}

export function escapeXml(value: string): string {
  const sanitized = String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '');
  return sanitized
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function normalizeRssAudioMime(mimeType: string): { mime: string; ext: string } | null {
  const clean = String(mimeType || '').split(';')[0].trim().toLowerCase();
  if (clean === 'audio/mpeg' || clean === 'audio/mp3') {
    return { mime: 'audio/mpeg', ext: 'mp3' };
  }
  if (clean === 'audio/wav' || clean === 'audio/x-wav' || clean === 'audio/wave') {
    return { mime: 'audio/wav', ext: 'wav' };
  }
  if (clean === 'audio/mp4' || clean === 'audio/m4a' || clean === 'audio/x-m4a' || clean === 'audio/aac') {
    return { mime: 'audio/mp4', ext: 'm4a' };
  }
  if (clean === 'audio/ogg') {
    return { mime: 'audio/ogg', ext: 'ogg' };
  }
  if (clean === 'audio/flac') {
    return { mime: 'audio/flac', ext: 'flac' };
  }
  if (clean === 'audio/webm') {
    // Included with its correct mime; some ingesters (YouTube) may skip it,
    // but the feed itself stays truthful instead of silently dropping items.
    return { mime: 'audio/webm', ext: 'webm' };
  }
  return null;
}

function formatItunesDuration(secondsRaw: number): string {
  const total = Math.max(1, Math.round(Number(secondsRaw) || 1));
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function buildPodcastRssXml(options: PodcastRssBuildOptions): string {
  const cleanOrigin = options.origin.replace(/\/+$/, '');
  const candidateEmail = String(options.ownerEmail || '').trim();
  const isValidEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(candidateEmail);
  const ownerEmail = isValidEmail ? candidateEmail : DEFAULT_PODCAST_OWNER_EMAIL;
  const feedUrl = `${cleanOrigin}/api/radio/rss.xml`;
  const coverUrl = `${cleanOrigin}/podcast-cover.jpg`;
  const radioPageUrl = `${cleanOrigin}/?station=radio-1`;

  const compatibleTracks = options.tracks
    .map((track) => {
      const audioMeta = normalizeRssAudioMime(track.mimeType);
      return audioMeta ? { track, audioMeta } : null;
    })
    .filter((entry): entry is { track: PodcastRssTrackItem; audioMeta: { mime: string; ext: string } } => entry !== null);

  const compatibleEpisodes = (options.episodes || [])
    .map((episode) => {
      const audioMeta = normalizeRssAudioMime(episode.mimeType);
      return audioMeta ? { episode, audioMeta } : null;
    })
    .filter(
      (entry): entry is { episode: PodcastRssEpisodeItem; audioMeta: { mime: string; ext: string } } =>
        entry !== null
    );

  const newestDate = [
    ...compatibleTracks.map(({ track }) => track.createdAt),
    ...compatibleEpisodes.map(({ episode }) => episode.publishedAt),
  ]
    .map((d) => new Date(d).getTime())
    .filter((t) => !Number.isNaN(t))
    .sort((a, b) => b - a)[0];
  const lastBuildDate = newestDate ? new Date(newestDate).toUTCString() : new Date().toUTCString();

  const itemsXml = compatibleTracks
    .map(({ track, audioMeta }) => {
      const pubDate = new Date(track.createdAt);
      const safePubDate = Number.isNaN(pubDate.getTime()) ? new Date().toUTCString() : pubDate.toUTCString();
      const durationSec = Math.max(1, Math.round(Number(track.durationSeconds) || 1));
      const estimatedLength = durationSec * 44100;
      const byteLength = track.byteSize && track.byteSize > 0 ? Math.round(track.byteSize) : estimatedLength;

      const episodeTitle = `${track.title} — ${track.performerName}`;
      const audioHref = `${cleanOrigin}/api/radio/audio/${encodeURIComponent(track.id)}.${audioMeta.ext}`;
      const episodePageUrl = `${cleanOrigin}/?station=${encodeURIComponent(track.id)}`;

      const summaryParts = [
        `اجراکننده: ${track.performerName}`,
        `دسته‌بندی: ${track.farsiCategory}`,
        track.author ? `اثر مرجع: ${track.author}` : '',
        `امتیاز ارزیابی هوشمند نوا: ${track.scoreOverall}%`,
        track.coachFeedback ? `بازخورد مربی: ${track.coachFeedback}` : '',
        `تنها نواست که می‌ماند — استودیوی نوا`,
      ].filter(Boolean);
      const descriptionText = summaryParts.join(' | ');

      return `    <item>
      <title>${escapeXml(episodeTitle)}</title>
      <description>${escapeXml(descriptionText)}</description>
      <link>${escapeXml(episodePageUrl)}</link>
      <guid isPermaLink="false">nava-radio-${escapeXml(track.id)}</guid>
      <pubDate>${escapeXml(safePubDate)}</pubDate>
      <enclosure url="${escapeXml(audioHref)}" length="${byteLength}" type="${escapeXml(audioMeta.mime)}" />
      <itunes:author>${escapeXml(track.performerName)}</itunes:author>
      <itunes:summary>${escapeXml(descriptionText)}</itunes:summary>
      <itunes:duration>${escapeXml(formatItunesDuration(durationSec))}</itunes:duration>
      <itunes:explicit>false</itunes:explicit>
      <itunes:image href="${escapeXml(coverUrl)}" />
    </item>`;
    })
    .join('\n');


  const episodeItemsXml = compatibleEpisodes
    .map(({ episode, audioMeta }) => {
      const pubDate = new Date(episode.publishedAt);
      const safePubDate = Number.isNaN(pubDate.getTime()) ? new Date().toUTCString() : pubDate.toUTCString();
      const durationSec = Math.max(1, Math.round(Number(episode.durationSeconds) || 1));
      const byteLength =
        episode.byteSize && episode.byteSize > 0 ? Math.round(episode.byteSize) : durationSec * 44100;
      const audioHref = `${cleanOrigin}/api/radio2/audio/${encodeURIComponent(episode.id)}.${audioMeta.ext}`;
      const descriptionText = [
        episode.description,
        episode.categoryLabel ? `برنامه: ${episode.categoryLabel}` : '',
        'تنها نواست که می‌ماند — استودیوی نوا',
      ]
        .filter(Boolean)
        .join(' | ');
      return `    <item>
      <title>${escapeXml(episode.title)}</title>
      <description>${escapeXml(descriptionText)}</description>
      <link>${escapeXml(`${cleanOrigin}/radio/episode/${encodeURIComponent(episode.id)}`)}</link>
      <guid isPermaLink="false">nava-episode-${escapeXml(episode.id)}</guid>
      <pubDate>${escapeXml(safePubDate)}</pubDate>
      <enclosure url="${escapeXml(audioHref)}" length="${byteLength}" type="${escapeXml(audioMeta.mime)}" />
      <itunes:author>${escapeXml(episode.hostName || 'رادیو نوا')}</itunes:author>
      <itunes:summary>${escapeXml(descriptionText)}</itunes:summary>
      <itunes:duration>${escapeXml(formatItunesDuration(durationSec))}</itunes:duration>
      <itunes:explicit>false</itunes:explicit>
      <itunes:image href="${escapeXml(coverUrl)}" />
    </item>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd"
  xmlns:atom="http://www.w3.org/2005/Atom"
  xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>رادیو نوا · تنها نواست که می‌ماند</title>
    <link>${escapeXml(radioPageUrl)}</link>
    <description>${escapeXml(
      'پادکست رسمی رادیو نوا: قسمت‌های منتشرشده برنامه‌های رادیو و آثار برگزیده کاربران در آواز سنتی، دکلمه شعر فارسی و تک‌نوازی سازهای ایرانی و کلاسیک — با تایید مدیریت استودیو نوا.'
    )}</description>
    <language>fa</language>
    <copyright>${escapeXml('استودیو نوا')}</copyright>
    <lastBuildDate>${escapeXml(lastBuildDate)}</lastBuildDate>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
    <image>
      <url>${escapeXml(coverUrl)}</url>
      <title>${escapeXml('رادیو نوا · تنها نواست که می‌ماند')}</title>
      <link>${escapeXml(radioPageUrl)}</link>
    </image>
    <itunes:author>${escapeXml('استودیو نوا')}</itunes:author>
    <itunes:summary>${escapeXml(
      'آثار تاییدشده هنرجویان و هنرمندان استودیو نوا در بخش‌های آواز، بیان و نوازندگی ساز'
    )}</itunes:summary>
    <itunes:type>episodic</itunes:type>
    <itunes:explicit>false</itunes:explicit>
    <itunes:owner>
      <itunes:name>${escapeXml('استودیو نوا')}</itunes:name>
      <itunes:email>${escapeXml(ownerEmail)}</itunes:email>
    </itunes:owner>
    <itunes:image href="${escapeXml(coverUrl)}" />
    <itunes:category text="Music" />
    <itunes:category text="Arts">
      <itunes:category text="Performing Arts" />
    </itunes:category>
${[episodeItemsXml, itemsXml].filter(Boolean).join('\n')}
  </channel>
</rss>
`;
}
