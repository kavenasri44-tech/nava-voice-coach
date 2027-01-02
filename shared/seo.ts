import { HOME_CONTENT, HOME_SEO, ROUTE_CONTENT, type SeoPageContent } from './seo-content.ts';

export interface SitemapTrackEntry {
  id: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SitemapEpisodeEntry {
  id: string;
  publishedAt?: string;
  updatedAt?: string;
  /** false = thin page (no audio and no transcript): served noindex, left out of the sitemap. */
  indexable?: boolean;
}

/** A link to a published radio episode, for internal linking blocks. */
export interface SeoEpisodeLink {
  id: string;
  title: string;
}

/**
 * Date the prerendered landing-page text (shared/seo-content.ts and the route
 * titles/descriptions below) last changed. Used as <lastmod> for the static
 * routes. Bump it whenever that text changes; never set it to "today" blindly.
 */
export const SEO_CONTENT_UPDATED = '2027-01-02';

/**
 * Minimum transcript length for an episode without audio to count as a real
 * page. Below this, and with no audio, the page is thin and is kept out of the
 * index.
 */
export const EPISODE_MIN_TRANSCRIPT_CHARS = 300;

/** Titles of test/pilot uploads ("تست صدای رادیو نوا", "test 2"): never indexed. */
const TEST_EPISODE_TITLE = /(^|[\s«(])(تست|آزمایشی|test)([\s»):،]|$)/i;

export function isEpisodeIndexable(e: { hasAudio: boolean; transcriptChars: number; title?: string }): boolean {
  if (e.title && TEST_EPISODE_TITLE.test(e.title)) return false;
  return e.hasAudio || e.transcriptChars >= EPISODE_MIN_TRANSCRIPT_CHARS;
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
  /** Other published episodes to link to from this page. */
  related?: SeoEpisodeLink[];
  /** false = thin page: served with robots noindex (still followable). */
  indexable?: boolean;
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
  const cleanEpisodes = episodes
    .filter((e) => String(e.id || '').trim() && e.indexable !== false)
    .slice(0, 500);
  const latestContent = latestDate(
    ...cleanTracks.map((t) => t.updatedAt || t.createdAt),
    ...cleanEpisodes.map((e) => e.updatedAt || e.publishedAt)
  );
  const latestEpisode = latestDate(...cleanEpisodes.map((e) => e.updatedAt || e.publishedAt));

  type UrlEntry = { loc: string; lastmod: string | null; changefreq: string; priority: string };
  const urls: UrlEntry[] = [
    { loc: `${base}/`, lastmod: latestDate(latestContent || undefined, SEO_CONTENT_UPDATED), changefreq: 'daily', priority: '1.0' },
    ...SEO_ROUTES.map((r) => ({
      loc: `${base}${r.path}`,
      // /radio changes with every new episode; the other landing pages change
      // only when their prerendered text does (SEO_CONTENT_UPDATED).
      lastmod:
        r.path === '/radio'
          ? latestDate(latestEpisode || undefined, SEO_CONTENT_UPDATED)
          : SEO_CONTENT_UPDATED,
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
  // Approved user tracks only feed the home page's lastmod. Their
  // "/?station=<id>" links canonicalise to "/" (same HTML as home), so listing
  // them would put non-canonical duplicates in the sitemap.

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
  { path: '/hafez', title: 'فال حافظ صوتی رایگان | استودیو نوا', description: 'نیت کن و فال حافظ آنلاین را با تعبیر شاعرانه رایگان بگیر، بدون ثبت‌نام؛ بعد همان بیت را با صدای خودت بخوان و ضبط کن.', priority: '0.95' },
  { path: '/voice-card', title: 'کارت شخصیت صدا؛ صدای تو چه حال‌وهوایی دارد؟ | استودیو نوا', description: 'چند ثانیه حرف بزن یا به سه پرسش شاعرانه جواب بده و کارت رایگان حال‌وهوای صدات را با شاعر و ساز هم‌طنین بگیر.', priority: '0.95' },
  { path: '/challenge', title: 'چالش هفتگی آواز و دکلمه | استودیو نوا', description: 'در چالش هفتگی رایگان آواز و دکلمه شرکت کن، قطعه هفته را ضبط کن و تحلیل هوشمند بگیر؛ برترین اجراها در رادیو نوا معرفی می‌شوند.', priority: '0.9' },
  { path: '/radio', title: 'رادیو نوا ۲۴ساعته؛ موسیقی، گفتگو و آموزش صدا', description: 'رادیوی آنلاین ۲۴ساعته فارسی با موسیقی، دکلمه، قصه شب، آموزش آواز و گفتگو؛ رایگان و بدون نصب برنامه گوش بده و آرشیو قسمت‌ها را بشنو.', priority: '0.9' },
  { path: '/studio', title: 'استودیو ضبط آنلاین رایگان | استودیو نوا', description: 'صدایت را آنلاین ضبط کن، موج صدا و پوستر بساز و با مربی هوشمند آواز تمرین کن؛ کاملاً رایگان.', priority: '0.9' },
  { path: '/coaches', title: 'مربی هوشمند آواز و بیان | استودیو نوا', description: 'با مربی‌های هوشمند آواز سنتی، بیان و فن سخنوری، سلامت صدا و تئوری موسیقی رایگان تمرین کن.', priority: '0.85' },
  { path: '/karaoke', title: 'کارائوکه فارسی آنلاین رایگان | استودیو نوا', description: 'آهنگ دلخواهت را بارگذاری کن، صدای خواننده را کم کن، با متن هم‌زمان ترانه (LRC) بخوان و اجرایت را ضبط کن و امتیاز بگیر.', priority: '0.85' },
  { path: '/community', title: 'جامعه هنرمندان نوا؛ اجراهای آواز و دکلمه', description: 'اجراهای کاربران را بشنو، دنبال کن و اجرای خودت را با جامعه فارسی موسیقی و شعر به اشتراک بگذار.', priority: '0.8' },
  { path: '/discover', title: 'کشف موسیقی و اجراهای تازه | استودیو نوا', description: 'تازه‌ترین اجراهای آواز، دکلمه و نوازندگی کاربران و آثار منتخب رادیو نوا را دسته‌بندی‌شده بشنو و موسیقی فارسی تازه کشف کن.', priority: '0.8' },
  { path: '/voice-warmup', title: 'تمرین گرم کردن صدا قبل از آواز و دکلمه | استودیو نوا', description: 'برنامه پنج‌دقیقه‌ای گرم کردن صدا: تنفس دیافراگمی، لرزش لب، زمزمه و تمرین بیان، با تمرین تنفس هم‌گام و تیونر زنده آواز نوا؛ رایگان.', priority: '0.85' },
  { path: '/pronunciation', title: 'فرهنگ و بانک تلفظ نوا؛ تلفظ درست واژه‌های شعر، موسیقی و آواز | استودیو نوا', description: 'تلفظ درست واژه‌های شعر کلاسیک، دستگاه‌های موسیقی ایرانی و آواز با اعراب، آوانگاری IPA، هجا و تکیه؛ مستند به دهخدا و معین، رایگان در فرهنگ و بانک تلفظ نوا.', priority: '0.85' },
];

/** Breadcrumb label for each landing page (Home > label). */
const BREADCRUMB_LABEL: Record<string, string> = {
  '/hafez': 'فال حافظ',
  '/voice-card': 'کارت شخصیت صدا',
  '/challenge': 'چالش هفتگی',
  '/radio': 'رادیو نوا',
  '/studio': 'استودیو ضبط',
  '/coaches': 'مربیان هوشمند',
  '/karaoke': 'کارائوکه',
  '/community': 'جامعه هنرمندان',
  '/discover': 'کشف اجراها',
  '/voice-warmup': 'گرم کردن صدا',
  '/pronunciation': 'فرهنگ و بانک تلفظ نوا',
};

/** Episode title keywords used to pick related radio episodes for a landing page. */
export const ROUTE_EPISODE_KEYWORDS: Record<string, string[]> = {
  '/voice-warmup': ['گرم', 'نفس', 'صدای بهتر', 'گلو'],
  '/coaches': ['آموزش', 'صدای بهتر', 'سازشناسی'],
  '/hafez': ['حافظ', 'شاعر', 'دکلمه'],
  '/challenge': ['چالش'],
};

/** Paths the SPA itself renders (everything else that is not a file is a 404). */
export function isKnownAppPath(pathname: string): boolean {
  if (pathname === '/' || pathname === '/index.html') return true;
  if (seoRouteFor(pathname)) return true;
  if (/^\/pronunciation\/[^/]+$/.test(pathname)) return true;
  return /^\/radio\/episode\/[^/]+$/.test(pathname);
}

/**
 * "/hafez/" -> "/hafez" when the slash-less path is a known page, so trailing
 * slash variants 301 to one URL instead of serving duplicate (or 404) pages.
 */
export function canonicalAppPath(pathname: string): string | null {
  if (pathname.length > 1 && pathname.endsWith('/')) {
    const trimmed = pathname.replace(/\/+$/, '') || '/';
    if (isKnownAppPath(trimmed)) return trimmed;
  }
  return null;
}

/**
 * Up to `limit` episodes to link from a landing page: newest first for /radio,
 * title-keyword matches for routes listed in ROUTE_EPISODE_KEYWORDS, none for
 * the rest. `episodes` must already be published + indexable, newest first.
 */
export function relatedEpisodesForRoute(path: string, episodes: SeoEpisodeLink[], limit = 8): SeoEpisodeLink[] {
  const clean = episodes.filter((e) => e && e.id && e.title);
  if (path === '/radio') return clean.slice(0, Math.max(limit, 12));
  const keywords = ROUTE_EPISODE_KEYWORDS[path];
  if (!keywords) return [];
  return clean.filter((e) => keywords.some((k) => e.title.includes(k))).slice(0, limit);
}

function breadcrumbJsonLd(base: string, trail: Array<{ name: string; url: string }>): Record<string, unknown> {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'استودیو نوا', url: `${base}/` }, ...trail].map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

function episodeListBlock(base: string, heading: string, episodes: SeoEpisodeLink[]): string {
  if (!episodes.length) return '';
  const items = episodes
    .map((e) => `<li><a href="${escapeHtml(`${base}${episodePagePath(e.id)}`)}">${escapeHtml(e.title)}</a></li>`)
    .join('');
  return `<section><h2>${escapeHtml(heading)}</h2><ul>${items}</ul></section>`;
}

/**
 * Episode text from the content pipeline can carry production notes: a TTS
 * instruction prefix ("گوینده: … متن گویندگی نهایی باید دقیقاً … :"), markdown
 * bold speaker labels and stage directions in parentheses. None of that is
 * for listeners or search results, so strip it before it reaches a page.
 */
export function sanitizeEpisodeText(value?: string): string {
  let text = String(value || '');
  const marker = text.indexOf('متن گویندگی نهایی');
  if (marker !== -1 && marker < 200) {
    const colon = text.indexOf(':', marker);
    text = colon !== -1 ? text.slice(colon + 1) : text.slice(marker);
  }
  return text
    .replace(/\*\*[^*\n]{0,80}\*\*/g, ' ')
    .replace(/^\s*\([^)\n]{0,200}\)\s*$/gm, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const DESCRIPTION_TARGET = 150;
const DESCRIPTION_MAX = 160;

/**
 * Meta description for an episode: the summary, topped up with the
 * description and then the transcript until it reads as a full sentence of
 * ~150 characters, cut at a word boundary.
 */
export function episodeMetaDescription(episode: Pick<SeoEpisodeMeta, 'title' | 'summary' | 'description' | 'transcript' | 'categoryLabel'>): string {
  const norm = (v?: string) => String(v || '').replace(/\s+/g, ' ').trim();
  const parts: string[] = [];
  for (const piece of [episode.summary, episode.description, episode.transcript].map(sanitizeEpisodeText)) {
    if (!piece) continue;
    const joined = parts.join(' ');
    if (joined.length >= DESCRIPTION_TARGET) break;
    if (joined.includes(piece.slice(0, 40)) || piece.includes(joined.slice(0, 40)) && joined) {
      if (piece.length > joined.length && piece.startsWith(joined.slice(0, 40))) parts.splice(0, parts.length, piece);
      continue;
    }
    if (parts.length && !/[.!?؟…»]$/.test(parts[parts.length - 1])) parts[parts.length - 1] += '.';
    parts.push(piece);
  }
  let text = parts.join(' ');
  if (text.length < 70) {
    const program = norm(episode.categoryLabel);
    const lead = `«${norm(episode.title)}» از رادیو نوا${program ? `، برنامه ${program}` : ''}`;
    text = text
      ? `${text} — ${lead}؛ شعر، آواز، ساز و گفتگو را آنلاین و رایگان در استودیو نوا بشنوید.`
      : `${lead}؛ شعر، آواز، ساز و گفتگو را آنلاین و رایگان در استودیو نوا بشنوید.`;
  }
  if (text.length <= DESCRIPTION_MAX) return text;
  const cut = text.slice(0, DESCRIPTION_MAX - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > 100 ? cut.slice(0, space) : cut).replace(/[،,؛:.\s]+$/, '')}…`;
}

function setRobots(html: string, content: string): string {
  return setMeta(html, 'name', 'robots', content);
}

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

const SEO_BLOCK_START = '<!--nava-seo:start-->';
const SEO_BLOCK_END = '<!--nava-seo:end-->';

// Styles for the prerendered block. React's createRoot().render() replaces
// every child of #root on its first commit, so on a normal visit this text is
// swapped for the app. The short delayed fade only avoids a flash of plain text
// on fast loads; the content is never hidden: it is fully visible after ~1s for
// crawlers and visitors without JavaScript.
const SEO_STYLE = [
  '    <style data-seo-style="true">',
  '      #root>[data-seo-content]{box-sizing:border-box;max-width:46rem;margin:0 auto;padding:2.5rem 1.25rem 5rem;line-height:1.95;font-size:1rem;color:#d8d4cc;text-align:right;animation:nava-seo-in .35s ease-out .9s both}',
  '      #root>[data-seo-content] h1{font-size:1.6rem;line-height:1.5;font-weight:700;color:#F5B544;margin:0 0 1rem}',
  '      #root>[data-seo-content] h2{font-size:1.2rem;line-height:1.6;font-weight:700;color:#F5F5F2;margin:2rem 0 .6rem}',
  '      #root>[data-seo-content] h3{font-size:1rem;line-height:1.7;font-weight:600;color:#F5F5F2;margin:1.2rem 0 .3rem}',
  '      #root>[data-seo-content] p{margin:0 0 .8rem}',
  '      #root>[data-seo-content] a{color:#F5B544;text-decoration:underline}',
  '      #root>[data-seo-content] ul{list-style:disc;padding-inline-start:1.25rem;margin:0}',
  '      @keyframes nava-seo-in{from{opacity:0}to{opacity:1}}',
  '    </style>',
].join('\n');

function semanticBlock(
  heading: string,
  description: string,
  links: Array<{ href: string; label: string }>,
  extra = '',
  content?: SeoPageContent
): string {
  const nav = links
    .map((l) => `          <li><a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a></li>`)
    .join('\n');
  const body: string[] = [];
  if (content) {
    for (const p of content.intro) body.push(`      <p>${escapeHtml(p)}</p>`);
    for (const section of content.sections) {
      body.push('      <section>');
      body.push(`        <h2>${escapeHtml(section.heading)}</h2>`);
      for (const p of section.paragraphs) body.push(`        <p>${escapeHtml(p)}</p>`);
      body.push('      </section>');
    }
    if (content.faqs.length) {
      body.push('      <section>');
      body.push('        <h2>پرسش‌های پرتکرار</h2>');
      for (const f of content.faqs) {
        body.push(`        <h3>${escapeHtml(f.q)}</h3>`);
        body.push(`        <p>${escapeHtml(f.a)}</p>`);
      }
      body.push('      </section>');
    }
  } else {
    body.push(`      <p>${escapeHtml(description)}</p>`);
  }
  return [
    `    ${SEO_BLOCK_START}`,
    '    <main data-seo-content="true" lang="fa" dir="rtl">',
    `      <h1>${escapeHtml(heading)}</h1>`,
    ...body,
    ...(extra ? [`      ${extra}`] : []),
    '      <nav aria-label="بخش‌های استودیو نوا">',
    '        <h2>بخش‌های استودیو نوا</h2>',
    '        <ul>',
    nav,
    '        </ul>',
    '      </nav>',
    '    </main>',
    `    ${SEO_BLOCK_END}`,
  ].join('\n');
}

function faqJsonLd(content: SeoPageContent | undefined, url: string): Record<string, unknown> | null {
  if (!content || !content.faqs.length) return null;
  return {
    '@type': 'FAQPage',
    '@id': `${url}#faq`,
    url,
    inLanguage: 'fa',
    mainEntity: content.faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

function injectIntoRoot(html: string, block: string, jsonLd?: unknown): string {
  // The base HTML may already carry the home page's prerendered block and
  // JSON-LD (added at build time); drop them so each page has exactly one.
  let out = html.replace(/\s*<script type="application\/ld\+json" data-seo-jsonld="true">[\s\S]*?<\/script>/g, '');
  if (!out.includes('data-seo-style="true"')) {
    out = out.replace('</head>', () => `${SEO_STYLE}\n  </head>`);
  }
  if (jsonLd) {
    const script = `    <script type="application/ld+json" data-seo-jsonld="true">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`;
    out = out.replace('</head>', () => `${script}\n  </head>`);
  }
  const startIdx = out.indexOf(SEO_BLOCK_START);
  const endIdx = out.indexOf(SEO_BLOCK_END);
  if (startIdx !== -1 && endIdx > startIdx) {
    const lineStart = out.lastIndexOf('\n', startIdx) + 1;
    return out.slice(0, lineStart) + block + out.slice(endIdx + SEO_BLOCK_END.length);
  }
  if (/<div id="root">\s*<\/div>/.test(out)) {
    return out.replace(/<div id="root">\s*<\/div>/, () => `<div id="root">\n${block}\n    </div>`);
  }
  return out.replace('</body>', () => `${block}\n  </body>`);
}

function navLinks(base: string, currentPath: string): Array<{ href: string; label: string }> {
  return [
    ...(currentPath === '/' ? [] : [{ href: `${base}/`, label: 'خانه استودیو نوا' }]),
    ...SEO_ROUTES.filter((r) => r.path !== currentPath).map((r) => ({
      href: `${base}${r.path}`,
      label: r.title.split('|')[0].trim(),
    })),
  ];
}

export function injectRouteSeo(html: string, origin: string, route: SeoRoute, episodes: SeoEpisodeLink[] = []): string {
  const base = normalizeOrigin(origin);
  const url = `${base}${route.path}`;
  const heading = route.title.split('|')[0].trim();
  const content = ROUTE_CONTENT[route.path];
  const out = applyPageMeta(html, { title: route.title, description: route.description, url, type: 'website' });
  const faq = faqJsonLd(content, url);
  const related = relatedEpisodesForRoute(route.path, episodes);
  const extra = episodeListBlock(
    base,
    route.path === '/radio' ? 'تازه‌ترین قسمت‌های رادیو نوا' : 'قسمت‌های مرتبط رادیو نوا',
    related
  );
  const series =
    route.path === '/radio'
      ? [{
          '@type': 'PodcastSeries',
          '@id': `${base}/radio#series`,
          name: 'رادیو نوا',
          inLanguage: 'fa',
          url,
          webFeed: `${base}/api/radio/rss.xml`,
          image: `${base}/podcast-cover.jpg`,
          description: route.description,
        }]
      : [];
  return injectIntoRoot(out, semanticBlock(heading, route.description, navLinks(base, route.path), extra, content), {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        name: route.title,
        description: route.description,
        url,
        inLanguage: 'fa',
        isPartOf: { '@type': 'WebSite', '@id': `${base}/#website`, name: 'استودیو نوا', url: `${base}/` },
      },
      breadcrumbJsonLd(base, [{ name: BREADCRUMB_LABEL[route.path] || heading, url }]),
      ...series,
      ...(faq ? [faq] : []),
    ],
  });
}

/**
 * Unknown path: same shell (so a mistyped link still opens the app) but
 * served with HTTP 404 by the caller, robots noindex, no canonical, and a
 * block of links to the real sections.
 */
export function injectNotFoundSeo(html: string, origin: string): string {
  const base = normalizeOrigin(origin);
  const title = 'صفحه پیدا نشد | استودیو نوا';
  const description = 'این نشانی در استودیو نوا وجود ندارد. از فهرست زیر به رادیو نوا، فال حافظ، استودیو ضبط و دیگر بخش‌های نوا بروید.';
  let out = applyPageMeta(html, { title, description, url: `${base}/` });
  out = out.replace(/\s*<link rel="canonical" href="[^"]*"\s*\/?>/g, '');
  out = setRobots(out, 'noindex, follow');
  return injectIntoRoot(out, semanticBlock('صفحه پیدا نشد', description, navLinks(base, '')));
}

/**
 * Home page (/): Cloudflare serves dist/index.html straight from static assets
 * (the worker never runs for it), so this is applied at build time by the Vite
 * plugin in vite.config.ts. Title/meta/canonical stay as written in index.html;
 * Organization + WebSite JSON-LD live statically in index.html too.
 */
export function injectHomeSeo(html: string, origin: string): string {
  const base = normalizeOrigin(origin);
  const url = `${base}/`;
  const faq = faqJsonLd(HOME_CONTENT, url);
  return injectIntoRoot(html, semanticBlock(HOME_SEO.heading, HOME_SEO.description, navLinks(base, '/'), '', HOME_CONTENT), {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${url}#webpage`,
        name: HOME_SEO.title,
        description: HOME_SEO.description,
        url,
        inLanguage: 'fa',
        isPartOf: { '@id': `${base}/#website` },
        about: { '@id': `${base}/#organization` },
      },
      ...(faq ? [faq] : []),
    ],
  });
}

export function injectEpisodeSeo(html: string, origin: string, episode: SeoEpisodeMeta): string {
  const base = normalizeOrigin(origin);
  const url = `${base}${episodePagePath(episode.id)}`;
  const title = `${episode.title} | رادیو نوا`;
  const description = episodeMetaDescription(episode);
  const cleanSummary = sanitizeEpisodeText(episode.summary);
  const cleanDescription = sanitizeEpisodeText(episode.description);
  const visibleDescription = (cleanSummary || cleanDescription || description).slice(0, 300);
  const transcript = sanitizeEpisodeText(episode.transcript).slice(0, 4000);
  const extraParts: string[] = [];
  if (episode.hostName) extraParts.push(`<p>گوینده: ${escapeHtml(episode.hostName)}</p>`);
  if (episode.categoryLabel) extraParts.push(`<p>برنامه: ${escapeHtml(episode.categoryLabel)}</p>`);
  if (cleanDescription && cleanDescription !== visibleDescription && !transcript.startsWith(cleanDescription.slice(0, 60))) {
    extraParts.push(`<p>${escapeHtml(cleanDescription.slice(0, 1000))}</p>`);
  }
  if (transcript) extraParts.push(`<section><h2>متن قسمت</h2><p>${escapeHtml(transcript)}</p></section>`);
  if (episode.audioUrl) {
    extraParts.push(
      `<p><a href="${escapeHtml(episode.audioUrl)}">شنیدن فایل صوتی قسمت</a></p>`
    );
  }
  const related = (episode.related || []).filter((e) => e.id !== episode.id).slice(0, 6);
  const relatedBlock = episodeListBlock(base, 'قسمت‌های دیگر رادیو نوا', related);
  if (relatedBlock) extraParts.push(relatedBlock);
  const links = [
    { href: `${base}/radio`, label: 'رادیو نوا ۲۴ساعته' },
    { href: `${base}/discover`, label: 'کشف اجراهای تازه' },
    { href: `${base}/community`, label: 'جامعه هنرمندان نوا' },
    { href: `${base}/`, label: 'خانه استودیو نوا' },
  ];
  let out = applyPageMeta(html, { title, description, url, type: 'article' });
  if (episode.indexable === false) out = setRobots(out, 'noindex, follow');
  const episodeLd = {
    '@type': 'PodcastEpisode',
    '@id': `${url}#episode`,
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
  };
  return injectIntoRoot(out, semanticBlock(episode.title, visibleDescription, links, extraParts.join('\n      ')), {
    '@context': 'https://schema.org',
    '@graph': [
      episodeLd,
      breadcrumbJsonLd(base, [
        { name: 'رادیو نوا', url: `${base}/radio` },
        { name: episode.title, url },
      ]),
    ],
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
