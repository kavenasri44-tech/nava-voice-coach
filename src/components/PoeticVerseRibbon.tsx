import React, { useState } from 'react';
import { Feather, RefreshCw, Mic } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { PracticeText } from '../types';

interface PoeticVerse {
  id: string;
  title: string;
  poet: string;
  couplet: string;
  mood: string;
}

const POETIC_VERSES: PoeticVerse[] = [
  {
    id: 'verse-hafez-1',
    title: 'نغمه‌ی شوق',
    poet: 'حافظ شیرازی',
    couplet: 'از صدای سخن عشق ندیدم خوش‌تر\nیادگاری که در این گنبد دوّار بماند',
    mood: 'عاشقانه و ماندگار',
  },
  {
    id: 'verse-rumi-1',
    title: 'بشنو از نی',
    poet: 'مولانا جلال‌الدین',
    couplet: 'بشنو از نی چون حکایت می‌کند\nاز جدایی‌ها شکایت می‌کند',
    mood: 'عارفانه و آرامش‌بخش',
  },
  {
    id: 'verse-saadi-1',
    title: 'بوی بهار',
    poet: 'سعدی شیرازی',
    couplet: 'بادِ نوروزی همی در بوستان بتگر شود\nتا ز صنعش هر درختی لعبتی دیگر شود',
    mood: 'لطیف و بهاری',
  },
  {
    id: 'verse-forough-1',
    title: 'صدای ماندگار',
    poet: 'فروغ فرخزاد',
    couplet: 'پرواز را به خاطر بسپار\nپرنده مردنی‌ست',
    mood: 'احساسی و مدرن',
  },
  {
    id: 'verse-sohrab-1',
    title: 'قایقِ مهتاب',
    poet: 'سهراب سپهری',
    couplet: 'زندگی رسم خوشایندی است\nزندگی بال و پری دارد با وسعت مرگ، پرشی دارد اندازه عشق',
    mood: 'شاعرانه و امیدوار',
  },
  {
    id: 'verse-khayyam-1',
    title: 'دمِ غنیمت',
    poet: 'خیام نیشابوری',
    couplet: 'این قافله عمر عجب می‌گذرد\nدریاب دمی که با طرب می‌گذرد',
    mood: 'صمیمی و ژرف',
  },
];

interface PoeticVerseRibbonProps {
  onPracticeVerse: (text: PracticeText) => void;
}

export default function PoeticVerseRibbon({ onPracticeVerse }: PoeticVerseRibbonProps) {
  const [index, setIndex] = useState(0);
  const current = POETIC_VERSES[index];

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % POETIC_VERSES.length);
  };

  const handlePractice = () => {
    onPracticeVerse({
      id: current.id,
      title: current.title,
      category: 'voiceover',
      sectionGroup: 'poetry',
      farsiCategory: 'شعر و دکلمه',
      text: current.couplet,
      author: current.poet,
      difficulty: 'easy',
      farsiDifficulty: 'صمیمی و شاعرانه',
      suggestedTempo: 'با لحن گرم، مکث نرم میان مصراع و تنفس آرام',
      radioEligible: true,
    });
  };

  return (
    <section
      aria-label="بیت الهام‌بخش لحظه"
      className="relative overflow-hidden rounded-3xl border border-[#F3E6DA]/12 bg-gradient-to-l from-[#2A1C32]/90 via-[#211629]/90 to-[#2B1B2E]/90 px-6 py-5 sm:px-8 sm:py-6"
    >
      {/* Subtle warm candlelit rim glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-[#E9BE82]/50 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 left-8 w-56 h-32 rounded-full blur-3xl opacity-25"
        style={{ background: '#E07A8F' }}
      />

      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 text-right flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#E9BE82]">
            <Feather className="w-3.5 h-3.5 shrink-0" />
            <span className="font-semibold">بیتِ لحظه</span>
            <span aria-hidden="true" className="text-[#F3E6DA]/30">·</span>
            <span className="text-[#D8CAD6]">{current.poet}</span>
            <span aria-hidden="true" className="text-[#F3E6DA]/30">·</span>
            <span className="text-[#B9A7B8]">{current.mood}</span>
          </div>

          <AnimatePresence mode="wait">
            <motion.blockquote
              key={current.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="font-poem text-xl sm:text-2xl leading-[1.85] text-[#FAF3EA] whitespace-pre-line text-balance"
            >
              {current.couplet}
            </motion.blockquote>
          </AnimatePresence>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start lg:self-center">
          <button
            type="button"
            onClick={handleNext}
            className="px-4 py-2 rounded-full bg-[#160F1C]/80 hover:bg-[#33243B] border border-[#F3E6DA]/15 text-[#ECE1E8] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-[#E9BE82]" />
            <span>بیت دیگر</span>
          </button>

          <button
            type="button"
            onClick={handlePractice}
            className="px-4 py-2 rounded-full bg-[#B84A69]/20 hover:bg-[#B84A69]/35 border border-[#E2859B]/45 text-[#FAF3EA] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5 text-[#F0B6C2]" />
            <span>دکلمه این بیت</span>
          </button>
        </div>
      </div>
    </section>
  );
}
