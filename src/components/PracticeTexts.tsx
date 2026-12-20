import React, { useState } from 'react';
import { PracticeText } from '../types';
import { PRACTICE_TEXTS } from '../data';
import {
  BookOpen,
  Radio,
  Feather,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  X,
} from 'lucide-react';

export type PracticeSectionFilter = 'all' | 'singing' | 'poetry' | 'epic' | 'media' | 'custom';

export function getFilteredPracticeTexts(
  filter: PracticeSectionFilter,
  extraTexts: PracticeText[] = []
): PracticeText[] {
  const combined = extraTexts.length > 0 ? [...extraTexts, ...PRACTICE_TEXTS] : PRACTICE_TEXTS;
  if (filter === 'all') return combined;
  if (filter === 'custom') return [];
  return combined.filter((t) => (t.sectionGroup ?? t.category) === filter);
}

export function getSectionFilterLabel(filter: PracticeSectionFilter): string {
  switch (filter) {
    case 'singing':
      return 'آواز و موسیقی';
    case 'poetry':
      return 'شعر و دکلمه';
    case 'epic':
      return 'حماسه و نقالی';
    case 'media':
      return 'پادکست و گویندگی';
    case 'custom':
      return 'متن دلخواه من';
    default:
      return 'همه بخش‌ها';
  }
}

interface PracticeTextsProps {
  selectedText: PracticeText | null;
  sectionFilter: PracticeSectionFilter;
  onSectionFilterChange: (filter: PracticeSectionFilter) => void;
  onSelect: (text: PracticeText | null) => void;
  onStepText: (direction: 'prev' | 'next' | 'random') => void;
  extraTexts?: PracticeText[];
}

export default function PracticeTexts({
  selectedText,
  sectionFilter,
  onSectionFilterChange,
  onSelect,
  onStepText,
  extraTexts = [],
}: PracticeTextsProps) {
  const [customTitle, setCustomTitle] = useState('');
  const [customAuthor, setCustomAuthor] = useState('');
  const [customCategory, setCustomCategory] = useState<'voiceover' | 'singing'>('voiceover');
  const [customBody, setCustomBody] = useState('');
  const [customError, setCustomError] = useState<string | null>(null);

  const filteredTexts = getFilteredPracticeTexts(sectionFilter, extraTexts);
  const currentIndex = selectedText ? filteredTexts.findIndex((t) => t.id === selectedText.id) : -1;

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

  const handleFilterClick = (nextFilter: PracticeSectionFilter) => {
    onSectionFilterChange(nextFilter);
    if (nextFilter !== 'custom') {
      const nextList = getFilteredPracticeTexts(nextFilter, extraTexts);
      if (nextList.length > 0 && (!selectedText || !nextList.some((t) => t.id === selectedText.id))) {
        onSelect(nextList[0]);
      }
    }
  };

  const handleApplyCustomText = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = customTitle.trim();
    const cleanBody = customBody.trim();
    const cleanAuthor = customAuthor.trim() || 'اثر دلخواه کاربر';

    if (cleanTitle.length < 3) {
      setCustomError('لطفاً یک عنوان مشخص برای شعر یا متن ادبی (حداقل ۳ حرف) وارد کنید.');
      return;
    }
    if (cleanBody.length < 25) {
      setCustomError('متن شعر یا ادبیات باید حداقل ۲۵ کاراکتر باشد تا قابل ارزیابی و پخش در رادیو شود.');
      return;
    }

    setCustomError(null);
    const customPractice: PracticeText = {
      id: `custom-${Date.now()}`,
      title: cleanTitle,
      category: customCategory,
      farsiCategory: customCategory === 'singing' ? 'آواز و تصنیف دلخواه' : 'شعر و دکلمه دلخواه',
      text: cleanBody,
      author: cleanAuthor,
      difficulty: 'medium',
      farsiDifficulty: 'متن منتخب کاربر',
      suggestedTempo:
        customCategory === 'singing'
          ? 'خوانش موزون با حفظ کوک و کشش تحریرها'
          : 'شمرده، رسا و همراه با مکث‌های حسی در پایان مصراع‌ها',
      radioEligible: true,
      isCustom: true,
    };

    onSelect(customPractice);
  };

  const sectionTabs: { id: PracticeSectionFilter; label: string }[] = [
    { id: 'all', label: 'همه آثار' },
    { id: 'singing', label: 'آواز و موسیقی' },
    { id: 'poetry', label: 'شعر و دکلمه' },
    { id: 'epic', label: 'حماسه و نقالی' },
    { id: 'media', label: 'پادکست و گویندگی' },
  ];

  return (
    <div id="practice-texts-container" className="bg-[#221729]/90 backdrop-blur-sm border border-[#F3E6DA]/12 rounded-3xl p-6 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#F3E6DA]/12 pb-5">
        <div>
          <h3 className="font-poem text-2xl font-bold text-[#FAF3EA] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-[#E9BE82]" />
            <span>دفتر شعر و سناریوهای تمرینی</span>
          </h3>
          <p className="text-xs text-[#B9A7B8] mt-1">
            در هر بخش با دکمه‌های «قبلی / بعدی» بین آثار شاعرانه بچرخید یا شعر و متن دلخواه خودتان را بیاورید.
          </p>
        </div>

        <div className="flex flex-wrap bg-[#160F1C]/85 p-1 rounded-full border border-[#F3E6DA]/12 w-fit self-end text-xs font-semibold gap-1">
          {sectionTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleFilterClick(tab.id)}
              className={`px-3.5 py-1.5 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                sectionFilter === tab.id
                  ? 'bg-gradient-to-l from-[#B84A69] to-[#B65678] text-[#FAF3EA]'
                  : 'text-[#B9A7B8] hover:text-[#FAF3EA]'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleFilterClick('custom')}
            className={`px-3.5 py-1.5 rounded-full transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              sectionFilter === 'custom'
                ? 'bg-emerald-600 text-white'
                : 'text-emerald-300 hover:text-white bg-emerald-500/10'
            }`}
          >
            <Feather className="w-3.5 h-3.5" />
            <span>شعر یا متن دلخواه من</span>
          </button>
        </div>
      </div>

      {/* Section Quick Switcher Bar */}
      {sectionFilter !== 'custom' && filteredTexts.length > 0 && (
        <div className="bg-[#160F1C]/80 border border-[#F3E6DA]/12 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-[#D8CAD6] flex items-center gap-2">
            <span className="font-bold text-[#E9BE82]">{getSectionFilterLabel(sectionFilter)}</span>
            <span aria-hidden="true" className="text-[#F3E6DA]/25">·</span>
            <span className="text-[#B9A7B8] tabular-nums">
              {currentIndex >= 0
                ? `اثر ${currentIndex + 1} از ${filteredTexts.length}`
                : `${filteredTexts.length} اثر آماده انتخاب`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onStepText('prev')}
              className="px-3 py-1.5 rounded-full bg-[#221729] hover:bg-[#33243B] border border-[#F3E6DA]/12 text-xs font-semibold text-[#ECE1E8] flex items-center gap-1 transition cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
              <span>شعر / متن قبلی</span>
            </button>

            <button
              type="button"
              onClick={() => onStepText('next')}
              className="px-3.5 py-1.5 rounded-full bg-gradient-to-l from-[#B84A69] to-[#B65678] hover:from-[#E2859B] hover:to-[#B84A69] text-xs font-bold text-[#FAF3EA] flex items-center gap-1 transition cursor-pointer"
            >
              <span>شعر / متن بعدی</span>
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => onStepText('random')}
              className="px-3 py-1.5 rounded-full bg-[#221729] hover:bg-[#33243B] border border-[#F3E6DA]/12 text-xs font-semibold text-[#E9BE82] flex items-center gap-1 transition cursor-pointer"
              title="انتخاب تصادفی یک اثر از این بخش"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>تصادفی</span>
            </button>

            {selectedText && (
              <button
                type="button"
                onClick={() => onSelect(null)}
                className="px-2.5 py-1.5 rounded-full bg-white/5 hover:bg-white/10 text-[11px] font-medium text-[#B9A7B8] hover:text-[#FAF3EA] flex items-center gap-1 transition cursor-pointer"
                title="بازگشت به تمرین آزاد بدون متن"
              >
                <X className="w-3 h-3" />
                <span>تمرین آزاد</span>
              </button>
            )}
          </div>
        </div>
      )}

      {sectionFilter === 'custom' ? (
        <form onSubmit={handleApplyCustomText} className="bg-[#160F1C] border border-emerald-500/30 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
            <div className="text-right">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <Feather className="w-4 h-4 text-emerald-400" />
                <span>ثبت شعر یا متن ادبی دلخواه برای اجرا</span>
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                متن خودتان را اینجا بنویسید یا بچسبانید؛ در صورت اصالت ادبی و کسب امتیاز ۹۰+، وارد نوبت پخش رادیو نوا می‌شود.
              </p>
            </div>
            <span className="text-[11px] font-medium text-emerald-300 flex items-center gap-1 shrink-0">
              <Radio className="w-3.5 h-3.5" />
              <span>واجد شرایط رادیو +۹۰</span>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-slate-300 mb-1.5 font-semibold">عنوان شعر یا قطعه</label>
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                maxLength={80}
                placeholder="مثلاً: غزل دلخواه حافظ یا شعر من"
                className="w-full bg-[#221729] border border-white/15 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5 font-semibold">شاعر / نویسنده (اختیاری)</label>
              <input
                type="text"
                value={customAuthor}
                onChange={(e) => setCustomAuthor(e.target.value)}
                maxLength={60}
                placeholder="مثلاً: سایه، پروین اعتصامی، یا نام خودتان"
                className="w-full bg-[#221729] border border-white/15 focus:border-emerald-500 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-300 mb-1.5 font-semibold">نوع اجرا</label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCustomCategory('voiceover')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    customCategory === 'voiceover'
                      ? 'bg-[#B84A69]/20 border-[#B84A69] text-white'
                      : 'bg-[#221729] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  شعر و دکلمه
                </button>
                <button
                  type="button"
                  onClick={() => setCustomCategory('singing')}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    customCategory === 'singing'
                      ? 'bg-[#B84A69]/20 border-[#B84A69] text-white'
                      : 'bg-[#221729] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  آواز و تصنیف
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs text-slate-300 mb-1.5 font-semibold">متن کامل شعر یا قطعه ادبی</label>
            <textarea
              value={customBody}
              onChange={(e) => setCustomBody(e.target.value)}
              rows={5}
              maxLength={2000}
              placeholder="ابیات یا متن ادبی مورد نظر خود را اینجا بنویسید..."
              className="w-full bg-[#221729] border border-white/15 focus:border-emerald-500 rounded-xl p-4 text-xs leading-loose text-white placeholder-slate-500 outline-none resize-y"
            />
          </div>

          {customError && (
            <div className="flex items-center gap-2 text-xs text-rose-300">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{customError}</span>
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
            <span className="text-[11px] text-slate-400">
              تذکر: برای ورود به رادیو نوا، هوش مصنوعی هم اصالت ادبی متن و هم تطابق صدای ضبط‌شده را بررسی می‌کند.
            </span>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>انتخاب این متن برای ضبط و سنجش</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTexts.map((item) => {
            const isSelected = selectedText?.id === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item)}
                className={`text-right border p-5 rounded-2xl transition-colors flex flex-col justify-between space-y-4 relative overflow-hidden cursor-pointer ${
                  isSelected
                    ? 'bg-[#B84A69]/14 border-[#E2859B]/70'
                    : 'bg-[#160F1C]/80 border-[#F3E6DA]/12 hover:border-[#E9BE82]/40'
                }`}
              >
                <div className="space-y-3 w-full">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#F0B6C2] flex items-center gap-2 min-w-0">
                      <span className="truncate">{item.farsiCategory}</span>
                      {item.isWeeklyPick && (
                        <>
                          <span aria-hidden="true" className="text-[#F3E6DA]/25">·</span>
                          <span className="text-[#E9BE82] font-bold shrink-0">تازه این هفته</span>
                        </>
                      )}
                    </span>
                    <span className={`font-medium shrink-0 ${getDifficultyColor(item.difficulty)}`}>
                      {item.farsiDifficulty}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="font-poem text-xl font-bold text-[#FAF3EA] leading-snug">{item.title}</h4>
                      {item.radioEligible && (
                        <span className="text-[11px] font-medium text-[#E9BE82] flex items-center gap-1 shrink-0">
                          <Radio className="w-3 h-3" />
                          <span>رادیو +۹۰</span>
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[#B9A7B8] block mt-1">اثر: {item.author}</span>
                  </div>

                  <div className="bg-[#221729]/80 p-3.5 rounded-xl border border-[#F3E6DA]/8 font-poem text-base text-[#ECE1E8] leading-[1.85] line-clamp-2 whitespace-pre-wrap">
                    {item.text}
                  </div>
                </div>

                <div className="w-full flex items-center justify-between text-[11px] border-t border-[#F3E6DA]/10 pt-3">
                  <span className="text-[#B9A7B8] truncate max-w-[70%]">{item.suggestedTempo}</span>
                  <span className={isSelected ? 'text-[#E9BE82] font-bold' : 'text-[#B9A7B8]'}>
                    {isSelected ? 'اثر فعال' : 'انتخاب برای خوانش'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {selectedText && (
        <div className="bg-[#160F1C]/88 border border-[#E9BE82]/30 rounded-3xl p-6 mt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-poem text-xl font-bold text-[#FAF3EA] text-right">
              {selectedText.title}
              {selectedText.isCustom ? ' (متن دلخواه شما)' : ''}
            </h4>
            <div className="flex items-center gap-2 shrink-0">
              {!selectedText.isCustom && (
                <>
                  <button
                    type="button"
                    onClick={() => onStepText('prev')}
                    className="px-2.5 py-1 rounded-full bg-[#221729] hover:bg-[#33243B] border border-[#F3E6DA]/12 text-[11px] font-semibold text-[#ECE1E8] flex items-center gap-1 transition cursor-pointer"
                  >
                    <ChevronRight className="w-3 h-3" />
                    <span>قبلی</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStepText('next')}
                    className="px-3 py-1 rounded-full bg-gradient-to-l from-[#B84A69] to-[#B65678] hover:from-[#E2859B] hover:to-[#B84A69] text-[11px] font-bold text-[#FAF3EA] flex items-center gap-1 transition cursor-pointer"
                  >
                    <span>شعر / متن بعدی</span>
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="bg-[#221729]/85 p-6 rounded-2xl border border-[#F3E6DA]/10 font-poem text-xl sm:text-2xl leading-[2.05] text-[#FAF3EA] text-center whitespace-pre-line">
            {selectedText.text}
          </div>
          <p className="text-xs text-[#B9A7B8] text-center">
            نکته تنفسی: پیش از آغاز هر مصراع، نفس آرامی بکش و بگذار احساس واژه‌ها در صدایت بنشیند.
          </p>
        </div>
      )}
    </div>
  );
}
