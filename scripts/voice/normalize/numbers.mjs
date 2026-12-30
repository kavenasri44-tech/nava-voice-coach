// Persian number words for the speaker text. Pure functions, no I/O.
// Speaker text only: callers never write these words back into subtitles or the original text.

const ONES = ['صفر', 'یک', 'دو', 'سه', 'چهار', 'پنج', 'شش', 'هفت', 'هشت', 'نه'];
const TEENS = ['ده', 'یازده', 'دوازده', 'سیزده', 'چهارده', 'پانزده', 'شانزده', 'هفده', 'هجده', 'نوزده'];
const TENS = ['', '', 'بیست', 'سی', 'چهل', 'پنجاه', 'شصت', 'هفتاد', 'هشتاد', 'نود'];
const HUNDREDS = ['', 'صد', 'دویست', 'سیصد', 'چهارصد', 'پانصد', 'ششصد', 'هفتصد', 'هشتصد', 'نهصد'];
const SCALES = ['', 'هزار', 'میلیون', 'میلیارد', 'تریلیون'];

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';

/** Convert Persian/Arabic-Indic digits to ASCII digits. */
export function toAsciiDigits(s) {
  return String(s).replace(/[۰-۹٠-٩]/g, (d) => {
    const i = PERSIAN_DIGITS.indexOf(d);
    return String(i >= 0 ? i : ARABIC_DIGITS.indexOf(d));
  });
}

/** Convert ASCII digits to Persian digits (for display helpers and tests). */
export function toPersianDigits(s) {
  return String(s).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

function under1000(n) {
  const parts = [];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h) parts.push(HUNDREDS[h]);
  if (rest >= 20) {
    parts.push(TENS[Math.floor(rest / 10)]);
    if (rest % 10) parts.push(ONES[rest % 10]);
  } else if (rest >= 10) {
    parts.push(TEENS[rest - 10]);
  } else if (rest > 0) {
    parts.push(ONES[rest]);
  }
  return parts.join(' و ');
}

/**
 * Integer to Persian words. 1000 reads «هزار» (not «یک هزار»), as in standard Iranian speech.
 * Supports 0 .. 999 999 999 999 999.
 */
export function integerToWords(input) {
  let n = typeof input === 'bigint' ? input : BigInt(String(input));
  if (n < 0n) return 'منفی ' + integerToWords(-n);
  if (n === 0n) return ONES[0];
  if (n >= 10n ** 15n) throw new RangeError('number too large for speaker text: ' + n);
  const groups = [];
  while (n > 0n) {
    groups.push(Number(n % 1000n));
    n /= 1000n;
  }
  const words = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (!g) continue;
    if (i === 1 && g === 1) words.push(SCALES[1]);
    else words.push(i ? under1000(g) + ' ' + SCALES[i] : under1000(g));
  }
  return words.join(' و ');
}

/** Ordinal adjective: ۹ → نهم، ۳ → سوم، ۳۰ → سی‌ام، ۲۳ → بیست و سوم، ۱ → یکم. */
export function ordinalWords(n) {
  const w = integerToWords(n);
  if (w.endsWith('سه')) return w.slice(0, -2) + 'سوم';
  if (w.endsWith('ی')) return w + '\u200Cام';
  return w + 'م';
}

/** «-مین» ordinal: ۲۰ → بیستمین، ۳ → سومین، ۳۰ → سی‌امین. */
export function ordinalMinWords(n) {
  return ordinalWords(n) + 'ین';
}

/** Read a digit string one digit at a time (phone numbers, codes, leading zeros). */
export function digitsOneByOne(ascii) {
  return ascii.split('').map((d) => ONES[Number(d)]).join(' ');
}

/** Decimal like "3.5" → «سه ممیز پنج». The fraction is read as a whole number, keeping leading zeros. */
export function decimalToWords(intPart, fracPart) {
  const lead = fracPart.match(/^0+/)?.[0] ?? '';
  const restFrac = fracPart.slice(lead.length);
  const fracWords = [lead ? digitsOneByOne(lead) : '', restFrac ? integerToWords(restFrac) : '']
    .filter(Boolean)
    .join(' ');
  return integerToWords(intPart) + ' ممیز ' + fracWords;
}
