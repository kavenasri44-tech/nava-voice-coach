import React, { useState } from 'react';
import { Feather, Mic, Download, Share2, Check, RefreshCw, BookOpen, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { HAFEZ_FALS, HafezFal } from '../data/hafezData';
import {
  CardFormat,
  downloadCanvasPng,
  renderHafezStoryCard,
  waitFontsReady,
} from '../utils/audioArtAnalyzer';
import { PracticeText } from '../types';

interface FalHafezStudioProps {
  onPracticeGhazal: (text: PracticeText) => void;
  onShareBonus?: () => void;
}

export default function FalHafezStudio({
  onPracticeGhazal,
  onShareBonus,
}: FalHafezStudioProps) {
  const [intention, setIntention] = useState('');
  const [currentFal, setCurrentFal] = useState<HafezFal | null>(null);
  const [cardFormat, setCardFormat] = useState<CardFormat>('story');
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const drawFal = () => {
    const pool = currentFal
      ? HAFEZ_FALS.filter((f) => f.id !== currentFal.id)
      : HAFEZ_FALS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    setCurrentFal(picked);
  };

  const drawDailyFal = () => {
    const todayKey = new Date().toISOString().slice(0, 10);
    let hash = 0;
    for (let i = 0; i < todayKey.length; i++) {
      hash = (hash * 31 + todayKey.charCodeAt(i)) >>> 0;
    }
    setCurrentFal(HAFEZ_FALS[hash % HAFEZ_FALS.length]);
  };

  const handlePractice = () => {
    if (!currentFal) return;
    onPracticeGhazal({
      id: `fal-${currentFal.id}`,
      title: `فال حافظ: ${currentFal.title}`,
      category: 'voiceover',
      sectionGroup: 'poetry',
      farsiCategory: 'شعر و دکلمه',
      text: currentFal.verses,
      author: `حافظ شیرازی (${currentFal.ghazalNumber})`,
      difficulty: 'easy',
      farsiDifficulty: 'صمیمی و شاعرانه',
      suggestedTempo: currentFal.readingTip,
      radioEligible: true,
    });
  };

  const handleDownloadCard = async () => {
    if (!currentFal || isExporting) return;
    setIsExporting(true);
    try {
      await waitFontsReady();
      const canvas = document.createElement('canvas');
      renderHafezStoryCard(canvas, currentFal, cardFormat, intention);
      downloadCanvasPng(canvas, `fal-hafez-${currentFal.id}-${cardFormat}.png`);
      onShareBonus?.();
    } finally {
      setIsExporting(false);
    }
  };

  const handleShareText = async () => {
    if (!currentFal) return;
    const url = typeof window !== 'undefined' ? window.location.origin : '';
    const message = [
      `فال حافظ امروز من (${currentFal.ghazalNumber} · ${currentFal.title})`,
      '',
      currentFal.verses,
      '',
      `تعبیر: ${currentFal.interpretation}`,
      '',
      `تو هم فال صوتی خودت را در نوا بگیر:`,
      url,
    ].join('\n');

    try {
      if (navigator.share) {
        await navigator.share({
          title: `فال حافظ: ${currentFal.title}`,
          text: message,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(message);
      }
      setCopied(true);
      onShareBonus?.();
      setTimeout(() => setCopied(false), 2600);
    } catch {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(message).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 2600);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#221729]/90 border border-[#F3E6DA]/12 rounded-3xl p-6 sm:p-8 text-center space-y-5 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-44 rounded-full blur-3xl opacity-25"
          style={{ background: '#E9BE82' }}
        />

        <div className="relative z-10 space-y-2 max-w-xl mx-auto">
          <div className="flex items-center justify-center gap-2 text-xs font-semibold text-[#E9BE82]">
            <BookOpen className="w-4 h-4" />
            <span>فال حافظ صوتی · {HAFEZ_FALS.length.toLocaleString('fa-IR')} غزل منتخب</span>
          </div>
          <h3 className="font-poem text-3xl sm:text-4xl font-bold text-[#FAF3EA]">
            نیت کن، دیوان را بگشا
          </h3>
          <p className="text-xs sm:text-sm text-[#D8CAD6] leading-relaxed">
            یک آرزو در دل بگیر، فالت را ببین و اگر دوست داشتی، همان بیت را با صدای خودت بخوان یا کارت استوری‌اش را با عزیزانت شریک شو.
          </p>
        </div>

        <div className="relative z-10 max-w-md mx-auto space-y-3 pt-1">
          <input
            type="text"
            value={intention}
            onChange={(e) => setIntention(e.target.value)}
            maxLength={60}
            placeholder="نیتِ دلت را اینجا بنویس (اختیاری)..."
            className="w-full bg-[#160F1C]/85 border border-[#F3E6DA]/15 focus:border-[#E9BE82]/60 rounded-full px-5 py-3 text-xs sm:text-sm text-[#FAF3EA] placeholder-[#9E8D9B] text-center outline-none transition"
          />

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <a href="https://t.me/Studionava_radio_bot?start=hafez" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#2AABEE]/50 text-[#7CD0F7] text-xs font-bold hover:bg-[#2AABEE]/10 transition">🔮 در تلگرام ادامه بده</a>
            <button
              type="button"
              onClick={drawFal}
              className="px-7 py-3 rounded-full bg-gradient-to-l from-[#B84A69] to-[#9E3B59] hover:from-[#CF627F] hover:to-[#B84A69] text-[#FAF3EA] text-sm font-bold transition inline-flex items-center gap-2 whitespace-nowrap cursor-pointer shadow-lg shadow-[#B84A69]/25"
            >
              {currentFal ? (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>گرفتن فال دیگر</span>
                </>
              ) : (
                <>
                  <Feather className="w-4 h-4 text-[#E9BE82]" />
                  <span>نیت کردم، فال من را بگیر</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={drawDailyFal}
              className="px-5 py-3 rounded-full bg-[#160F1C]/85 hover:bg-[#33243B] border border-[#E9BE82]/35 text-[#E9BE82] text-xs sm:text-sm font-semibold transition inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Calendar className="w-4 h-4" />
              <span>فال امروز</span>
            </button>
          </div>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {currentFal && (
          <motion.div
            key={currentFal.id}
            initial={{ opacity: 0, y: 14, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.99 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="bg-gradient-to-b from-[#29182E]/95 to-[#1B1122]/95 border border-[#E9BE82]/35 rounded-3xl p-6 sm:p-9 space-y-6 relative overflow-hidden"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs border-b border-[#F3E6DA]/12 pb-4">
              <div className="flex items-center gap-2 text-[#E9BE82] font-semibold">
                <span>{currentFal.ghazalNumber}</span>
                <span aria-hidden="true" className="text-[#F3E6DA]/30">·</span>
                <span className="text-[#FAF3EA] font-poem text-lg">{currentFal.title}</span>
              </div>
              {intention.trim() && (
                <span className="text-[#F0B6C2] text-xs truncate max-w-xs">
                  نیت: {intention.trim()}
                </span>
              )}
            </div>

            <blockquote className="font-poem text-2xl sm:text-3xl leading-[2.05] text-[#FAF3EA] text-center whitespace-pre-line py-2">
              {currentFal.verses}
            </blockquote>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div className="bg-[#160F1C]/80 border border-[#F3E6DA]/10 rounded-2xl p-5 space-y-2 text-right">
                <h4 className="text-xs font-bold text-[#E9BE82]">تعبیر شاعرانه</h4>
                <p className="text-xs sm:text-sm text-[#ECE1E8] leading-[1.9]">
                  {currentFal.interpretation}
                </p>
                <p className="text-[11px] text-[#F0B6C2] pt-1">
                  نشانه‌ی امروز: {currentFal.luckyNote}
                </p>
              </div>

              <div className="bg-[#160F1C]/80 border border-[#F3E6DA]/10 rounded-2xl p-5 space-y-2 text-right">
                <h4 className="text-xs font-bold text-[#F0B6C2]">پیشنهاد خوانش صوتی</h4>
                <p className="text-xs sm:text-sm text-[#D8CAD6] leading-[1.9]">
                  {currentFal.readingTip}
                </p>
                <button
                  type="button"
                  onClick={handlePractice}
                  className="mt-2 px-4 py-2 rounded-full bg-[#B84A69]/25 hover:bg-[#B84A69]/40 border border-[#E2859B]/45 text-[#FAF3EA] text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5 text-[#E9BE82]" />
                  <span>این بیت را با صدای خودت بخوان</span>
                </button>
              </div>
            </div>

            <div className="border-t border-[#F3E6DA]/12 pt-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1 p-1 bg-[#160F1C] rounded-full border border-[#F3E6DA]/12 text-xs">
                <button
                  type="button"
                  onClick={() => setCardFormat('story')}
                  className={`px-3 py-1 rounded-full font-semibold transition cursor-pointer ${
                    cardFormat === 'story' ? 'bg-[#B84A69] text-[#FAF3EA]' : 'text-[#B9A7B8] hover:text-[#FAF3EA]'
                  }`}
                >
                  استوری ۹:۱۶
                </button>
                <button
                  type="button"
                  onClick={() => setCardFormat('square')}
                  className={`px-3 py-1 rounded-full font-semibold transition cursor-pointer ${
                    cardFormat === 'square' ? 'bg-[#B84A69] text-[#FAF3EA]' : 'text-[#B9A7B8] hover:text-[#FAF3EA]'
                  }`}
                >
                  مربع ۱:۱
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleShareText}
                  className="px-4 py-2 rounded-full bg-[#160F1C] hover:bg-[#33243B] border border-[#F3E6DA]/15 text-[#FAF3EA] text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Share2 className="w-3.5 h-3.5 text-[#E9BE82]" />}
                  <span>{copied ? 'کپی شد' : 'اشتراک متن فال'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadCard}
                  disabled={isExporting}
                  className="px-5 py-2 rounded-full bg-gradient-to-l from-[#B84A69] to-[#9E3B59] hover:from-[#CF627F] hover:to-[#B84A69] text-[#FAF3EA] text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isExporting ? 'در حال ساخت...' : 'دانلود کارت فال'}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
