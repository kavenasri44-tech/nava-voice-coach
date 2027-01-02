import React, { useState, useRef, useEffect } from 'react';
import { Trophy, Calendar, Play, Pause, Sparkles, Star, ChevronLeft, ChevronRight } from 'lucide-react';
import { PracticeText } from '../types';
import { WEEKLY_CHALLENGE_TEXTS } from '../data';
import SectionWatermark from './SectionWatermark';

interface LeaderboardUser {
  id: string;
  rank: number;
  name: string;
  avatarEmoji: string;
  badge: string;
  category: 'singing' | 'voiceover' | 'dialogue';
  farsiCategory: string;
  score: number;
  audioDuration: string;
  baseFreq: number;
}

interface WeeklyChallengeProps {
  onSelectChallengeText: (text: PracticeText) => void;
  featuredChallenge?: PracticeText | null;
  weeklyTip?: string;
}

export default function WeeklyChallenge({
  onSelectChallengeText,
  featuredChallenge = null,
  weeklyTip = '',
}: WeeklyChallengeProps) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [challengeIdx, setChallengeIdx] = useState(0);
  const allChallenges = featuredChallenge
    ? [featuredChallenge, ...WEEKLY_CHALLENGE_TEXTS]
    : WEEKLY_CHALLENGE_TEXTS;
  const audioCtxRef = useRef<AudioContext | null>(null);
  const stopTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeOscsRef = useRef<OscillatorNode[]>([]);

  const leaderboard: LeaderboardUser[] = [
    {
      id: 'leader-1',
      rank: 1,
      name: 'پیمان حسینی',
      avatarEmoji: '🎙️',
      badge: 'سفیر سخن و دوبلاژ',
      category: 'voiceover',
      farsiCategory: 'دکلمه حماسی',
      score: 98,
      audioDuration: '۰:۴۵',
      baseFreq: 220,
    },
    {
      id: 'leader-2',
      rank: 2,
      name: 'مریم یکتاپور',
      avatarEmoji: '🎶',
      badge: 'آواز دشتی',
      category: 'singing',
      farsiCategory: 'آواز سنتی',
      score: 95,
      audioDuration: '۱:۲۰',
      baseFreq: 330,
    },
    {
      id: 'leader-3',
      rank: 3,
      name: 'امیررضا پناهی',
      avatarEmoji: '🔥',
      badge: 'گویندگی رادیو',
      category: 'dialogue',
      farsiCategory: 'پادکست انگیزشی',
      score: 92,
      audioDuration: '۰:۳۰',
      baseFreq: 262,
    },
    {
      id: 'leader-4',
      rank: 4,
      name: 'زهرا کاظمی',
      avatarEmoji: '🎧',
      badge: 'بیان حسی عمیق',
      category: 'voiceover',
      farsiCategory: 'دکلمه معاصر',
      score: 89,
      audioDuration: '۱:۱۰',
      baseFreq: 294,
    },
  ];

  const safeIdx = challengeIdx < allChallenges.length ? challengeIdx : 0;
  const weeklyChallengeText = allChallenges[safeIdx] ?? WEEKLY_CHALLENGE_TEXTS[0];

  const handleStepChallenge = (dir: 'prev' | 'next') => {
    setChallengeIdx((prev) =>
      dir === 'next'
        ? (prev + 1) % allChallenges.length
        : (prev - 1 + allChallenges.length) % allChallenges.length
    );
  };

  const stopPreviewAudio = () => {
    if (stopTimeoutRef.current) {
      clearTimeout(stopTimeoutRef.current);
      stopTimeoutRef.current = null;
    }
    activeOscsRef.current.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already stopped oscillators
      }
    });
    activeOscsRef.current = [];
  };

  useEffect(() => {
    return () => {
      stopPreviewAudio();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const toggleReferencePreview = (user: LeaderboardUser) => {
    if (playingId === user.id) {
      stopPreviewAudio();
      setPlayingId(null);
      return;
    }

    stopPreviewAudio();

    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
          audioCtxRef.current = new AudioCtx();
        }
        if (audioCtxRef.current.state === 'suspended') {
          audioCtxRef.current.resume().catch(() => {});
        }

        const ctx = audioCtxRef.current;
        const now = ctx.currentTime;
        const intervals = [1, 1.125, 1.25, 1.5]; // Warm scale pattern
        const oscs: OscillatorNode[] = [];

        intervals.forEach((ratio, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(user.baseFreq * ratio, now + idx * 0.45);
          gain.gain.setValueAtTime(0.001, now + idx * 0.45);
          gain.gain.exponentialRampToValueAtTime(0.04, now + idx * 0.45 + 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.45 + 0.42);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.45);
          osc.stop(now + idx * 0.45 + 0.45);
          oscs.push(osc);
        });

        activeOscsRef.current = oscs;
      }
    } catch {
      // Ignore if audio context is blocked
    }

    setPlayingId(user.id);
    stopTimeoutRef.current = setTimeout(() => {
      setPlayingId((currentId) => (currentId === user.id ? null : currentId));
    }, 1900);
  };

  return (
    <div id="weekly-challenge-hub" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* COLUMN 1: Active Weekly Challenge Details & Action */}
      <div className="lg:col-span-5 bg-[#17171B] border border-[#F5B544]/30 rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between">
        <SectionWatermark variant="challenge" />
        <div className="relative z-10 space-y-5 text-right">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#FFD9A0] flex items-center gap-1.5">
              <Calendar className="w-4 h-4" />
              <span>مهلت ارسال تا پایان هفته</span>
            </span>
            <span className="text-xs text-slate-400 font-mono">
              چالش #۱۴
            </span>
          </div>

          <div className="space-y-2">
            <h3 className="text-base font-bold text-white flex items-center gap-2 justify-start">
              <Sparkles className="w-4 h-4 text-[#FFD9A0]" />
              <span>چالش صوتی این هفته نوا</span>
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              شرکت برای همه کاربران رایگان است. قطعه زیر را ضبط کنید تا مربی هوشمند نقاط قوت، ریتم و آکسان‌گذاری اجرای شما را بسنجد.
            </p>
          </div>

          <div className="bg-[#101013] border border-white/10 p-5 rounded-xl text-center space-y-3">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => handleStepChallenge('prev')}
                className="px-2.5 py-1 rounded-full bg-[#17171B] hover:bg-white/10 border border-white/10 text-slate-200 flex items-center gap-1 transition cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
                <span>قبلی</span>
              </button>

              <span className="font-semibold text-[#FFD9A0] tabular-nums">
                {weeklyChallengeText.author} · {safeIdx + 1} از {allChallenges.length}
              </span>

              <button
                type="button"
                onClick={() => handleStepChallenge('next')}
                className="px-2.5 py-1 rounded-full bg-[#F5B544]/20 hover:bg-[#F5B544]/30 border border-[#F5B544]/40 text-[#FFD9A0] font-bold flex items-center gap-1 transition cursor-pointer"
              >
                <span>متن بعدی</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="space-y-1">
              {weeklyChallengeText.isWeeklyPick && (
                <div className="text-[11px] font-bold text-emerald-400">
                  منتخب تازه {weeklyChallengeText.weekLabel ? `· ${weeklyChallengeText.weekLabel}` : 'این هفته'}
                </div>
              )}
              <h4 className="text-xs font-bold text-white">{weeklyChallengeText.title}</h4>
            </div>
            <div className="text-xs leading-loose text-slate-200 max-w-sm mx-auto whitespace-pre-line">
              {weeklyChallengeText.text}
            </div>
            {weeklyTip && (
              <div className="pt-3 border-t border-white/10 text-[11px] text-slate-300 leading-relaxed text-right">
                <span className="font-bold text-[#FFD9A0]">نکته مربی این هفته: </span>
                {weeklyTip}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 text-right">
            <div className="bg-[#101013] p-3 rounded-xl border border-white/10">
              <span className="text-[11px] text-slate-400 block mb-0.5">جایزه برگزیده هفته</span>
              <span className="text-xs font-bold text-[#FFD9A0]">معرفی در رادیو نوا</span>
            </div>
            <div className="bg-[#101013] p-3 rounded-xl border border-white/10">
              <span className="text-[11px] text-slate-400 block mb-0.5">بخش این چالش</span>
              <span className="text-xs font-bold text-white">{weeklyChallengeText.farsiCategory}</span>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-white/10 space-y-2.5">
          <button
            type="button"
            onClick={() => onSelectChallengeText(weeklyChallengeText)}
            className="w-full bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] py-3 rounded-full text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>شروع رایگان چالش و ضبط صدا</span>
          </button>
          <p className="text-[11px] text-slate-400 text-center leading-relaxed">
            با کلیک روی دکمه بالا، متن چالش مستقیماً در استودیوی ضبط باز می‌شود.
          </p>
        </div>
      </div>

      {/* COLUMN 2: Hall of Fame Leaderboard List */}
      <div className="lg:col-span-7 bg-[#17171B] border border-white/10 rounded-2xl p-6 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-white/10 pb-4 gap-2">
            <div className="text-right">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Trophy className="w-5 h-5 text-[#FFD9A0]" />
                <span>برترین اجراهای نمونه هفته</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                الگوهای برتر گویندگی، آواز و پادکست بر اساس امتیاز ارزیابی هوشمند.
              </p>
            </div>
            <span className="text-xs text-[#FFD9A0] font-semibold">
              مشارکت رایگان و همگانی
            </span>
          </div>

          <div className="space-y-3">
            {leaderboard.map((user) => {
              const isPlaying = playingId === user.id;
              return (
                <div
                  key={user.id}
                  className={`p-3.5 border rounded-xl transition flex flex-col sm:flex-row items-center justify-between gap-3 ${
                    user.rank === 1
                      ? 'bg-[#F5B544]/10 border-[#F5B544]/40'
                      : 'bg-[#101013] border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center gap-3.5 w-full sm:w-auto text-right">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 tabular-nums ${
                        user.rank === 1
                          ? 'bg-[#F5B544] text-[#0A0A0C]'
                          : user.rank === 2
                            ? 'bg-white/20 text-[#0A0A0C]'
                            : 'bg-white/10 text-slate-300'
                      }`}
                    >
                      {user.rank}
                    </div>

                    <span className="text-xl bg-[#17171B] w-10 h-10 rounded-xl flex items-center justify-center border border-white/10 select-none shrink-0">
                      {user.avatarEmoji}
                    </span>

                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-white truncate">{user.name}</h4>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-400">
                        <span className="text-[#FFD9A0] font-medium">{user.badge}</span>
                        <span aria-hidden="true">·</span>
                        <span>{user.farsiCategory}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto border-t sm:border-t-0 border-white/10 pt-2.5 sm:pt-0">
                    <div className="text-left font-mono">
                      <span className="text-[10px] text-slate-400 block">امتیاز</span>
                      <span className="text-sm font-black text-white flex items-center gap-1 tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-[#FFD9A0] stroke-none" />
                        <span>{user.score}%</span>
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleReferencePreview(user)}
                      className={`px-3 py-2 rounded-full transition flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                        isPlaying
                          ? 'bg-rose-600 text-white'
                          : 'bg-[#F5B544]/15 hover:bg-[#F5B544]/25 text-[#FFD9A0]'
                      }`}
                      title={isPlaying ? 'توقف پیش‌نمایش گام' : 'شنیدن گام مرجع'}
                    >
                      {isPlaying ? (
                        <Pause className="w-3.5 h-3.5 fill-white stroke-none" />
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5 fill-[#FFD9A0] stroke-none" />
                          <span className="text-[11px] tabular-nums">{user.audioDuration}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-6 border-t border-white/10 pt-4 flex flex-col md:flex-row md:items-center md:justify-between text-xs text-slate-400 text-right gap-2">
          <p>برترین اجراها هر هفته در صفحه اصلی و رادیو نوا معرفی می‌شوند.</p>
          <span className="text-[11px]">ضبط با کیفیت بدون نویز محیطی</span>
        </div>
      </div>
    </div>
  );
}
