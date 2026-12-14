import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Square,
  Music2,
  Mic,
  Volume2,
  Radio,
  Headphones,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Shuffle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { PRACTICE_TEXTS } from '../data';
import { PracticeText } from '../types';
import SectionWatermark from './SectionWatermark';

interface BackingPreset {
  id: 'dashti' | 'isfahan' | 'mahour' | 'ambient';
  title: string;
  subtitle: string;
  defaultBpm: number;
  droneFreq: number;
  scaleFreqs: number[];
  rhythmSteps: number[];
}

const BACKING_PRESETS: BackingPreset[] = [
  {
    id: 'dashti',
    title: 'مایه دشتی و شور (سنتی)',
    subtitle: 'نوای الهام‌گرفته از تار و پد آرام · مناسب غزل حافظ، مولانا و سعدی',
    defaultBpm: 72,
    droneFreq: 146.83, // D3
    scaleFreqs: [293.66, 329.63, 349.23, 392.0, 440.0, 466.16, 523.25], // D minor/dashti-feel modal intervals
    rhythmSteps: [0, 2, 4, 3, 2, 1, 0, 4],
  },
  {
    id: 'isfahan',
    title: 'ردیف اصفهان (عود و تار)',
    subtitle: 'آکوردهای گرم و احساسی · مناسب آواز و اشعار عاطفی',
    defaultBpm: 68,
    droneFreq: 130.81, // C3
    scaleFreqs: [261.63, 293.66, 311.13, 392.0, 415.3, 493.88, 523.25], // Harmonic minor / Esfahan color
    rhythmSteps: [0, 2, 3, 4, 5, 4, 2, 1],
  },
  {
    id: 'mahour',
    title: 'ضربی ماهور (چهارمضراب)',
    subtitle: 'ریتم شاد و پرانرژی ۶/۸ · مناسب تصنیف مرغ سحر و شاهنامه',
    defaultBpm: 92,
    droneFreq: 130.81, // C3
    scaleFreqs: [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25],
    rhythmSteps: [0, 4, 2, 5, 4, 2, 3, 0],
  },
  {
    id: 'ambient',
    title: 'بستر سینمایی دکلمه (پد زهی)',
    subtitle: 'موسیقی ملایم بدون ضرب تند · مناسب دکلمه سهراب، فروغ و نیما',
    defaultBpm: 60,
    droneFreq: 110.0, // A2
    scaleFreqs: [220.0, 261.63, 329.63, 392.0, 440.0, 523.25],
    rhythmSteps: [0, 2, 4, 3, 1, 2, 4, 0],
  },
];

type KaraokeGenre = 'all' | 'singing' | 'poetry' | 'epic';

interface KaraokeStudioProps {
  selectedText: PracticeText | null;
  onRecordingComplete: (
    audioBlob: Blob,
    base64Audio: string,
    mimeType: string,
    durationSeconds: number,
    piece: PracticeText
  ) => void;
}

export default function KaraokeStudio({ selectedText, onRecordingComplete }: KaraokeStudioProps) {
  const literaryPieces = PRACTICE_TEXTS.filter((t) => t.radioEligible);
  const customOption = selectedText?.isCustom ? selectedText : null;
  const allPieces = customOption ? [customOption, ...literaryPieces] : literaryPieces;

  const [genreFilter, setGenreFilter] = useState<KaraokeGenre>('all');
  const filteredPieces =
    genreFilter === 'all'
      ? allPieces
      : allPieces.filter((p) => p.isCustom || (p.sectionGroup ?? p.category) === genreFilter);

  const [activePiece, setActivePiece] = useState<PracticeText>(
    selectedText?.radioEligible ? selectedText : allPieces[0]
  );
  const [presetId, setPresetId] = useState<BackingPreset['id']>('dashti');
  const [bpm, setBpm] = useState(72);
  const [musicVolume, setMusicVolume] = useState(0.55);
  const [withMicRecording, setWithMicRecording] = useState(true);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [currentLineIdx, setCurrentLineIdx] = useState(0);
  const [beatStep, setBeatStep] = useState(0);
  const [micError, setMicError] = useState<string | null>(null);
  const [recordedNotice, setRecordedNotice] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const droneOscsRef = useRef<OscillatorNode[]>([]);
  const stepTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recStartRef = useRef<number>(0);

  const activePreset = BACKING_PRESETS.find((p) => p.id === presetId) ?? BACKING_PRESETS[0];
  const lines = activePiece.text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  useEffect(() => {
    if (selectedText?.radioEligible) {
      setActivePiece(selectedText);
      setCurrentLineIdx(0);
    }
  }, [selectedText?.id]);

  const activePieceIdx = filteredPieces.findIndex((p) => p.id === activePiece.id);

  const handleGenreSelect = (nextGenre: KaraokeGenre) => {
    if (isPlaying) return;
    setGenreFilter(nextGenre);
    const nextList =
      nextGenre === 'all'
        ? allPieces
        : allPieces.filter((p) => p.isCustom || (p.sectionGroup ?? p.category) === nextGenre);
    if (nextList.length > 0 && !nextList.some((p) => p.id === activePiece.id)) {
      setActivePiece(nextList[0]);
      setCurrentLineIdx(0);
    }
  };

  const stepPiece = (dir: 'prev' | 'next' | 'random') => {
    if (isPlaying || filteredPieces.length === 0) return;
    const idx = filteredPieces.findIndex((p) => p.id === activePiece.id);
    let nextIdx = 0;
    if (dir === 'next') {
      nextIdx = idx >= 0 ? (idx + 1) % filteredPieces.length : 0;
    } else if (dir === 'prev') {
      nextIdx = idx >= 0 ? (idx - 1 + filteredPieces.length) % filteredPieces.length : 0;
    } else {
      if (filteredPieces.length === 1) {
        nextIdx = 0;
      } else {
        do {
          nextIdx = Math.floor(Math.random() * filteredPieces.length);
        } while (nextIdx === idx);
      }
    }
    setActivePiece(filteredPieces[nextIdx]);
    setCurrentLineIdx(0);
  };

  // Adjust live music volume smoothly
  useEffect(() => {
    if (masterGainRef.current && audioCtxRef.current) {
      masterGainRef.current.gain.setTargetAtTime(
        Math.max(0.02, musicVolume * 0.28),
        audioCtxRef.current.currentTime,
        0.08
      );
    }
  }, [musicVolume]);

  const stopSynth = () => {
    if (stepTimerRef.current) {
      clearInterval(stepTimerRef.current);
      stepTimerRef.current = null;
    }
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    droneOscsRef.current.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore stopped oscillators
      }
    });
    droneOscsRef.current = [];
  };

  const stopMicStreamOnly = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const stopAll = () => {
    stopSynth();
    setIsPlaying(false);
    setCountdown(null);

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      stopMicStreamOnly();
    }
    setIsRecording(false);
  };

  useEffect(() => {
    return () => {
      stopSynth();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
      stopMicStreamOnly();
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

  const triggerPluckNote = (ctx: AudioContext, dest: AudioNode, freq: number, isAccent: boolean) => {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = presetId === 'ambient' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    harm.type = 'sine';
    harm.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isAccent ? 1850 : 1200, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.48);

    const peak = isAccent ? 0.34 : 0.2;
    env.gain.setValueAtTime(0.001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.015);
    env.gain.exponentialRampToValueAtTime(0.001, now + (presetId === 'ambient' ? 0.9 : 0.52));

    osc.connect(filter);
    harm.connect(filter);
    filter.connect(env);
    env.connect(dest);

    osc.start(now);
    harm.start(now);
    osc.stop(now + 0.95);
    harm.stop(now + 0.95);
  };

  const triggerSoftPulse = (ctx: AudioContext, dest: AudioNode, isDownbeat: boolean) => {
    if (presetId === 'ambient') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isDownbeat ? 112 : 165, now);
    osc.frequency.exponentialRampToValueAtTime(isDownbeat ? 52 : 95, now + 0.11);
    gain.gain.setValueAtTime(isDownbeat ? 0.22 : 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.14);
  };

  const startSynthesizerLoop = () => {
    stopSynth();
    const ctx = getAudioCtx();
    if (!ctx) return;

    const master = ctx.createGain();
    master.gain.setValueAtTime(Math.max(0.02, musicVolume * 0.28), ctx.currentTime);
    master.connect(ctx.destination);
    masterGainRef.current = master;

    // Warm subtle drone pad
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(460, ctx.currentTime);
    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.24, ctx.currentTime);
    droneFilter.connect(droneGain);
    droneGain.connect(master);

    const droneRoot = ctx.createOscillator();
    droneRoot.type = 'sine';
    droneRoot.frequency.setValueAtTime(activePreset.droneFreq, ctx.currentTime);
    const droneFifth = ctx.createOscillator();
    droneFifth.type = 'triangle';
    droneFifth.frequency.setValueAtTime(activePreset.droneFreq * 1.5, ctx.currentTime);

    droneRoot.connect(droneFilter);
    droneFifth.connect(droneFilter);
    droneRoot.start();
    droneFifth.start();
    droneOscsRef.current = [droneRoot, droneFifth];

    let step = 0;
    const beatMs = Math.max(300, Math.round((60 / bpm) * 1000));

    // Play immediate beat 0
    triggerPluckNote(ctx, master, activePreset.scaleFreqs[0], true);
    triggerSoftPulse(ctx, master, true);

    stepTimerRef.current = setInterval(() => {
      step += 1;
      setBeatStep(step % 8);

      const scaleIdx = activePreset.rhythmSteps[step % activePreset.rhythmSteps.length];
      const freq = activePreset.scaleFreqs[scaleIdx % activePreset.scaleFreqs.length];
      const isDownbeat = step % 4 === 0;

      triggerPluckNote(ctx, master, freq, isDownbeat);
      if (step % 2 === 0) {
        triggerSoftPulse(ctx, master, isDownbeat);
      }

      // Advance karaoke lyric line every 6 beats cleanly
      if (step > 0 && step % 6 === 0 && lines.length > 0) {
        setCurrentLineIdx((prev) => (prev + 1) % lines.length);
      }
    }, beatMs);
  };

  // Update tempo dynamically while playing
  useEffect(() => {
    if (isPlaying && countdown === null) {
      startSynthesizerLoop();
    }
  }, [bpm, presetId]);

  const handleStartKaraoke = async () => {
    setMicError(null);
    setRecordedNotice(false);

    if (withMicRecording) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setMicError('مرورگر امکان ضبط هم‌زمان ندارد؛ موسیقی کارائوکه بدون ضبط پخش می‌شود.');
      } else {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamRef.current = stream;

          const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
          const supported =
            typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'
              ? candidates.find((c) => MediaRecorder.isTypeSupported(c))
              : undefined;

          const mr = supported ? new MediaRecorder(stream, { mimeType: supported }) : new MediaRecorder(stream);
          const actualMime = mr.mimeType || supported || 'audio/webm';
          chunksRef.current = [];
          mediaRecorderRef.current = mr;

          mr.ondataavailable = (ev) => {
            if (ev.data.size > 0) chunksRef.current.push(ev.data);
          };

          const capturedPiece = activePiece;
          mr.onstop = () => {
            const elapsed = Math.max(1, Math.round((Date.now() - recStartRef.current) / 1000));
            const blob = new Blob(chunksRef.current, { type: actualMime });
            stopMicStreamOnly();

            if (blob.size > 1500 && elapsed >= 2) {
              const reader = new FileReader();
              reader.readAsDataURL(blob);
              reader.onloadend = () => {
                const rawB64 = String(reader.result || '').split(',')[1] || '';
                if (rawB64) {
                  setRecordedNotice(true);
                  onRecordingComplete(blob, rawB64, actualMime, elapsed, capturedPiece);
                }
              };
            }
          };

          recStartRef.current = Date.now();
          mr.start(150);
          setIsRecording(true);
        } catch {
          setMicError('اجازه میکروفون داده نشد؛ موسیقی بدون ضبط صوت پخش می‌شود.');
        }
      }
    }

    getAudioCtx();
    setIsPlaying(true);
    setCountdown(3);
    setCurrentLineIdx(0);

    let count = 3;
    countdownTimerRef.current = setInterval(() => {
      count -= 1;
      if (count <= 0) {
        if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
        setCountdown(null);
        startSynthesizerLoop();
      } else {
        setCountdown(count);
      }
    }, 850);
  };

  return (
    <div id="karaoke-studio-workspace" className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Piece & Copyright-Free Music Controls */}
        <div className="lg:col-span-5 bg-[#18161E] border border-white/10 rounded-2xl p-6 flex flex-col justify-between space-y-5 relative overflow-hidden">
          <SectionWatermark variant="radio" />

          <div className="relative z-10 space-y-5 text-right">
            <div className="space-y-1.5 border-b border-white/10 pb-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#C884FF] flex items-center gap-1.5">
                  <Music2 className="w-4 h-4" />
                  <span>کارائوکه هوشمند نوا</span>
                </span>
                <span className="text-[11px] font-medium text-emerald-400">
                  ۱۰۰٪ بدون کپی‌رایت
                </span>
              </div>
              <h3 className="text-base font-bold text-white">اجرا و هم‌خوانی با موسیقی بیکلام</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                موسیقی بیکلام به‌صورت زنده و اختصاصی در مرورگر نواخته می‌شود تا هیچ محدودیت کپی‌رایتی نداشته باشد و ابیات هم‌زمان روی صفحه نمایش داده شوند.
              </p>
            </div>

            {/* Select Poem / Tasnif with Genre Filter & Next/Prev */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-200">
                  ۱. انتخاب بخش و شعر یا متن (رادیو +۹۰):
                </label>
                <span className="text-[11px] text-slate-400 tabular-nums">
                  {activePieceIdx >= 0 ? `${activePieceIdx + 1} از ${filteredPieces.length}` : ''}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: 'همه' },
                    { id: 'singing', label: 'آواز و موسیقی' },
                    { id: 'poetry', label: 'شعر و دکلمه' },
                    { id: 'epic', label: 'حماسه و نقالی' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    disabled={isPlaying}
                    onClick={() => handleGenreSelect(tab.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer disabled:opacity-50 ${
                      genreFilter === tab.id
                        ? 'bg-[#A238FF] text-white'
                        : 'bg-[#0F0D13] border border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <select
                value={activePiece.id}
                disabled={isPlaying}
                onChange={(e) => {
                  const found = filteredPieces.find((p) => p.id === e.target.value);
                  if (found) {
                    setActivePiece(found);
                    setCurrentLineIdx(0);
                  }
                }}
                className="w-full bg-[#0F0D13] border border-white/15 focus:border-[#A238FF] rounded-xl px-3.5 py-2.5 text-xs text-white outline-none cursor-pointer"
              >
                {filteredPieces.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title} — {item.author}
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isPlaying || filteredPieces.length <= 1}
                  onClick={() => stepPiece('prev')}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#0F0D13] hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-200 flex items-center justify-center gap-1 transition cursor-pointer disabled:opacity-40"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span>قطعه قبلی</span>
                </button>
                <button
                  type="button"
                  disabled={isPlaying || filteredPieces.length <= 1}
                  onClick={() => stepPiece('next')}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#A238FF]/20 hover:bg-[#A238FF]/30 border border-[#A238FF]/40 text-[11px] font-bold text-[#C884FF] flex items-center justify-center gap-1 transition cursor-pointer disabled:opacity-40"
                >
                  <span>شعر / متن بعدی</span>
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={isPlaying || filteredPieces.length <= 1}
                  onClick={() => stepPiece('random')}
                  className="py-2 px-3 rounded-xl bg-[#0F0D13] hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-300 flex items-center justify-center transition cursor-pointer disabled:opacity-40"
                  title="انتخاب تصادفی قطعه بعدی"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Select Copyright-Free Modal Arrangement */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-200 block">
                ۲. انتخاب فضای موسیقی بیکلام اختصاصی:
              </span>
              <div className="grid grid-cols-1 gap-2">
                {BACKING_PRESETS.map((preset) => {
                  const selected = presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setPresetId(preset.id);
                        setBpm(preset.defaultBpm);
                      }}
                      className={`text-right p-3 rounded-xl border transition cursor-pointer ${
                        selected
                          ? 'bg-[#A238FF]/15 border-[#A238FF]'
                          : 'bg-[#0F0D13] border-white/10 hover:border-white/25'
                      }`}
                    >
                      <div className="text-xs font-bold text-white">{preset.title}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{preset.subtitle}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tempo & Volume Sliders */}
            <div className="grid grid-cols-2 gap-3 bg-[#0F0D13] border border-white/10 rounded-xl p-3.5">
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1.5">
                  <span>سرعت ریتم</span>
                  <span className="font-mono text-[#C884FF] tabular-nums">{bpm} BPM</span>
                </div>
                <input
                  type="range"
                  min={52}
                  max={116}
                  value={bpm}
                  onChange={(e) => setBpm(Number(e.target.value))}
                  className="w-full accent-[#A238FF] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1.5">
                  <span className="flex items-center gap-1">
                    <Volume2 className="w-3 h-3" />
                    <span>حجم موسیقی</span>
                  </span>
                  <span className="font-mono text-[#C884FF] tabular-nums">
                    {Math.round(musicVolume * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={100}
                  value={Math.round(musicVolume * 100)}
                  onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
                  className="w-full accent-[#A238FF] cursor-pointer"
                />
              </div>
            </div>

            {/* Simultaneous Mic Toggle */}
            <div className="bg-[#0F0D13] border border-white/10 rounded-xl p-3.5 flex items-center justify-between gap-3">
              <div className="text-right">
                <div className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Mic className="w-3.5 h-3.5 text-[#C884FF]" />
                  <span>ضبط صدا و ارزیابی خودکار (+۹۰ رادیو)</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  با توقف کارائوکه، صدایتان امتیازدهی می‌شود.
                </p>
              </div>
              <button
                type="button"
                disabled={isPlaying}
                onClick={() => setWithMicRecording((prev) => !prev)}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition cursor-pointer shrink-0 ${
                  withMicRecording
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#18161E] border border-white/15 text-slate-400'
                }`}
              >
                {withMicRecording ? 'فعال' : 'فقط پخش'}
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Synchronized Karaoke Teleprompter Stage */}
        <div className="lg:col-span-7 bg-[#18161E] border border-white/10 rounded-2xl p-6 flex flex-col justify-between min-h-[540px] relative overflow-hidden">
          <SectionWatermark variant="mic" />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="text-right">
              <h4 className="text-sm sm:text-base font-extrabold text-white">{activePiece.title}</h4>
              <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                <span>{activePiece.author}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#C884FF]">{activePiece.farsiCategory}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {!isPlaying && filteredPieces.length > 1 && (
                <button
                  type="button"
                  onClick={() => stepPiece('next')}
                  className="px-3 py-1.5 rounded-full bg-[#A238FF]/15 hover:bg-[#A238FF]/25 border border-[#A238FF]/40 text-[11px] font-bold text-[#C884FF] flex items-center gap-1 transition cursor-pointer"
                >
                  <span>شعر بعدی</span>
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Beat Rhythm Visualizer */}
              <div className="flex items-center gap-1.5 bg-[#0F0D13] border border-white/10 rounded-full px-3 py-1.5">
                {[0, 1, 2, 3].map((dot) => {
                  const activeBeat = isPlaying && countdown === null && beatStep % 4 === dot;
                  return (
                    <span
                      key={dot}
                      className={`w-2 h-2 rounded-full transition-transform ${
                        activeBeat ? 'bg-[#A238FF] scale-125' : 'bg-white/15'
                      }`}
                    />
                  );
                })}
                <span className="text-[11px] font-mono text-slate-400 mr-1">
                  {isPlaying ? (countdown ? `شروع ${countdown}...` : 'ON BEAT') : 'READY'}
                </span>
              </div>
            </div>
          </div>

          {/* Lyric Teleprompter Box */}
          <div className="relative z-10 my-6 bg-[#0F0D13] border border-white/10 rounded-2xl p-6 sm:p-8 flex-1 flex flex-col items-center justify-center text-center space-y-4">
            {countdown !== null ? (
              <motion.div
                key={countdown}
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="space-y-2"
              >
                <span className="text-6xl font-black text-[#C884FF] font-mono tabular-nums block">
                  {countdown}
                </span>
                <span className="text-xs text-slate-300">نفس عمیق بکشید و برای خواندن آماده شوید...</span>
              </motion.div>
            ) : (
              <div className="w-full space-y-3 max-w-lg">
                {lines.map((line, idx) => {
                  const isCurrent = idx === currentLineIdx;
                  const isPast = idx < currentLineIdx;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCurrentLineIdx(idx)}
                      className={`w-full py-2.5 px-4 rounded-xl transition-all cursor-pointer block ${
                        isCurrent
                          ? 'bg-[#A238FF]/20 border border-[#A238FF]/60 text-white text-base sm:text-lg font-extrabold scale-[1.02]'
                          : isPast
                            ? 'text-slate-500 text-xs sm:text-sm hover:text-slate-300'
                            : 'text-slate-300 text-sm sm:text-base hover:text-white'
                      }`}
                    >
                      {line}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Headphone & Radio +90 Info Strip */}
          <div className="relative z-10 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#0F0D13] border border-white/10 rounded-xl px-4 py-3 text-xs text-slate-300">
              <span className="flex items-center gap-2">
                <Headphones className="w-4 h-4 text-[#C884FF] shrink-0" />
                <span>توصیه حرفه‌ای: برای بهترین امتیاز و شفاف‌ترین صدا جهت پخش در رادیو، با هدفون بخوانید.</span>
              </span>
              <span className="text-[#C884FF] font-semibold flex items-center gap-1 shrink-0">
                <Radio className="w-3.5 h-3.5" />
                <span>نمره ۹۰+ = پخش در رادیو</span>
              </span>
            </div>

            {micError && (
              <div className="flex items-center gap-2 text-xs text-amber-300 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{micError}</span>
              </div>
            )}

            {recordedNotice && (
              <div className="flex items-center gap-2 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-2.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>اجرای کارائوکه ضبط شد! برای دیدن امتیاز و نتیجه کامل، به تب «ضبط و سنجش» هدایت می‌شوید...</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {!isPlaying ? (
                <button
                  type="button"
                  onClick={handleStartKaraoke}
                  className="px-8 py-3.5 rounded-full bg-[#A238FF] hover:bg-[#8E24F0] text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition shadow-lg shadow-[#A238FF]/20 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white stroke-none" />
                  <span>
                    {withMicRecording
                      ? 'شروع کارائوکه و ضبط هم‌زمان'
                      : 'شروع پخش کارائوکه (تمرین)'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopAll}
                  className="px-8 py-3.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-white stroke-none" />
                  <span>
                    {isRecording ? 'پایان اجرا و دریافت امتیاز' : 'توقف کارائوکه'}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setCurrentLineIdx(0)}
                className="px-4 py-3 rounded-full bg-[#0F0D13] hover:bg-white/5 border border-white/10 text-xs font-semibold text-slate-300 flex items-center gap-1.5 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>از خط اول</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
