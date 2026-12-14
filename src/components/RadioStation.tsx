import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, SkipForward, Disc, RadioTower, Award, Heart, Share2, Shuffle, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface RadioTrack {
  id: string;
  frequency: string;
  title: string;
  vocalist: string;
  category: 'singing' | 'voiceover' | 'podcast' | 'epic';
  farsiCategory: string;
  poemAuthor: string;
  duration: string;
  likes: number;
  coachReview: string;
  ambientFreq: number;
}

const CURATED_TRACKS: RadioTrack[] = [
  {
    id: 'radio-1',
    frequency: '۹۲.۴ FM',
    title: 'آواز ابوعطا - غزل حافظ شیرازی',
    vocalist: 'مریم یکتاپور (اصفهان)',
    category: 'singing',
    farsiCategory: 'آواز سنتی اصیل',
    poemAuthor: 'حافظ شیرازی',
    duration: '۳:۱۵',
    likes: 412,
    coachReview: 'تحریرهای غلت و چکشی فوق‌العاده در پرده بالا. اوج نفس‌گیری بیست ثانیه‌ای در بیت تخلص، الگوی دقیق آواز دشتی است.',
    ambientFreq: 330,
  },
  {
    id: 'radio-2',
    frequency: '۹۸.۸ FM',
    title: 'دکلمه «داروگ» نیما یوشیج',
    vocalist: 'پیمان حسینی',
    category: 'voiceover',
    farsiCategory: 'کلام معاصر',
    poemAuthor: 'نیما یوشیج',
    duration: '۲:۴۰',
    likes: 389,
    coachReview: 'رعایت عالی فاصله‌اندازی کلمات و آکسان‌گذاری. سکوت‌های میانی حس انتظار باران را به خوبی منتقل کرده است.',
    ambientFreq: 196,
  },
  {
    id: 'radio-3',
    frequency: '۱۰۴.۲ FM',
    title: 'شاهنامه‌خوانی - رستم و سهراب',
    vocalist: 'استاد علی‌اکبر زارعی (خراسان)',
    category: 'epic',
    farsiCategory: 'خوانش نقالی غرا',
    poemAuthor: 'ابوالقاسم فردوسی',
    duration: '۵:۱۰',
    likes: 567,
    coachReview: 'بهره‌گیری هوشمند از رزونانس سینه و تغییر بم به اوج برای القای فضای حماسی و روایت‌پردازی.',
    ambientFreq: 147,
  },
  {
    id: 'radio-4',
    frequency: '۸۷.۵ FM',
    title: 'پادکست کالبدشناسی سکوت - اپیزود سوم',
    vocalist: 'سارا رجبی',
    category: 'podcast',
    farsiCategory: 'دیالوگ صمیمی پادکست',
    poemAuthor: 'نگارش گروهی نوا',
    duration: '۴:۰۵',
    likes: 295,
    coachReview: 'بیان صمیمی بدون نویز تنفس روی میکروفون و مهار آرام بازدم در پایان جملات.',
    ambientFreq: 220,
  },
  {
    id: 'radio-5',
    frequency: '۱۰۷.۰ FM',
    title: 'تصنیف «مرغ سحر» در گام دشتی',
    vocalist: 'گروه هنرجویان رها',
    category: 'singing',
    farsiCategory: 'تصنیف‌خوانی هم‌سرایی',
    poemAuthor: 'ملک‌الشعرای بهار',
    duration: '۳:۵۰',
    likes: 620,
    coachReview: 'هماهنگی فرکانسی دقیق هم‌سرایی و تنظیم یکدست رزونانس سر در بندهای اوج.',
    ambientFreq: 294,
  },
];

const EQ_BAR_PATTERN = [28, 52, 74, 42, 88, 60, 96, 54, 78, 36, 66, 92, 48, 70, 40, 84, 58, 34];

export default function RadioStation() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isTuning, setIsTuning] = useState(false);
  const [likesCount, setLikesCount] = useState<Record<string, number>>({});
  const [hasLiked, setHasLiked] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const track = CURATED_TRACKS[currentIdx];
  const audioContextRef = useRef<AudioContext | null>(null);
  const activeNodesRef = useRef<{ stop: () => void; disconnect: () => void }[]>([]);
  const tuneTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const getAudioContext = (): AudioContext | null => {
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new AudioCtx();
      }
      if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume().catch(() => {});
      }
      return audioContextRef.current;
    } catch {
      return null;
    }
  };

  const stopAmbientSynth = () => {
    activeNodesRef.current.forEach((node) => {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    });
    activeNodesRef.current = [];
  };

  const startAmbientSynth = () => {
    stopAmbientSynth();
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(680, now);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.001, now);
      masterGain.gain.exponentialRampToValueAtTime(0.035, now + 0.6);

      filter.connect(masterGain);
      masterGain.connect(ctx.destination);

      // Gentle warm chord: root + perfect fifth
      const oscRoot = ctx.createOscillator();
      oscRoot.type = 'sine';
      oscRoot.frequency.setValueAtTime(track.ambientFreq, now);

      const oscFifth = ctx.createOscillator();
      oscFifth.type = 'triangle';
      oscFifth.frequency.setValueAtTime(track.ambientFreq * 1.5, now);

      const fifthGain = ctx.createGain();
      fifthGain.gain.setValueAtTime(0.35, now);

      oscRoot.connect(filter);
      oscFifth.connect(fifthGain);
      fifthGain.connect(filter);

      oscRoot.start(now);
      oscFifth.start(now);

      activeNodesRef.current = [oscRoot, oscFifth];
    } catch {
      // Browser blocked autoplay before user interaction
    }
  };

  useEffect(() => {
    if (isPlaying) {
      startAmbientSynth();
    } else {
      stopAmbientSynth();
    }
    return () => stopAmbientSynth();
  }, [isPlaying, currentIdx]);

  useEffect(() => {
    return () => {
      stopAmbientSynth();
      if (tuneTimeoutRef.current) clearTimeout(tuneTimeoutRef.current);
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, []);

  const togglePlay = () => {
    getAudioContext();
    setIsPlaying((prev) => !prev);
  };

  const handleRandomTune = () => {
    if (tuneTimeoutRef.current) clearTimeout(tuneTimeoutRef.current);
    setIsTuning(true);
    setIsPlaying(false);

    const ctx = getAudioContext();
    if (ctx) {
      try {
        const bufferSize = Math.floor(ctx.sampleRate * 0.35);
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const gain = ctx.createGain();
        gain.gain.value = 0.025;
        noise.connect(gain);
        gain.connect(ctx.destination);
        noise.start();
      } catch {
        // Ignore
      }
    }

    tuneTimeoutRef.current = setTimeout(() => {
      let nextIdx = currentIdx;
      while (nextIdx === currentIdx && CURATED_TRACKS.length > 1) {
        nextIdx = Math.floor(Math.random() * CURATED_TRACKS.length);
      }
      setCurrentIdx(nextIdx);
      setIsTuning(false);
      setIsPlaying(true);
    }, 850);
  };

  const handleNextTrack = () => {
    if (tuneTimeoutRef.current) clearTimeout(tuneTimeoutRef.current);
    setIsTuning(true);
    setIsPlaying(false);
    tuneTimeoutRef.current = setTimeout(() => {
      setCurrentIdx((prevIdx) => (prevIdx + 1) % CURATED_TRACKS.length);
      setIsTuning(false);
      setIsPlaying(true);
    }, 550);
  };

  const handleLike = (id: string, initialLikes: number) => {
    if (hasLiked[id]) {
      setHasLiked((prev) => ({ ...prev, [id]: false }));
      setLikesCount((prev) => ({ ...prev, [id]: (likesCount[id] ?? initialLikes) - 1 }));
    } else {
      setHasLiked((prev) => ({ ...prev, [id]: true }));
      setLikesCount((prev) => ({ ...prev, [id]: (likesCount[id] ?? initialLikes) + 1 }));
    }
  };

  const handleShare = async (trackId: string) => {
    const shareUrl = `${window.location.origin}/?station=${trackId}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `رادیو نوا - ${track.title}`,
          text: `${track.title} با اجرای ${track.vocalist}`,
          url: shareUrl,
        });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
      }
      setCopiedId(trackId);
      setTimeout(() => setCopiedId((prev) => (prev === trackId ? null : prev)), 2500);
    } catch {
      // Fallback if user cancelled share sheet or clipboard permission denied
      setCopiedId(trackId);
      setTimeout(() => setCopiedId((prev) => (prev === trackId ? null : prev)), 2500);
    }
  };

  const activeLikes = likesCount[track.id] ?? track.likes;
  const activeHasLiked = hasLiked[track.id] ?? false;

  return (
    <div id="nava-radio-station-workspace" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* LEFT: Curated Audio Console */}
      <div className="lg:col-span-6 bg-[#18161E] border border-white/10 rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden">
        <div className="space-y-4 text-right">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-semibold text-[#C884FF] flex items-center gap-1.5">
              <RadioTower className="w-4 h-4" />
              <span>تالار شنیداری هنرمندان</span>
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              NAVA BROADCAST FM
            </span>
          </div>

          <div className="space-y-1">
            <h3 className="text-base font-extrabold text-white">رادیو منتخب نوا</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              نمونه آثار برگزیده هنرجویان و گویندگان برای الهام‌گیری لحن، نفس‌گیری و ریتم اجرا.
            </p>
          </div>
        </div>

        {/* Tuner Display Card */}
        <div className="my-7 bg-[#0F0D13] border border-white/10 rounded-xl p-5 text-center space-y-4 relative overflow-hidden">
          <div className="absolute inset-x-0 bottom-0 h-12 opacity-25 flex items-end justify-center gap-1.5 px-6 pointer-events-none">
            {EQ_BAR_PATTERN.map((barHeight, i) => (
              <motion.div
                key={i}
                animate={
                  isPlaying
                    ? {
                        scaleY: [
                          0.25,
                          barHeight / 100,
                          Math.max(0.25, (barHeight / 100) * 0.45),
                          barHeight / 100,
                        ],
                      }
                    : { scaleY: 0.18 }
                }
                transition={
                  isPlaying
                    ? {
                        duration: 0.9 + (i % 4) * 0.2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: i * 0.05,
                      }
                    : { duration: 0.25 }
                }
                className="w-1 h-full bg-[#A238FF] rounded-t origin-bottom"
              />
            ))}
          </div>

          <div className="flex items-center justify-between font-mono text-[10px] text-slate-500 px-2">
            <span>SIGNAL: CLEAN</span>
            <span>REFERENCE TONE</span>
          </div>

          <div className="space-y-1 relative z-10 py-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={track.id + String(isTuning)}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.25 }}
              >
                {isTuning ? (
                  <span className="text-3xl font-black text-slate-500 font-mono tracking-wider italic">
                    TUNING...
                  </span>
                ) : (
                  <span className="text-4xl font-black text-[#C884FF] font-mono tracking-widest block">
                    {track.frequency}
                  </span>
                )}
              </motion.div>
            </AnimatePresence>

            <p className="text-xs font-bold text-slate-200 truncate tracking-wide mt-1 h-4">
              {!isTuning ? `${track.title} (${track.vocalist})` : 'جستجوی موج صوتی...'}
            </p>
          </div>

          <div className="border-t border-b border-white/10 py-1.5 relative select-none">
            <div className="h-1 bg-white/10 rounded relative">
              <div className="absolute inset-x-0 top-0 h-1 flex justify-between px-1 opacity-50">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="w-0.5 h-1 bg-slate-400" />
                ))}
              </div>
              <motion.div
                animate={{
                  left: isTuning ? '50%' : `${((currentIdx + 1) / CURATED_TRACKS.length) * 85}%`,
                }}
                transition={{ type: 'spring', damping: 18 }}
                className="absolute top-[-4px] w-1.5 h-3 bg-[#A238FF] rounded z-20"
              />
            </div>
          </div>
        </div>

        {/* Control Deck */}
        <div className="space-y-3">
          <div className="flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={handleRandomTune}
              disabled={isTuning}
              className="px-3.5 py-2.5 bg-[#0F0D13] hover:bg-white/5 border border-white/10 rounded-full transition text-slate-200 flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              title="انتخاب موج تصادفی"
            >
              <Shuffle className={`w-4 h-4 ${isTuning ? 'animate-spin text-[#C884FF]' : ''}`} />
              <span className="text-xs font-semibold">ایستگاه تصادفی</span>
            </button>

            <button
              type="button"
              onClick={togglePlay}
              disabled={isTuning}
              className={`p-4 rounded-full transition flex items-center justify-center cursor-pointer ${
                isPlaying
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-[#A238FF] hover:bg-[#8E24F0] text-white'
              }`}
              title={isPlaying ? 'توقف صدا' : 'پخش دیاپازون و موج مرجع'}
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-white stroke-none" /> : <Play className="w-5 h-5 fill-white stroke-none" />}
            </button>

            <button
              type="button"
              onClick={handleNextTrack}
              disabled={isTuning}
              className="p-3 bg-[#0F0D13] hover:bg-white/5 border border-white/10 rounded-full transition text-slate-200 cursor-pointer"
              title="ایستگاه بعدی"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <p className="text-[11px] text-slate-400 text-center leading-normal">
            پخش هم‌اکنون صدای آکورد مرجع گام (Web Audio) را برای تنظیم گوش و دیاپازون پخش می‌کند.
          </p>
        </div>
      </div>

      {/* RIGHT: Track Details & Coach Feedback */}
      <div className="lg:col-span-6 bg-[#18161E] border border-white/10 rounded-2xl p-6 flex flex-col justify-between">
        <div className="space-y-5 text-right">
          <div className="border-b border-white/10 pb-4">
            <span className="text-xs text-slate-400">مشخصات اجرایی اثر</span>
            <h4 className="text-sm font-bold text-white mt-1 flex items-center gap-2 justify-start">
              <Disc className={`w-4 h-4 text-[#C884FF] ${isPlaying ? 'animate-spin' : ''}`} />
              <span>{track.title}</span>
            </h4>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-[#0F0D13] p-3.5 rounded-xl border border-white/10">
              <span className="text-[11px] text-slate-400 block">صداپیشه:</span>
              <span className="font-bold text-white mt-1 block">{track.vocalist}</span>
            </div>
            <div className="bg-[#0F0D13] p-3.5 rounded-xl border border-white/10">
              <span className="text-[11px] text-slate-400 block">ژانر طنین:</span>
              <span className="font-bold text-[#C884FF] mt-1 block">{track.farsiCategory}</span>
            </div>
            <div className="bg-[#0F0D13] p-3.5 rounded-xl border border-white/10">
              <span className="text-[11px] text-slate-400 block">اثر مرجع:</span>
              <span className="font-bold text-white mt-1 block">{track.poemAuthor}</span>
            </div>
            <div className="bg-[#0F0D13] p-3.5 rounded-xl border border-white/10">
              <span className="text-[11px] text-slate-400 block">فرکانس دیاپازون پایه:</span>
              <span className="font-mono text-[#C884FF] mt-1 block tabular-nums">{track.ambientFreq} Hz</span>
            </div>
          </div>

          <div className="bg-[#A238FF]/10 border border-[#A238FF]/25 p-4 rounded-xl space-y-2">
            <div className="flex items-center gap-2 justify-start">
              <Award className="w-4 h-4 text-[#C884FF]" />
              <span className="text-xs font-bold text-[#C884FF]">تحلیل فنی شورای مربیان</span>
            </div>
            <p className="text-xs text-slate-200 leading-loose text-right">
              {track.coachReview}
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-white/10 pt-4 text-xs font-semibold">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleLike(track.id, track.likes)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full transition border cursor-pointer ${
                  activeHasLiked
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                    : 'bg-[#0F0D13] border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${activeHasLiked ? 'fill-rose-500 stroke-none' : ''}`} />
                <span className="tabular-nums">{activeLikes} پسند</span>
              </button>

              <button
                type="button"
                onClick={() => handleShare(track.id)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#0F0D13] border border-white/10 text-slate-300 hover:border-white/25 transition cursor-pointer"
              >
                {copiedId === track.id ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">لینک کپی شد</span>
                  </>
                ) : (
                  <>
                    <Share2 className="w-3.5 h-3.5" />
                    <span>اشتراک‌گذاری</span>
                  </>
                )}
              </button>
            </div>

            <span className="text-xs text-slate-400 font-mono tabular-nums">{track.duration}</span>
          </div>
        </div>

        <div className="mt-6 text-slate-400 text-right text-xs leading-relaxed">
          صدای شما هم می‌تواند اینجا معرفی شود؛ در چالش هفتگی شرکت کنید و رکورد خود را ثبت نمایید.
        </div>
      </div>
    </div>
  );
}
