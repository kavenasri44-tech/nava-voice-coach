// Run: node --experimental-strip-types scripts/seo/verify-seo.ts [path/to/index.html]
// Checks every SEO route (+ home) for exactly one title/description/canonical,
// valid JSON-LD, FAQ text matching the visible text, and prerendered length.
import { readFileSync } from 'node:fs';
import { SEO_ROUTES, injectRouteSeo, injectHomeSeo, injectEpisodeSeo } from '../../shared/seo.ts';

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
process.exit(failed ? 1 : 0);
