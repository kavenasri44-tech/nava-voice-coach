import React, { useState } from 'react';
import { Mic, ArrowUpLeft, Radio, Music2, Feather, SlidersHorizontal } from 'lucide-react';
import { motion } from 'motion/react';
import NavaLogo from './NavaLogo';
import heroSalonImg from '../assets/images/hero_poetic_studio_1797749513569.jpg';
import poetryDivanImg from '../assets/images/card_poetry_divan_1797749512686.jpg';
import instrumentSunsetImg from '../assets/images/card_instrument_sunset_1797749513945.jpg';
import radioMoonlightImg from '../assets/images/card_radio_moonlight_1797749514511.jpg';
import karaokeLightsImg from '../assets/images/card_karaoke_lights_1797749513726.jpg';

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
    label: 'آواز و تحریر',
    subtitle: 'نرم، احساسی و کوک‌پذیر',
    freq: '440 Hz',
    duration: 1.7,
    heights: [38, 66, 92, 54, 98, 76, 100, 70, 90, 52, 82, 56],
  },
  voiceover: {
    label: 'شعر و دکلمه',
    subtitle: 'مکث شاعرانه و گرمای لحن',
    freq: '196 Hz',
    duration: 2.1,
    heights: [32, 54, 78, 62, 88, 94, 72, 84, 58, 74, 48, 42],
  },
  podcast: {
    label: 'گفتگوی صمیمی',
    subtitle: 'آرام، نزدیک و نفس‌دار',
    freq: '220 Hz',
    duration: 1.6,
    heights: [46, 74, 62, 86, 70, 92, 82, 66, 94, 60, 78, 52],
  },
};

interface QuickCardDef {
  id: 'practice' | 'karaoke' | 'instrument' | 'radio';
  title: string;
  subtitle: string;
  kicker: string;
  image: string;
  alt: string;
  icon: React.ReactNode;
  fallbackGradient: string;
}

const QUICK_CARDS: QuickCardDef[] = [
  {
    id: 'practice',
    title: 'ضبط و شعرخوانی',
    subtitle: 'صدایت را با لطافت بسنج؛ اجراهای بالای ۹۰ روی آنتن رادیو می‌روند.',
    kicker: 'دیوان و بیان',
    image: poetryDivanImg,
    alt: 'دیوان شعر فارسی کنار شمع روشن و گلبرگ‌های رز',
    icon: <Feather className="w-4 h-4 text-[#E9BE82]" />,
    fallbackGradient: 'from-[#3A1F33] via-[#241528] to-[#160F1C]',
  },
  {
    id: 'karaoke',
    title: 'استودیوی کارائوکه',
    subtitle: 'با آهنگ دلخواهت بخوان، شعر را هم‌زمان ببین و لذت ببر.',
    kicker: 'صحنه‌ی صمیمی',
    image: karaokeLightsImg,
    alt: 'میکروفون ایستاده در صحنه‌ای دنج با نورپردازی طلایی و شمع',
    icon: <Music2 className="w-4 h-4 text-[#F0B6C2]" />,
    fallbackGradient: 'from-[#422334] via-[#261729] to-[#160F1C]',
  },
  {
    id: 'instrument',
    title: 'استودیوی ساز و موسیقی',
    subtitle: 'بنواز، کوک و ریتمت را بشناس و از مربی ساز راهنمایی بگیر.',
    kicker: 'تار، سه‌تار و گیتار',
    image: instrumentSunsetImg,
    alt: 'سه‌تار و گیتار چوبی زیر نور گرم غروب',
    icon: <SlidersHorizontal className="w-4 h-4 text-[#E9BE82]" />,
    fallbackGradient: 'from-[#3D2520] via-[#271828] to-[#160F1C]',
  },
  {
    id: 'radio',
    title: 'رادیو شبانه نوا',
    subtitle: 'آوای گرمِ برگزیدگان را زیر نور مهتاب بشنو و با دوستانت به اشتراک بگذار.',
    kicker: 'آثار برگزیده +۹۰',
    image: radioMoonlightImg,
    alt: 'رادیو قدیمی روشن و میکروفون روی ایوان مشرف به باغ ایرانی در شب مهتابی',
    icon: <Radio className="w-4 h-4 text-[#F0B6C2]" />,
    fallbackGradient: 'from-[#28213E] via-[#20162B] to-[#160F1C]',
  },
];

export default function BrandShowcase({
  onStartPractice,
  onNavigateTab,
  stats,
}: BrandShowcaseProps) {
  const [preset, setPreset] = useState<StudioPresetKey>('singing');
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [failedCards, setFailedCards] = useState<Record<string, boolean>>({});

  const activePreset = STUDIO_PRESETS[preset];

  return (
    <section aria-label="معرفی نوا" className="space-y-6">
      {/* CINEMATIC POETIC TWILIGHT HERO */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative overflow-hidden rounded-[2rem] border border-[#F3E6DA]/14 bg-[#221729] min-h-[420px] flex items-center"
      >
        {/* Full-bleed atmospheric photograph */}
        {!heroImgFailed && (
          <img
            src={heroSalonImg}
            alt="محفل شاعرانه و استودیوی گرم موسیقی نوا با شمع، گل رز و میکروفون کلاسیک"
            referrerPolicy="no-referrer"
            fetchPriority="high"
            decoding="async"
            onError={() => setHeroImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
          />
        )}

        {/* Measured warm plum-to-transparent contrast scrim for WCAG AA legibility */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-l from-[#140D19]/92 via-[#191021]/76 to-[#1A1123]/55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#160F1C]/88 via-transparent to-[#160F1C]/35"
        />

        {/* Soft glowing amber top hairline */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-[#E9BE82]/60 to-transparent"
        />

        <div className="relative z-10 w-full px-6 py-10 sm:px-10 md:px-12 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Right: Poetic Headline & Friendly Invitation */}
          <div className="lg:col-span-7 space-y-5 text-right">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#E9BE82]">
              <span>خانه گرمِ شعر، آواز و موسیقی</span>
              <span aria-hidden="true" className="text-[#F3E6DA]/40">·</span>
              <span className="text-[#F0B6C2]">همراهی صمیمی با صدایت</span>
            </div>

            <h1 className="font-poem text-4xl sm:text-5xl md:text-[3.5rem] font-bold text-[#FAF3EA] leading-[1.28] text-balance max-w-xl drop-shadow-sm">
              تنها نواست که می‌ماند.
            </h1>

            <p className="text-sm sm:text-base text-[#ECE1E8]/90 leading-[1.9] max-w-xl">
              اینجا جایی‌ست برای شنیده شدنِ احساس تو؛ با خیال راحت بخوان، دکلمه کن یا بنواز و با بازخورد مهربانانه و دقیقِ مربیان هوشمند، رنگ و لطافت صدایت را کشف کن.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                transition={{ duration: 0.16 }}
                onClick={onStartPractice}
                className="bg-gradient-to-l from-[#B84A69] to-[#C25474] hover:from-[#E2859B] hover:to-[#B84A69] text-[#FAF3EA] font-bold text-sm px-7 py-3 rounded-full transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-lg shadow-[#B84A69]/25"
              >
                <Mic className="w-4 h-4" />
                <span>شروع دلنشینِ ضبط</span>
                <ArrowUpLeft className="w-4 h-4" />
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                transition={{ duration: 0.16 }}
                onClick={() => onNavigateTab('karaoke')}
                className="bg-[#160F1C]/65 hover:bg-[#2A1C32]/85 backdrop-blur-sm border border-[#F3E6DA]/25 hover:border-[#E9BE82]/60 text-[#FAF3EA] text-sm font-semibold px-6 py-3 rounded-full transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Music2 className="w-4 h-4 text-[#E9BE82]" />
                <span>هم‌خوانی با آهنگ دلخواه</span>
              </motion.button>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2 text-xs text-[#D8CAD6]">
              <span className="inline-flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 text-[#E9BE82] shrink-0" />
                <span>اجراهای بالای ۹۰، پس از تأیید با نام خودت روی آنتن <strong className="text-[#FAF3EA]">رادیو نوا</strong> پخش می‌شوند</span>
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab('radio')}
                className="font-bold text-[#F0B6C2] hover:text-[#E9BE82] underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                شنیدن رادیو ←
              </button>
            </div>
          </div>

          {/* Left: Intimate Candlelit Living Soundwave Card */}
          <div className="lg:col-span-5 flex items-center justify-center lg:justify-end">
            <div className="nava-float w-full max-w-sm bg-[#160F1C]/82 backdrop-blur-md border border-[#F3E6DA]/18 rounded-3xl p-6 space-y-5 shadow-2xl shadow-black/40">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <NavaLogo size="md" />
                  <div className="text-right">
                    <div className="font-poem text-lg font-bold text-[#FAF3EA] leading-tight">
                      خلوتِ نوا
                    </div>
                    <div className="text-xs text-[#B9A7B8]">{activePreset.subtitle}</div>
                  </div>
                </div>
                <span className="text-xs font-mono text-[#E9BE82] tabular-nums">
                  {activePreset.freq}
                </span>
              </div>

              {/* Mood / Voice Preset Switcher */}
              <div className="grid grid-cols-3 gap-1 bg-[#221729]/90 p-1 rounded-full border border-[#F3E6DA]/12">
                {(Object.keys(STUDIO_PRESETS) as StudioPresetKey[]).map((key) => {
                  const isActive = preset === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPreset(key)}
                      className={`relative py-1.5 px-2 rounded-full text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        isActive ? 'text-[#FAF3EA]' : 'text-[#B9A7B8] hover:text-[#FAF3EA]'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="heroPresetPill"
                          transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                          className="absolute inset-0 rounded-full bg-gradient-to-l from-[#B84A69] to-[#B65678]"
                        />
                      )}
                      <span className="relative z-10">{STUDIO_PRESETS[key].label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Warm candlelit rose-gold reactive equalizer */}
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
                  const minScale = Math.max(0.3, (baseHeight / 100) * 0.44);
                  const maxScale = Math.min(1.0, (baseHeight / 100) * hoverBoost);

                  return (
                    <motion.div
                      key={`${preset}-${idx}`}
                      onMouseEnter={() => setHoveredBar(idx)}
                      animate={{
                        scaleY: [
                          minScale,
                          maxScale,
                          Math.max(minScale, maxScale * 0.66),
                          maxScale * 0.92,
                          minScale,
                        ],
                      }}
                      transition={{
                        duration: activePreset.duration + (idx % 4) * 0.24,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: idx * 0.08,
                      }}
                      className="flex-1 h-full rounded-full origin-bottom"
                      style={{
                        background:
                          idx % 3 === 0
                            ? 'linear-gradient(to top, #E9BE82, #FAF3EA)'
                            : idx % 2 === 0
                              ? 'linear-gradient(to top, #9B4C6B, #E2859B)'
                              : 'linear-gradient(to top, #5B3868, #C9A4EB)',
                      }}
                    />
                  );
                })}
              </div>

              {stats && stats.count > 0 ? (
                <div className="grid grid-cols-3 gap-3 border-t border-[#F3E6DA]/12 pt-4 text-right">
                  <div>
                    <div className="text-sm font-bold text-[#E9BE82] tabular-nums">
                      {stats.bestScore}%
                    </div>
                    <div className="text-[11px] text-[#B9A7B8]">بهترین امتیاز</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#FAF3EA] tabular-nums">
                      {stats.lastScore}%
                    </div>
                    <div className="text-[11px] text-[#B9A7B8]">آخرین نوا</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#F0B6C2] tabular-nums">
                      {stats.count}
                    </div>
                    <div className="text-[11px] text-[#B9A7B8]">یادگار ثبت‌شده</div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3 border-t border-[#F3E6DA]/12 pt-4 text-right">
                  <div>
                    <div className="text-sm font-bold text-[#E9BE82] tabular-nums">۴ محور</div>
                    <div className="text-[11px] text-[#B9A7B8]">تحلیل لطیف</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#FAF3EA] tabular-nums">۴ مربی</div>
                    <div className="text-[11px] text-[#B9A7B8]">آواز، شعر و ساز</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#F0B6C2]">همیشه رایگان</div>
                    <div className="text-[11px] text-[#B9A7B8]">با عشق به صدا</div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.div>

      {/* 4 ROMANTIC PHOTO-DRIVEN QUICK ENTRY ROOMS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {QUICK_CARDS.map((card, i) => (
          <motion.button
            key={card.id}
            type="button"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 * i, ease: [0.16, 1, 0.3, 1] }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.99 }}
            onClick={() => onNavigateTab(card.id)}
            className="group relative h-52 rounded-3xl overflow-hidden text-right border border-[#F3E6DA]/14 hover:border-[#E9BE82]/55 transition-colors cursor-pointer bg-[#221729]"
          >
            {!failedCards[card.id] ? (
              <img
                src={card.image}
                alt={card.alt}
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                onError={() =>
                  setFailedCards((prev) => ({ ...prev, [card.id]: true }))
                }
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
              />
            ) : (
              <div className={`absolute inset-0 bg-gradient-to-br ${card.fallbackGradient}`} />
            )}

            {/* Measured contrast scrim */}
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#130C18]/94 via-[#181020]/58 to-[#160F1C]/20 group-hover:via-[#181020]/45 transition-colors duration-300"
            />

            <div className="relative z-10 h-full p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#E9BE82] tracking-wide">
                  {card.kicker}
                </span>
                <span className="w-8 h-8 rounded-full bg-[#160F1C]/65 backdrop-blur-sm border border-[#F3E6DA]/20 flex items-center justify-center shrink-0">
                  {card.icon}
                </span>
              </div>

              <div className="space-y-1.5">
                <h2 className="font-poem text-xl font-bold text-[#FAF3EA] leading-tight">
                  {card.title}
                </h2>
                <p className="text-xs text-[#ECE1E8]/85 leading-relaxed line-clamp-2">
                  {card.subtitle}
                </p>
              </div>
            </div>
          </motion.button>
        ))}
      </div>
    </section>
  );
}
