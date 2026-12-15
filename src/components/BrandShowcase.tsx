import React, { useState } from 'react';
import { Mic, ArrowUpLeft, Wind, Radio, Music2 } from 'lucide-react';
import { motion } from 'motion/react';
import NavaLogo from './NavaLogo';

export interface UserPracticeStats {
  count: number;
  bestScore: number;
  lastScore: number;
}

interface BrandShowcaseProps {
  onStartPractice: () => void;
  onNavigateTab: (tab: 'practice' | 'instrument' | 'karaoke' | 'coach' | 'breath' | 'radio' | 'challenge') => void;
  stats?: UserPracticeStats;
}

type StudioPresetKey = 'singing' | 'voiceover' | 'podcast';

const STUDIO_PRESETS: Record<
  StudioPresetKey,
  {
    label: string;
    subtitle: string;
    freq: string;
    duration: number;
    heights: number[];
  }
> = {
  singing: {
    label: 'آواز سنتی',
    subtitle: 'تمرکز بر تحریر و پایداری گام',
    freq: '440 Hz',
    duration: 1.5,
    heights: [40, 68, 92, 54, 98, 76, 100, 70, 90, 50, 82, 56],
  },
  voiceover: {
    label: 'دکلمه و بیان',
    subtitle: 'آکسان‌گذاری، مکث و وضوح صامت‌ها',
    freq: '196 Hz',
    duration: 1.9,
    heights: [32, 54, 78, 62, 88, 94, 72, 84, 58, 74, 48, 42],
  },
  podcast: {
    label: 'پادکست',
    subtitle: 'گرمی لحن، صمیمیت و کنترل نفس',
    freq: '220 Hz',
    duration: 1.3,
    heights: [46, 74, 62, 86, 70, 92, 82, 66, 94, 60, 78, 52],
  },
};

export default function BrandShowcase({
  onStartPractice,
  onNavigateTab,
  stats,
}: BrandShowcaseProps) {
  const [preset, setPreset] = useState<StudioPresetKey>('singing');
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);

  const activePreset = STUDIO_PRESETS[preset];

  return (
    <section aria-label="معرفی نوا" className="space-y-6">
      {/* DEEZER-INSPIRED DYNAMIC OBSIDIAN & ELECTRIC VIOLET HERO */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="relative overflow-hidden bg-[#18161E] border border-white/10 rounded-3xl px-6 py-9 md:px-12 md:py-12"
      >
        {/* Subtle breathing ambient violet aura */}
        <motion.div
          aria-hidden="true"
          animate={{
            scale: [1, 1.14, 1],
            opacity: [0.22, 0.34, 0.22],
          }}
          transition={{
            duration: 7,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl pointer-events-none"
          style={{ background: '#A238FF' }}
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5 text-right">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#C884FF]">
              <span>استودیوی هوشمند صدا و موسیقی</span>
              <span aria-hidden="true">·</span>
              <span>آواز، گویندگی و نوازندگی ساز</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-[1.15] text-balance max-w-xl">
              تنها نواست که می‌ماند.
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              بخوان، بنواز، ضبط کن و با تحلیل دقیق گام، کوک، ریتم و تلفظ از مربیان هوشمند، صدایت و اجرای موسیقی‌ات را به سطح استودیویی برسان.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={onStartPractice}
                className="bg-[#A238FF] hover:bg-[#8E24F0] text-white font-bold text-sm px-7 py-3 rounded-full transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-[#A238FF]/20"
              >
                <Mic className="w-4 h-4" />
                <span>شروع رایگان سنجش صدا</span>
                <ArrowUpLeft className="w-4 h-4" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onNavigateTab('karaoke')}
                className="border border-white/20 hover:border-white/40 text-white text-sm font-semibold px-6 py-3 rounded-full transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Music2 className="w-4 h-4 text-[#C884FF]" />
                <span>کارائوکه با آهنگ دلخواه</span>
              </motion.button>
            </div>

            {/* Clear Announcement: High-scoring performances (+90) broadcast on Radio Nava */}
            <div className="bg-[#0F0D13]/90 border border-[#A238FF]/35 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 mt-2">
              <div className="flex items-start gap-2.5 text-right">
                <Radio className="w-4 h-4 text-[#C884FF] mt-0.5 shrink-0" />
                <p className="text-xs text-slate-200 leading-relaxed">
                  <strong className="text-white">پخش همگانی در رادیو نوا:</strong> اجراهای شعر، دکلمه، آواز و نوازندگی شما با <strong className="text-[#C884FF]">امتیاز بالای ۹۰</strong>، پس از تایید ادمین با نام خودتان روی آنتن رادیو نوا منتشر می‌شوند.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('radio')}
                className="text-xs font-bold text-[#C884FF] hover:text-white transition whitespace-nowrap shrink-0 cursor-pointer self-end sm:self-center"
              >
                شنیدن رادیو ←
              </button>
            </div>
          </div>

          {/* RIGHT VISUAL: INTERACTIVE LIVING SOUNDWAVE STUDIO CARD */}
          <div className="lg:col-span-5 flex items-center justify-center lg:justify-end">
            <div className="w-full max-w-sm bg-[#0F0D13] border border-white/10 rounded-2xl p-6 space-y-5 shadow-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <NavaLogo size="md" />
                  <div>
                    <div className="text-sm font-extrabold text-white">نوا استودیو</div>
                    <div className="text-xs text-slate-400">{activePreset.subtitle}</div>
                  </div>
                </div>
                <span className="text-xs font-mono text-[#C884FF] tabular-nums">
                  {activePreset.freq}
                </span>
              </div>

              {/* Interactive studio mode selector */}
              <div className="grid grid-cols-3 gap-1.5 bg-[#18161E] p-1 rounded-full border border-white/10">
                {(Object.keys(STUDIO_PRESETS) as StudioPresetKey[]).map((key) => {
                  const isActive = preset === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPreset(key)}
                      className={`relative py-1.5 px-2 rounded-full text-[11px] font-bold transition-colors cursor-pointer ${
                        isActive ? 'text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="heroPresetPill"
                          transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                          className="absolute inset-0 rounded-full bg-[#A238FF]"
                        />
                      )}
                      <span className="relative z-10">{STUDIO_PRESETS[key].label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Living reactive equalizer wave artwork */}
              <div
                className="flex items-end justify-between gap-2 h-24 px-2 pt-2 cursor-pointer"
                aria-hidden="true"
                onMouseLeave={() => setHoveredBar(null)}
              >
                {activePreset.heights.map((baseHeight, idx) => {
                  const distance =
                    hoveredBar === null ? 99 : Math.abs(hoveredBar - idx);
                  const hoverBoost =
                    distance === 0 ? 1.25 : distance === 1 ? 1.12 : 1;
                  const minScale = Math.max(0.32, (baseHeight / 100) * 0.45);
                  const maxScale = Math.min(1.0, (baseHeight / 100) * hoverBoost);

                  return (
                    <motion.div
                      key={`${preset}-${idx}`}
                      onMouseEnter={() => setHoveredBar(idx)}
                      animate={{
                        scaleY: [
                          minScale,
                          maxScale,
                          Math.max(minScale, maxScale * 0.65),
                          maxScale * 0.92,
                          minScale,
                        ],
                      }}
                      transition={{
                        duration: activePreset.duration + (idx % 4) * 0.22,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: idx * 0.08,
                      }}
                      className="flex-1 h-full rounded-full origin-bottom"
                      style={{
                        background:
                          idx % 3 === 0
                            ? '#FFFFFF'
                            : idx % 2 === 0
                              ? '#A238FF'
                              : '#5E2499',
                      }}
                    />
                  );
                })}
              </div>

              {stats && stats.count > 0 ? (
                <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-right">
                  <div>
                    <div className="text-sm font-bold text-[#C884FF] tabular-nums">
                      {stats.bestScore}%
                    </div>
                    <div className="text-[11px] text-slate-400">بهترین امتیاز</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white tabular-nums">
                      {stats.lastScore}%
                    </div>
                    <div className="text-[11px] text-slate-400">آخرین ضبط</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white tabular-nums">
                      {stats.count}
                    </div>
                    <div className="text-[11px] text-slate-400">تمرین ثبت‌شده</div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-right">
                  <div>
                    <div className="text-sm font-bold text-white tabular-nums">۴ محور</div>
                    <div className="text-[11px] text-slate-400">امتیازدهی دقیق</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white tabular-nums">۴ مربی</div>
                    <div className="text-[11px] text-slate-400">آواز، بیان و ساز</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white tabular-nums">آنی</div>
                    <div className="text-[11px] text-slate-400">بازخورد فارسی</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* DEEZER-STYLE 4-CARD QUICK ENTRY STRIP WITH TACTILE MOTION */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.button
          type="button"
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.99 }}
          transition={{ duration: 0.18 }}
          onClick={() => onNavigateTab('practice')}
          className="group text-right bg-[#18161E] hover:bg-[#1F1C27] border border-white/10 hover:border-[#A238FF]/60 rounded-2xl p-5 transition-colors flex items-start gap-3.5 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-[#A238FF]/15 group-hover:bg-[#A238FF]/25 text-[#C884FF] flex items-center justify-center shrink-0 transition-colors">
            <Mic className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="text-sm font-bold text-white">ضبط و سنجش +۹۰</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              آنالیز گام، ریتم و تلفظ؛ امتیاز ۹۰+ مجوز ورود به رادیو نواست.
            </p>
          </div>
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.99 }}
          transition={{ duration: 0.18 }}
          onClick={() => onNavigateTab('karaoke')}
          className="group text-right bg-[#18161E] hover:bg-[#1F1C27] border border-white/10 hover:border-[#A238FF]/60 rounded-2xl p-5 transition-colors flex items-start gap-3.5 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-[#A238FF]/15 group-hover:bg-[#A238FF]/25 text-[#C884FF] flex items-center justify-center shrink-0 transition-colors">
            <Music2 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="text-sm font-bold text-white">استودیوی کارائوکه</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              آپلود آهنگ دلخواه، کاهش صدای خواننده و نمایش هم‌زمان شعر یا فایل LRC.
            </p>
          </div>
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.99 }}
          transition={{ duration: 0.18 }}
          onClick={() => onNavigateTab('instrument')}
          className="group text-right bg-[#18161E] hover:bg-[#1F1C27] border border-white/10 hover:border-[#A238FF]/60 rounded-2xl p-5 transition-colors flex items-start gap-3.5 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-[#A238FF]/15 group-hover:bg-[#A238FF]/25 text-[#C884FF] flex items-center justify-center shrink-0 transition-colors">
            <Wind className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="text-sm font-bold text-white">استودیوی ساز و موسیقی</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              ضبط نوازندگی با مترونوم و تیونر و ارزیابی کوک و ریتم توسط مربی ساز.
            </p>
          </div>
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ y: -3 }}
          whileTap={{ scale: 0.99 }}
          transition={{ duration: 0.18 }}
          onClick={() => onNavigateTab('radio')}
          className="group text-right bg-[#18161E] hover:bg-[#1F1C27] border border-white/10 hover:border-[#A238FF]/60 rounded-2xl p-5 transition-colors flex items-start gap-3.5 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-[#A238FF]/15 group-hover:bg-[#A238FF]/25 text-[#C884FF] flex items-center justify-center shrink-0 transition-colors">
            <Radio className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="text-sm font-bold text-white">رادیو منتخب (+۹۰)</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              شنیدن آثار برگزیده کاربران با امتیاز بالای ۹۰ و اشتراک در تلگرام.
            </p>
          </div>
        </motion.button>
      </div>
    </section>
  );
}
