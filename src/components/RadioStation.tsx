import React, { useState, useEffect, useRef } from 'react';
import { Radio, Play, Pause, SkipForward, Volume2, Sparkles, Disc, RadioTower, Award, Heart, Share2, Shuffle } from 'lucide-react';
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
  ambientFreq: number; // Hz for synthesizer vibe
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
    coachReview: 'تحریرهای غلت و چکشی فوق‌العاده در پرده بالا. اوج نفس‌گیری بیست ثانیه‌ای در بیت تخلص، الگوی بی‌نقص آواز دشتی است.',
    ambientFreq: 330 // E4 note
  },
  {
    id: 'radio-2',
    frequency: '۹۸.۸ FM',
    title: 'دکلمه غزل «داروگ» نیما یوشیج',
    vocalist: 'پیمان حسینی',
    category: 'voiceover',
    farsiCategory: 'کلام معاصر (نوستالژی)',
    poemAuthor: 'نیما یوشیج',
    duration: '۲:۴۰',
    likes: 389,
    coachReview: 'رعایت عالی فاصله‌اندازی کلمات (آکسان‌گذاری). سکوت‌های میانی حس اضطراب کویر و باران را به خوبی زنده کرده است.',
    ambientFreq: 110 // Low A2 voice hum
  },
  {
    id: 'radio-3',
    frequency: '۱۰۴.۲ FM',
    title: 'شاهنامه خوانی - تراژدی رستم و سهراب',
    vocalist: 'استاد علی‌اکبر زارعی (خراسان)',
    category: 'epic',
    farsiCategory: 'خوانش نقالی غرا',
    poemAuthor: 'ابوالقاسم فردوسی',
    duration: '۵:۱۰',
    likes: 567,
    coachReview: 'استفاده عالی از تشدیدهای گلویی (Vocal Fry) برای تجسم خشم پهلوانان با تغییر ارادی بم به اوج طنین سینه.',
    ambientFreq: 150 // Bold low resonance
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
    coachReview: 'بیان کاملاً صمیمی بدون فوت نویز میکروفون. مهار بی‌نظیر بازدم کوتاه انتهای جملات جهت القای آرامش استودیویی.',
    ambientFreq: 220 // Soft A3
  },
  {
    id: 'radio-5',
    frequency: '۱۰۷.۰ FM',
    title: 'تصنیف قدیمی «مرغ سحر» روی گام دشتی',
    vocalist: 'گروه هنرجویان رها',
    category: 'singing',
    farsiCategory: 'تصنیف‌خوانی هم‌سرایی',
    poemAuthor: 'ملک‌الشعرای بهار',
    duration: '۳:۵۰',
    likes: 620,
    coachReview: 'هماهنگی فرکانسی بی‌نظیر چند صدایی بدون ایجاد تداخل موجی. حنجره‌ها کاملاً در جایگاه رزونانس سر تنظیم شده‌اند.',
    ambientFreq: 294 // D4
  }
];

export default function RadioStation() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isTuning, setIsTuning] = useState(false);
  const [likesCount, setLikesCount] = useState<Record<string, number>>({});
  const [hasLiked, setHasLiked] = useState<Record<string, boolean>>({});

  const track = CURATED_TRACKS[currentIdx];
  const audioContextRef = useRef<AudioContext | null>(null);
  const oscillatorNodeRef = useRef<OscillatorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);

  // Initialize and clean up synthesizer sound (real physical low drone representation)
  const stopAmbientSynth = () => {
    if (oscillatorNodeRef.current) {
      try {
        oscillatorNodeRef.current.stop();
        oscillatorNodeRef.current.disconnect();
      } catch (e) {}
      oscillatorNodeRef.current = null;
    }
  };

  const startAmbientSynth = () => {
    stopAmbientSynth();
    if (!isPlaying) return;

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      // Use warm triangle or sine to simulate distant peaceful sub-bass hum
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(track.ambientFreq, ctx.currentTime);
      
      // Subtly modulate frequency to simulate an antique radio vibe
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 3.5; // hertz
      lfoGain.gain.value = 1.2; // fluctuate volume/frequency slightly
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start();

      osc.connect(gain);
      gain.connect(ctx.destination);
      
      // Keep it very soft to act as a real elegant backdrop
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.02, ctx.currentTime + 1.0);

      osc.start();
      oscillatorNodeRef.current = osc;
      gainNodeRef.current = gain;
    } catch (e) {
      console.warn("Audio Context init blocked or delayed by browser", e);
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

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const handleRandomTune = () => {
    setIsTuning(true);
    setIsPlaying(false);
    
    // Simulate radio cosmic tuning noise
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const bufferSize = ctx.sampleRate * 0.5; // half second white noise
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const gain = ctx.createGain();
      gain.gain.value = 0.03; // low static noise
      noise.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch (e) {}

    setTimeout(() => {
      let nextIdx = currentIdx;
      while (nextIdx === currentIdx && CURATED_TRACKS.length > 1) {
        nextIdx = Math.floor(Math.random() * CURATED_TRACKS.length);
      }
      setCurrentIdx(nextIdx);
      setIsTuning(false);
      setIsPlaying(true);
    }, 1200);
  };

  const handleNextTrack = () => {
    setIsTuning(true);
    setIsPlaying(false);
    setTimeout(() => {
      setCurrentIdx((prevIdx) => (prevIdx + 1) % CURATED_TRACKS.length);
      setIsTuning(false);
      setIsPlaying(true);
    }, 800);
  };

  const handleLike = (id: string, initialLikes: number) => {
    if (hasLiked[id]) {
      setHasLiked(prev => ({ ...prev, [id]: false }));
      setLikesCount(prev => ({ ...prev, [id]: (likesCount[id] ?? initialLikes) - 1 }));
    } else {
      setHasLiked(prev => ({ ...prev, [id]: true }));
      setLikesCount(prev => ({ ...prev, [id]: (likesCount[id] ?? initialLikes) + 1 }));
    }
  };

  const activeLikes = likesCount[track.id] ?? track.likes;
  const activeHasLiked = hasLiked[track.id] ?? false;

  return (
    <div id="nava-radio-station-workspace" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      
      {/* LEFT: Curated Audio Console Vibe (Fills 6 cols) */}
      <div className="lg:col-span-6 bg-gradient-to-br from-slate-900 to-slate-950 border border-slate-850 rounded-2xl p-6 shadow-2xl flex flex-col justify-between relative overflow-hidden">
        
        {/* Glow styling elements */}
        <div className="absolute top-0 right-0 w-44 h-44 bg-indigo-500/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-44 h-44 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>

        {/* Console Header */}
        <div className="space-y-4 text-right">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-500 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-full flex items-center space-x-1.5 space-x-reverse animate-pulse">
              <RadioTower className="w-3.5 h-3.5" />
              <span>پخش زنده تالار هنرمندان</span>
            </span>
            <div className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded border border-indigo-500/20">
              NAVA BROADCAST FM
            </div>
          </div>

          <div className="space-y-1">
            <h3 className="text-md font-extrabold text-slate-100">رادیو ملی نوا مربی</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              صدای برگزیده همکاران و برترین هنرجویان آکادمی. کارهای این تالار به صورت رندوم با تایید هیئت اساتید صوتی نوا بارگذاری شده‌اند تا الهام‌بخش پیشرفت حنجره شما باشند.
            </p>
          </div>
        </div>

        {/* Vintage Styled Tuner Display Card */}
        <div className="my-8 bg-slate-950 border border-slate-800 rounded-xl p-5 text-center space-y-4 relative overflow-hidden">
          
          {/* Wave Grid Background Decoration pattern */}
          <div className="absolute inset-x-0 bottom-0 h-10 opacity-15 flex items-end justify-center space-x-1.5 px-6 pointer-events-none">
            {Array.from({ length: 18 }).map((_, i) => (
              <div 
                key={i} 
                className="w-1 bg-amber-500 rounded-t"
                style={{ 
                  height: isPlaying ? `${Math.floor(Math.random() * 80 + 20)}%` : '8px',
                  transition: 'height 0.2s ease-in-out'
                }}
              />
            ))}
          </div>

          <div className="flex items-center justify-between font-mono text-[10px] text-slate-500 px-2">
            <span>SIGNAL: STRONG</span>
            <span>STEREO BROADCAST</span>
          </div>

          {/* Central Digital Station LED screen */}
          <div className="space-y-1 relative z-10 py-2">
            <AnimatePresence mode="wait">
              <motion.div
                key={track.id + isTuning}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.3 }}
              >
                {isTuning ? (
                  <span className="text-3xl font-black text-slate-600 font-mono tracking-wider animate-pulse italic">
                    TUNING...
                  </span>
                ) : (
                  <span className="text-4xl font-black text-amber-500 font-mono tracking-widest block drop-shadow-[0_0_10px_rgba(245,158,11,0.25)]">
                    {track.frequency}
                  </span>
                )}
              </motion.div>
            </AnimatePresence>
            
            <p className="text-xs font-bold text-slate-300 truncate tracking-wide mt-1 h-4">
              {!isTuning ? `${track.title} (${track.vocalist})` : 'جستجوی امواج صوتی تمیز...'}
            </p>
          </div>

          {/* Sliding Dial Ruler Indicator */}
          <div className="border-t border-b border-slate-850 py-1.5 relative select-none">
            <div className="h-1 bg-slate-900 rounded relative">
              {/* Scale Tick marks */}
              <div className="absolute inset-x-0 top-0 h-1 flex justify-between px-1 opacity-40">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div key={i} className="w-0.5 h-1 bg-slate-400" />
                ))}
              </div>
              {/* Tuner Pin Indicator */}
              <motion.div 
                animate={{ 
                  left: isTuning ? `${Math.floor(Math.random() * 70 + 15)}%` : `${((currentIdx + 1) / CURATED_TRACKS.length) * 85}%` 
                }}
                transition={{ type: 'spring', damping: 15 }}
                className="absolute top-[-4px] w-1.5 h-3 bg-red-500 shadow-md shadow-red-500/20 rounded z-20"
              />
            </div>
          </div>

        </div>

        {/* Live Audio Console Control Deck buttons */}
        <div className="space-y-4">
          <div className="flex items-center justify-center space-x-4 space-x-reverse">
            
            <button
              onClick={handleRandomTune}
              disabled={isTuning}
              className="p-3 bg-slate-900 hover:bg-slate-850 border border-slate-800 rounded-xl transition text-slate-300 flex items-center justify-center space-x-1.5 space-x-reverse"
              title="دکمه اسکن فرکانس رندوم"
            >
              <Shuffle className={`w-4 h-4 ${isTuning ? 'animate-spin text-amber-500' : ''}`} />
              <span className="text-[10px] font-bold">فرکانس یاب تصادفی</span>
            </button>

            <button
              onClick={togglePlay}
              disabled={isTuning}
              className={`p-4 rounded-full transition shadow-lg flex items-center justify-center ${
                isPlaying 
                  ? 'bg-rose-600 hover:bg-rose-500 text-slate-100 shadow-rose-600/10' 
                  : 'bg-indigo-600 hover:bg-indigo-500 text-slate-100 shadow-indigo-600/15'
              }`}
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-slate-100 stroke-none" /> : <Play className="w-5 h-5 fill-slate-100 stroke-none" />}
            </button>

            <button
              onClick={handleNextTrack}
              disabled={isTuning}
              className="p-3 bg-slate-900 hover:bg-slate-850 border border-slate-800 rounded-xl transition text-slate-300"
              title="فرکانس بعدی"
            >
              <SkipForward className="w-4 h-4" />
            </button>

          </div>

          <p className="text-[9px] text-slate-500 text-center leading-normal">
            * دکمه کنترل پخش زنگ ملایم حنجره (موج آنالوگ) را فعال و غیرفعال می‌سازد. به عنوان یک نمونه صوتی با استفاده از Web Audio API نواخته می‌شود.
          </p>
        </div>

      </div>

      {/* RIGHT: Selected Track Details & Coach Feedback (Fills 6 cols) */}
      <div className="lg:col-span-6 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col justify-between">
        
        <div className="space-y-5 text-right">
          
          <div className="border-b border-slate-850 pb-4">
            <span className="text-[10px] font-mono font-medium text-slate-400">شناسنامه و مشخصات اجرایی اثر</span>
            <h4 className="text-sm font-bold text-slate-100 mt-1 flex items-center space-x-2 space-x-reverse justify-end">
              <span>{track.title}</span>
              <Disc className={`w-4 h-4 text-indigo-400 ${isPlaying ? 'animate-spin' : ''}`} />
            </h4>
          </div>

          {/* Info table Grid layout */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-900">
              <span className="text-[10px] text-slate-500 block">صداپیشه و خاستگاه:</span>
              <span className="font-bold text-slate-200 mt-1 block">{track.vocalist}</span>
            </div>
            <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-900">
              <span className="text-[10px] text-slate-500 block">ژانر طنین:</span>
              <span className="font-bold text-indigo-400 mt-1 block">{track.farsiCategory}</span>
            </div>
            <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-900">
              <span className="text-[10px] text-slate-500 block">شعر / اثر مرجع:</span>
              <span className="font-bold text-slate-200 mt-1 block">{track.poemAuthor}</span>
            </div>
            <div className="bg-slate-950/60 p-3 rounded-lg border border-slate-900">
              <span className="text-[10px] text-slate-500 block">محدوده طول موج:</span>
              <span className="font-mono text-amber-500 mt-1 block">{track.ambientFreq} Hz</span>
            </div>
          </div>

          {/* Professional Coach critique panel */}
          <div className="bg-indigo-950/20 border border-indigo-500/10 p-4 rounded-xl space-y-2">
            <div className="flex items-center space-x-2 space-x-reverse justify-end">
              <span className="text-[10px] font-bold text-indigo-400">تحلیل فنی و ارزش‌گذاری شورای مربیان</span>
              <Award className="w-4 h-4 text-indigo-400" />
            </div>
            <p className="text-xs text-slate-300 leading-loose text-justify font-serif">
              {track.coachReview}
            </p>
          </div>

          {/* Social actions for mock interaction */}
          <div className="flex items-center justify-between border-t border-slate-850 pt-4 text-xs font-semibold">
            <div className="flex items-center space-x-3 space-x-reverse">
              <button
                onClick={() => handleLike(track.id, track.likes)}
                className={`flex items-center space-x-1.5 space-x-reverse px-3 py-1.5 rounded-lg transition border ${
                  activeHasLiked 
                    ? 'bg-rose-500/10 border-rose-500/35 text-rose-400' 
                    : 'bg-slate-950/50 border-slate-850 text-slate-400 hover:text-slate-300'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${activeHasLiked ? 'fill-rose-500 stroke-none' : ''}`} />
                <span>{activeLikes} پسند</span>
              </button>
              
              <button
                className="flex items-center space-x-1.5 space-x-reverse px-3 py-1.5 rounded-lg bg-slate-950/50 border border-slate-850 text-slate-400 hover:text-slate-300 transition"
                onClick={() => alert(`پیوند رادیو تالار نوا برای اشتراک‌گذاری: fm.nava.ir/station?track=${track.id}`)}
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>اشتراک‌گذاری فرکانس</span>
              </button>
            </div>

            <span className="text-[10px] text-slate-500 font-mono">DUR: {track.duration}</span>
          </div>

        </div>

        <div className="mt-6 text-slate-500 text-right text-[10px] leading-relaxed">
          🏆 حنجره طلایی شما هم می‌تونه اینجه پخش بشه! با شرکت در چالش‌های هفتگی و مربی خصوصی، آثار ضبط شده ممتازی ارسال بفرمایید.
        </div>

      </div>

    </div>
  );
}
