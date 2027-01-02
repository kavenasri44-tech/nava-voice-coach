// فرهنگ و بانک تلفظ نوا — https://studionava.ir
import type { NavaLexiconSeedRecord } from './types.ts';
import batch_01 from './batch-01.ts';
import batch_02 from './batch-02.ts';
import batch_03 from './batch-03.ts';
import batch_04 from './batch-04.ts';
import batch_05 from './batch-05.ts';
import batch_06 from './batch-06.ts';
import batch_07 from './batch-07.ts';
import batch_08 from './batch-08.ts';
import batch_09 from './batch-09.ts';
import batch_10 from './batch-10.ts';
import batch_11 from './batch-11.ts';

export type { NavaLexiconSeedRecord } from './types.ts';

export const NAVA_LEXICON_SEED_BATCHES: ReadonlyArray<ReadonlyArray<NavaLexiconSeedRecord>> = [
  batch_01,
  batch_02,
  batch_03,
  batch_04,
  batch_05,
  batch_06,
  batch_07,
  batch_08,
  batch_09,
  batch_10,
  batch_11,
];

export const NAVA_LEXICON_SEED: ReadonlyArray<NavaLexiconSeedRecord> = NAVA_LEXICON_SEED_BATCHES.flat();
