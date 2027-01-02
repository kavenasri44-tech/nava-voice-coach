// فرهنگ و بانک تلفظ نوا — https://studionava.ir
// Compact seed record for the canonical lexicon. Expanded into LexiconEntry +
// PronunciationVariant by shared/lexiconCanonicalSeed.ts.
import type { LexiconCategory, LexiconPartOfSpeech } from '../persianLexicon.ts';

export type NavaSeedReferenceId = 'dehkhoda' | 'moin';

export interface NavaLexiconSeedRecord {
  slug: string;
  headword: string;
  diacritized: string;
  /** Sense label when one headword has several senses with the same reading. */
  sense: string;
  partOfSpeech: LexiconPartOfSpeech;
  category: LexiconCategory;
  domainTag: string;
  /** Short definition written by Nava (never copied from a dictionary). */
  definition: string;
  /** Standard Tehrani fa-IR IPA. */
  ipa: string;
  syllables: string[];
  stress: number;
  romanization: string;
  homographGroupId: string | null;
  disambiguationCue: string;
  note: string;
  confidence: 'high' | 'medium' | 'low';
  /** Reference dictionaries whose printed vowel marks agree with this reading. */
  agreeingRefs: NavaSeedReferenceId[];
  /** Reference dictionaries whose printed vowel marks do not match this reading. */
  conflictingRefs: NavaSeedReferenceId[];
  status: 'approved' | 'pending_review';
  /** 'kave' = reading approved by Kave (Studio Nava owner); 'sources' = agrees with Dehkhoda/Moin. */
  verifiedBy: 'kave' | 'sources' | null;
  reviewReason: string;
}
