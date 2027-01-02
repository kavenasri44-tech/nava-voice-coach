import React, { useState } from 'react';
import { Check, Lock, Sparkles, RotateCcw, Share2 } from 'lucide-react';
import {
  AVATAR_CATALOG,
  AvatarMeta,
  AvatarOrigin,
  formatUnlockHint,
  getAvatarMeta,
  getAvatarSpriteStyle,
  isAvatarUnlocked,
} from '../../shared/avatars';

interface AvatarPickerProps {
  selectedAvatarId: string;
  totalXp: number;
  longestStreak: number;
  onSelect: (avatarId: string) => void;
  onShareAvatar?: (avatar: AvatarMeta) => void;
}

type FilterMode = 'all' | AvatarOrigin;

const FILTER_OPTIONS: readonly { id: FilterMode; label: string }[] = [
  { id: 'all', label: 'همه (۱۶)' },
  { id: 'iran', label: 'مشاهیر ایرانی (۱۲)' },
  { id: 'world', label: 'مشاهیر جهان (۴)' },
];

export default function AvatarPicker({
  selectedAvatarId,
  totalXp,
  longestStreak,
  onSelect,
  onShareAvatar,
}: AvatarPickerProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const selectedAvatar = getAvatarMeta(selectedAvatarId);

  const visibleAvatars =
    filter === 'all'
      ? AVATAR_CATALOG
      : AVATAR_CATALOG.filter((item) => item.origin === filter);

  const unlockedCount = AVATAR_CATALOG.filter((item) =>
    isAvatarUnlocked(item, totalXp, longestStreak)
  ).length;

  return (
    <div className="space-y-3 bg-[#1B1224] border border-white/10 rounded-2xl p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#E9BE82] shrink-0" />
          <span className="text-xs font-bold text-white">چهره‌نگاره اختصاصی پروفایل</span>
          <span className="text-[11px] text-[#C9B9C8] tabular-nums">
            ({unlockedCount} از {AVATAR_CATALOG.length} فعال)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setFilter(option.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer border ${
                  active
                    ? 'bg-[#B84A69]/25 border-[#E2859B]/70 text-white'
                    : 'bg-[#160F1C] border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {visibleAvatars.map((avatar) => {
          const unlocked = isAvatarUnlocked(avatar, totalXp, longestStreak);
          const isSelected = selectedAvatarId === avatar.id;
          const hint = formatUnlockHint(avatar);

          return (
            <button
              key={avatar.id}
              type="button"
              disabled={!unlocked}
              aria-pressed={isSelected}
              aria-label={
                unlocked
                  ? `انتخاب چهره ${avatar.name}`
                  : `${avatar.name} - قفل شده، آزادسازی با ${hint}`
              }
              onClick={() => {
                if (unlocked) onSelect(avatar.id);
              }}
              className={`group relative rounded-2xl p-2 text-right transition border flex flex-col items-center gap-1.5 ${
                !unlocked
                  ? 'bg-[#150E1C]/80 border-white/5 opacity-75 cursor-not-allowed'
                  : isSelected
                    ? 'bg-[#2C1B35] border-[#E9BE82] ring-1 ring-[#E9BE82]/60 shadow-md shadow-[#E9BE82]/10 cursor-pointer'
                    : 'bg-[#221729] border-white/10 hover:border-[#E9BE82]/45 hover:bg-[#2A1C33] cursor-pointer'
              }`}
            >
              <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-[#1D1229]">
                <div
                  style={getAvatarSpriteStyle(avatar)}
                  className={`w-full h-full transition-transform duration-300 ${
                    unlocked ? 'group-hover:scale-105' : 'grayscale-[0.65] brightness-[0.58]'
                  }`}
                />

                {isSelected && unlocked && (
                  <span className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-[#E9BE82] text-[#1D1229] flex items-center justify-center shadow">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                )}

                {!unlocked && (
                  <span className="absolute inset-0 flex flex-col items-center justify-center bg-[#120B18]/45">
                    <span className="w-7 h-7 rounded-full bg-[#160F1C]/90 border border-white/15 flex items-center justify-center text-[#E9BE82]">
                      <Lock className="w-3.5 h-3.5" />
                    </span>
                  </span>
                )}
              </div>

              <div className="w-full text-center space-y-0.5 px-0.5">
                <div className="text-[11px] font-bold text-white truncate">{avatar.name}</div>
                <div
                  className={`text-[10px] leading-tight truncate ${
                    unlocked ? 'text-[#C9B9C8]' : 'text-[#E9BE82]'
                  }`}
                >
                  {unlocked ? avatar.subtitle : hint}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-400">
        <span>پس از انتخاب چهره، دکمه «ذخیره تغییرات پروفایل» را بزنید.</span>
        <div className="flex flex-wrap items-center gap-3">
          {selectedAvatar && onShareAvatar && (
            <button
              type="button"
              onClick={() => onShareAvatar(selectedAvatar)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#B84A69]/20 hover:bg-[#B84A69]/35 border border-[#E2859B]/45 text-[#FAF3EA] font-bold transition cursor-pointer"
            >
              <Share2 className="w-3 h-3 text-[#E9BE82]" />
              <span>کارت اشتراک‌گذاری {selectedAvatar.name}</span>
            </button>
          )}
          {selectedAvatarId && (
            <button
              type="button"
              onClick={() => onSelect('')}
              className="inline-flex items-center gap-1 text-[#F0B6C2] hover:text-white transition cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>بازگشت به نشان حرف اول نام</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
