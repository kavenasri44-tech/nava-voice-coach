// Shared Persian character classes (as regex source strings).
// Word characters: Arabic-script letters and harakat, Persian letters, ZWNJ.
// Excludes digits (۰-۹ ٠-٩), «،» «؛» «؟» «٪» «٫» «٬» and «۔», so punctuation never sticks to a word.
export const FA_WORD_CHARS = '\\u0621-\\u063A\\u0640-\\u065F\\u0670-\\u06D3\\u06D5\\u200C';
export const FA_WORD = `[${FA_WORD_CHARS}]`;
export const FA_WORD_RE = new RegExp(`${FA_WORD}+`, 'g');
