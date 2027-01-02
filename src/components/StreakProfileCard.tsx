import React from 'react';
import {
  Flame,
  Snowflake,
  Award,
  CheckCircle2,
  Circle,
  Share2,
  Loader2,
  Trophy,
} from 'lucide-react';
import {
  getDailyQuests,
  getEarnedBadges,
  getEffectiveCurrentStreak,
  getLevelInfo,
  MAX_STREAK_FREEZES,
  STREAK_FREEZE_COST_XP,
  UserStreakState,
} from '../../shared/streak';

interface StreakProfileCardProps {
  streak: UserStreakState;
  onBuyFreeze: () => void;
  isBuyingFreeze?: boolean;
  onOpenShare: () => void;
}

export default function StreakProfileCard({
  streak,
  onBuyFreeze,
  isBuyingFreeze = false,
  onOpenShare,
}: StreakProfileCardProps) {
  const effective = getEffectiveCurrentStreak(streak);
  const levelInfo = getLevelInfo(streak.xp);
  const dailyInfo = getDailyQuests(streak);
  const badges = getEarnedBadges(streak);
  const canBuyFreeze = streak.xp >= STREAK_FREEZE_COST_XP && streak.freezeCount < MAX_STREAK_FREEZES;

  return (
    <div className="bg-[#17171B] border border-white/10 rounded-2xl p-6 space-y-6 text-right">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#FFD9A0] shrink-0" />
            <span>استمرار، امتیاز و نشان‌های هنری</span>
          </h3>
          <p className="text-xs text-slate-400">
            با تمرین روزانه زنجیره خود را حفظ کنید، محافظ استمرار بگیرید و به سطوح بالاتر برسید.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onBuyFreeze}
            disabled={!canBuyFreeze || isBuyingFreeze}
            className="px-4 py-2 rounded-full bg-sky-500/15 hover:bg-sky-500/25 disabled:opacity-40 border border-sky-400/35 text-xs font-bold text-sky-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition"
          >
            {isBuyingFreeze ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Snowflake className="w-3.5 h-3.5" />
            )}
            <span>خرید محافظ ({STREAK_FREEZE_COST_XP} XP)</span>
          </button>
          <button
            type="button"
            onClick={onOpenShare}
            className="px-4 py-2 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>دعوت از دوستان</span>
          </button>
        </div>
      </div>

      {/* 4-column single-elevation KPI strip */}
      <div className="bg-[#101013] border border-white/10 rounded-xl grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-white/10">
        <div className="p-4 space-y-1">
          <div className="text-[11px] text-slate-400 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>استمرار فعلی</span>
          </div>
          <div className="text-2xl font-black text-white tabular-nums">{effective.current} روز</div>
        </div>
        <div className="p-4 space-y-1">
          <div className="text-[11px] text-slate-400">رکورد بیشترین استمرار</div>
          <div className="text-2xl font-black text-emerald-400 tabular-nums">{streak.longestStreak} روز</div>
        </div>
        <div className="p-4 space-y-1">
          <div className="text-[11px] text-slate-400">مجموع امتیاز (XP)</div>
          <div className="text-2xl font-black text-[#FFD9A0] tabular-nums">{streak.xp}</div>
        </div>
        <div className="p-4 space-y-1">
          <div className="text-[11px] text-slate-400 flex items-center gap-1">
            <Snowflake className="w-3.5 h-3.5 text-sky-400" />
            <span>محافظ استمرار</span>
          </div>
          <div className="text-2xl font-black text-sky-300 tabular-nums">
            {streak.freezeCount} / {MAX_STREAK_FREEZES}
          </div>
        </div>
      </div>

      {/* Level progress */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-white flex items-center gap-1.5">
            <Award className="w-4 h-4 text-[#FFD9A0]" />
            <span>سطح {levelInfo.level}: {levelInfo.title}</span>
          </span>
          <span className="text-slate-400 tabular-nums">
            {levelInfo.nextTitle && levelInfo.nextXp !== null
              ? `${Math.max(0, levelInfo.nextXp - streak.xp)} امتیاز تا «${levelInfo.nextTitle}»`
              : 'بالاترین سطح استودیوی نوا'}
          </span>
        </div>
        <div className="w-full h-2 bg-[#101013] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#F5B544] transition-all duration-300"
            style={{ width: `${Math.max(4, levelInfo.progressPct)}%` }}
          />
        </div>
      </div>

      {/* Daily quests & Milestones */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 border-t border-white/10 pt-5">
        <div className="lg:col-span-5 space-y-3">
          <div className="text-sm font-bold text-white tabular-nums">
            ماموریت‌های امروز ({dailyInfo.completedCount} از ۳)
          </div>
          <div className="divide-y divide-white/10">
            {dailyInfo.quests.map((q) => (
              <div key={q.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <span className={`flex items-center gap-2 ${q.done ? 'text-emerald-400 font-semibold' : 'text-slate-300'}`}>
                  {q.done ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-600 shrink-0" />
                  )}
                  <span>{q.title}</span>
                </span>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums whitespace-nowrap">
                  {q.xpLabel}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="text-sm font-bold text-white tabular-nums">
            نشان‌های دستاورد ({badges.filter((b) => b.earned).length} از {badges.length})
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y divide-white/10 sm:divide-y-0">
            {badges.map((badge) => (
              <div
                key={badge.id}
                className="py-2.5 border-b border-white/10 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className={`text-xs font-bold ${badge.earned ? 'text-white' : 'text-slate-500'}`}>
                    {badge.title}
                  </div>
                  <div className="text-[11px] text-slate-400">{badge.requirement}</div>
                </div>
                <span
                  className={`text-[11px] font-semibold shrink-0 whitespace-nowrap ${
                    badge.earned ? 'text-emerald-400' : 'text-slate-600'
                  }`}
                >
                  {badge.earned ? 'دریافت‌شده' : 'قفل'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
