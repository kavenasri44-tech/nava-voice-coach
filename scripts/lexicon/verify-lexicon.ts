// Run: npx tsx scripts/lexicon/verify-lexicon.ts
// Checks «فرهنگ و بانک تلفظ نوا» seed data, statuses and the public API gate.
import { createIsolatedLexiconEngine, handlePublicLexiconApiRequest } from '../../shared/lexiconStore.ts';
import { NAVA_LEXICON_SEED } from '../../shared/lexicon-data/index.ts';
import { NAVA_KAVE_REVIEWER } from '../../shared/lexiconCanonicalSeed.ts';
import { buildSitemapXml, isKnownAppPath, seoRouteFor } from '../../shared/seo.ts';

let failed = 0;
function expect(name: string, ok: boolean, detail = '') {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
}

// --- data file shape
const slugs = new Set<string>();
let dupSlug = 0;
for (const r of NAVA_LEXICON_SEED) {
  if (slugs.has(r.slug)) dupSlug++;
  slugs.add(r.slug);
}
expect('at least 1000 seed records', NAVA_LEXICON_SEED.length >= 1000, String(NAVA_LEXICON_SEED.length));
expect('unique slugs', dupSlug === 0, String(dupSlug));
expect('every record has IPA in slashes', NAVA_LEXICON_SEED.every((r) => /^\/.+\/$/.test(r.ipa)));
expect('stress inside syllables', NAVA_LEXICON_SEED.every((r) => r.stress >= 0 && r.stress < r.syllables.length));
expect('every record has a definition', NAVA_LEXICON_SEED.every((r) => r.definition.trim().length > 0));
expect(
  'approved by sources only when a dictionary agrees and none conflicts',
  NAVA_LEXICON_SEED.every((r) => r.verifiedBy !== 'sources' || (r.agreeingRefs.length > 0 && r.conflictingRefs.length === 0 && r.confidence !== 'low'))
);
expect('low-confidence records stay pending', NAVA_LEXICON_SEED.every((r) => r.confidence !== 'low' || r.status === 'pending_review' || r.verifiedBy === 'kave'));
const kave = NAVA_LEXICON_SEED.filter((r) => r.verifiedBy === 'kave').map((r) => r.diacritized).sort();
expect('exactly Kave\'s six readings are Kave-approved', JSON.stringify(kave) === JSON.stringify(['بَیت', 'شَب‌تان', 'شُل', 'مَخُور', 'وِلَرم', 'گَلو'].sort()), kave.join(' '));

// --- engine load
const t0 = Date.now();
const engine = createIsolatedLexiconEngine({ seedSampleFixtures: true, seedCanonicalLexicon: true });
const ms = Date.now() - t0;
const rep = engine.getCanonicalSeedReport()!;
expect('seed loads without failures', rep.failed.length === 0, JSON.stringify(rep.failed.slice(0, 3)));
expect('engine build is fast (< 1500 ms)', ms < 1500, `${ms} ms`);
const approvedInData = NAVA_LEXICON_SEED.filter((r) => r.status === 'approved').length;
expect('approved count matches data', rep.approved === approvedInData, `${rep.approved}/${approvedInData}`);
expect('pending count matches data', rep.pending === NAVA_LEXICON_SEED.length - approvedInData, String(rep.pending));

const gavel = engine.getEntryBySlug('گلو');
expect('گلو approved by Kave', !!gavel && gavel.status === 'approved' && gavel.reviewedBy === NAVA_KAVE_REVIEWER);
const mehr = engine.searchEntries({ q: 'مهر', dataTier: 'verified_canonical', limit: 100 }).items.filter((e) => e.headword === 'مهر');
expect('homograph senses stored separately (مِهر / مُهر / مَهر)', new Set(mehr.map((e) => e.diacriticizedHeadword)).size >= 3);

// --- public API
const origin = 'https://studionava.ir';
const call = (path: string) =>
  handlePublicLexiconApiRequest({ url: new URL(origin + path), method: 'GET', origin, engine })!;
const list = call('/api/v1/lexicon?limit=50');
const body = list.body as any;
expect('/api/v1/lexicon 200', list.status === 200);
expect('/api/v1/lexicon total = approved entries', body.meta.total === approvedInData, String(body.meta.total));
expect('/api/v1/lexicon lists only approved', body.data.every((i: any) => i.verificationLabel === 'تأییدشده'));
expect('pending count exposed in meta', body.meta.pendingReviewCount === NAVA_LEXICON_SEED.length - approvedInData);
const pendingRec = NAVA_LEXICON_SEED.find((r) => r.status === 'pending_review')!;
const pendingRes = call(`/api/v1/lexicon/entries/${encodeURIComponent(pendingRec.slug)}`);
expect('pending entry not public', pendingRes.status === 404, pendingRec.slug);
const okRec = NAVA_LEXICON_SEED.find((r) => r.verifiedBy === 'sources')!;
const okRes = call(`/api/v1/lexicon/entries/${encodeURIComponent(okRec.slug)}`);
expect('source-verified entry is public', okRes.status === 200, okRec.slug);
const okBody = okRes.body as any;
expect('attribution names «فرهنگ و بانک تلفظ نوا»', okBody?.data?.attribution?.sourceName === 'فرهنگ و بانک تلفظ نوا');
const sample = call('/api/v1/lexicon/entries/%D9%86%D9%88%D8%A7?preview_samples=1').body as any;
const sampleJson = JSON.stringify(sample);
expect('sample «نوا» IPA fixed to /næ.ˈvɒː/', sampleJson.includes('/næ.ˈvɒː/') && !sampleJson.includes('/na.ˈvɒː/'));
expect('sample «نوا» no longer says twelve dastgahs', !sampleJson.includes('دوازده دستگاه'));

// --- routing / SEO
expect('/pronunciation is a known path', isKnownAppPath('/pronunciation'));
expect('/pronunciation/<slug> is a known path', isKnownAppPath('/pronunciation/' + encodeURIComponent('گلو')));
expect('/pronunciation has SEO title with brand', (seoRouteFor('/pronunciation')?.title || '').includes('فرهنگ و بانک تلفظ نوا'));
expect('/pronunciation in sitemap', buildSitemapXml(origin).includes(`${origin}/pronunciation</loc>`));

console.log(failed ? `\n${failed} check(s) failed` : '\nall lexicon checks passed');
process.exit(failed ? 1 : 0);
