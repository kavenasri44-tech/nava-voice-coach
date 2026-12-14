import React, { useState } from 'react';
import { PracticeText } from '../types';
import { PRACTICE_TEXTS } from '../data';
import { BookOpen, Radio } from 'lucide-react';

interface PracticeTextsProps {
  selectedText: PracticeText | null;
  onSelect: (text: PracticeText) => void;
}

export default function PracticeTexts({ selectedText, onSelect }: PracticeTextsProps) {
  const [filter, setFilter] = useState<'all' | 'singing' | 'voiceover' | 'dialogue'>('all');

  const filteredTexts =
    filter === 'all'
      ? PRACTICE_TEXTS
      : PRACTICE_TEXTS.filter((t) => t.category === filter);

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'easy':
        return 'text-emerald-400';
      case 'medium':
        return 'text-amber-400';
      case 'hard':
        return 'text-rose-400';
      default:
        return 'text-slate-400';
    }
  };

  return (
    <div id="practice-texts-container" className="bg-[#18161E] border border-white/10 rounded-2xl p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#C884FF]" />
            <span>متون و سناریوهای تمرینی</span>
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            تمام متون برای همه کاربران رایگان و آزاد است؛ یک متن انتخاب کنید و با میکروفون بخوانید.
          </p>
        </div>

        <div className="flex flex-wrap bg-[#0F0D13] p-1 rounded-full border border-white/10 w-fit self-end text-xs font-semibold gap-1">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3.5 py-1.5 rounded-full transition-colors cursor-pointer ${
              filter === 'all' ? 'bg-[#A238FF] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            همه
          </button>
          <button
            type="button"
            onClick={() => setFilter('singing')}
            className={`px-3.5 py-1.5 rounded-full transition-colors cursor-pointer ${
              filter === 'singing' ? 'bg-[#A238FF] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            آواز سنتی
          </button>
          <button
            type="button"
            onClick={() => setFilter('voiceover')}
            className={`px-3.5 py-1.5 rounded-full transition-colors cursor-pointer ${
              filter === 'voiceover' ? 'bg-[#A238FF] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            دکلمه و گویندگی
          </button>
          <button
            type="button"
            onClick={() => setFilter('dialogue')}
            className={`px-3.5 py-1.5 rounded-full transition-colors cursor-pointer ${
              filter === 'dialogue' ? 'bg-[#A238FF] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            پادکست
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredTexts.map((item) => {
          const isSelected = selectedText?.id === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item)}
              className={`text-right border p-5 rounded-xl transition-colors flex flex-col justify-between space-y-4 relative overflow-hidden cursor-pointer ${
                isSelected
                  ? 'bg-[#A238FF]/10 border-[#A238FF]'
                  : 'bg-[#0F0D13] border-white/10 hover:border-white/25'
              }`}
            >
              <div className="space-y-3 w-full">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#C884FF]">{item.farsiCategory}</span>
                  <span className={`font-medium ${getDifficultyColor(item.difficulty)}`}>
                    {item.farsiDifficulty}
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-white">{item.title}</h4>
                    {item.radioEligible && (
                      <span className="text-[11px] font-medium text-[#C884FF] flex items-center gap-1 shrink-0">
                        <Radio className="w-3 h-3" />
                        <span>رادیو +۹۰</span>
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-slate-400 block mt-1">اثر: {item.author}</span>
                </div>

                <div className="bg-[#18161E] p-3 rounded-lg border border-white/5 text-xs text-slate-300 leading-relaxed line-clamp-2 whitespace-pre-wrap">
                  {item.text}
                </div>
              </div>

              <div className="w-full flex items-center justify-between text-[11px] border-t border-white/10 pt-3">
                <span className="text-slate-400 truncate max-w-[70%]">{item.suggestedTempo}</span>
                <span className={isSelected ? 'text-[#C884FF] font-bold' : 'text-slate-400'}>
                  {isSelected ? 'متن فعال' : 'انتخاب برای تمرین'}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {selectedText && (
        <div className="bg-[#0F0D13] border border-[#A238FF]/40 rounded-xl p-5 mt-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-white text-right">{selectedText.title}</h4>
            <span className="text-xs font-medium text-[#C884FF]">متن کامل برای خوانش</span>
          </div>
          <div className="bg-[#18161E] p-5 rounded-lg border border-white/5 text-base leading-loose text-slate-100 text-center whitespace-pre-line">
            {selectedText.text}
          </div>
          <p className="text-xs text-slate-400 mt-3 text-center">
            نکته تنفسی: پیش از شروع هر سطر نفس شکمی عمیق بگیرید و حروف را شفاف تلفظ کنید.
          </p>
        </div>
      )}
    </div>
  );
}
