import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  Square,
  Trash2,
  CheckCircle,
  Volume2,
  AlertCircle,
  Play,
  SlidersHorizontal,
  Radio,
  Music,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  UserPlus,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { INSTRUMENT_PRESETS } from '../data';
import { PracticeText } from '../types';
import SectionWatermark from './SectionWatermark';
import LivePitchMonitor from './LivePitchMonitor';

const GUEST_TRIAL_MAX_SECONDS = 30;

interface InstrumentStudioProps {
  onRecordingComplete: (
    audioBlob: Blob,
    base64Audio: string,
    mimeType: string,
    durationSeconds: number,
    piece: PracticeText
  ) => void;
  onReset: () => void;
  onOpenCoach: () => void;
  isAuthenticated?: boolean;
  guestTrialUsed?: boolean;
  onRequireAuth?: () => void;
}

type MeterOption = '4/4' | '6/8' | '3/4' | '2/4';

const METER_BEATS: Record<MeterOption, number> = {
  '4/4': 4,
  '6/8': 6,
  '3/4': 3,
  '2/4': 2,
};

export default function InstrumentStudio({
  onRecordingComplete,
  onReset,
  onOpenCoach,
  isAuthenticated = false,
  guestTrialUsed = false,
  onRequireAuth,
}: InstrumentStudioProps) {
  const isGuestTrialMode = !isAuthenticated && !guestTrialUsed;
  const canRecord = isAuthenticated || !guestTrialUsed;
  const [selectedPresetId, setSelectedPresetId] = useState<string>(INSTRUMENT_PRESETS[0].id);
  const [pieceTitle, setPieceTitle] = useState<string>(INSTRUMENT_PRESETS[0].samplePieces[0]);
  const [notesOrMaqam, setNotesOrMaqam] = useState<string>('');
  const [showTuner, setShowTuner] = useState(false);

  // Metronome state
  const [bpm, setBpm] = useState<number>(84);
  const [meter, setMeter] = useState<MeterOption>('4/4');
  const [isMetronomeOn, setIsMetronomeOn] = useState(false);
  const [activeBeat, setActiveBeat] = useState<number>(0);

  // Recorder state
  const [isRecording, setIsRecording] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioURL, setAudioURL] = useState<string | null>(null);
  const [hasRecorded, setHasRecorded] = useState(false);

  const metronomeCtxRef = useRef<AudioContext | null>(null);
  const metronomeTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const beatCountRef = useRef<number>(0);

  const isRecordingRef = useRef(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recAudioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioURLRef = useRef<string | null>(null);
  const recordingStartTimeRef = useRef<number>(0);
  const peakLevelRef = useRef<number>(0);

  const activePreset =
    INSTRUMENT_PRESETS.find((p) => p.id === selectedPresetId) || INSTRUMENT_PRESETS[0];

  const buildInstrumentPiece = (): PracticeText => {
    const cleanTitle = pieceTitle.trim() || `تکنوازی ${activePreset.name}`;
    return {
      id: `inst-${activePreset.id}-${Date.now()}`,
      title: `${cleanTitle} (${activePreset.name})`,
      category: 'instrument',
      sectionGroup: 'instrument',
      farsiCategory: activePreset.farsiCategory,
      text: notesOrMaqam.trim() || `${activePreset.coachFocus} — ${activePreset.suggestedTuning}`,
      author: activePreset.name,
      difficulty: 'medium',
      farsiDifficulty: activePreset.name,
      suggestedTempo: `${activePreset.suggestedTuning} | متر ${meter} با ${bpm} BPM`,
      radioEligible: true,
    };
  };

  const cleanupRecordingAudio = () => {
    isRecordingRef.current = false;
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (recAudioCtxRef.current && recAudioCtxRef.current.state !== 'closed') {
      recAudioCtxRef.current.close().catch(() => {});
      recAudioCtxRef.current = null;
    }
    analyserRef.current = null;
  };

  useEffect(() => {
    return () => {
      cleanupRecordingAudio();
      if (metronomeTimerRef.current) clearInterval(metronomeTimerRef.current);
      if (metronomeCtxRef.current && metronomeCtxRef.current.state !== 'closed') {
        metronomeCtxRef.current.close().catch(() => {});
      }
      if (audioURLRef.current) {
        URL.revokeObjectURL(audioURLRef.current);
      }
    };
  }, []);

  const playMetronomeClick = (isAccent: boolean) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!metronomeCtxRef.current || metronomeCtxRef.current.state === 'closed') {
        metronomeCtxRef.current = new AudioCtx();
      }
      const ctx = metronomeCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = isAccent ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(isAccent ? 1180 : 820, now);
      gain.gain.setValueAtTime(isAccent ? 0.14 : 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } catch {
      // Ignore Web Audio autoplay blocks
    }
  };

  useEffect(() => {
    if (metronomeTimerRef.current) {
      clearInterval(metronomeTimerRef.current);
      metronomeTimerRef.current = null;
    }

    if (!isMetronomeOn) {
      beatCountRef.current = 0;
      setActiveBeat(0);
      return;
    }

    const totalBeats = METER_BEATS[meter];
    const tick = () => {
      const beatIndex = beatCountRef.current % totalBeats;
      setActiveBeat(beatIndex + 1);
      playMetronomeClick(beatIndex === 0);
      beatCountRef.current += 1;
    };

    tick();
    const intervalMs = Math.max(220, Math.round(60000 / bpm));
    metronomeTimerRef.current = setInterval(tick, intervalMs);

    return () => {
      if (metronomeTimerRef.current) {
        clearInterval(metronomeTimerRef.current);
        metronomeTimerRef.current = null;
      }
    };
  }, [isMetronomeOn, bpm, meter]);

  const startVisualizer = (stream: MediaStream) => {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      recAudioCtxRef.current = audioCtx;
      analyserRef.current = analyser;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const draw = () => {
        if (!isRecordingRef.current || !analyserRef.current) return;
        animationFrameRef.current = requestAnimationFrame(draw);

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const width = canvas.width;
        const height = canvas.height;

        analyser.getByteFrequencyData(dataArray);
        ctx.clearRect(0, 0, width, height);

        let frameMax = 0;
        for (let i = 0; i < bufferLength; i++) {
          if (dataArray[i] > frameMax) frameMax = dataArray[i];
        }
        if (frameMax > peakLevelRef.current) {
          peakLevelRef.current = frameMax;
        }

        const barWidth = (width / bufferLength) * 1.6;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const percent = dataArray[i] / 255;
          const barHeight = Math.max(4, percent * height * 0.85);
          const grad = ctx.createLinearGradient(0, height / 2 - barHeight / 2, 0, height / 2 + barHeight / 2);
          grad.addColorStop(0, '#7AD3FF');
          grad.addColorStop(0.5, '#F5B544');
          grad.addColorStop(1, '#FFFFFF');

          ctx.fillStyle = grad;
          ctx.beginPath();
          if (ctx.roundRect) {
            ctx.roundRect(x, height / 2 - barHeight / 2, Math.max(2, barWidth - 2), barHeight, 4);
          } else {
            ctx.fillRect(x, height / 2 - barHeight / 2, Math.max(2, barWidth - 2), barHeight);
          }
          ctx.fill();

          x += barWidth;
        }
      };

      draw();
    } catch (err) {
      console.error('Instrument visualizer error', err);
    }
  };

  const startRecording = async () => {
    if (!canRecord) {
      onRequireAuth?.();
      return;
    }
    setPermissionError(null);
    audioChunksRef.current = [];

    if (audioURLRef.current) {
      URL.revokeObjectURL(audioURLRef.current);
      audioURLRef.current = null;
      setAudioURL(null);
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setPermissionError('مرورگر شما از ضبط مستقیم صدا پشتیبانی نمی‌کند یا صفحه روی بستر امن HTTPS نیست.');
      return;
    }

    try {
      // Request clean musical input when possible (disable aggressive voice-only echo suppression if supported)
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const candidateTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
        'audio/ogg',
      ];
      const supportedMimeType =
        typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'
          ? candidateTypes.find((type) => MediaRecorder.isTypeSupported(type))
          : undefined;

      const mediaRecorder = supportedMimeType
        ? new MediaRecorder(stream, { mimeType: supportedMimeType })
        : new MediaRecorder(stream);

      const actualMimeType = mediaRecorder.mimeType || supportedMimeType || 'audio/webm';
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const elapsedSeconds = Math.max(
          1,
          Math.round((Date.now() - recordingStartTimeRef.current) / 1000)
        );
        if (peakLevelRef.current < 8) {
          setAudioURL(null);
          setHasRecorded(false);
          setPermissionError(
            'صدایی از ساز یا میکروفون دریافت نشد. لطفاً میکروفون را نزدیک‌تر به ساز قرار دهید و دوباره بنوازید.'
          );
          return;
        }

        const audioBlob = new Blob(audioChunksRef.current, { type: actualMimeType });
        const url = URL.createObjectURL(audioBlob);
        audioURLRef.current = url;
        setAudioURL(url);
        setHasRecorded(true);

        const piece = buildInstrumentPiece();
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64data = reader.result as string;
          const rawBase64 = base64data.split(',')[1] || '';
          onRecordingComplete(audioBlob, rawBase64, actualMimeType, elapsedSeconds, piece);
        };
      };

      isRecordingRef.current = true;
      peakLevelRef.current = 0;
      recordingStartTimeRef.current = Date.now();
      mediaRecorder.start(100);
      setIsRecording(true);
      setRecordingDuration(0);

      startVisualizer(stream);
      const enforceGuestLimit = isGuestTrialMode;
      timerIntervalRef.current = setInterval(() => {
        const elapsedMs = Date.now() - recordingStartTimeRef.current;
        const elapsedSec = Math.floor(elapsedMs / 1000);
        setRecordingDuration(
          enforceGuestLimit ? Math.min(GUEST_TRIAL_MAX_SECONDS, elapsedSec) : elapsedSec
        );
        if (enforceGuestLimit && elapsedMs >= GUEST_TRIAL_MAX_SECONDS * 1000) {
          stopRecording();
        }
      }, 250);
    } catch (err) {
      console.error('Instrument mic error', err);
      setPermissionError(
        'دسترسی به میکروفون داده نشد. لطفاً اجازه استفاده از میکروفون را در مرورگر فعال کنید.'
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecordingRef.current) {
      isRecordingRef.current = false;
      try {
        if (mediaRecorderRef.current.state !== 'inactive') {
          mediaRecorderRef.current.stop();
        }
      } catch {
        // Ignore already-stopped recorder
      }
      setIsRecording(false);
      cleanupRecordingAudio();
    }
  };

  const discardRecording = () => {
    cleanupRecordingAudio();
    if (audioURLRef.current) {
      URL.revokeObjectURL(audioURLRef.current);
      audioURLRef.current = null;
    }
    setAudioURL(null);
    setHasRecorded(false);
    setRecordingDuration(0);
    onReset();
  };

  const formatTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  const handleSelectInstrument = (presetId: string) => {
    const found = INSTRUMENT_PRESETS.find((p) => p.id === presetId);
    setSelectedPresetId(presetId);
    if (found && found.samplePieces.length > 0) {
      setPieceTitle(found.samplePieces[0]);
    }
  };

  return (
    <div id="instrument-studio-root" className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* RIGHT/TOP COLUMN (7 cols): Instrument Selector & Piece Metadata + Recorder */}
        <div className="lg:col-span-7 bg-[#17171B] border border-white/10 rounded-2xl p-6 space-y-6 relative overflow-hidden">
          <SectionWatermark variant="instrument" />

          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="text-right">
              <span className="text-xs font-semibold text-[#FFD9A0] block">
                استودیوی ضبط و ارزیابی ساز و موسیقی
              </span>
              <h3 className="text-base sm:text-lg font-extrabold text-white mt-0.5">
                نوازندگی کن و از مربی ساز نمره و تحلیل دقیق بگیر
              </h3>
            </div>

            <button
              type="button"
              onClick={onOpenCoach}
              className="px-4 py-2 rounded-full bg-[#101013] hover:bg-white/5 border border-white/15 text-xs font-bold text-[#FFD9A0] hover:text-white transition flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer self-end sm:self-center"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>گفتگو با استاد نواساز</span>
            </button>
          </div>

          {/* Instrument Preset Selector */}
          <div className="relative z-10 space-y-2.5 text-right">
            <label className="text-xs font-bold text-slate-300 block">۱. ساز خود را انتخاب کنید:</label>
            <div className="flex flex-wrap gap-2">
              {INSTRUMENT_PRESETS.map((preset) => {
                const isActive = preset.id === selectedPresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    disabled={isRecording}
                    onClick={() => handleSelectInstrument(preset.id)}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition cursor-pointer ${
                      isActive
                        ? 'bg-[#F5B544] border-[#F5B544] text-[#0A0A0C]'
                        : 'bg-[#101013] border-white/10 text-slate-300 hover:border-white/25 hover:text-[#0A0A0C]'
                    }`}
                  >
                    {preset.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Piece & Tuning Metadata */}
          <div className="relative z-10 bg-[#101013] border border-white/10 rounded-xl p-4 space-y-3 text-right">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  نام قطعه، گوشه یا اتود:
                </label>
                <input
                  type="text"
                  value={pieceTitle}
                  onChange={(e) => setPieceTitle(e.target.value)}
                  disabled={isRecording}
                  maxLength={70}
                  placeholder={`مثلاً: تکنوازی ${activePreset.name}`}
                  className="w-full bg-[#17171B] border border-white/15 focus:border-[#F5B544] rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">
                  دستگاه / گام یا یادداشت برای مربی (اختیاری):
                </label>
                <input
                  type="text"
                  value={notesOrMaqam}
                  onChange={(e) => setNotesOrMaqam(e.target.value)}
                  disabled={isRecording}
                  maxLength={100}
                  placeholder="مثلاً: دستگاه شور، تمرکز روی یکنواختی مضراب"
                  className="w-full bg-[#17171B] border border-white/15 focus:border-[#F5B544] rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-slate-400">پیشنهاد سریع:</span>
              {activePreset.samplePieces.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  disabled={isRecording}
                  onClick={() => setPieceTitle(sample)}
                  className={`px-2.5 py-1 rounded-full border transition cursor-pointer ${
                    pieceTitle === sample
                      ? 'border-[#F5B544]/60 bg-[#F5B544]/15 text-[#FFD9A0]'
                      : 'border-white/10 bg-[#17171B] text-slate-300 hover:text-white'
                  }`}
                >
                  {sample}
                </button>
              ))}
            </div>

            <div className="border-t border-white/10 pt-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>{activePreset.suggestedTuning}</span>
              <span className="text-[#FFD9A0] font-semibold flex items-center gap-1 shrink-0">
                <Radio className="w-3.5 h-3.5" />
                <span>امتیاز ۹۰+ واجد شرایط پخش در رادیو نوا (پس از تایید ادمین)</span>
              </span>
            </div>
          </div>

          {/* Recorder Deck */}
          <div className="relative z-10 flex flex-col items-center space-y-4">
            <div className="w-full h-24 bg-[#101013] rounded-xl border border-white/10 relative flex items-center justify-center overflow-hidden">
              {isRecording ? (
                <canvas ref={canvasRef} width={440} height={100} className="w-full h-full" />
              ) : hasRecorded && audioURL ? (
                <div className="flex flex-col items-center justify-center text-slate-300 space-y-1.5">
                  <Volume2 className="w-6 h-6 text-[#FFD9A0]" />
                  <span className="text-xs">اجرای ساز ضبط شد و نتیجه ارزیابی زیر نمایش داده می‌شود</span>
                </div>
              ) : !canRecord ? (
                <div className="flex flex-col items-center justify-center text-slate-300 text-xs space-y-1 px-4">
                  <span className="text-amber-300 font-bold text-sm">
                    فرصت تست ۳۰ ثانیه‌ای مهمان انجام شد
                  </span>
                  <span className="text-slate-400">
                    برای ضبط‌های بعدی ساز و ارسال اثر به رادیو نوا رایگان ثبت‌نام کنید
                  </span>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 text-xs space-y-1 px-4">
                  <span className="text-[#FFD9A0] font-semibold text-sm">
                    {isGuestTrialMode
                      ? `تست رایگان مهمان: ۱ بار ضبط ${activePreset.name} تا ۳۰ ثانیه`
                      : `آماده ضبط ${activePreset.name}`}
                  </span>
                  <span>برای شروع ضبط نوازندگی روی دکمه میکروفون کلیک کنید</span>
                </div>
              )}

              {(isRecording || hasRecorded) && (
                <div className="absolute top-2 left-2 bg-[#17171B] border border-white/10 text-xs font-mono tabular-nums px-2 py-0.5 rounded text-white font-bold">
                  {isGuestTrialMode && isRecording
                    ? `${formatTime(recordingDuration)} / 00:30`
                    : formatTime(recordingDuration)}
                </div>
              )}
            </div>

            <div className="flex items-center gap-4">
              {!isRecording && !hasRecorded ? (
                canRecord ? (
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={startRecording}
                    className="bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] px-7 py-3.5 rounded-full shadow-lg flex items-center gap-2 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Mic className="w-4 h-4" />
                    <span>شروع ضبط ساز</span>
                  </motion.button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onRequireAuth?.()}
                    className="bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] px-7 py-3.5 rounded-full shadow-lg flex items-center gap-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>ثبت‌نام یا ورود رایگان برای ادامه ضبط</span>
                  </button>
                )
              ) : isRecording ? (
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  animate={{ scale: [1, 1.04, 1] }}
                  transition={{ repeat: Infinity, duration: 1.4 }}
                  onClick={stopRecording}
                  className="bg-rose-600 hover:bg-rose-500 text-white px-7 py-3.5 rounded-full shadow-lg flex items-center gap-2 text-xs font-bold transition-colors cursor-pointer"
                >
                  <Square className="w-4 h-4 fill-white stroke-none" />
                  <span>توقف و ارسال برای داوری ساز</span>
                </motion.button>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-3">
                  {canRecord ? (
                    <button
                      type="button"
                      onClick={discardRecording}
                      className="bg-[#26262C] hover:bg-[#46324F] text-slate-200 px-4 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 text-rose-400" />
                      <span>ضبط مجدد</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onRequireAuth?.()}
                      className="bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>ثبت‌نام برای ضبط بعدی</span>
                    </button>
                  )}
                  <div className="text-emerald-400 border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5">
                    <CheckCircle className="w-4 h-4" />
                    <span>ضبط ساز کامل شد</span>
                  </div>
                </div>
              )}
            </div>

            {audioURL && !isRecording && (
              <div className="w-full max-w-md bg-[#101013] p-3 rounded-xl border border-white/10">
                <label className="text-slate-300 text-xs block mb-2 font-semibold text-right">
                  شنیدن مجدد اجرای ساز شما:
                </label>
                <audio src={audioURL} controls className="w-full h-9" />
              </div>
            )}

            <AnimatePresence>
              {permissionError && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 text-rose-300 text-xs flex items-start gap-2 max-w-md"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <p className="text-right leading-relaxed">{permissionError}</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* LEFT COLUMN (5 cols): Built-in Metronome + Coach Focus + Tuner Switch */}
        <div className="lg:col-span-5 space-y-6">
          {/* Metronome Card */}
          <div className="bg-[#17171B] border border-white/10 rounded-2xl p-6 space-y-5 text-right">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3.5">
              <div>
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-[#FFD9A0]" />
                  <span>مترونوم استودیویی تمرین</span>
                </h4>
                <span className="text-[11px] text-slate-400 block mt-0.5">
                  هماهنگی ریتم و تمپو پیش از ضبط
                </span>
              </div>
              <span className="text-xl font-black font-mono text-[#FFD9A0] tabular-nums">
                {bpm} <span className="text-[10px] font-normal text-slate-400">BPM</span>
              </span>
            </div>

            {/* Beat visualizer dots */}
            <div className="bg-[#101013] border border-white/10 rounded-xl p-4 flex flex-col items-center space-y-4">
              <div className="flex items-center justify-center gap-3">
                {Array.from({ length: METER_BEATS[meter] }).map((_, idx) => {
                  const beatNum = idx + 1;
                  const isCurrent = isMetronomeOn && activeBeat === beatNum;
                  const isFirst = beatNum === 1;
                  return (
                    <div
                      key={beatNum}
                      className={`w-5 h-5 rounded-full transition-all duration-75 border ${
                        isCurrent
                          ? isFirst
                            ? 'bg-emerald-400 border-emerald-200 scale-125 shadow-lg shadow-emerald-400/40'
                            : 'bg-[#F5B544] border-[#FFD9A0] scale-110'
                          : isFirst
                            ? 'bg-[#17171B] border-emerald-500/40'
                            : 'bg-[#17171B] border-white/15'
                      }`}
                    />
                  );
                })}
              </div>

              <div className="w-full space-y-2">
                <input
                  type="range"
                  min={40}
                  max={180}
                  value={bpm}
                  onChange={(e) => setBpm(Number(e.target.value))}
                  className="w-full accent-[#F5B544] cursor-pointer"
                  aria-label="سرعت مترونوم BPM"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <button
                    type="button"
                    onClick={() => setBpm((v) => Math.max(40, v - 5))}
                    className="px-2 py-0.5 rounded bg-[#17171B] border border-white/10 hover:text-white cursor-pointer"
                  >
                    -۵
                  </button>
                  <div className="flex items-center gap-1.5">
                    {[60, 80, 100, 120].map((presetBpm) => (
                      <button
                        key={presetBpm}
                        type="button"
                        onClick={() => setBpm(presetBpm)}
                        className={`px-2 py-0.5 rounded border cursor-pointer ${
                          bpm === presetBpm
                            ? 'border-[#F5B544] text-[#FFD9A0]'
                            : 'border-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        {presetBpm}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setBpm((v) => Math.min(180, v + 5))}
                    className="px-2 py-0.5 rounded bg-[#17171B] border border-white/10 hover:text-white cursor-pointer"
                  >
                    +۵
                  </button>
                </div>
              </div>

              <div className="w-full flex items-center justify-between gap-2 pt-1">
                <div className="flex bg-[#17171B] p-1 rounded-full border border-white/10 text-[11px] font-mono gap-1">
                  {(['4/4', '6/8', '3/4', '2/4'] as MeterOption[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMeter(m)}
                      className={`px-2.5 py-1 rounded-full cursor-pointer transition ${
                        meter === m ? 'bg-[#F5B544] text-[#0A0A0C]' : 'text-slate-400 hover:text-[#0A0A0C]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setIsMetronomeOn((v) => !v)}
                  className={`px-5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition cursor-pointer ${
                    isMetronomeOn
                      ? 'bg-rose-600 hover:bg-rose-500 text-[#0A0A0C]'
                      : 'bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C]'
                  }`}
                >
                  {isMetronomeOn ? (
                    <>
                      <Square className="w-3.5 h-3.5 fill-white stroke-none" />
                      <span>توقف مترونوم</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-3.5 h-3.5 fill-white stroke-none" />
                      <span>روشن کردن</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              نکته صدابرداری: اگر حین ضبط صدای مترونوم را گوش می‌دهید از هدفون سیمی استفاده کنید تا تیکِ مترونوم وارد تحلیل ساز نشود.
            </p>
          </div>

          {/* Instrument Coach Tips + Tuner Drawer Toggle */}
          <div className="bg-[#17171B] border border-white/10 rounded-2xl p-5 space-y-4 text-right">
            <div>
              <span className="text-[11px] font-semibold text-[#FFD9A0] block">
                معیارهای داوری هوش مصنوعی برای {activePreset.name}:
              </span>
              <p className="text-xs text-slate-300 leading-relaxed mt-1.5">{activePreset.coachFocus}</p>
            </div>

            <button
              type="button"
              onClick={() => setShowTuner((v) => !v)}
              className="w-full py-2.5 px-4 rounded-xl bg-[#101013] hover:bg-white/5 border border-white/15 text-xs font-bold text-white flex items-center justify-between transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Music className="w-4 h-4 text-emerald-400" />
                <span>{showTuner ? 'بستن تیونر زنده ساز' : 'باز کردن تیونر و کوک‌سنج زنده ساز'}</span>
              </span>
              {showTuner ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Live Tuner for Instrument Tuning */}
      {showTuner && (
        <div className="border-t border-white/10 pt-2">
          <LivePitchMonitor />
        </div>
      )}
    </div>
  );
}
