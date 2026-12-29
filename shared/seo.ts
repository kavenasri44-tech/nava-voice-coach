export interface SitemapTrackEntry {
  id: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SitemapEpisodeEntry {
  id: string;
  publishedAt?: string;
  updatedAt?: string;
}

export interface SeoEpisodeMeta {
  id: string;
  title: string;
  summary?: string;
  description?: string;
  transcript?: string;
  hostName?: string;
  categoryLabel?: string;
  durationSeconds?: number;
  publishedAt?: string;
  updatedAt?: string;
  audioUrl?: string;
  audioMimeType?: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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

function latestDate(...values: Array<string | undefined>): string | null {
  let best: number | null = null;
  for (const value of values) {
    if (!value) continue;
    const t = new Date(value).getTime();
    if (!Number.isNaN(t) && (best === null || t > best)) best = t;
  }
  return best === null ? null : new Date(best).toISOString().split('T')[0];
}

export function episodePagePath(id: string): string {
  return `/radio/episode/${encodeURIComponent(String(id || '').trim())}`;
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

export function buildSitemapXml(
  origin: string,
  tracks: SitemapTrackEntry[] = [],
  episodes: SitemapEpisodeEntry[] = []
): string {
  const base = normalizeOrigin(origin);
  const cleanTracks = tracks.filter((t) => String(t.id || '').trim()).slice(0, 500);
  const cleanEpisodes = episodes.filter((e) => String(e.id || '').trim()).slice(0, 500);
  const latestContent = latestDate(
    ...cleanTracks.map((t) => t.updatedAt || t.createdAt),
    ...cleanEpisodes.map((e) => e.updatedAt || e.publishedAt)
  );
  const latestEpisode = latestDate(...cleanEpisodes.map((e) => e.updatedAt || e.publishedAt));

  type UrlEntry = { loc: string; lastmod: string | null; changefreq: string; priority: string };
  const urls: UrlEntry[] = [
    { loc: `${base}/`, lastmod: latestContent, changefreq: 'daily', priority: '1.0' },
    ...SEO_ROUTES.map((r) => ({
      loc: `${base}${r.path}`,
      // Only the radio landing page has a real content date we know about;
      // other static growth routes omit lastmod instead of claiming "today".
      lastmod: r.path === '/radio' ? latestEpisode || latestContent : null,
      changefreq: 'weekly',
      priority: r.priority,
    })),
  ];

  const seen = new Set<string>(urls.map((u) => u.loc));
  for (const episode of cleanEpisodes) {
    const loc = `${base}${episodePagePath(episode.id)}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    urls.push({
      loc,
      lastmod: formatLastMod(episode.updatedAt || episode.publishedAt),
      changefreq: 'monthly',
      priority: '0.8',
    });
  }
  for (const track of cleanTracks) {
    const loc = `${base}/?station=${encodeURIComponent(String(track.id).trim())}`;
    if (seen.has(loc)) continue;
    seen.add(loc);
    urls.push({
      loc,
      lastmod: formatLastMod(track.updatedAt || track.createdAt),
      changefreq: 'weekly',
      priority: '0.7',
    });
  }

  const body = urls
    .map((entry) =>
      [
        '  <url>',
        `    <loc>${escapeXml(entry.loc)}</loc>`,
        ...(entry.lastmod ? [`    <lastmod>${escapeXml(entry.lastmod)}</lastmod>`] : []),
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

function setMeta(html: string, attr: 'name' | 'property', key: string, content: string): string {
  const tag = `<meta ${attr}="${key}" content="${escapeHtml(content)}" />`;
  // index.html wraps some meta tags over several lines, so allow any whitespace
  // and replace every copy (a second description tag confuses search engines).
  const escKey = key.replace(/[.*+?^${'{}'}()|[\\]\\\\]/g, '\\$&');
  const re = new RegExp(`<meta\\s+${attr}="${escKey}"\\s+content="[^"]*"\\s*/?>`, 'g');
  if (re.test(html)) {
    let first = true;
    return html.replace(re, () => {
      if (first) { first = false; return tag; }
      return '';
    });
  }
  return html.replace('</title>', `</title>\n    ${tag}`);
}

function applyPageMeta(
  html: string,
  page: { title: string; description: string; url: string; type?: string }
): string {
  let out = html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(page.title)}</title>`);
  out = setMeta(out, 'name', 'description', page.description);
  out = setMeta(out, 'property', 'og:title', page.title);
  out = setMeta(out, 'property', 'og:description', page.description);
  out = setMeta(out, 'property', 'og:url', page.url);
  if (page.type) out = setMeta(out, 'property', 'og:type', page.type);
  out = setMeta(out, 'name', 'twitter:title', page.title);
  out = setMeta(out, 'name', 'twitter:description', page.description);
  if (/<link rel="canonical" href="[^"]*"\s*\/?>/.test(out)) {
    out = out.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/, `<link rel="canonical" href="${escapeHtml(page.url)}" />`);
  } else {
    out = out.replace('</title>', `</title>\n    <link rel="canonical" href="${escapeHtml(page.url)}" />`);
  }
  return out;
}

function semanticBlock(heading: string, description: string, links: Array<{ href: string; label: string }>, extra = ''): string {
  const nav = links
    .map((l) => `        <li><a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a></li>`)
    .join('\n');
  return [
    '    <main data-seo-content="true" lang="fa" dir="rtl">',
    `      <h1>${escapeHtml(heading)}</h1>`,
    `      <p>${escapeHtml(description)}</p>`,
    ...(extra ? [`      ${extra}`] : []),
    '      <nav aria-label="بخش‌های استودیو نوا">',
    '        <ul>',
    nav,
    '        </ul>',
    '      </nav>',
    '    </main>',
  ].join('\n');
}

function injectIntoRoot(html: string, block: string, jsonLd?: unknown): string {
  let out = html;
  if (jsonLd) {
    const script = `    <script type="application/ld+json" data-seo-jsonld="true">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`;
    out = out.replace('</head>', `${script}\n  </head>`);
  }
  if (/<div id="root">\s*<\/div>/.test(out)) {
    return out.replace(/<div id="root">\s*<\/div>/, `<div id="root">\n${block}\n    </div>`);
  }
  return out.replace('</body>', `${block}\n  </body>`);
}

export function injectRouteSeo(html: string, origin: string, route: SeoRoute): string {
  const base = normalizeOrigin(origin);
  const url = `${base}${route.path}`;
  const heading = route.title.split('|')[0].trim();
  const links = [
    { href: `${base}/`, label: 'خانه استودیو نوا' },
    ...SEO_ROUTES.filter((r) => r.path !== route.path).map((r) => ({
      href: `${base}${r.path}`,
      label: r.title.split('|')[0].trim(),
    })),
  ];
  const out = applyPageMeta(html, { title: route.title, description: route.description, url });
  return injectIntoRoot(out, semanticBlock(heading, route.description, links), {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: route.title,
    description: route.description,
    url,
    inLanguage: 'fa',
    isPartOf: { '@type': 'WebSite', name: 'استودیو نوا', url: `${base}/` },
  });
}

export function injectEpisodeSeo(html: string, origin: string, episode: SeoEpisodeMeta): string {
  const base = normalizeOrigin(origin);
  const url = `${base}${episodePagePath(episode.id)}`;
  const title = `${episode.title} | رادیو نوا`;
  const description = (
    episode.summary ||
    episode.description ||
    `قسمت «${episode.title}» از رادیو نوا را آنلاین بشنو؛ شعر، آواز، ساز و گفتگو در استودیو نوا.`
  )
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 300);
  const transcript = String(episode.transcript || '').replace(/\s+/g, ' ').trim().slice(0, 4000);
  const extraParts: string[] = [];
  if (episode.hostName) extraParts.push(`<p>گوینده: ${escapeHtml(episode.hostName)}</p>`);
  if (episode.categoryLabel) extraParts.push(`<p>برنامه: ${escapeHtml(episode.categoryLabel)}</p>`);
  if (episode.description && episode.description !== description) {
    extraParts.push(`<p>${escapeHtml(episode.description.slice(0, 1000))}</p>`);
  }
  if (transcript) extraParts.push(`<section><h2>متن قسمت</h2><p>${escapeHtml(transcript)}</p></section>`);
  if (episode.audioUrl) {
    extraParts.push(
      `<p><a href="${escapeHtml(episode.audioUrl)}">شنیدن فایل صوتی قسمت</a></p>`
    );
  }
  const links = [
    { href: `${base}/radio`, label: 'رادیو نوا ۲۴ساعته' },
    { href: `${base}/discover`, label: 'کشف اجراهای تازه' },
    { href: `${base}/community`, label: 'جامعه هنرمندان نوا' },
    { href: `${base}/`, label: 'خانه استودیو نوا' },
  ];
  const out = applyPageMeta(html, { title, description, url, type: 'article' });
  return injectIntoRoot(out, semanticBlock(episode.title, description, links, extraParts.join('\n      ')), {
    '@context': 'https://schema.org',
    '@type': 'PodcastEpisode',
    name: episode.title,
    description,
    url,
    inLanguage: 'fa',
    ...(episode.publishedAt ? { datePublished: episode.publishedAt } : {}),
    ...(episode.updatedAt ? { dateModified: episode.updatedAt } : {}),
    ...(episode.durationSeconds
      ? { duration: `PT${Math.max(1, Math.round(episode.durationSeconds))}S` }
      : {}),
    partOfSeries: {
      '@type': 'PodcastSeries',
      name: 'رادیو نوا',
      url: `${base}/radio`,
      webFeed: `${base}/api/radio/rss.xml`,
    },
    ...(episode.audioUrl
      ? {
          associatedMedia: {
            '@type': 'MediaObject',
            contentUrl: episode.audioUrl.startsWith('http') ? episode.audioUrl : `${base}${episode.audioUrl}`,
            ...(episode.audioMimeType ? { encodingFormat: episode.audioMimeType } : {}),
          },
        }
      : {}),
  });
}

// ---------------------------------------------------------------------------
// Real (live-fetch) SEO audit
// ---------------------------------------------------------------------------

export interface LiveSeoCheckItem {
  id: string;
  label: string;
  status: 'ok' | 'warning' | 'missing';
  detail: string;
  recommendation?: string;
}

export interface LiveSeoAuditReport {
  siteOrigin: string;
  checkedAt: string;
  score: number;
  gscConnected: boolean;
  sitemapUrlCount: number;
  checks: LiveSeoCheckItem[];
  keywordOpportunities: string[];
  weakPages: Array<{ path: string; issue: string; fix: string }>;
}

type FetchLike = (input: string, init?: { signal?: AbortSignal; headers?: Record<string, string> }) => Promise<{
  ok: boolean;
  status: number;
  text: () => Promise<string>;
}>;

async function fetchText(fetchFn: FetchLike, url: string, timeoutMs = 7000): Promise<{ ok: boolean; status: number; text: string; error?: string }> {
  try {
    const res = await fetchFn(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'User-Agent': 'NavaSeoAudit/1.0 (+https://studionava.ir)' },
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, text: text.slice(0, 512_000) };
  } catch (err) {
    return { ok: false, status: 0, text: '', error: err instanceof Error ? err.message : String(err) };
  }
}

function htmlTitle(html: string): string {
  const m = html.match(/<title>([^<]*)<\/title>/i);
  return m ? m[1].trim() : '';
}

function metaContent(html: string, attr: string, key: string): string {
  const re = new RegExp(`<meta[^>]+${attr}=["']${key}["'][^>]*content=["']([^"']*)["']`, 'i');
  const m = html.match(re);
  if (m) return m[1].trim();
  const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*${attr}=["']${key}["']`, 'i');
  const m2 = html.match(re2);
  return m2 ? m2[1].trim() : '';
}

function canonicalHref(html: string): string {
  const m = html.match(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']*)["']/i);
  return m ? m[1].trim() : '';
}

export async function runLiveSeoAudit(params: {
  origin: string;
  gscConfigured: boolean;
  fetchFn?: FetchLike;
  growthPath?: string;
}): Promise<LiveSeoAuditReport> {
  const base = normalizeOrigin(params.origin);
  const fetchFn: FetchLike = params.fetchFn || ((input, init) => fetch(input, init as RequestInit));
  const checkedAt = new Date().toISOString();
  const growthPath = params.growthPath || '/radio';

  const [sitemap, robots, home, growth] = await Promise.all([
    fetchText(fetchFn, `${base}/sitemap.xml`),
    fetchText(fetchFn, `${base}/robots.txt`),
    fetchText(fetchFn, `${base}/`),
    fetchText(fetchFn, `${base}${growthPath}`),
  ]);

  const sitemapLocs = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const episodeLoc = sitemapLocs.find((loc) => loc.includes('/radio/episode/'));
  const episodeCount = sitemapLocs.filter((loc) => loc.includes('/radio/episode/')).length;
  const trackCount = sitemapLocs.filter((loc) => loc.includes('?station=')).length;
  const episode = episodeLoc ? await fetchText(fetchFn, episodeLoc) : null;

  const checks: LiveSeoCheckItem[] = [];

  checks.push({
    id: 'sitemap-live',
    label: 'نقشه سایت زنده (sitemap.xml)',
    status: sitemap.ok && sitemapLocs.length > 0 ? 'ok' : 'missing',
    detail: sitemap.ok
      ? `واکشی واقعی انجام شد: HTTP ${sitemap.status}، ${sitemapLocs.length} نشانی (${episodeCount} قسمت رادیو، ${trackCount} اثر کاربر).`
      : `واکشی sitemap ناموفق بود${sitemap.status ? ` (HTTP ${sitemap.status})` : ''}${sitemap.error ? `: ${sitemap.error}` : ''}.`,
    ...(sitemap.ok && episodeCount === 0
      ? { recommendation: 'هیچ قسمت رادیویی در sitemap نیست؛ قسمت منتشرشده باید با مسیر /radio/episode/:id بیاید.' }
      : {}),
  });
  if (sitemap.ok && episodeCount === 0) checks[checks.length - 1].status = 'warning';

  const robotsHasSitemap = robots.text.toLowerCase().includes(`sitemap: ${base}/sitemap.xml`.toLowerCase());
  const robotsBlocksAll = /^disallow:\s*\/\s*$/im.test(robots.text);
  checks.push({
    id: 'robots-live',
    label: 'فایل راهنمای خزنده‌ها (robots.txt)',
    status: robots.ok && robotsHasSitemap && !robotsBlocksAll ? 'ok' : robots.ok ? 'warning' : 'missing',
    detail: robots.ok
      ? `واکشی واقعی: HTTP ${robots.status}؛ اشاره به sitemap ${robotsHasSitemap ? 'هست' : 'نیست'}${robotsBlocksAll ? '؛ هشدار: کل سایت برای خزنده بسته شده است' : ''}.`
      : `واکشی robots.txt ناموفق بود${robots.status ? ` (HTTP ${robots.status})` : ''}${robots.error ? `: ${robots.error}` : ''}.`,
  });

  const homeTitle = htmlTitle(home.text);
  const homeDesc = metaContent(home.text, 'name', 'description');
  const homeCanonical = canonicalHref(home.text);
  const homeOg = metaContent(home.text, 'property', 'og:title');
  const homeJsonLd = /application\/ld\+json/i.test(home.text);
  const homeOk = home.ok && Boolean(homeTitle && homeDesc && homeCanonical && homeOg && homeJsonLd);
  checks.push({
    id: 'home-meta',
    label: 'متای صفحه اصلی',
    status: homeOk ? 'ok' : home.ok ? 'warning' : 'missing',
    detail: home.ok
      ? `عنوان: «${homeTitle.slice(0, 80)}»؛ توضیحات ${homeDesc ? 'هست' : 'نیست'}؛ canonical ${homeCanonical || 'نیست'}؛ OG ${homeOg ? 'هست' : 'نیست'}؛ JSON-LD ${homeJsonLd ? 'هست' : 'نیست'}.`
      : `واکشی صفحه اصلی ناموفق بود${home.status ? ` (HTTP ${home.status})` : ''}${home.error ? `: ${home.error}` : ''}.`,
  });

  const growthTitle = htmlTitle(growth.text);
  const growthDesc = metaContent(growth.text, 'name', 'description');
  const growthCanonical = canonicalHref(growth.text);
  const growthSemantic = /data-seo-content/.test(growth.text) && /<h1[\s>]/i.test(growth.text);
  const growthRoute = seoRouteFor(growthPath);
  const growthMetaSpecific = growthRoute ? growthTitle.includes(growthRoute.title.split('|')[0].trim().slice(0, 12)) : Boolean(growthTitle);
  checks.push({
    id: 'growth-meta',
    label: `متا و محتوای سمت سرور صفحه رشد (${growthPath})`,
    status: growth.ok && growthDesc && growthSemantic && growthMetaSpecific ? 'ok' : growth.ok ? 'warning' : 'missing',
    detail: growth.ok
      ? `عنوان: «${growthTitle.slice(0, 80)}»؛ توضیحات اختصاصی ${growthDesc ? 'هست' : 'نیست'}؛ canonical ${growthCanonical || 'نیست'}؛ بلوک محتوای معنایی سمت سرور ${growthSemantic ? 'هست' : 'نیست'}.`
      : `واکشی ${growthPath} ناموفق بود${growth.status ? ` (HTTP ${growth.status})` : ''}${growth.error ? `: ${growth.error}` : ''}.`,
  });

  if (!episodeLoc || !episode) {
    checks.push({
      id: 'episode-meta',
      label: 'صفحه اختصاصی قسمت رادیو',
      status: 'warning',
      detail: 'در sitemap زنده هیچ مسیر /radio/episode/ پیدا نشد تا متای قسمت بررسی شود.',
      recommendation: 'قسمت منتشرشده رادیو باید صفحه اختصاصی با متا و JSON-LD داشته باشد و در sitemap و RSS لینک شود.',
    });
  } else {
    const epTitle = htmlTitle(episode.text);
    const epDesc = metaContent(episode.text, 'name', 'description');
    const epCanonical = canonicalHref(episode.text);
    const epJsonLd = /PodcastEpisode/.test(episode.text);
    const epSemantic = /data-seo-content/.test(episode.text);
    checks.push({
      id: 'episode-meta',
      label: 'صفحه اختصاصی قسمت رادیو',
      status: episode.ok && epTitle && epDesc && epJsonLd && epSemantic ? 'ok' : episode.ok ? 'warning' : 'missing',
      detail: episode.ok
        ? `نمونه بررسی‌شده: ${episodeLoc}؛ عنوان: «${epTitle.slice(0, 80)}»؛ توضیحات ${epDesc ? 'هست' : 'نیست'}؛ canonical ${epCanonical || 'نیست'}؛ JSON-LD قسمت ${epJsonLd ? 'هست' : 'نیست'}؛ محتوای معنایی ${epSemantic ? 'هست' : 'نیست'}.`
        : `واکشی صفحه قسمت ناموفق بود${episode.status ? ` (HTTP ${episode.status})` : ''}${episode.error ? `: ${episode.error}` : ''}.`,
    });
  }

  checks.push({
    id: 'gsc',
    label: 'اتصال به سرچ کنسول گوگل',
    status: 'missing',
    detail: params.gscConfigured
      ? 'کلید سرچ کنسول روی سرور ثبت شده، اما این پنل هیچ فراخوانی واقعی به GSC انجام نمی‌دهد؛ داده کلیک/رتبه نمایش داده نمی‌شود و «متصل» محسوب نمی‌شود.'
      : 'سرچ کنسول متصل نیست؛ این گزارش فقط بررسی زنده خود سایت است و داده کلیک/رتبه گوگل ندارد.',
    recommendation: 'برای داده واقعی کلیک و رتبه، اتصال API سرچ کنسول باید جداگانه پیاده‌سازی و با فراخوانی موفق آزموده شود.',
  });

  const points = checks.reduce((sum, c) => sum + (c.status === 'ok' ? 1 : c.status === 'warning' ? 0.5 : 0), 0);
  const score = Math.round((points / checks.length) * 100);
  const weakPages = checks
    .filter((c) => c.status !== 'ok' && c.id !== 'gsc')
    .map((c) => ({
      path: c.id === 'growth-meta' ? growthPath : c.id === 'episode-meta' ? '/radio/episode/:id' : c.id === 'sitemap-live' ? '/sitemap.xml' : c.id === 'robots-live' ? '/robots.txt' : '/',
      issue: c.detail.slice(0, 220),
      fix: c.recommendation || 'اصلاح مورد بالا و اجرای دوباره بررسی زنده سئو.',
    }));

  return {
    siteOrigin: base,
    checkedAt,
    score,
    // Honest: configured keys alone never count as a live GSC connection.
    gscConnected: false,
    sitemapUrlCount: sitemapLocs.length,
    checks,
    keywordOpportunities: [
      'آموزش آواز سنتی و پاپ آنلاین',
      'تمرین نفس دیافراگمی و گرم کردن صدا',
      'تست هوش مصنوعی صدا و گام خوانندگی',
      'دکلمه شعر فارسی و متن آماده گویندگی',
      'فال حافظ با تفسیر و خوانش صوتی',
      'آشنایی با سازهای ایرانی تار، سه‌تار و سنتور',
    ],
    weakPages,
  };
}
