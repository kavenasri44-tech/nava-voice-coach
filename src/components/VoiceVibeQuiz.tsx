import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Download, Share2, Check, RefreshCw, Sparkles } from 'lucide-react';
import { VOICE_VIBE_ARCHETYPES, VoiceVibeArchetype } from '../data/hafezData';
import {
  analyzeAudioFingerprint,
  CardFormat,
  downloadCanvasPng,
  matchVibeFromAcoustics,
  renderVoiceVibePoster,
  waitFontsReady,
} from '../utils/audioArtAnalyzer';

interface MoodQuestion {
  q: string;
  options: Array<{ label: string; w: number; b: number; d: number; e: number }>;
}

const QUESTIONS: MoodQuestion[] = [
  {
    q: 'اگر صدایت یک زمان از شبانه‌روز بود، کدام بود؟',
    options: [
      { label: 'سحرِ روشن و تازه', w: 0.4, b: 0.72, d: 0.55, e: 0.65 },
      { label: 'غروبِ پاییزی و بارانی', w: 0.72, b: 0.35, d: 0.42, e: 0.35 },
      { label: 'شبِ مهتابی و آرام', w: 0.78, b: 0.4, d: 0.38, e: 0.38 },
      { label: 'نیمه‌شبِ قصه‌گو و دنج', w: 0.68, b: 0.46, d: 0.56, e: 0.58 },
    ],
  },
  {
    q: 'وقتی شعر می‌خوانی، بیشتر به چه چیزی تکیه می‌کنی؟',
    options: [
      { label: 'مکث‌های لطیف و زمزمه‌وار', w: 0.75, b: 0.35, d: 0.35, e: 0.3 },
      { label: 'حرارت و طنینِ رسای صدا', w: 0.65, b: 0.48, d: 0.62, e: 0.68 },
      { label: 'ریتمِ خوش‌آهنگ و شاداب', w: 0.44, b: 0.68, d: 0.7, e: 0.62 },
      { label: 'حس و عمقِ واژه‌ها', w: 0.66, b: 0.45, d: 0.5, e: 0.48 },
    ],
  },
  {
    q: 'کدام ساز بیشتر به روحیه‌ات نزدیک است؟',
    options: [
      { label: 'سه‌تار و ویولن', w: 0.72, b: 0.45, d: 0.48, e: 0.42 },
      { label: 'پیانو و کمانچه', w: 0.65, b: 0.38, d: 0.46, e: 0.38 },
      { label: 'گیتار و سنتور', w: 0.45, b: 0.7, d: 0.6, e: 0.64 },
      { label: 'عود و تار', w: 0.74, b: 0.42, d: 0.58, e: 0.6 },
    ],
  },
];

interface VoiceVibeQuizProps {
  defaultName?: string;
  onShareBonus?: () => void;
}

export default function VoiceVibeQuiz({
  defaultName = '',
  onShareBonus,
}: VoiceVibeQuizProps) {
  const [displayName, setDisplayName] = useState(defaultName);
  const [step, setStep] = useState(0);
  const [scores, setScores] = useState<{ w: number; b: number; d: number; e: number }>({
    w: 0,
    b: 0,
    d: 0,
    e: 0,
  });
  const [result, setResult] = useState<VoiceVibeArchetype | null>(null);
  const [format, setFormat] = useState<CardFormat>('story');
  const [copied, setCopied] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const handleAnswer = (opt: { w: number; b: number; d: number; e: number }) => {
    const next = {
      w: scores.w + opt.w,
      b: scores.b + opt.b,
      d: scores.d + opt.d,
      e: scores.e + opt.e,
    };
    setScores(next);
    if (step + 1 >= QUESTIONS.length) {
      const n = QUESTIONS.length;
      setResult(matchVibeFromAcoustics(next.w / n, next.b / n, next.d / n, next.e / n));
    } else {
      setStep(step + 1);
    }
  };

  const stopQuickRecord = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
  };

  const startQuickRecord = async () => {
    if (!navigator.mediaDevices?.getUserMedia) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const rec = new MediaRecorder(stream);
      recorderRef.current = rec;
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = async () => {
        setIsAnalyzing(true);
        try {
          const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
          const fp = await analyzeAudioFingerprint(blob);
          setResult(fp.vibe);
        } catch {
          setResult(VOICE_VIBE_ARCHETYPES[0]);
        } finally {
          setIsAnalyzing(false);
        }
      };
      rec.start(100);
      setIsRecording(true);
      setRecSec(0);
      const t0 = Date.now();
      timerRef.current = setInterval(() => {
        const s = Math.floor((Date.now() - t0) / 1000);
        setRecSec(s);
        if (s >= 6) stopQuickRecord();
      }, 200);
    } catch {
      // User can simply answer the 3 poetic questions
    }
  };

  const resetQuiz = () => {
    setResult(null);
    setStep(0);
    setScores({ w: 0, b: 0, d: 0, e: 0 });
  };

  const handleDownloadPoster = async () => {
    if (!result) return;
    await waitFontsReady();
    const canvas = document.createElement('canvas');
    renderVoiceVibePoster(canvas, result, displayName, format);
    downloadCanvasPng(canvas, `nava-voice-vibe-${result.id}-${format}.png`);
    onShareBonus?.();
  };

  const handleShare = async () => {
    if (!result) return;
    const url = typeof window !== 'undefined' ? window.location.origin : '';
    const text = `تیپ و حال‌وهوای صدای من در نوا شد «${result.title}» (${result.poeticTagline})\nشاعر هم‌نفس: ${result.matchedPoet} · ساز هم‌طنین: ${result.matchedInstrument}\nتو هم کشف کن:\n${url}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: `حال‌وهوای صدای من: ${result.title}`, text });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
      }
      setCopied(true);
      onShareBonus?.();
      setTimeout(() => setCopied(false), 2500);
    } catch {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text).catch(() => {});
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    }
  };

  if (result) {
    const [bgDeep, accentPrimary, accentGold] = result.palette;
    return (
      <div
        className="rounded-3xl border border-[#F5B544]/35 p-6 sm:p-9 space-y-6 text-center"
        style={{ background: `linear-gradient(160deg, ${bgDeep}, #101013)` }}
      >
        <div className="space-y-2">
          <div className="text-xs font-semibold" style={{ color: accentGold }}>
            کارت حال‌وهوای صدای {displayName.trim() || 'تو'}
          </div>
          <h3 className="font-poem text-4xl sm:text-5xl font-bold text-[#F5F5F2]">
            {result.title}
          </h3>
          <p className="text-sm font-semibold" style={{ color: accentPrimary }}>
            {result.poeticTagline}
          </p>
        </div>

        <p className="text-xs sm:text-sm text-[#E8E8EA] leading-[1.9] max-w-xl mx-auto">
          {result.description}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-[#D9D9DE] border-y border-[#E8E8EA]/12 py-4">
          <span>شاعر هم‌نفس: <strong className="text-[#F5F5F2]">{result.matchedPoet}</strong></span>
          <span aria-hidden="true" className="text-[#E8E8EA]/25">·</span>
          <span>ساز هم‌طنین: <strong className="text-[#F5F5F2]">{result.matchedInstrument}</strong></span>
          <span aria-hidden="true" className="text-[#E8E8EA]/25">·</span>
          <span>پیشنهاد نوا: <strong className="text-[#F5B544]">{result.suggestedMood}</strong></span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-[#F5B544]">
          {result.traits.map((t, i) => (
            <React.Fragment key={t}>
              {i > 0 && <span aria-hidden="true" className="text-[#E8E8EA]/30">·</span>}
              <span className="font-semibold">{t}</span>
            </React.Fragment>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <div className="flex items-center gap-1 p-1 bg-[#101013]/80 rounded-full border border-[#E8E8EA]/12 text-xs">
            <button
              type="button"
              onClick={() => setFormat('story')}
              className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${
                format === 'story' ? 'bg-[#F5B544] text-[#F5F5F2]' : 'text-[#C2C2C9]'
              }`}
            >
              استوری
            </button>
            <button
              type="button"
              onClick={() => setFormat('square')}
              className={`px-3 py-1 rounded-full font-semibold cursor-pointer ${
                format === 'square' ? 'bg-[#F5B544] text-[#F5F5F2]' : 'text-[#C2C2C9]'
              }`}
            >
              مربع
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadPoster}
            className="px-5 py-2.5 rounded-full bg-gradient-to-l from-[#F5B544] to-[#C9852A] text-[#F5F5F2] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>دانلود کارت استوری</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="px-4 py-2.5 rounded-full bg-[#101013]/80 border border-[#E8E8EA]/15 text-[#F5F5F2] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Share2 className="w-3.5 h-3.5 text-[#F5B544]" />}
            <span>{copied ? 'کپی شد' : 'اشتراک‌گذاری'}</span>
          </button>

          <button
            type="button"
            onClick={resetQuiz}
            className="px-4 py-2.5 rounded-full bg-white/5 hover:bg-white/10 text-[#D9D9DE] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>دوباره</span>
          </button>
        </div>
      </div>
    );
  }

  const q = QUESTIONS[step];

  return (
    <div className="bg-[#17171B]/90 border border-[#E8E8EA]/12 rounded-3xl p-6 sm:p-8 space-y-6">
      <div className="text-center space-y-2 max-w-xl mx-auto">
        <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#F5B544]">
          <Sparkles className="w-4 h-4" />
          <span>تست سرگرم‌کننده بدون نمره و استرس</span>
        </div>
        <h3 className="font-poem text-3xl font-bold text-[#F5F5F2]">
          صدای تو چه حال‌وهوایی دارد؟
        </h3>
        <p className="text-xs text-[#D9D9DE] leading-relaxed">
          یا فقط ۶ ثانیه با میکروفون حرف بزن، یا به ۳ پرسش شاعرانه زیر جواب بده تا کارت شخصیت صوتی‌ات ساخته شود.
        </p>
      </div>

      <div className="flex justify-center"><a href="https://t.me/Studionava_radio_bot?start=voice" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#2AABEE]/50 text-[#7CD0F7] text-xs font-bold hover:bg-[#2AABEE]/10 transition">🎙 در تلگرام ادامه بده</a></div>
      <div className="max-w-sm mx-auto">
        <input
          type="text"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={32}
          placeholder="نامت را بنویس (اختیاری)..."
          className="w-full bg-[#101013] border border-[#E8E8EA]/15 focus:border-[#F5B544]/60 rounded-full px-4 py-2.5 text-xs text-center text-[#F5F5F2] placeholder-[#A8A8B0] outline-none"
        />
      </div>

      {/* Fast voice detection option */}
      <div className="flex justify-center">
        {!isRecording ? (
          <button
            type="button"
            onClick={startQuickRecord}
            disabled={isAnalyzing}
            className="px-5 py-2.5 rounded-full bg-[#101013] hover:bg-[#26262C] border border-[#F5B544]/40 text-[#F5B544] text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer"
          >
            <Mic className="w-4 h-4" />
            <span>{isAnalyzing ? 'در حال کشف حس صدا...' : 'تشخیص مستقیم با ۶ ثانیه ضبط صدا'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopQuickRecord}
            className="px-5 py-2.5 rounded-full bg-rose-600 text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer tabular-nums"
          >
            <Square className="w-3.5 h-3.5 fill-white stroke-none" />
            <span>توقف ({recSec} / 6 ثانیه)</span>
          </button>
        )}
      </div>

      <div className="border-t border-[#E8E8EA]/12 pt-5 space-y-4 max-w-2xl mx-auto">
        <div className="flex items-center justify-between text-xs text-[#C2C2C9]">
          <span>یا پاسخ به پرسش شاعرانه</span>
          <span className="tabular-nums text-[#F5B544] font-semibold">
            {step + 1} از {QUESTIONS.length}
          </span>
        </div>

        <h4 className="font-poem text-xl sm:text-2xl text-[#F5F5F2] text-center">
          {q.q}
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {q.options.map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => handleAnswer(opt)}
              className="py-3.5 px-5 rounded-2xl bg-[#101013]/85 hover:bg-[#F5B544]/22 border border-[#E8E8EA]/12 hover:border-[#FFD08A]/55 text-xs sm:text-sm font-semibold text-[#F5F5F2] transition text-center cursor-pointer"
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
