export interface SitemapTrackEntry {
  id: string;
  createdAt?: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeOrigin(origin: string): string {
  return (origin || 'https://nava-voice-coach.kave-nasri44.workers.dev').replace(/\/+$/, '');
}

function formatLastMod(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().split('T')[0];
}

export function buildRobotsTxt(origin: string): string {
  const base = normalizeOrigin(origin);
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/auth/',
    'Disallow: /api/admin/',
    'Disallow: /api/radio/admin/',
    'Disallow: /api/analyze-audio',
    'Disallow: /api/chat',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildSitemapXml(origin: string, tracks: SitemapTrackEntry[] = []): string {
  const base = normalizeOrigin(origin);
  const today = new Date().toISOString().split('T')[0];

  const urls: Array<{ loc: string; lastmod: string; changefreq: string; priority: string }> = [
    { loc: `${base}/`, lastmod: today, changefreq: 'daily', priority: '1.0' },
    { loc: `${base}/?fun=hafez`, lastmod: today, changefreq: 'daily', priority: '0.95' },
    { loc: `${base}/?fun=art`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${base}/?fun=vibe`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${base}/?station=radio-1`, lastmod: today, changefreq: 'daily', priority: '0.9' },
  ];

  const seen = new Set<string>();
  for (const track of tracks.slice(0, 200)) {
    const cleanId = String(track.id || '').trim();
    if (!cleanId || seen.has(cleanId)) continue;
    seen.add(cleanId);
    urls.push({
      loc: `${base}/?station=${encodeURIComponent(cleanId)}`,
      lastmod: formatLastMod(track.createdAt) || today,
      changefreq: 'weekly',
      priority: '0.7',
    });
  }

  const body = urls
    .map(
      (entry) => [
        '  <url>',
        `    <loc>${escapeXml(entry.loc)}</loc>`,
        `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`,
        `    <changefreq>${entry.changefreq}</changefreq>`,
        `    <priority>${entry.priority}</priority>`,
        '  </url>',
      ].join('\n')
    )
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    body,
    '</urlset>',
    '',
  ].join('\n');
}
