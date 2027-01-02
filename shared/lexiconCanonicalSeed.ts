// ============================================================================
// فرهنگ و بانک تلفظ نوا — https://studionava.ir
// Loads the canonical seed (shared/lexicon-data) into the lexicon engine.
//
// Status rules (set by Kave, 2027-01-02):
// - verifiedBy 'kave'    → reading approved by Kave, the Studio Nava owner.
// - verifiedBy 'sources' → the diacritized reading agrees with the vowel marks
//   printed in Dehkhoda and/or Moin and no checked dictionary contradicts it.
// - everything else stays pending_review (not public) until Kave reviews it.
// Definitions are Nava's own wording; no dictionary text is copied.
// ============================================================================

import type { LexiconSourceCitation } from './persianLexicon.ts';
import type { PronunciationVariant } from './pronunciationEngine.ts';
import type { NavaLexiconSeedRecord, NavaSeedReferenceId } from './lexicon-data/types.ts';
import { NAVA_LEXICON_SEED } from './lexicon-data/index.ts';

export const NAVA_LEXICON_SEED_CHECKED_DATE = '2027-01-02';
export const NAVA_LEXICON_PUBLIC_LICENSE =
  'CC BY 4.0 — فرهنگ و بانک تلفظ نوا (https://studionava.ir)؛ تلفظ مستند، تعریف نوشتهٔ مستقل نوا';
export const NAVA_KAVE_REVIEWER = 'کاوه — مالک استودیو نوا (تأیید خوانش)';
export const NAVA_SOURCE_REVIEWER = 'تطبیق با اعراب لغت‌نامهٔ دهخدا و فرهنگ معین';

const REF_META: Record<NavaSeedReferenceId, { sourceId: string; kind: 'dehkhoda' | 'moin'; title: string; author: string; path: string }> = {
  dehkhoda: {
    sourceId: 'ref-dehkhoda',
    kind: 'dehkhoda',
    title: 'لغت‌نامه دهخدا',
    author: 'علی‌اکبر دهخدا — مؤسسه لغت‌نامه دهخدا، دانشگاه تهران',
    path: 'dehkhoda',
  },
  moin: {
    sourceId: 'ref-moin',
    kind: 'moin',
    title: 'فرهنگ فارسی معین',
    author: 'محمد معین',
    path: 'moein',
  },
};

export function buildSeedCitations(rec: NavaLexiconSeedRecord): LexiconSourceCitation[] {
  const cits: LexiconSourceCitation[] = rec.agreeingRefs.map((ref) => {
    const m = REF_META[ref];
    return {
      id: `cit-${rec.slug}-${ref}`,
      sourceId: m.sourceId,
      sourceKind: m.kind,
      sourceTitle: m.title,
      authorOrInstitution: m.author,
      editionOrVersion: 'نسخهٔ دیجیتال (نمایش مدخل در واژه‌یاب)',
      pageOrLocator: `مدخل «${rec.headword}» — نشانهٔ تلفظ`,
      sourceUrl: `https://vajehyab.com/${m.path}/${encodeURIComponent(rec.headword)}`,
      verifiedDate: NAVA_LEXICON_SEED_CHECKED_DATE,
      usageRight: 'citation_only',
      verbatimCopyUsed: false,
      notes: 'اعراب چاپ‌شده در این منبع با صورت اعراب‌گذاری‌شدهٔ نوا هم‌خوان است. فقط تلفظ مقایسه شده و هیچ متنی از تعریف کپی نشده است.',
    };
  });
  if (rec.verifiedBy === 'kave') {
    cits.unshift({
      id: `cit-${rec.slug}-kave`,
      sourceId: null,
      sourceKind: 'editorial_original',
      sourceTitle: 'تأیید خوانش در استودیو نوا',
      authorOrInstitution: 'کاوه — مالک استودیو نوا',
      editionOrVersion: `تأیید ${NAVA_LEXICON_SEED_CHECKED_DATE}`,
      pageOrLocator: rec.diacritized,
      sourceUrl: 'https://studionava.ir/pronunciation',
      verifiedDate: NAVA_LEXICON_SEED_CHECKED_DATE,
      usageRight: 'nava_original',
      verbatimCopyUsed: false,
      notes: 'خوانش این واژه مستقیماً به‌دست کاوه تأیید شده است.',
    });
  }
  return cits;
}

type SeedApi = {
  createEntry: (input: any, actor?: string) => { ok: boolean; data?: { id: string }; errors: string[] };
  addPronunciationVariant: (
    input: Omit<PronunciationVariant, 'id' | 'createdAt' | 'updatedAt'> & { dataTier?: 'sample_fixture' | 'verified_canonical' }
  ) => { ok: boolean; errors: string[] };
  approveEntryBySpecialist: (entryId: string, name: string, notes?: string) => { ok: boolean; errors: string[] };
};

export interface NavaSeedReport {
  loaded: number;
  approved: number;
  pending: number;
  failed: Array<{ slug: string; errors: string[] }>;
}

export function seedNavaCanonicalLexicon(api: SeedApi, records: ReadonlyArray<NavaLexiconSeedRecord> = NAVA_LEXICON_SEED): NavaSeedReport {
  const report: NavaSeedReport = { loaded: 0, approved: 0, pending: 0, failed: [] };
  for (const rec of records) {
    const citations = buildSeedCitations(rec);
    const approved = rec.status === 'approved' && (rec.verifiedBy === 'kave' || rec.verifiedBy === 'sources');
    const usage = [rec.sense ? `معنای «${rec.sense}».` : '', rec.note].filter(Boolean).join(' ');
    const created = api.createEntry(
      {
        headword: rec.headword,
        diacriticizedHeadword: rec.diacritized,
        slug: rec.slug,
        category: rec.category,
        partOfSpeech: rec.partOfSpeech,
        domainTag: rec.domainTag,
        definitions: [rec.definition],
        usageNotes: usage,
        dialectCode: 'fa-IR-standard',
        sourceName: 'فرهنگ و بانک تلفظ نوا',
        sourceUrl: 'https://studionava.ir/pronunciation',
        sourceCitations: citations,
        meaningComparisonNote: rec.conflictingRefs.length
          ? `اعراب ${rec.conflictingRefs.map((r) => REF_META[r].title).join(' و ')} با این خوانش هم‌خوان نیست؛ در صف بازبینی.`
          : '',
        contentAuthorship: 'nava_original_synthesis',
        licenseKind: 'nava_original',
        publicApiLicenseLabel: NAVA_LEXICON_PUBLIC_LICENSE,
        contributorType: 'editorial',
        contributorName: 'تحریریهٔ نوا',
        entryOrigin: 'ai_suggested',
        dataTier: 'verified_canonical',
      },
      'nava-canonical-seed'
    );
    if (!created.ok || !created.data) {
      report.failed.push({ slug: rec.slug, errors: created.errors });
      continue;
    }
    const entryId = created.data.id;
    const verifiedBy = !approved ? null : rec.verifiedBy === 'kave' ? NAVA_KAVE_REVIEWER : NAVA_SOURCE_REVIEWER;
    const variant = api.addPronunciationVariant({
      lexiconEntryId: entryId,
      headword: rec.headword,
      style: 'standard',
      dialectCode: 'fa-IR-standard',
      diacriticizedForm: rec.diacritized,
      ipa: rec.ipa,
      syllables: rec.syllables,
      primaryStressIndex: rec.stress,
      secondaryStressIndex: null,
      ttsRespellingHint: rec.diacritized,
      homographGroupId: rec.homographGroupId,
      disambiguationCue: rec.disambiguationCue,
      originType: !approved ? 'ai_suggested' : rec.verifiedBy === 'kave' ? 'human_speaker_verified' : 'authoritative_source',
      sourceCitations: citations,
      discrepancies: [],
      note: `آوانویسی لاتین: ${rec.romanization}${rec.note ? ` — ${rec.note}` : ''}`,
      verified: approved,
      verifiedBy,
      verifiedAt: approved ? `${NAVA_LEXICON_SEED_CHECKED_DATE}T00:00:00.000Z` : null,
      dataTier: 'verified_canonical',
    });
    if (!variant.ok) {
      report.failed.push({ slug: rec.slug, errors: variant.errors });
    }
    if (approved) {
      const ap = api.approveEntryBySpecialist(
        entryId,
        verifiedBy as string,
        rec.verifiedBy === 'kave' ? 'خوانش تأییدشده به‌دست کاوه.' : `هم‌خوان با: ${rec.agreeingRefs.map((r) => REF_META[r].title).join('، ')}`
      );
      if (ap.ok) report.approved++;
      else {
        report.failed.push({ slug: rec.slug, errors: ap.errors });
        report.pending++;
      }
    } else {
      report.pending++;
    }
    report.loaded++;
  }
  return report;
}
