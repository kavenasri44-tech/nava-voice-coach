/**
 * Radio Nava daily conductor (کنداکتور روزانه).
 *
 * Builds one Tehran day (00:00–24:00) of continuous playout from the library:
 * published episodes + approved radio_tracks (studio music, spoken library
 * segments, short interstitials and listener voices).
 *
 * - Hourly dayparts: late-night calm, morning, noon, afternoon, evening, night.
 * - Seeded by the Tehran date, so every day differs but the same day is stable
 *   for every listener and every request (same input = same plan).
 * - Anti-repeat: spoken items and episodes not within 12 h; songs not within
 *   12 h, or 6 h while the music library is too small to cover 12 h. The
 *   previous day is simulated first so the rule also holds across midnight.
 *   When the library cannot satisfy a window, the least-recently-played item
 *   returns and is honestly flagged `repeat: true` (counted in stats).
 * - Short interstitials between songs: station ID, «فال حافظ ساعت» at the top
 *   of the hour (evening/night), voice tips by day.
 * - Fixed weekly slots for long episodes (>= 10 min).
 * - «صدای شما»: a daily honoured block (13:00) for listener recordings that the
 *   site auto-approved for the radio (coach score >= 90). Newest first, one
 *   recording per listener per block, rotating the starting listener by day so
 *   everybody gets airtime and no one dominates. Listener voices also appear in
 *   music fill, capped per listener per day.
 *
 * Library convention for studio radio_tracks (set through the admin import
 * endpoint, `category` field):
 *   lib:music:<instrument>[:<mood>]   instrumental music (mood: calm|bright|warm)
 *   lib:poem | lib:lesson | lib:instrument | lib:talk   spoken segments (1–4 min)
 *   lib:ident | lib:fal | lib:tip | lib:talent-intro    interstitials (5–40 s)
 * Tracks with a user_id are listener recordings. Any other studio track counts
 * as music (archive tracks, Studio Nava songs).
 */

export type ConductorDaypartId = 'late-night' | 'morning' | 'noon' | 'afternoon' | 'evening' | 'night';

export type ConductorItemKind = 'episode' | 'spoken' | 'music' | 'listener' | 'interstitial';

export interface ConductorEpisodeInput {
  id: string;
  title: string;
  showId: string;
  showTitle?: string;
  hostName?: string;
  categorySlug?: string;
  durationSeconds: number;
  audioUrl: string | null;
}

export interface ConductorTrackInput {
  id: string;
  title: string;
  performerName: string;
  category?: string;
  farsiCategory?: string;
  userId?: string;
  createdAt?: string;
  durationSeconds: number;
  audioUrl: string;
}

export interface ConductorItem {
  index: number;
  startSec: number; // seconds from Tehran midnight
  endSec: number;
  start: string; // HH:MM:SS Tehran
  daypart: ConductorDaypartId;
  daypartTitle: string;
  block: string; // programme title shown on air
  kind: ConductorItemKind;
  subtype: string;
  id: string;
  title: string;
  artist: string;
  audioUrl: string;
  durationSeconds: number;
  repeat: boolean;
  fixedSlot?: string;
  listenerUserId?: string;
  introText?: string;
}

export interface ConductorStats {
  library: { episodes: number; spoken: number; music: number; listener: number; interstitial: number };
  musicSeconds: number;
  songWindowHours: number;
  spokenWindowHours: number;
  songWindowReason: string;
  repeats: number;
  repeatsByKind: Record<string, number>;
  minRepeatGapMinutes: Record<string, number | null>;
  listenerAirtime: Array<{ userId: string; performer: string; plays: number; seconds: number }>;
  fixedSlotsFilled: string[];
  fixedSlotsMissing: string[];
  notes: string[];
}

export interface DailyConductor {
  date: string; // YYYY-MM-DD Tehran
  seed: number;
  items: ConductorItem[];
  stats: ConductorStats;
}

export interface ConductorDaypart {
  id: ConductorDaypartId;
  title: string;
  startMinute: number;
  endMinute: number;
  /** Spoken segment roughly every N minutes of airtime. */
  spokenEveryMinutes: number;
  showIds: string[];
  categories: string[];
  spokenKinds: string[];
  musicMoods: string[];
  /** Chance of a short interstitial between two songs (0..1). */
  interstitialChance: number;
  falAtTopOfHour: boolean;
}

export const CONDUCTOR_DAYPARTS: readonly ConductorDaypart[] = [
  {
    id: 'late-night', title: 'بامداد آرام', startMinute: 0, endMinute: 360, spokenEveryMinutes: 40,
    showIds: ['show-night', 'show-night-story'], categories: ['night'], spokenKinds: ['poem'],
    musicMoods: ['calm'], interstitialChance: 0.2, falAtTopOfHour: false,
  },
  {
    id: 'morning', title: 'صبح نوا', startMinute: 360, endMinute: 600, spokenEveryMinutes: 15,
    showIds: ['show-morning', 'show-better-voice'], categories: ['morning', 'vocal'], spokenKinds: ['lesson', 'poem'],
    musicMoods: ['bright', 'warm'], interstitialChance: 0.6, falAtTopOfHour: false,
  },
  {
    id: 'noon', title: 'ظهر نوا', startMinute: 600, endMinute: 840, spokenEveryMinutes: 18,
    showIds: ['show-instruments', 'show-better-voice', 'show-talents'], categories: ['instruments', 'vocal', 'community'],
    spokenKinds: ['instrument', 'lesson', 'talk'], musicMoods: ['warm', 'bright'], interstitialChance: 0.5, falAtTopOfHour: false,
  },
  {
    id: 'afternoon', title: 'عصر گفتگو', startMinute: 840, endMinute: 1080, spokenEveryMinutes: 18,
    showIds: ['show-music-talk', 'show-song-story', 'show-poet-week', 'show-listening-challenge'],
    categories: ['talk', 'stories', 'challenge'], spokenKinds: ['talk', 'instrument', 'poem'],
    musicMoods: ['warm', 'bright'], interstitialChance: 0.5, falAtTopOfHour: false,
  },
  {
    id: 'evening', title: 'غروب نوا', startMinute: 1080, endMinute: 1260, spokenEveryMinutes: 20,
    showIds: ['show-listening-challenge', 'show-song-story', 'show-poet-week'], categories: ['challenge', 'stories'],
    spokenKinds: ['poem', 'talk'], musicMoods: ['warm', 'calm'], interstitialChance: 0.5, falAtTopOfHour: true,
  },
  {
    id: 'night', title: 'شب نوا', startMinute: 1260, endMinute: 1440, spokenEveryMinutes: 25,
    showIds: ['show-night-story', 'show-book-summary', 'show-night', 'show-poet-week'], categories: ['night', 'stories'],
    spokenKinds: ['poem'], musicMoods: ['calm'], interstitialChance: 0.35, falAtTopOfHour: true,
  },
];

/** Fixed weekly slots for long programmes. dayOfWeek: 0=Sunday .. 6=Saturday (Tehran). */
export interface ConductorFixedSlot {
  id: string;
  dayOfWeek: number[];
  minute: number;
  showIds: string[];
  title: string;
}

export const CONDUCTOR_FIXED_SLOTS: readonly ConductorFixedSlot[] = [
  { id: 'better-voice-morning', dayOfWeek: [6, 0, 1, 2, 3, 4, 5], minute: 9 * 60, showIds: ['show-better-voice'], title: 'صدای بهتر — آموزش روزانه' },
  { id: 'instruments-sun', dayOfWeek: [0], minute: 11 * 60, showIds: ['show-instruments'], title: 'سازشناسی نوا' },
  { id: 'music-talk-sat-wed', dayOfWeek: [6, 3], minute: 16 * 60, showIds: ['show-music-talk'], title: 'گپ موسیقایی' },
  { id: 'poet-week-mon-fri', dayOfWeek: [1, 5], minute: 16 * 60, showIds: ['show-poet-week'], title: 'شاعر هفته' },
  { id: 'song-story-tue-thu', dayOfWeek: [2, 4], minute: 16 * 60, showIds: ['show-song-story'], title: 'قصه یک آهنگ' },
  { id: 'challenge-sat', dayOfWeek: [6], minute: 19 * 60, showIds: ['show-listening-challenge'], title: 'چالش شنیداری هفته' },
  { id: 'night-story', dayOfWeek: [6, 1, 3, 5], minute: 22 * 60, showIds: ['show-night-story'], title: 'قصه شب' },
  { id: 'book-summary', dayOfWeek: [0, 2, 4], minute: 22 * 60, showIds: ['show-book-summary'], title: 'خلاصه کتاب' },
  { id: 'night-story-rerun', dayOfWeek: [6, 0, 1, 2, 3, 4, 5], minute: 3 * 60, showIds: ['show-night-story', 'show-book-summary'], title: 'تکرار قصه شب' },
];

export const CONDUCTOR_TALENTS_BLOCK = { startMinute: 13 * 60, maxMinutes: 30, title: 'صدای شما — استعدادهای نوا' };

const HOUR = 3600;
const DEFAULT_DURATION = 180;
const LONG_EPISODE_SECONDS = 600;

// ---------------------------------------------------------------------------
// Seeded randomness
// ---------------------------------------------------------------------------

export function dateSeed(date: string): number {
  let h = 2166136261;
  for (const ch of `radio-nava:${date}`) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Dates (Tehran)
// ---------------------------------------------------------------------------

export function tehranDateString(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tehran', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(now);
  const g = (t: string) => parts.find((p) => p.type === t)?.value || '00';
  return `${g('year')}-${g('month')}-${g('day')}`;
}

export function tehranSecondOfDay(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tehran', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
  }).formatToParts(now);
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value || 0);
  return (g('hour') % 24) * 3600 + g('minute') * 60 + g('second');
}

function dayIndexOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return Math.floor(Date.UTC(y, (m || 1) - 1, d || 1) / 86400000);
}

function shiftDate(date: string, days: number): string {
  const idx = dayIndexOf(date) + days;
  return new Date(idx * 86400000).toISOString().slice(0, 10);
}

/** JS weekday (0=Sunday) of a calendar date. */
function weekdayOf(date: string): number {
  return new Date(dayIndexOf(date) * 86400000).getUTCDay();
}

function hms(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}

// ---------------------------------------------------------------------------
// Library classification
// ---------------------------------------------------------------------------

interface Candidate {
  key: string; // kind-scoped unique key
  kind: ConductorItemKind;
  subtype: string;
  id: string;
  title: string;
  artist: string;
  audioUrl: string;
  durationSeconds: number;
  showId?: string;
  categorySlug?: string;
  mood?: string;
  userId?: string;
  createdAt?: string;
}

export interface ConductorLibrary {
  episodes: Candidate[];
  spoken: Candidate[];
  music: Candidate[];
  listener: Candidate[];
  interstitial: Candidate[];
}

function moodForTrack(t: ConductorTrackInput): string {
  const cat = (t.category || '').toLowerCase();
  const parts = cat.split(':');
  if (parts[0] === 'lib' && parts[1] === 'music' && parts[3]) return parts[3];
  const hay = `${cat} ${t.id} ${t.title}`.toLowerCase();
  if (/night|شب|calm|آرام/.test(hay)) return 'calm';
  if (/morning|صبح|bright/.test(hay)) return 'bright';
  return 'warm';
}

export function classifyLibrary(episodes: ConductorEpisodeInput[], tracks: ConductorTrackInput[]): ConductorLibrary {
  const lib: ConductorLibrary = { episodes: [], spoken: [], music: [], listener: [], interstitial: [] };
  for (const e of episodes) {
    if (!e.audioUrl) continue;
    lib.episodes.push({
      key: `episode:${e.id}`, kind: 'episode', subtype: e.showId || 'episode', id: e.id, title: e.title,
      artist: e.showTitle || e.hostName || 'رادیو نوا', audioUrl: e.audioUrl,
      durationSeconds: e.durationSeconds > 0 ? e.durationSeconds : DEFAULT_DURATION,
      showId: e.showId, categorySlug: e.categorySlug,
    });
  }
  for (const t of tracks) {
    if (!t.audioUrl) continue;
    const cat = (t.category || '').trim().toLowerCase();
    const base: Omit<Candidate, 'key' | 'kind' | 'subtype'> = {
      id: t.id, title: t.title, artist: t.performerName, audioUrl: t.audioUrl,
      durationSeconds: t.durationSeconds > 0 ? t.durationSeconds : DEFAULT_DURATION,
      userId: t.userId || '', createdAt: t.createdAt || '',
    };
    if (t.userId) {
      lib.listener.push({ ...base, key: `track:${t.id}`, kind: 'listener', subtype: 'listener' });
    } else if (/^lib:(ident|fal|tip|talent-intro)/.test(cat)) {
      lib.interstitial.push({ ...base, key: `track:${t.id}`, kind: 'interstitial', subtype: cat.split(':')[1] });
    } else if (/^lib:(poem|lesson|instrument|talk)/.test(cat)) {
      lib.spoken.push({ ...base, key: `track:${t.id}`, kind: 'spoken', subtype: cat.split(':')[1] });
    } else {
      const instrument = cat.startsWith('lib:music:') ? cat.split(':')[2] || 'music' : 'music';
      lib.music.push({ ...base, key: `track:${t.id}`, kind: 'music', subtype: instrument, mood: moodForTrack(t) });
    }
  }
  // Listener voices newest first (the reward order).
  lib.listener.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return lib;
}

// ---------------------------------------------------------------------------
// Build
// ---------------------------------------------------------------------------

interface BuildState {
  lastPlayed: Map<string, number>; // key -> absolute second (day offset * 86400 + sec)
  gaps: Map<string, number[]>; // kind -> repeat gaps seen (seconds)
}

function daypartAt(minute: number): ConductorDaypart {
  return CONDUCTOR_DAYPARTS.find((d) => minute >= d.startMinute && minute < d.endMinute) || CONDUCTOR_DAYPARTS[0];
}

function buildDay(
  date: string,
  lib: ConductorLibrary,
  state: BuildState,
  dayOffset: number,
  recordStats: boolean,
): { items: ConductorItem[]; stats: Omit<ConductorStats, 'library' | 'minRepeatGapMinutes'> } {
  const seed = dateSeed(date);
  const rand = mulberry32(seed);
  const weekday = weekdayOf(date);
  const dayIdx = dayIndexOf(date);
  const musicSeconds = lib.music.reduce((s, c) => s + c.durationSeconds, 0);
  // Music fills roughly 75% of airtime, so a 12 h window needs ~9 h of distinct music.
  const songWindowHours = musicSeconds >= 9 * HOUR ? 12 : 6;
  const spokenWindowHours = 12;
  const windowFor = (kind: ConductorItemKind): number =>
    kind === 'music' ? songWindowHours * HOUR
      : kind === 'interstitial' ? 0.75 * HOUR
        : kind === 'listener' ? 6 * HOUR
          : spokenWindowHours * HOUR;

  const items: ConductorItem[] = [];
  const notes: string[] = [];
  const repeatsByKind: Record<string, number> = {};
  const fixedFilled: string[] = [];
  const fixedMissing: string[] = [];
  const listenerPlaysToday = new Map<string, number>();
  const listenerLastAt = new Map<string, number>();

  const abs = (sec: number) => dayOffset * 86400 + sec;
  const shuffled = <T,>(arr: T[]): T[] => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  /** Pick from pool honouring the kind's window; LRU fallback flagged as repeat. */
  const pick = (pool: Candidate[], at: number, maxDuration?: number): { c: Candidate; repeat: boolean } | null => {
    let usable = maxDuration ? pool.filter((c) => c.durationSeconds <= maxDuration) : pool;
    if (usable.length === 0) usable = pool;
    if (usable.length === 0) return null;
    const order = shuffled(usable);
    const fresh = order.filter((c) => {
      const last = state.lastPlayed.get(c.key);
      const win = c.subtype === 'talent-intro' ? 0 : windowFor(c.kind);
      return last === undefined || abs(at) - last >= win;
    });
    if (fresh.length > 0) {
      // Prefer never-played, then longest-ago, with the seeded shuffle as tie-break.
      fresh.sort((a, b) => (state.lastPlayed.get(a.key) ?? -Infinity) - (state.lastPlayed.get(b.key) ?? -Infinity));
      const neverPlayed = fresh.filter((c) => !state.lastPlayed.has(c.key));
      return { c: neverPlayed[0] || fresh[Math.floor(rand() * Math.min(3, fresh.length))], repeat: false };
    }
    order.sort((a, b) => (state.lastPlayed.get(a.key) ?? -Infinity) - (state.lastPlayed.get(b.key) ?? -Infinity));
    return { c: order[0], repeat: true };
  };

  let cursor = 0;
  let lastSpokenAt = -HOUR;
  let lastKind: ConductorItemKind | null = null;
  let lastHourMarked = -1;

  const push = (c: Candidate, repeat: boolean, block: string, extra: Partial<ConductorItem> = {}) => {
    const dp = daypartAt(Math.floor(cursor / 60));
    const prev = state.lastPlayed.get(c.key);
    if (prev !== undefined && recordStats) {
      const g = state.gaps.get(c.kind) || [];
      g.push(abs(cursor) - prev);
      state.gaps.set(c.kind, g);
    }
    if (repeat) repeatsByKind[c.kind] = (repeatsByKind[c.kind] || 0) + 1;
    const dur = Math.max(1, Math.round(c.durationSeconds));
    items.push({
      index: items.length, startSec: cursor, endSec: cursor + dur, start: hms(cursor), daypart: dp.id,
      daypartTitle: dp.title, block, kind: c.kind, subtype: c.subtype, id: c.id, title: c.title, artist: c.artist,
      audioUrl: c.audioUrl, durationSeconds: dur, repeat,
      ...(c.kind === 'listener' ? { listenerUserId: c.userId } : {}), ...extra,
    });
    state.lastPlayed.set(c.key, abs(cursor));
    cursor += dur;
    lastKind = c.kind;
    if (c.kind === 'spoken' || c.kind === 'episode') lastSpokenAt = cursor;
  };

  const interstitialOf = (subtypes: string[]) => lib.interstitial.filter((c) => subtypes.includes(c.subtype));

  // Fixed slots for today, by minute.
  const fixedToday = CONDUCTOR_FIXED_SLOTS.filter((s) => s.dayOfWeek.includes(weekday)).sort((a, b) => a.minute - b.minute);
  const fixedDone = new Set<string>();
  let talentsDone = false;

  const longEpisodes = lib.episodes.filter((e) => e.durationSeconds >= LONG_EPISODE_SECONDS);
  const shortEpisodes = lib.episodes.filter((e) => e.durationSeconds < LONG_EPISODE_SECONDS);

  const runTalents = () => {
    talentsDone = true;
    if (lib.listener.length === 0) {
      if (recordStats) notes.push('صدای شما: هنوز اجرای تاییدشده‌ای از کاربران (امتیاز ۹۰+) در کتابخانه نیست؛ این بلوک خالی ماند.');
      return;
    }
    const block = CONDUCTOR_TALENTS_BLOCK.title;
    const end = cursor + CONDUCTOR_TALENTS_BLOCK.maxMinutes * 60;
    // Group by listener; listeners ordered by their newest recording.
    const byUser = new Map<string, Candidate[]>();
    for (const c of lib.listener) {
      const uid = c.userId || c.id;
      const list = byUser.get(uid) || [];
      list.push(c);
      byUser.set(uid, list);
    }
    const users = [...byUser.keys()];
    // Fair rotation: the starting listener moves forward one place per day.
    const offset = users.length > 0 ? ((dayIdx % users.length) + users.length) % users.length : 0;
    const rotated = [...users.slice(offset), ...users.slice(0, offset)];
    const intro = interstitialOf(['talent-intro']);
    const opening = interstitialOf(['ident']);
    if (opening.length > 0) {
      const p = pick(opening, cursor);
      if (p) push(p.c, p.repeat, block);
    }
    for (const uid of rotated) {
      if (cursor >= end) break;
      const list = byUser.get(uid) || [];
      // Each listener's recordings take turns by day, newest first.
      // A recording from the last 3 days airs first; older ones take turns by day.
      const newest = list[0];
      const newestDay = newest.createdAt ? Math.floor(Date.parse(newest.createdAt) / 86400000) : NaN;
      const rec = Number.isFinite(newestDay) && dayIdx - newestDay <= 3
        ? newest
        : list[((dayIdx % list.length) + list.length) % list.length];
      const introText = `صدای بعدی در «صدای شما»: ${rec.artist} با «${rec.title}». ممنونیم که با تمرین و پشتکار، صدایت را به رادیو نوا آوردی.`;
      if (intro.length > 0) {
        const p = pick(intro, cursor);
        if (p) push(p.c, p.repeat, block, { introText });
      }
      push(rec, false, block, { introText });
      listenerPlaysToday.set(uid, (listenerPlaysToday.get(uid) || 0) + 1);
      listenerLastAt.set(uid, cursor);
    }
  };

  const runFixed = (slot: ConductorFixedSlot) => {
    fixedDone.add(slot.id);
    const pool = longEpisodes.filter((e) => slot.showIds.includes(String(e.showId)));
    const fallback = slot.id === 'better-voice-morning'
      ? shortEpisodes.filter((e) => slot.showIds.includes(String(e.showId)))
      : [];
    const p = pick(pool.length > 0 ? pool : fallback, cursor);
    if (!p) {
      if (recordStats) fixedMissing.push(`${slot.title} (${hms(slot.minute * 60).slice(0, 5)})`);
      return;
    }
    const ident = interstitialOf(['ident']);
    if (ident.length > 0) {
      const q = pick(ident, cursor);
      if (q) push(q.c, q.repeat, slot.title);
    }
    push(p.c, p.repeat, slot.title, { fixedSlot: slot.id });
    if (recordStats) fixedFilled.push(`${slot.title} (${hms(slot.minute * 60).slice(0, 5)}): ${p.c.title}`);
  };

  const listenerAllowed = (c: Candidate): boolean => {
    const uid = c.userId || c.id;
    if ((listenerPlaysToday.get(uid) || 0) >= 3) return false;
    const last = listenerLastAt.get(uid);
    return last === undefined || cursor - last >= 3 * HOUR;
  };

  let guard = 0;
  while (cursor < 86400 && guard < 5000) {
    guard += 1;
    const minute = Math.floor(cursor / 60);
    const dp = daypartAt(minute);

    const dueFixed = fixedToday.find((s) => !fixedDone.has(s.id) && minute >= s.minute);
    if (dueFixed) { runFixed(dueFixed); continue; }
    if (!talentsDone && minute >= CONDUCTOR_TALENTS_BLOCK.startMinute) { runTalents(); continue; }

    // Top of hour marker: «فال حافظ ساعت» in the evening/night, else station ID.
    const hour = Math.floor(cursor / HOUR);
    if (hour !== lastHourMarked && cursor % HOUR < 15 * 60) {
      lastHourMarked = hour;
      const pool = dp.falAtTopOfHour && interstitialOf(['fal']).length > 0 ? interstitialOf(['fal']) : interstitialOf(['ident']);
      const p = pick(pool, cursor);
      if (p) { push(p.c, p.repeat, dp.title); continue; }
    }

    // Do not let a free item run far over the next fixed slot / talents block.
    const nextFixedMin = Math.min(
      ...fixedToday.filter((s) => !fixedDone.has(s.id)).map((s) => s.minute),
      talentsDone ? 1440 : CONDUCTOR_TALENTS_BLOCK.startMinute,
      1440,
    );
    const room = Math.max(60, nextFixedMin * 60 - cursor + 120);

    const spokenDue = cursor - lastSpokenAt >= dp.spokenEveryMinutes * 60;
    if (spokenDue) {
      const spoken = lib.spoken.filter((c) => dp.spokenKinds.includes(c.subtype));
      const eps = shortEpisodes.filter((e) =>
        dp.showIds.includes(String(e.showId)) || dp.categories.includes(String(e.categorySlug)));
      const pool = [...spoken, ...eps];
      const p = pick(pool.length > 0 ? pool : [...lib.spoken, ...shortEpisodes], cursor, room);
      if (p && !(p.repeat && lib.music.length > 0 && rand() < 0.5)) {
        push(p.c, p.repeat, dp.title);
        continue;
      }
      lastSpokenAt = cursor; // nothing fresh: keep music flowing, try again later
    }

    // Short interstitial between two songs.
    if ((lastKind === 'music' || lastKind === 'listener') && rand() < dp.interstitialChance) {
      const subtypes = dp.id === 'morning' || dp.id === 'noon' ? ['tip', 'ident'] : ['ident', 'tip'];
      const pool = interstitialOf(subtypes);
      const p = pick(pool, cursor);
      if (p && !p.repeat) { push(p.c, false, dp.title); continue; }
    }

    // Music: mood-matched first, then any music; listener voices may appear too.
    const moodPool = lib.music.filter((c) => dp.musicMoods.includes(String(c.mood)));
    const listenerPool = lib.listener.filter(listenerAllowed);
    const usePool = [...(moodPool.length > 0 ? moodPool : lib.music), ...(rand() < 0.25 ? listenerPool : [])];
    let p = pick(usePool, cursor, room);
    if (p && p.repeat && moodPool.length > 0) {
      const alt = pick(lib.music, cursor, room);
      if (alt && !alt.repeat) p = alt;
    }
    if (!p) {
      const any = pick([...lib.spoken, ...lib.episodes, ...lib.interstitial], cursor, room);
      if (!any) break; // empty library: nothing to schedule
      p = any;
    }
    if (p.c.kind === 'listener') {
      const uid = p.c.userId || p.c.id;
      listenerPlaysToday.set(uid, (listenerPlaysToday.get(uid) || 0) + 1);
      listenerLastAt.set(uid, cursor);
    }
    push(p.c, p.repeat, dp.title);
  }

  if (recordStats && songWindowHours < 12) {
    notes.push(`کتابخانه موسیقی هنوز کوچک است (${Math.round(musicSeconds / 60)} دقیقه)؛ پنجره تکرار آهنگ فعلاً ۶ ساعت است. با حدود ۹ ساعت موسیقی، خودکار ۱۲ ساعت می‌شود.`);
  }
  const repeats = Object.values(repeatsByKind).reduce((s, n) => s + n, 0);
  if (recordStats && repeats > 0) {
    notes.push(`${repeats} پخش تکراری زودتر از پنجره مجاز، چون محتوای تازه کافی نبود (${Object.entries(repeatsByKind).map(([k, n]) => `${k}: ${n}`).join('، ')}).`);
  }
  const airtime = new Map<string, { userId: string; performer: string; plays: number; seconds: number }>();
  for (const it of items.filter((i) => i.kind === 'listener')) {
    const uid = it.listenerUserId || it.id;
    const a = airtime.get(uid) || { userId: uid, performer: it.artist, plays: 0, seconds: 0 };
    a.plays += 1; a.seconds += it.durationSeconds;
    airtime.set(uid, a);
  }
  return {
    items,
    stats: {
      musicSeconds, songWindowHours, spokenWindowHours,
      songWindowReason: songWindowHours === 12 ? 'library covers 12 h' : 'music library still small (< 9 h)',
      repeats, repeatsByKind,
      listenerAirtime: [...airtime.values()].sort((a, b) => b.seconds - a.seconds),
      fixedSlotsFilled: fixedFilled, fixedSlotsMissing: fixedMissing, notes,
    },
  };
}

/**
 * Build the conductor for one Tehran date. The previous day is simulated
 * first so the anti-repeat windows also hold across midnight.
 */
export function buildDailyConductor(params: {
  date?: string;
  now?: Date;
  episodes: ConductorEpisodeInput[];
  tracks: ConductorTrackInput[];
}): DailyConductor {
  const date = params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date) ? params.date : tehranDateString(params.now);
  const lib = classifyLibrary(params.episodes, params.tracks);
  const state: BuildState = { lastPlayed: new Map(), gaps: new Map() };
  buildDay(shiftDate(date, -1), lib, state, -1, false);
  state.gaps.clear();
  const { items, stats } = buildDay(date, lib, state, 0, true);
  const minGap: Record<string, number | null> = {};
  for (const kind of ['episode', 'spoken', 'music', 'listener', 'interstitial']) {
    const g = state.gaps.get(kind);
    minGap[kind] = g && g.length > 0 ? Math.round(Math.min(...g) / 60) : null;
  }
  return {
    date,
    seed: dateSeed(date),
    items,
    stats: {
      library: {
        episodes: lib.episodes.length, spoken: lib.spoken.length, music: lib.music.length,
        listener: lib.listener.length, interstitial: lib.interstitial.length,
      },
      ...stats,
      minRepeatGapMinutes: minGap,
    },
  };
}

/** Index of the item on air at a Tehran second of day, with the offset inside it. */
export function conductorNow(conductor: DailyConductor, secondOfDay: number): { index: number; offsetSeconds: number } {
  const i = conductor.items.findIndex((it) => secondOfDay >= it.startSec && secondOfDay < it.endSec);
  if (i < 0) return { index: 0, offsetSeconds: 0 };
  return { index: i, offsetSeconds: secondOfDay - conductor.items[i].startSec };
}
