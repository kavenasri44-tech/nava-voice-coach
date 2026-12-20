export type XpActivityType =
  | 'analysis'
  | 'breath'
  | 'karaoke'
  | 'instrument'
  | 'radio_approved'
  | 'share_site';

export interface DailyProgressState {
  dateKey: string;
  breathDone: boolean;
  analysisDone: boolean;
  highScoreDone: boolean; // score >= 70
  karaokeDone: boolean;
  instrumentDone: boolean;
  shareDone: boolean;
  questBonusClaimed: boolean;
}

export interface UserStreakState {
  xp: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string; // YYYY-MM-DD
  freezeCount: number;
  lastFreezeEarnedAtStreak: number;
  totalPractices: number;
  totalAnalyses: number;
  weeklyChallengesDone: number;
  radioApprovedCount: number;
  sharesCount: number;
  bestScore: number;
  daily: DailyProgressState;
  updatedAt: string;
}

export interface LevelTier {
  level: number;
  title: string;
  minXp: number;
}

export const LEVEL_TIERS: LevelTier[] = [
  { level: 1, title: 'تازه‌نفس', minXp: 0 },
  { level: 2, title: 'هم‌آوا', minXp: 100 },
  { level: 3, title: 'تمرین‌گر منظم', minXp: 280 },
  { level: 4, title: 'صدای خوش‌قریحه', minXp: 560 },
  { level: 5, title: 'صدای ماندگار', minXp: 950 },
  { level: 6, title: 'سفیر نوا', minXp: 1500 },
];

export const STREAK_FREEZE_COST_XP = 60;
export const MAX_STREAK_FREEZES = 2;

export const XP_REWARDS = {
  analysis: 20,
  analysisBonus80: 10,
  analysisBonus90: 25,
  breath: 10,
  karaoke: 15,
  instrument: 15,
  weeklyChallenge: 40,
  radioApproved: 100,
  shareSite: 15,
  dailyQuestBonus: 30,
} as const;

export interface DailyQuestItem {
  id: 'breath' | 'analysis' | 'highScore';
  title: string;
  xpLabel: string;
  done: boolean;
}

export interface BadgeItem {
  id: string;
  title: string;
  requirement: string;
  earned: boolean;
}

export function getTodayDateKey(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysBetweenDateKeys(fromKey: string, toKey: string): number {
  if (!fromKey || !toKey) return 999;
  const from = Date.parse(`${fromKey}T00:00:00Z`);
  const to = Date.parse(`${toKey}T00:00:00Z`);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return 999;
  return Math.round((to - from) / 86_400_000);
}

export function createEmptyDaily(dateKey: string = getTodayDateKey()): DailyProgressState {
  return {
    dateKey,
    breathDone: false,
    analysisDone: false,
    highScoreDone: false,
    karaokeDone: false,
    instrumentDone: false,
    shareDone: false,
    questBonusClaimed: false,
  };
}

export function createEmptyStreakState(dateKey: string = getTodayDateKey()): UserStreakState {
  return {
    xp: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: '',
    freezeCount: 0,
    lastFreezeEarnedAtStreak: 0,
    totalPractices: 0,
    totalAnalyses: 0,
    weeklyChallengesDone: 0,
    radioApprovedCount: 0,
    sharesCount: 0,
    bestScore: 0,
    daily: createEmptyDaily(dateKey),
    updatedAt: new Date().toISOString(),
  };
}

function safeNonNegInt(val: unknown, max = 1_000_000): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, Math.floor(n));
}

function safeDateKey(val: unknown, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  const trimmed = val.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : fallback;
}

export function sanitizeStreakState(raw: unknown, todayKey: string = getTodayDateKey()): UserStreakState {
  if (!raw || typeof raw !== 'object') return createEmptyStreakState(todayKey);
  const o = raw as Record<string, unknown>;
  const rawDaily = o.daily && typeof o.daily === 'object' ? (o.daily as Record<string, unknown>) : {};
  const dailyDate = safeDateKey(rawDaily.dateKey, '');
  const daily: DailyProgressState =
    dailyDate === todayKey
      ? {
          dateKey: todayKey,
          breathDone: Boolean(rawDaily.breathDone),
          analysisDone: Boolean(rawDaily.analysisDone),
          highScoreDone: Boolean(rawDaily.highScoreDone),
          karaokeDone: Boolean(rawDaily.karaokeDone),
          instrumentDone: Boolean(rawDaily.instrumentDone),
          shareDone: Boolean(rawDaily.shareDone),
          questBonusClaimed: Boolean(rawDaily.questBonusClaimed),
        }
      : createEmptyDaily(todayKey);

  return {
    xp: safeNonNegInt(o.xp, 10_000_000),
    currentStreak: safeNonNegInt(o.currentStreak, 10_000),
    longestStreak: safeNonNegInt(o.longestStreak, 10_000),
    lastActiveDate: safeDateKey(o.lastActiveDate, ''),
    freezeCount: safeNonNegInt(o.freezeCount, MAX_STREAK_FREEZES),
    lastFreezeEarnedAtStreak: safeNonNegInt(o.lastFreezeEarnedAtStreak, 10_000),
    totalPractices: safeNonNegInt(o.totalPractices, 1_000_000),
    totalAnalyses: safeNonNegInt(o.totalAnalyses, 1_000_000),
    weeklyChallengesDone: safeNonNegInt(o.weeklyChallengesDone, 100_000),
    radioApprovedCount: safeNonNegInt(o.radioApprovedCount, 100_000),
    sharesCount: safeNonNegInt(o.sharesCount, 100_000),
    bestScore: safeNonNegInt(o.bestScore, 100),
    daily,
    updatedAt: typeof o.updatedAt === 'string' && o.updatedAt ? o.updatedAt : new Date().toISOString(),
  };
}

export function getEffectiveCurrentStreak(
  state: UserStreakState,
  todayKey: string = getTodayDateKey()
): { current: number; atRisk: boolean; freezeAvailable: boolean } {
  if (!state.lastActiveDate || state.currentStreak <= 0) {
    return { current: 0, atRisk: false, freezeAvailable: state.freezeCount > 0 };
  }
  const diff = getDaysBetweenDateKeys(state.lastActiveDate, todayKey);
  if (diff <= 0) {
    return { current: state.currentStreak, atRisk: false, freezeAvailable: state.freezeCount > 0 };
  }
  if (diff === 1) {
    return { current: state.currentStreak, atRisk: true, freezeAvailable: state.freezeCount > 0 };
  }
  if (diff === 2 && state.freezeCount > 0) {
    return { current: state.currentStreak, atRisk: true, freezeAvailable: true };
  }
  return { current: 0, atRisk: false, freezeAvailable: state.freezeCount > 0 };
}

export function getLevelInfo(xp: number): {
  level: number;
  title: string;
  minXp: number;
  nextTitle: string | null;
  nextXp: number | null;
  progressPct: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  let current = LEVEL_TIERS[0];
  let next: LevelTier | null = null;
  for (let i = 0; i < LEVEL_TIERS.length; i++) {
    if (safeXp >= LEVEL_TIERS[i].minXp) {
      current = LEVEL_TIERS[i];
      next = LEVEL_TIERS[i + 1] ?? null;
    }
  }
  if (!next) {
    return {
      level: current.level,
      title: current.title,
      minXp: current.minXp,
      nextTitle: null,
      nextXp: null,
      progressPct: 100,
    };
  }
  const span = Math.max(1, next.minXp - current.minXp);
  const progressPct = Math.max(0, Math.min(100, Math.round(((safeXp - current.minXp) / span) * 100)));
  return {
    level: current.level,
    title: current.title,
    minXp: current.minXp,
    nextTitle: next.title,
    nextXp: next.minXp,
    progressPct,
  };
}

export function getDailyQuests(
  state: UserStreakState,
  todayKey: string = getTodayDateKey()
): { quests: DailyQuestItem[]; completedCount: number; allCompleted: boolean; bonusClaimed: boolean } {
  const daily = state.daily.dateKey === todayKey ? state.daily : createEmptyDaily(todayKey);
  const quests: DailyQuestItem[] = [
    {
      id: 'breath',
      title: 'تمرین تنفس و گرم‌کردن صدا',
      xpLabel: `+${XP_REWARDS.breath}`,
      done: daily.breathDone,
    },
    {
      id: 'analysis',
      title: 'یک ضبط و ارزیابی هوشمند',
      xpLabel: `+${XP_REWARDS.analysis}`,
      done: daily.analysisDone,
    },
    {
      id: 'highScore',
      title: 'کسب امتیاز ۷۰ یا بالاتر',
      xpLabel: `+${XP_REWARDS.dailyQuestBonus} هدیه`,
      done: daily.highScoreDone,
    },
  ];
  const completedCount = quests.filter((q) => q.done).length;
  return {
    quests,
    completedCount,
    allCompleted: completedCount === quests.length,
    bonusClaimed: daily.questBonusClaimed,
  };
}

export function getEarnedBadges(state: UserStreakState): BadgeItem[] {
  return [
    {
      id: 'first-step',
      title: 'اولین گام',
      requirement: 'تکمیل نخستین تمرین در نوا',
      earned: state.totalPractices >= 1 || state.totalAnalyses >= 1,
    },
    {
      id: 'streak-3',
      title: 'شروع خوب',
      requirement: '۳ روز استمرار پیاپی',
      earned: state.longestStreak >= 3,
    },
    {
      id: 'streak-7',
      title: 'هفته طلایی',
      requirement: '۷ روز استمرار پیاپی',
      earned: state.longestStreak >= 7,
    },
    {
      id: 'streak-30',
      title: 'استمرار ماهانه',
      requirement: '۳۰ روز استمرار پیاپی',
      earned: state.longestStreak >= 30,
    },
    {
      id: 'radio-star',
      title: 'صدای آنتن',
      requirement: 'تایید یک اثر در رادیو نوا',
      earned: state.radioApprovedCount >= 1,
    },
    {
      id: 'challenge-pro',
      title: 'همراه چالش',
      requirement: 'شرکت در چالش هفتگی',
      earned: state.weeklyChallengesDone >= 1,
    },
    {
      id: 'ambassador',
      title: 'معرف نوا',
      requirement: 'اشتراک‌گذاری نوا با دوستان',
      earned: state.sharesCount >= 1,
    },
  ];
}

export interface StreakEventPayload {
  type: XpActivityType;
  score?: number;
  isWeeklyChallenge?: boolean;
  dateKey?: string;
}

export interface StreakEventResult {
  next: UserStreakState;
  gainedXp: number;
  questBonusXp: number;
  freezeUsed: boolean;
  freezeEarned: boolean;
  message: string;
}

export function applyStreakActivity(
  prevInput: UserStreakState,
  payload: StreakEventPayload
): StreakEventResult {
  const todayKey = safeDateKey(payload.dateKey, getTodayDateKey());
  const prev = sanitizeStreakState(prevInput, todayKey);
  const daily: DailyProgressState =
    prev.daily.dateKey === todayKey ? { ...prev.daily } : createEmptyDaily(todayKey);

  let gainedXp = 0;
  let totalPractices = prev.totalPractices;
  let totalAnalyses = prev.totalAnalyses;
  let weeklyChallengesDone = prev.weeklyChallengesDone;
  let radioApprovedCount = prev.radioApprovedCount;
  let sharesCount = prev.sharesCount;
  let bestScore = prev.bestScore;
  let countsForDailyStreak = false;
  let label = '';

  const score = Math.max(0, Math.min(100, Math.round(Number(payload.score) || 0)));

  switch (payload.type) {
    case 'analysis': {
      gainedXp += XP_REWARDS.analysis;
      if (score >= 90) {
        gainedXp += XP_REWARDS.analysisBonus90;
      } else if (score >= 80) {
        gainedXp += XP_REWARDS.analysisBonus80;
      }
      if (payload.isWeeklyChallenge) {
        gainedXp += XP_REWARDS.weeklyChallenge;
        weeklyChallengesDone += 1;
      }
      totalPractices += 1;
      totalAnalyses += 1;
      if (score > bestScore) bestScore = score;
      daily.analysisDone = true;
      if (score >= 70) daily.highScoreDone = true;
      countsForDailyStreak = true;
      label = payload.isWeeklyChallenge ? 'تکمیل چالش هفتگی و ضبط' : 'ضبط و تحلیل صدا';
      break;
    }
    case 'breath': {
      if (!daily.breathDone) {
        gainedXp += XP_REWARDS.breath;
        daily.breathDone = true;
        totalPractices += 1;
        label = 'تکمیل تمرین تنفس';
      } else {
        label = 'تمرین تنفس امروز قبلاً ثبت شده';
      }
      countsForDailyStreak = true;
      break;
    }
    case 'karaoke': {
      if (!daily.karaokeDone) {
        gainedXp += XP_REWARDS.karaoke;
        daily.karaokeDone = true;
        totalPractices += 1;
        label = 'تمرین در استودیوی کارائوکه';
      } else {
        label = 'امتیاز کارائوکه امروز قبلاً ثبت شده';
      }
      countsForDailyStreak = true;
      break;
    }
    case 'instrument': {
      if (!daily.instrumentDone) {
        gainedXp += XP_REWARDS.instrument;
        daily.instrumentDone = true;
        totalPractices += 1;
        label = 'تمرین ساز و موسیقی';
      } else {
        label = 'امتیاز ساز امروز قبلاً ثبت شده';
      }
      countsForDailyStreak = true;
      break;
    }
    case 'radio_approved': {
      gainedXp += XP_REWARDS.radioApproved;
      radioApprovedCount += 1;
      label = 'تایید اثر در رادیو نوا (+۹۰)';
      break;
    }
    case 'share_site': {
      if (!daily.shareDone) {
        gainedXp += XP_REWARDS.shareSite;
        daily.shareDone = true;
        sharesCount += 1;
        label = 'معرفی نوا به دوستان';
      } else {
        label = 'امتیاز اشتراک‌گذاری امروز قبلاً ثبت شده';
      }
      break;
    }
  }

  // Update daily streak if this event counts as practice
  let currentStreak = prev.currentStreak;
  let lastActiveDate = prev.lastActiveDate;
  let freezeCount = prev.freezeCount;
  let freezeUsed = false;

  if (countsForDailyStreak) {
    if (!lastActiveDate) {
      currentStreak = 1;
      lastActiveDate = todayKey;
    } else {
      const diff = getDaysBetweenDateKeys(lastActiveDate, todayKey);
      if (diff === 1) {
        currentStreak = Math.max(1, prev.currentStreak + 1);
        lastActiveDate = todayKey;
      } else if (diff === 2 && freezeCount > 0) {
        freezeCount -= 1;
        freezeUsed = true;
        currentStreak = Math.max(1, prev.currentStreak + 1);
        lastActiveDate = todayKey;
      } else if (diff >= 2) {
        currentStreak = 1;
        lastActiveDate = todayKey;
      }
      // diff <= 0 means already active today; keep streak unchanged
    }
  }

  const longestStreak = Math.max(prev.longestStreak, currentStreak);

  // Reward 1 free Streak Freeze every 7 days of streak (up to MAX_STREAK_FREEZES)
  let lastFreezeEarnedAtStreak = prev.lastFreezeEarnedAtStreak;
  let freezeEarned = false;
  if (
    currentStreak >= 7 &&
    currentStreak % 7 === 0 &&
    currentStreak > lastFreezeEarnedAtStreak &&
    freezeCount < MAX_STREAK_FREEZES
  ) {
    freezeCount += 1;
    lastFreezeEarnedAtStreak = currentStreak;
    freezeEarned = true;
  }

  // Daily 3-quest completion bonus
  let questBonusXp = 0;
  if (daily.breathDone && daily.analysisDone && daily.highScoreDone && !daily.questBonusClaimed) {
    questBonusXp = XP_REWARDS.dailyQuestBonus;
    daily.questBonusClaimed = true;
  }

  const totalGained = gainedXp + questBonusXp;
  const next: UserStreakState = {
    xp: prev.xp + totalGained,
    currentStreak,
    longestStreak,
    lastActiveDate,
    freezeCount,
    lastFreezeEarnedAtStreak,
    totalPractices,
    totalAnalyses,
    weeklyChallengesDone,
    radioApprovedCount,
    sharesCount,
    bestScore,
    daily,
    updatedAt: new Date().toISOString(),
  };

  let message = label;
  if (totalGained > 0) {
    message = `+${totalGained} امتیاز (${label})`;
    if (questBonusXp > 0) {
      message += ` · تکمیل ماموریت روزانه (+${questBonusXp})`;
    }
    if (freezeEarned) {
      message += ' · ۱ محافظ استمرار هدیه گرفتید';
    }
    if (freezeUsed) {
      message += ' · محافظ استمرار زنجیره شما را حفظ کرد';
    }
  }

  return {
    next,
    gainedXp: totalGained,
    questBonusXp,
    freezeUsed,
    freezeEarned,
    message,
  };
}

export function purchaseStreakFreeze(
  prevInput: UserStreakState,
  todayKey: string = getTodayDateKey()
): { ok: boolean; next: UserStreakState; error?: string } {
  const prev = sanitizeStreakState(prevInput, todayKey);
  if (prev.freezeCount >= MAX_STREAK_FREEZES) {
    return {
      ok: false,
      next: prev,
      error: `حداکثر ${MAX_STREAK_FREEZES} محافظ استمرار هم‌زمان قابل نگهداری است.`,
    };
  }
  if (prev.xp < STREAK_FREEZE_COST_XP) {
    return {
      ok: false,
      next: prev,
      error: `برای دریافت محافظ استمرار به حداقل ${STREAK_FREEZE_COST_XP} امتیاز نیاز دارید.`,
    };
  }
  return {
    ok: true,
    next: {
      ...prev,
      xp: prev.xp - STREAK_FREEZE_COST_XP,
      freezeCount: prev.freezeCount + 1,
      updatedAt: new Date().toISOString(),
    },
  };
}

// Safely carry over at most a single guest trial session upon signup to prevent XP inflation.
export function mergeGuestTrialIntoNewAccount(
  rawGuest: unknown,
  todayKey: string = getTodayDateKey()
): UserStreakState {
  const base = createEmptyStreakState(todayKey);
  if (!rawGuest || typeof rawGuest !== 'object') return base;
  const g = sanitizeStreakState(rawGuest, todayKey);
  const cappedXp = Math.min(g.xp, 80);
  if (cappedXp <= 0 && g.totalPractices <= 0) return base;
  return {
    ...base,
    xp: cappedXp,
    currentStreak: g.currentStreak > 0 ? 1 : 0,
    longestStreak: g.currentStreak > 0 ? 1 : 0,
    lastActiveDate: g.currentStreak > 0 ? todayKey : '',
    totalPractices: Math.min(g.totalPractices, 2),
    totalAnalyses: Math.min(g.totalAnalyses, 1),
    bestScore: Math.min(g.bestScore, 100),
    daily: {
      ...base.daily,
      breathDone: g.daily.breathDone,
      analysisDone: g.daily.analysisDone,
      highScoreDone: g.daily.highScoreDone,
      karaokeDone: g.daily.karaokeDone,
      instrumentDone: g.daily.instrumentDone,
    },
    updatedAt: new Date().toISOString(),
  };
}
