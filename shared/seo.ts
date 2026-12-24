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
  return (origin || 'https://studionava.ir').replace(/\/+$/, '');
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
    ...SEO_ROUTES.map((r) => ({ loc: `${base}${r.path}`, lastmod: today, changefreq: 'daily', priority: r.priority })),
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

export interface SeoRoute { path: string; title: string; description: string; priority: string }

export const SEO_ROUTES: SeoRoute[] = [
  { path: '/hafez', title: 'فال حافظ صوتی رایگان | استودیو نوا', description: 'نیت کن و فال حافظ را با صدای گرم و تفسیر کوتاه رایگان بشنو؛ بدون ثبت‌نام در استودیو نوا.', priority: '0.95' },
  { path: '/voice-card', title: 'کارت شخصیت صدا؛ صدات چند ساله‌ست؟ | استودیو نوا', description: '۱۰ ثانیه بخون و کارت شخصیت صدات را رایگان بگیر؛ سن صدا، حال‌وهوا و رنگ صدایت را کشف کن.', priority: '0.95' },
  { path: '/challenge', title: 'چالش هفتگی آواز و دکلمه | استودیو نوا', description: 'در چالش هفتگی رایگان آواز و دکلمه شرکت کن، اجرا منتشر کن و از جامعه نوا بازخورد بگیر.', priority: '0.9' },
  { path: '/radio', title: 'رادیو نوا ۲۴ساعته؛ موسیقی، گفتگو و آموزش صدا', description: 'رادیوی آنلاین ۲۴ساعته فارسی با موسیقی، دکلمه، آموزش آواز و گفتگو؛ بدون وقفه گوش بده.', priority: '0.9' },
  { path: '/studio', title: 'استودیو ضبط آنلاین رایگان | استودیو نوا', description: 'صدایت را آنلاین ضبط کن، موج صدا و پوستر بساز و با مربی هوشمند آواز تمرین کن؛ کاملاً رایگان.', priority: '0.9' },
  { path: '/coaches', title: 'مربی هوشمند آواز و بیان | استودیو نوا', description: 'با مربی‌های هوشمند آواز سنتی، بیان و فن سخنوری، سلامت صدا و تئوری موسیقی رایگان تمرین کن.', priority: '0.85' },
  { path: '/karaoke', title: 'کارائوکه فارسی آنلاین رایگان | استودیو نوا', description: 'با متن ترانه‌های فارسی کارائوکه بخوان و صدایت را ضبط و منتشر کن.', priority: '0.85' },
  { path: '/community', title: 'جامعه هنرمندان نوا؛ اجراهای آواز و دکلمه', description: 'اجراهای کاربران را بشنو، دنبال کن و اجرای خودت را با جامعه فارسی موسیقی و شعر به اشتراک بگذار.', priority: '0.8' },
  { path: '/discover', title: 'کشف موسیقی و اجراهای تازه | استودیو نوا', description: 'تازه‌ترین اجراها، آثار آرشیوی و پیشنهادهای موسیقی فارسی را در استودیو نوا کشف کن.', priority: '0.8' },
];

export function seoRouteFor(pathname: string): SeoRoute | undefined {
  return SEO_ROUTES.find((r) => r.path === pathname);
}

export function injectRouteSeo(html: string, origin: string, route: SeoRoute): string {
  const base = normalizeOrigin(origin);
  const url = `${base}${route.path}`;
  const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  let out = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(route.title)}</title>`);
  if (/<meta name="description"/.test(out)) {
    out = out.replace(/<meta name="description" content="[^"]*"\s*\/>/, `<meta name="description" content="${esc(route.description)}" />`);
  } else {
    out = out.replace('</title>', `</title>\n    <meta name="description" content="${esc(route.description)}" />`);
  }
  if (!/<meta property="og:description"/.test(out)) {
    out = out.replace('</title>', `</title>\n    <meta property="og:description" content="${esc(route.description)}" />`);
  }
  out = out.replace(/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${url}" />`);
  out = out.replace(/<meta property="og:title" content="[^"]*"\s*\/>/, `<meta property="og:title" content="${esc(route.title)}" />`);
  out = out.replace(/<meta property="og:description" content="[^"]*"\s*\/>/, `<meta property="og:description" content="${esc(route.description)}" />`);
  out = out.replace(/<meta property="og:url" content="[^"]*"\s*\/>/, `<meta property="og:url" content="${url}" />`);
  return out;
}
