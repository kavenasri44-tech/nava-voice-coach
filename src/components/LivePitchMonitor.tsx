import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Volume2, AlertCircle, Music } from 'lucide-react';

const PERSIAN_NOTES = [
  'دو',
  'دو دیز',
  'ر',
  'می بمل',
  'می',
  'فا',
  'فا دیز',
  'سل',
  'لا بمل',
  'لا',
  'سی بمل',
  'سی',
];

const INTL_NOTES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

const REFERENCE_TONES = [
  { label: 'لا ۳ (۲۲۰ Hz)', freq: 220 },
  { label: 'دو ۴ (۲۶۲ Hz)', freq: 261.63 },
  { label: 'ر ۴ (۲۹۴ Hz)', freq: 293.66 },
  { label: 'می ۴ (۳۳۰ Hz)', freq: 329.63 },
  { label: 'سل ۴ (۳۹۲ Hz)', freq: 392.0 },
];

function autoCorrelate(buf: Float32Array, sampleRate: number): number {
  let size = buf.length;
  let rms = 0;
  for (let i = 0; i < size; i++) {
    const val = buf[i];
    rms += val * val;
  }
  rms = Math.sqrt(rms / size);
  if (rms < 0.015) return -1;

  let r1 = 0;
  let r2 = size - 1;
  const threshold = 0.2;
  for (let i = 0; i < size / 2; i++) {
    if (Math.abs(buf[i]) < threshold) {
      r1 = i;
      break;
    }
  }
  for (let i = 1; i < size / 2; i++) {
    if (Math.abs(buf[size - i]) < threshold) {
      r2 = size - i;
      break;
    }
  }

  const trimmed = buf.slice(r1, r2);
  size = trimmed.length;
  if (size < 32) return -1;

  const c = new Array<number>(size).fill(0);
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size - i; j++) {
      c[i] += trimmed[j] * trimmed[j + i];
    }
  }

  let d = 0;
  while (d + 1 < size && c[d] > c[d + 1]) d++;

  let maxval = -1;
  let maxpos = -1;
  for (let i = d; i < size; i++) {
    if (c[i] > maxval) {
      maxval = c[i];
      maxpos = i;
    }
  }
  if (maxpos <= 0 || maxval < c[0] * 0.45) return -1;

  let T0 = maxpos;
  const x1 = c[T0 - 1] ?? c[T0];
  const x2 = c[T0];
  const x3 = c[T0 + 1] ?? c[T0];
  const a = (x1 + x3 - 2 * x2) / 2;
  const b = (x3 - x1) / 2;
  if (a) T0 = T0 - b / (2 * a);

  const freq = sampleRate / T0;
  if (freq < 75 || freq > 900) return -1;
  return freq;
}

function frequencyToNote(freq: number) {
  const noteNum = 12 * (Math.log(freq / 440) / Math.log(2));
  const midi = Math.round(noteNum) + 69;
  const cents = Math.floor((noteNum - Math.round(noteNum)) * 100);
  const index = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  return {
    persian: `${PERSIAN_NOTES[index]} ${octave}`,
    intl: `${INTL_NOTES[index]}${octave}`,
    cents,
    freq: Math.round(freq * 10) / 10,
  };
}

export default function LivePitchMonitor() {
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detected, setDetected] = useState<{
    persian: string;
    intl: string;
    cents: number;
    freq: number;
  } | null>(null);
  const [recentFreqs, setRecentFreqs] = useState<number[]>([]);
  const [playingTone, setPlayingTone] = useState<number | null>(null);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const isListeningRef = useRef(false);
  const toneOscRef = useRef<OscillatorNode | null>(null);

  const stopListening = () => {
    isListeningRef.current = false;
    setIsListening(false);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      stopListening();
      if (toneOscRef.current) {
        try {
          toneOscRef.current.stop();
        } catch {
          // Ignore
        }
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const getAudioCtx = (): AudioContext | null => {
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume().catch(() => {});
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  };

  const startListening = async () => {
    setError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('مرورگر شما از دسترسی زنده به میکروفون پشتیبانی نمی‌کند.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = getAudioCtx();
      if (!ctx) {
        stream.getTracks().forEach((t) => t.stop());
        setError('راه‌اندازی موتور صوتی مرورگر ناموفق بود.');
        return;
      }

      streamRef.current = stream;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      source.connect(analyser);

      const buffer = new Float32Array(analyser.fftSize);
      isListeningRef.current = true;
      setIsListening(true);

      let frameTick = 0;
      const detect = () => {
        if (!isListeningRef.current) return;
        rafRef.current = requestAnimationFrame(detect);

        frameTick++;
        if (frameTick % 3 !== 0) return;

        analyser.getFloatTimeDomainData(buffer);
        const freq = autoCorrelate(buffer, ctx.sampleRate);
        if (freq !== -1) {
          const info = frequencyToNote(freq);
          setDetected(info);
          setRecentFreqs((prev) => [...prev.slice(-23), info.freq]);
        }
      };

      detect();
    } catch {
      setError('دسترسی به میکروفون داده نشد. لطفاً اجازه میکروفون را در مرورگر فعال کنید.');
    }
  };

  const playReferenceTone = (freq: number) => {
    const ctx = getAudioCtx();
    if (!ctx) return;

    if (toneOscRef.current) {
      try {
        toneOscRef.current.stop();
      } catch {
        // Ignore
      }
      toneOscRef.current = null;
    }

    if (playingTone === freq) {
      setPlayingTone(null);
      return;
    }

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 1.85);

    toneOscRef.current = osc;
    setPlayingTone(freq);
    setTimeout(() => {
      setPlayingTone((cur) => (cur === freq ? null : cur));
    }, 1850);
  };

  const isInTune = detected ? Math.abs(detected.cents) <= 12 : false;
  const meterPercent = detected ? Math.max(4, Math.min(96, 50 + detected.cents)) : 50;

  return (
    <div id="live-pitch-monitor" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left: Reference Notes & Guidance */}
      <div className="lg:col-span-5 bg-[#17171B] border border-white/10 rounded-2xl p-6 flex flex-col justify-between space-y-5">
        <div className="space-y-3 text-right">
          <span className="text-[11px] font-semibold text-[#FFD9A0] block">
            سلفژ و کوک‌سنج زنده آواز
          </span>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <Music className="w-4 h-4 text-[#FFD9A0]" />
            <span>تمرین کوک و ثبات گام صدا</span>
          </h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            یکی از نت‌های مرجع زیر را بشنوید، سپس هومینگ («مـممم» یا «آآآ») بخوانید و ثبات گام صدایتان را زنده روی نمایشگر بررسی کنید.
          </p>

          <div className="space-y-2 pt-2">
            <span className="text-xs font-semibold text-slate-300 block">پخش نت مرجع (کوک گوشی):</span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {REFERENCE_TONES.map((tone) => {
                const active = playingTone === tone.freq;
                return (
                  <button
                    key={tone.freq}
                    type="button"
                    onClick={() => playReferenceTone(tone.freq)}
                    className={`px-3 py-2.5 rounded-xl border text-xs font-semibold flex items-center justify-between transition cursor-pointer ${
                      active
                        ? 'bg-[#F5B544] border-[#F5B544] text-[#0A0A0C]'
                        : 'bg-[#101013] border-white/10 text-slate-200 hover:border-white/25'
                    }`}
                  >
                    <span>{tone.label}</span>
                    <Volume2 className="w-3.5 h-3.5 shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="bg-[#101013] border border-white/10 rounded-xl p-4 text-xs text-slate-400 leading-relaxed text-right">
          وقتی نشانگر در ناحیه سبز میانی (±۱۲ سنت) می‌ماند، حنجره بدون لرزش و خارج از کوک شدن روی نت هدف قفل شده است.
        </div>
      </div>

      {/* Right: Real-Time Pitch Tuner Display */}
      <div className="lg:col-span-7 bg-[#17171B] border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-between min-h-[420px] space-y-6">
        <div className="w-full flex items-center justify-between text-xs border-b border-white/10 pb-3">
          <span className="font-bold text-white">نمایشگر فرکانس و نت لحظه‌ای</span>
          <span className="font-mono text-slate-400 tabular-nums">
            {detected ? `${detected.freq} Hz` : '--- Hz'}
          </span>
        </div>

        {/* Big Note Display */}
        <div className="flex flex-col items-center justify-center text-center space-y-2 py-2">
          <div
            className={`w-36 h-36 rounded-full border-4 flex flex-col items-center justify-center transition-colors ${
              !isListening
                ? 'border-white/15 bg-[#101013]'
                : isInTune
                  ? 'border-emerald-400 bg-emerald-500/10'
                  : 'border-[#F5B544] bg-[#F5B544]/10'
            }`}
          >
            <span className="text-3xl font-black text-white">
              {detected ? detected.persian : 'آماده'}
            </span>
            <span className="text-xs font-mono text-[#FFD9A0] mt-1">
              {detected ? detected.intl : '---'}
            </span>
          </div>

          <span
            className={`text-xs font-bold ${
              !detected
                ? 'text-slate-400'
                : isInTune
                  ? 'text-emerald-400'
                  : detected.cents > 0
                    ? 'text-amber-400'
                    : 'text-[#FFD9A0]'
            }`}
          >
            {!isListening
              ? 'برای سنجش کوک زنده، میکروفون را روشن کنید'
              : !detected
                ? 'در انتظار صدای آواز یا هومینگ...'
                : isInTune
                  ? 'کوک دقیق و پایدار!'
                  : detected.cents > 0
                    ? `کمی تیز (+${detected.cents} سنت) — کمی بم‌تر بخوانید`
                    : `کمی بم (${detected.cents} سنت) — کمی اوج بگیرید`}
          </span>
        </div>

        {/* Cent Meter */}
        <div className="w-full max-w-md space-y-2">
          <div className="flex justify-between text-[10px] font-mono text-slate-500">
            <span>-۵۰ (بم)</span>
            <span className="text-emerald-400 font-bold">۰ (کوک)</span>
            <span>+۵۰ (زیر)</span>
          </div>
          <div className="h-3 bg-[#101013] border border-white/10 rounded-full relative overflow-hidden">
            <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-8 bg-emerald-500/20" />
            <div
              className={`absolute top-0 bottom-0 w-2.5 rounded-full transition-all duration-100 -translate-x-1/2 ${
                isInTune ? 'bg-emerald-400' : 'bg-[#F5B544]'
              }`}
              style={{ left: `${meterPercent}%` }}
            />
          </div>
        </div>

        {/* Mini Stability History Strip */}
        <div className="w-full max-w-md h-12 bg-[#101013] border border-white/10 rounded-xl px-3 flex items-end justify-between gap-1 py-2">
          {Array.from({ length: 24 }).map((_, i) => {
            const val = recentFreqs[i];
            const hPct = val ? Math.max(15, Math.min(100, ((val - 80) / 420) * 100)) : 12;
            return (
              <div
                key={i}
                className={`flex-1 rounded-t transition-all ${val ? 'bg-[#F5B544]' : 'bg-white/10'}`}
                style={{ height: `${hPct}%` }}
              />
            );
          })}
        </div>

        {error && (
          <div className="flex items-center gap-2 text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-4 py-2.5">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          {!isListening ? (
            <button
              type="button"
              onClick={startListening}
              className="px-7 py-3 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold flex items-center gap-2 transition cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              <span>روشن کردن تیونر زنده صدا</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopListening}
              className="px-7 py-3 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-2 transition cursor-pointer"
            >
              <Square className="w-4 h-4 fill-white stroke-none" />
              <span>توقف تیونر</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
