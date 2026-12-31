// Run: node --experimental-strip-types scripts/seo/verify-seo.ts [path/to/index.html]
// Checks every SEO route (+ home) for exactly one title/description/canonical,
// valid JSON-LD, FAQ text matching the visible text, and prerendered length.
import { readFileSync } from 'node:fs';
import {
  SEO_ROUTES,
  buildSitemapXml,
  canonicalAppPath,
  episodeMetaDescription,
  injectEpisodeSeo,
  injectHomeSeo,
  injectNotFoundSeo,
  injectRouteSeo,
  isEpisodeIndexable,
  isKnownAppPath,
  sanitizeEpisodeText,
} from '../../shared/seo.ts';

const src = readFileSync(process.argv[2] || 'index.html', 'utf8');
const origin = 'https://studionava.ir';
const home = injectHomeSeo(src, origin);
let failed = 0;

function count(html: string, re: RegExp) { return (html.match(re) || []).length; }
function textOf(html: string) {
  const m = html.match(/<main data-seo-content[\s\S]*?<\/main>/);
  return m ? m[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : '';
}
function decode(s: string) { return s.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'); }

function check(name: string, html: string) {
  const errs: string[] = [];
  const n = (k: string, re: RegExp, want = 1) => { const c = count(html, re); if (c !== want) errs.push(`${k}=${c}`); };
  n('title', /<title>/g);
  n('description', /<meta\s+name="description"/g);
  n('canonical', /<link rel="canonical"/g);
  n('og:title', /<meta\s+property="og:title"/g);
  n('seo-main', /<main data-seo-content/g);
  n('h1', /<h1>/g);
  n('style', /data-seo-style/g);
  const scripts = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  let faqCount = 0; let faqOk = true;
  const visible = decode(html);
  for (const raw of scripts) {
    try {
      const j = JSON.parse(raw);
      const nodes = j['@graph'] || [j];
      for (const node of nodes) if (node['@type'] === 'FAQPage') {
        faqCount++;
        for (const q of node.mainEntity) {
          if (!visible.includes(`<h3>${q.name}</h3>`) || !visible.includes(`<p>${q.acceptedAnswer.text}</p>`)) faqOk = false;
        }
      }
    } catch (e) { errs.push(`JSON-LD parse error: ${(e as Error).message}`); }
  }
  if (faqCount !== 1) errs.push(`FAQPage=${faqCount}`);
  if (name !== '/' && !html.includes('"BreadcrumbList"')) errs.push('no BreadcrumbList');
  const desc = (html.match(/<meta\s+name="description"\s+content="([^"]*)"/) || [])[1] || '';
  if (desc.length < 70 || desc.length > 170) errs.push(`description length ${desc.length}`);
  if (!faqOk) errs.push('FAQ JSON-LD text != visible text');
  const h2 = count(html, /<h2>/g), h3 = count(html, /<h3>/g);
  const len = textOf(html).length;
  if (len < 1500) errs.push(`content too short (${len})`);
  const status = errs.length ? `FAIL ${errs.join(', ')}` : 'ok';
  if (errs.length) failed++;
  console.log(`${name.padEnd(12)} ld+json=${scripts.length} h2=${h2} h3=${h3} chars=${len} ${status}`);
}

check('/', home);
for (const r of SEO_ROUTES) check(r.path, injectRouteSeo(home, origin, r));
// Idempotency: applying a route twice must not duplicate anything.
check('/hafez x2', injectRouteSeo(injectRouteSeo(home, origin, SEO_ROUTES[0]), origin, SEO_ROUTES[0]));
// Episode pages must drop the home block/FAQ and keep a single PodcastEpisode.
const ep = injectEpisodeSeo(home, origin, { id: 'e1', title: 'قسمت آزمایشی', summary: 'خلاصه' });
const epLd = [...ep.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
const epOk = count(ep, /<main data-seo-content/g) === 1 && !ep.includes('FAQPage') && count(ep, /PodcastEpisode/g) === 1 && count(ep, /<title>/g) === 1;
if (!epOk) failed++;
console.log(`episode      ld+json=${epLd.length} ${epOk ? 'ok' : 'FAIL'}`);

function expect(label: string, ok: boolean) {
  if (!ok) failed++;
  console.log(`${label.padEnd(44)} ${ok ? 'ok' : 'FAIL'}`);
}
expect('episode: @graph has BreadcrumbList', JSON.stringify(epLd).includes('BreadcrumbList'));
const epDesc = (ep.match(/<meta\s+name="description" content="([^"]*)"/) || [])[1] || '';
expect(`episode: short summary topped up (${epDesc.length} chars)`, epDesc.length >= 70 && epDesc.length <= 160);
expect('episode: indexable by default', ep.includes('content="index, follow'));
const thin = injectEpisodeSeo(home, origin, { id: 'e2', title: 'آزمایش', summary: 'تست', indexable: false });
expect('thin episode: robots noindex, follow', count(thin, /<meta\s+name="robots" content="noindex, follow"/g) === 1 && count(thin, /name="robots"/g) === 1);
const withRelated = injectEpisodeSeo(home, origin, { id: 'e1', title: 'قسمت', related: [{ id: 'e1', title: 'خودش' }, { id: 'e9', title: 'قسمت دیگر' }] });
expect('episode: related links (self excluded)', withRelated.includes('/radio/episode/e9') && !withRelated.includes('>خودش<'));
const longDesc = episodeMetaDescription({ title: 't', summary: 'الف '.repeat(120) });
expect(`long description capped (${longDesc.length})`, longDesc.length <= 160 && longDesc.endsWith('…'));
const eps = [{ id: 'ep-a', title: 'گرم کردن صدا با نفس' }, { id: 'ep-b', title: 'شب دکلمه' }];
const radio = injectRouteSeo(home, origin, SEO_ROUTES.find((r) => r.path === '/radio')!, eps);
expect('/radio: links latest episodes', radio.includes('/radio/episode/ep-a') && radio.includes('/radio/episode/ep-b'));
expect('/radio: PodcastSeries url is /radio', radio.includes('"@type":"PodcastSeries"') && radio.includes('"url":"https://studionava.ir/radio"'));
const warm = injectRouteSeo(home, origin, SEO_ROUTES.find((r) => r.path === '/voice-warmup')!, eps);
expect('/voice-warmup: keyword-matched episode only', warm.includes('/radio/episode/ep-a') && !warm.includes('/radio/episode/ep-b'));
const nf = injectNotFoundSeo(home, origin);
expect('404 page: noindex, no canonical, one title', nf.includes('content="noindex, follow"') && !nf.includes('<link rel="canonical"') && count(nf, /<title>/g) === 1 && !nf.includes('FAQPage'));
expect('home: og:url present', home.includes('<meta property="og:url" content="https://studionava.ir/"'));
expect('home: PodcastSeries no longer ?station=radio-1', !home.includes('?station=radio-1'));
expect('known paths', ['/', '/radio', '/voice-warmup', '/radio/episode/x'].every(isKnownAppPath) && !isKnownAppPath('/nope') && !isKnownAppPath('/radio/episode/x/y'));
expect('trailing slash -> 301 target', canonicalAppPath('/hafez/') === '/hafez' && canonicalAppPath('/nope/') === null && canonicalAppPath('/') === null);
const sm = buildSitemapXml(origin, [{ id: 'track-archive-night-001', createdAt: '2026-12-01' }], [
  { id: 'good', publishedAt: '2026-12-20', indexable: true },
  { id: 'thin', publishedAt: '2026-12-21', indexable: false },
]);
expect('sitemap: no ?station=, thin episode dropped', !sm.includes('?station=') && sm.includes('/radio/episode/good') && !sm.includes('/radio/episode/thin') && sm.includes('/voice-warmup'));
const leaked = 'گوینده: راوی شب نوا. متن گویندگی نهایی باید دقیقاً و بدون هیچ تغییر، فقط متن زیر باشد: شب بخیر، شنونده رادیو نوا.';
expect('TTS prompt prefix stripped', sanitizeEpisodeText(leaked) === 'شب بخیر، شنونده رادیو نوا.');
const leakedPage = injectEpisodeSeo(home, origin, { id: 'e3', title: 'قصه شب', description: leaked, transcript: 'شب بخیر، شنونده رادیو نوا.' });
expect('episode page: no TTS prompt text', !leakedPage.includes('متن گویندگی نهایی'));
expect('test-titled episode not indexable', !isEpisodeIndexable({ hasAudio: true, transcriptChars: 900, title: 'تست صدای رادیو نوا' }) && isEpisodeIndexable({ hasAudio: true, transcriptChars: 0, title: 'شاعر هفته: احمد شاملو' }));
process.exit(failed ? 1 : 0);
