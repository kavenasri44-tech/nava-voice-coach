import React from 'react';
import { Flame, Snowflake, CheckCircle2, Circle, Share2, Award } from 'lucide-react';
import {
  getDailyQuests,
  getEffectiveCurrentStreak,
  getLevelInfo,
  MAX_STREAK_FREEZES,
  STREAK_FREEZE_COST_XP,
  UserStreakState,
} from '../../shared/streak';

interface StreakBarProps {
  streak: UserStreakState;
  isAuthenticated: boolean;
  onOpenProfileOrAuth: () => void;
  onOpenShare: () => void;
  onBuyFreeze: () => void;
  isBuyingFreeze?: boolean;
}

export default function StreakBar({
  streak,
  isAuthenticated,
  onOpenProfileOrAuth,
  onOpenShare,
  onBuyFreeze,
  isBuyingFreeze = false,
}: StreakBarProps) {
  const effective = getEffectiveCurrentStreak(streak);
  const levelInfo = getLevelInfo(streak.xp);
  const dailyInfo = getDailyQuests(streak);
  const canBuyFreeze = streak.xp >= STREAK_FREEZE_COST_XP && streak.freezeCount < MAX_STREAK_FREEZES;

  return (
    <section
      aria-label="وضعیت استمرار روزانه و امتیاز"
      className="bg-[#18161E] border border-white/10 rounded-2xl p-4 sm:px-5 flex flex-col gap-4"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Streak, Level & XP summary */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <Flame
              className={`w-5 h-5 shrink-0 ${
                effective.current > 0 ? 'text-amber-400' : 'text-slate-500'
              }`}
            />
            <div className="text-right">
              <div className="text-sm font-black text-white tabular-nums leading-tight">
                {effective.current} روز استمرار
              </div>
              <div className="text-[11px] text-slate-400">
                {effective.atRisk && effective.current > 0
                  ? 'امروز تمرین کنید تا زنجیره حفظ شود'
                  : effective.current > 0
                    ? 'زنجیره امروز فعال است'
                    : 'با اولین تمرین زنجیره را شروع کنید'}
              </div>
            </div>
          </div>

          <span aria-hidden="true" className="hidden sm:inline text-white/15">|</span>

          {/* Level & progress */}
          <div className="min-w-[160px] flex-1 sm:flex-initial space-y-1">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-bold text-[#C884FF] flex items-center gap-1 whitespace-nowrap">
                <Award className="w-3.5 h-3.5 shrink-0" />
                <span>سطح {levelInfo.level}: {levelInfo.title}</span>
              </span>
              <span className="text-[11px] font-mono text-slate-300 tabular-nums whitespace-nowrap">
                {streak.xp} XP
              </span>
            </div>
            <div className="w-full h-1.5 bg-[#0F0D13] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#A238FF] transition-all duration-300"
                style={{ width: `${Math.max(4, levelInfo.progressPct)}%` }}
              />
            </div>
          </div>

          <span aria-hidden="true" className="hidden sm:inline text-white/15">|</span>

          {/* Streak Freeze status */}
          <div className="flex items-center gap-2 text-xs text-slate-300 shrink-0">
            <Snowflake className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="tabular-nums whitespace-nowrap">
              محافظ استمرار: <strong className="text-white">{streak.freezeCount}</strong> از {MAX_STREAK_FREEZES}
            </span>
            {canBuyFreeze && (
              <button
                type="button"
                onClick={onBuyFreeze}
                disabled={isBuyingFreeze}
                className="text-[11px] font-bold text-sky-300 hover:text-white underline underline-offset-2 whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                فعال‌سازی ({STREAK_FREEZE_COST_XP} XP)
              </button>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isAuthenticated && streak.xp > 0 && (
            <button
              type="button"
              onClick={onOpenProfileOrAuth}
              className="px-3.5 py-2 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition"
            >
              ذخیره امتیاز با ثبت‌نام
            </button>
          )}
          <button
            type="button"
            onClick={onOpenShare}
            className="px-4 py-2 rounded-full bg-[#0F0D13] hover:bg-white/5 border border-white/15 hover:border-[#A238FF] text-slate-100 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition"
          >
            <Share2 className="w-3.5 h-3.5 text-[#C884FF] shrink-0" />
            <span>معرفی به دوستان</span>
          </button>
        </div>
      </div>

      {/* Daily Quests hairline strip (unboxed text metadata with check icons) */}
      <div className="border-t border-white/10 pt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span className="font-bold text-slate-300 whitespace-nowrap tabular-nums">
            هدف امروز ({dailyInfo.completedCount}/3)
          </span>
          {dailyInfo.quests.map((q) => (
            <span
              key={q.id}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap ${
                q.done ? 'text-emerald-400 font-semibold' : 'text-slate-400'
              }`}
            >
              {q.done ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Circle className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              )}
              <span>{q.title}</span>
              <span className="text-[11px] font-mono tabular-nums text-slate-500">
                {q.xpLabel}
              </span>
            </span>
          ))}
        </div>

        {dailyInfo.allCompleted && (
          <span className="text-[11px] font-bold text-emerald-400 whitespace-nowrap">
            پاداش روزانه تکمیل شد
          </span>
        )}
      </div>
    </section>
  );
}
