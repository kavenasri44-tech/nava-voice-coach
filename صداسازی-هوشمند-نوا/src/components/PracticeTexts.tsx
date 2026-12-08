import React, { useState } from 'react';
import { PracticeText } from '../types';
import { PRACTICE_TEXTS } from '../data';
import { BookOpen, Award, Layers, Clock, Zap, CheckCircle2 } from 'lucide-react';

interface PracticeTextsProps {
  selectedText: PracticeText | null;
  onSelect: (text: PracticeText) => void;
  isVip: boolean;
  onTriggerUpgrade: () => void;
}

export default function PracticeTexts({ selectedText, onSelect, isVip, onTriggerUpgrade }: PracticeTextsProps) {
  const [filter, setFilter] = useState<'all' | 'singing' | 'voiceover' | 'dialogue'>('all');

  const filteredTexts = filter === 'all' 
    ? PRACTICE_TEXTS 
    : PRACTICE_TEXTS.filter(t => t.category === filter);

  const getDifficultyBadge = (diff: string) => {
    switch (diff) {
      case 'easy':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
      case 'medium':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      case 'hard':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      default:
        return 'bg-slate-500/10 text-slate-400 border-slate-500/20';
    }
  };

  const handleTextClick = (item: PracticeText) => {
    const isPremium = item.category === 'singing' || item.difficulty === 'hard';
    if (isPremium && !isVip) {
      onTriggerUpgrade();
    } else {
      onSelect(item);
    }
  };

  return (
    <div id="practice-texts-container" className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800/60 pb-5">
        <div>
          <h3 className="text-lg font-bold text-slate-100 flex items-center space-x-2 space-x-reverse">
            <BookOpen className="w-5 h-5 text-amber-500" />
            <span>اتاق متون و سناریوهای صوتی تمرینی:</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            یک سناریوی صوتی متناسب با حوزه دلخواه خود انتخاب کرده تا متن با ساختار صحیح به شما نمایش داده شود.
          </p>
        </div>

        {/* Filter categories */}
        <div className="flex bg-slate-950 p-1.5 rounded-xl border border-slate-800/80 w-fit self-end text-xs font-semibold">
          <button 
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg transition ${filter === 'all' ? 'bg-indigo-500 text-slate-100 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
          >
            همه حوزه‌ها
          </button>
          <button 
            onClick={() => setFilter('singing')}
            className={`px-3 py-1.5 rounded-lg transition ${filter === 'singing' ? 'bg-indigo-500 text-slate-100 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
          >
            آواز سنتی
          </button>
          <button 
            onClick={() => setFilter('voiceover')}
            className={`px-3 py-1.5 rounded-lg transition ${filter === 'voiceover' ? 'bg-indigo-500 text-slate-100 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
          >
            گویندگی و دکلمه
          </button>
          <button 
            onClick={() => setFilter('dialogue')}
            className={`px-3 py-1.5 rounded-lg transition ${filter === 'dialogue' ? 'bg-indigo-500 text-slate-100 font-bold' : 'text-slate-400 hover:text-slate-200'}`}
          >
            پادکست و مدرن
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredTexts.map((item) => {
          const isSelected = selectedText?.id === item.id;
          const isPremium = item.category === 'singing' || item.difficulty === 'hard';
          const isLocked = isPremium && !isVip;

          return (
            <div 
              key={item.id}
              onClick={() => handleTextClick(item)}
              className={`cursor-pointer border p-4.5 rounded-xl transition flex flex-col justify-between space-y-4 hover:shadow-lg relative overflow-hidden ${
                isSelected 
                  ? 'bg-indigo-500/5 border-indigo-500 shadow-md shadow-indigo-500/5' 
                  : isLocked
                    ? 'bg-slate-950/20 border-slate-900 opacity-65 hover:opacity-90 hover:border-amber-500/30'
                    : 'bg-slate-950/40 border-slate-800 hover:bg-slate-950/70 hover:border-slate-700'
              }`}
            >
              {isSelected && (
                <div className="absolute top-0 right-0 bg-indigo-500 text-slate-900 px-3 py-0.5 text-[10px] uppercase font-mono font-bold tracking-wider rounded-bl-lg">
                  متن فعال
                </div>
              )}

              {isLocked && (
                <div className="absolute top-0 left-0 bg-amber-500/90 text-slate-950 px-3 py-0.5 text-[10px] uppercase font-mono font-bold tracking-wider rounded-br-lg flex items-center space-x-1 space-x-reverse">
                  <span>عضویت طلایی 🔐</span>
                </div>
              )}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-400 font-mono">
                    {item.farsiCategory}
                  </span>
                  <span className={`text-[10px] font-medium px-2 py-0.5 rounded border ${getDifficultyBadge(item.difficulty)}`}>
                    {item.farsiDifficulty}
                  </span>
                </div>

                <div className="text-right">
                  <h4 className="text-sm font-bold text-slate-200">{item.title}</h4>
                  <span className="text-[10px] text-slate-400 block mt-1">اثر: {item.author}</span>
                </div>

                {/* Preformatted preview text snippet */}
                <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-900 text-xs text-slate-300 leading-relaxed text-right line-clamp-2 select-none whitespace-pre-wrap">
                  {item.text}
                </div>
              </div>

              {/* Tips block */}
              <div className="grid grid-cols-2 gap-2 text-right border-t border-slate-800/50 pt-3">
                <div>
                  <span className="text-[10px] text-slate-400 block mb-0.5">ریتم و سرعت پیشنهادی:</span>
                  <span className="text-[10px] font-medium text-amber-500 leading-normal">{item.suggestedTempo}</span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-[10px] text-slate-400 block mb-0.5">وضعیت یادگیری:</span>
                  <span className="text-[10px] font-medium text-slate-300">
                    {isLocked ? '🔐 نیاز به ارتقا' : 'تمرین صوتی فعال'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {selectedText && (
        <div className="bg-gradient-to-r from-slate-950 to-slate-950 border border-slate-800 rounded-xl p-5 mt-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-mono font-bold bg-amber-500/10 border border-amber-500/20 text-amber-500 px-2.5 py-0.5 rounded-full">
              متن کامل و راهنمای خوانش
            </span>
            <h4 className="text-sm font-bold text-amber-400 text-right">{selectedText.title}</h4>
          </div>
          <div className="bg-slate-900/40 p-5 rounded-lg border border-slate-900/60 text-base leading-loose text-slate-200 text-center font-serif whitespace-pre-line tracking-wide">
            {selectedText.text}
          </div>
          <p className="text-[11px] text-slate-400 mt-3 text-center">
            💡 <span className="text-amber-500">نکته تنفسی برای اجرای این قطعه:</span> همزمان با شروع هر سطر یا مصرع جدید، ریه‌ها را آزاد و حجیم کرده و تمام طنین فکی خود را از وسط قفسه سینه خارج سازید تا صوت گرم و پایداری ایجاد شود.
          </p>
        </div>
      )}
    </div>
  );
}
