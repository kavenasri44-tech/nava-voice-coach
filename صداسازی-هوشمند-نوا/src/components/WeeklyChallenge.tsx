import React, { useState } from 'react';
import { Trophy, Award, Flame, Calendar, Play, Pause, ChevronLeft, Sparkles, UserCheck, Star, Users, Volume2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PracticeText } from '../types';

interface LeaderboardUser {
  id: string;
  rank: number;
  name: string;
  avatarEmoji: string;
  badge: string;
  badgeColor: string;
  category: 'singing' | 'voiceover' | 'dialogue';
  farsiCategory: string;
  score: number;
  audioDuration: string;
  likes: number;
  isVip: boolean;
}

interface WeeklyChallengeProps {
  onSelectChallengeText: (text: PracticeText) => void;
  isVip: boolean;
  onTriggerUpgrade: () => void;
}

export default function WeeklyChallenge({ onSelectChallengeText, isVip, onTriggerUpgrade }: WeeklyChallengeProps) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  
  // Simulated weekly superstar voices
  const leaderboard: LeaderboardUser[] = [
    {
      id: 'leader-1',
      rank: 1,
      name: 'پیمان حسینی',
      avatarEmoji: '🎙️',
      badge: 'سفیر سخن و دوبلاژ',
      badgeColor: 'from-amber-500 to-yellow-500 text-slate-950 font-black',
      category: 'voiceover',
      farsiCategory: 'دکلمه حماسی',
      score: 98,
      audioDuration: '۰:۴۵',
      likes: 245,
      isVip: true,
    },
    {
      id: 'leader-2',
      rank: 2,
      name: 'مریم یکتاپور',
      avatarEmoji: '🎶',
      badge: 'حنجره بلورین ایرانی',
      badgeColor: 'from-purple-500 to-indigo-500 text-slate-100 font-extrabold',
      category: 'singing',
      farsiCategory: 'آواز دشتی',
      score: 95,
      audioDuration: '۱:۲۰',
      likes: 189,
      isVip: true,
    },
    {
      id: 'leader-3',
      rank: 3,
      name: 'امیررضا پناهی',
      avatarEmoji: '🔥',
      badge: 'صوت پرانرژی رادیویی',
      badgeColor: 'from-emerald-600 to-teal-500 text-slate-100 font-bold',
      category: 'dialogue',
      farsiCategory: 'پادکست انگیزشی',
      score: 92,
      audioDuration: '۰:۳۰',
      likes: 154,
      isVip: false,
    },
    {
      id: 'leader-4',
      rank: 4,
      name: 'زهرا کاظمی',
      avatarEmoji: '🦄',
      badge: 'بیان حسی عمیق',
      badgeColor: 'from-rose-500/10 to-rose-500/20 text-rose-400 font-semibold',
      category: 'voiceover',
      farsiCategory: 'دکلمه عاشقانه سپهری',
      score: 89,
      audioDuration: '۱:۱۰',
      likes: 112,
      isVip: false,
    }
  ];

  // Exclusive Weekly Contest Text object
  const weeklyChallengeText: PracticeText = {
    id: 'text-challenge',
    title: 'چالش ویژه هفته: غزل شورانگیز «وطن» از اخوان ثالث',
    category: 'voiceover',
    farsiCategory: 'چالش همگانی دکلمه',
    text: 'بخوان به نام گل سرخ، در مخروبه‌های شب\nکه آفتاب دوباره با طراوت عاطفه سر خواهد زد\nبخوان که صدای تو، زنگ بیداریِ سردابه‌های خاموش است\nوطن، ای طنینِ دیرینه و مانا، دگر باره بتاب...',
    author: 'مهدی اخوان ثالث',
    difficulty: 'hard',
    farsiDifficulty: 'بسیار سنگین (نیازمند تنظیم دقیق طنین گلو)',
    suggestedTempo: 'آرام، غم‌انگیز با شکوه حماسی فزاینده'
  };

  const handleStartChallenge = () => {
    onSelectChallengeText(weeklyChallengeText);
  };

  const toggleMockPlay = (id: string) => {
    if (playingId === id) {
      setPlayingId(null);
    } else {
      setPlayingId(id);
      // Automatically reset audio simulation after 5s
      setTimeout(() => {
        setPlayingId(currentId => currentId === id ? null : currentId);
      }, 5000);
    }
  };

  return (
    <div id="weekly-challenge-hub" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      
      {/* COLUMN 1: Active Weekly Challenge Details & Action (Fills 5 columns) */}
      <div className="lg:col-span-5 bg-gradient-to-br from-indigo-950/70 via-slate-900 to-slate-950 border border-indigo-500/20 rounded-2xl p-6 shadow-2xl relative overflow-hidden flex flex-col justify-between">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>

        <div className="space-y-5 text-right">
          
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-400 bg-amber-400/10 border border-amber-400/20 px-3 py-1 rounded-full flex items-center space-x-1.5 space-x-reverse">
              <Calendar className="w-3.5 h-3.5 animate-pulse" />
              <span>مهلت باقی‌مانده: ۵ روز و ۴ ساعت</span>
            </span>
            <span className="text-[10px] text-slate-400 bg-slate-950 px-2 py-1 rounded border border-slate-800">
              چالش شماره #۱۴
            </span>
          </div>

          <div className="space-y-2">
            <h3 className="text-md font-bold text-slate-100 flex items-center space-x-2 space-x-reverse justify-end">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>چالش صوتی کشوری این هفته نوا</span>
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              صدای مخملین خود را روی شاهکار شعر معاصر ایران امتحان کنید. مربیان ما نقاط حساس نفس‌گیری و آکسان‌گذاری آوایی حماسی قطعه را ارزیابی مضاعف می‌کنند.
            </p>
          </div>

          {/* Exclusive Poem card wrapper */}
          <div className="bg-slate-950/80 border border-indigo-500/20 p-4.5 rounded-xl text-center space-y-3 relative">
            <span className="absolute top-2 right-2 text-[9px] font-mono font-black text-amber-500/70 bg-amber-500/10 px-2 rounded-full">
              {weeklyChallengeText.author}
            </span>
            <h4 className="text-xs font-black text-slate-200 mt-2">{weeklyChallengeText.title}</h4>
            <div className="text-xs leading-loose text-indigo-300 font-serif italic max-w-sm mx-auto whitespace-pre-line tracking-wide">
              {weeklyChallengeText.text}
            </div>
          </div>

          {/* Prize and Rules badge board */}
          <div className="grid grid-cols-2 gap-3 text-right">
            <div className="bg-slate-950/50 p-2.5 rounded-lg border border-slate-900">
              <span className="text-[9px] text-slate-500 block mb-0.5">🏆 جایزه نفر اول هفته:</span>
              <span className="text-[10px] font-bold text-amber-400">۳ ماه اشتراک طلایی رایگان</span>
            </div>
            <div className="bg-slate-950/50 p-2.5 rounded-lg border border-slate-900">
              <span className="text-[9px] text-slate-500 block mb-0.5">🔥 ضریب امتیاز حنجره:</span>
              <span className="text-[10px] font-bold text-indigo-400">۲ برابر (Double XP)</span>
            </div>
          </div>

        </div>

        <div className="mt-8 pt-5 border-t border-slate-900 space-y-3">
          <button
            onClick={handleStartChallenge}
            className="w-full bg-gradient-to-l from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-slate-100 py-3 rounded-xl text-xs font-black transition flex items-center justify-center space-x-1.5 space-x-reverse shadow-lg shadow-indigo-600/15"
          >
            <span>شروع چالش صوتی هفته و ضبط صدا 🎤</span>
          </button>
          <p className="text-[10px] text-slate-500 text-center leading-relaxed">
            پس از پایان آنالیز، صوت با تایید شما در تالار مشاهیر و رای‌گیری کاربری قرار می‌گیرد.
          </p>
        </div>

      </div>

      {/* COLUMN 2: Hall of Fame Leaderboard List (Fills 7 columns) */}
      <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col justify-between">
        
        <div className="space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-850 pb-4 gap-2">
            <div className="text-right">
              <h3 className="text-base font-bold text-slate-100 flex items-center space-x-2 space-x-reverse">
                <Trophy className="w-5 h-5 text-amber-500" />
                <span>تالار مشاهير و نخبگان صداپیشگی نوا (Hall of Fame)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                برترین رکوردهای صوتی با بیشترین امتیازهای دریافتی از مربیان هوش مصنوعی و آرای همگانی مردم در هفته جاری.
              </p>
            </div>
            <div className="bg-slate-950 px-3 py-1 rounded-lg border border-slate-800 text-[10px] text-indigo-400 flex items-center space-x-1.5 space-x-reverse font-bold w-fit">
              <Users className="w-3.5 h-3.5" />
              <span>کاربران فعال: ۱,۲۸۰ نفر</span>
            </div>
          </div>

          {/* Members ranks rows */}
          <div className="space-y-3">
            {leaderboard.map((user) => {
              const isPlaying = playingId === user.id;
              return (
                <div 
                  key={user.id}
                  className={`p-3.5 border rounded-xl transition flex flex-col md:flex-row items-center justify-between gap-3 ${
                    user.rank === 1 
                      ? 'bg-amber-500/5 border-amber-500/35 relative ring-1 ring-amber-500/10' 
                      : user.rank === 2
                        ? 'bg-indigo-500/5 border-indigo-500/25'
                        : 'bg-slate-950/40 border-slate-850 hover:border-slate-800'
                  }`}
                >
                  
                  {/* Rank badge + User core info (Right side) */}
                  <div className="flex items-center space-x-3.5 space-x-reverse w-full md:w-auto text-right">
                    
                    {/* Rank Circle */}
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                      user.rank === 1 
                        ? 'bg-amber-500 text-slate-950 animate-pulse' 
                        : user.rank === 2
                          ? 'bg-indigo-500 text-slate-100'
                          : user.rank === 3
                            ? 'bg-emerald-600 text-slate-100'
                            : 'bg-slate-800 text-slate-400'
                    }`}>
                      {user.rank}
                    </div>

                    {/* Emoji Avatar wrapper */}
                    <span className="text-2xl bg-slate-950/80 w-11 h-11 rounded-xl flex items-center justify-center border border-slate-800/80 select-none">
                      {user.avatarEmoji}
                    </span>

                    <div className="overflow-hidden">
                      <div className="flex items-center space-x-1.5 space-x-reverse">
                        <h4 className="text-xs font-bold text-slate-100 truncate">{user.name}</h4>
                        {user.isVip && (
                          <span className="text-[8px] bg-amber-500/20 text-amber-500 border border-amber-500/20 px-1 rounded-sm uppercase font-black">
                            VIP
                          </span>
                        )}
                      </div>
                      
                      {/* Badge and Farsi Category */}
                      <div className="flex items-center space-x-1.5 space-x-reverse mt-1">
                        <span className={`text-[9px] px-1.5 py-0.5 rounded bg-slate-950/70 border border-slate-800 ${user.badgeColor}`}>
                          {user.badge}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {user.farsiCategory}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Player & Evaluation Scores (Left side) */}
                  <div className="flex items-center justify-between md:justify-end gap-4 w-full md:w-auto border-t md:border-t-0 border-slate-850 pt-2.5 md:pt-0">
                    
                    {/* Scores stars and rating value */}
                    <div className="text-left font-mono">
                      <span className="text-xs text-slate-400 block">امتیاز کل:</span>
                      <span className="text-sm font-black text-amber-500 flex items-center space-x-1">
                        <Star className="w-3.5 h-3.5 fill-amber-500 stroke-none" />
                        <span>{user.score}%</span>
                      </span>
                    </div>

                    {/* Interactive review audio player simulation */}
                    <button
                      onClick={() => toggleMockPlay(user.id)}
                      className={`p-2.5 rounded-xl transition ${
                        isPlaying 
                          ? 'bg-rose-500 text-white animate-pulse' 
                          : 'bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400'
                      }`}
                      title={isPlaying ? 'توقف پخش اثر' : 'شنیدن صدای نمونه اثر'}
                    >
                      {isPlaying ? (
                        <Pause className="w-4 h-4 fill-white stroke-none" />
                      ) : (
                        <div className="flex items-center space-x-1 space-x-reverse text-xs font-bold">
                          <Play className="w-3.5 h-3.5 fill-indigo-400 stroke-none" />
                          <span className="text-[10px] font-semibold">{user.audioDuration}</span>
                        </div>
                      )}
                    </button>

                  </div>

                </div>
              );
            })}
          </div>

        </div>

        <div className="mt-6 border-t border-slate-850 pt-4 flex flex-col md:flex-row md:items-center md:justify-between text-xs text-slate-500 text-right gap-3">
          <p>❤️ پسند مربی: کانون دکلمه و پادکست نوا هرهفته بهترین آثار ارسالی را به استودیوهای رادیو معرفی می‌نماید.</p>
          <span className="font-mono">قوانین و استانداردهای ضبط عاری از نویز محیطی</span>
        </div>

      </div>

    </div>
  );
}
