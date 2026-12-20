import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  Square,
  Trash2,
  CheckCircle,
  Volume2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  X,
  UserPlus,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import SectionWatermark from './SectionWatermark';
import LiveWaveformCanvas, { WaveformMode } from './LiveWaveformCanvas';
import RecordedWaveformPlayer from './RecordedWaveformPlayer';
import { PracticeText } from '../types';

const GUEST_TRIAL_MAX_SECONDS = 30;
const WAVEFORM_MODE_STORAGE_KEY = 'nava_waveform_mode';

function loadWaveformMode(): WaveformMode {
  try {
    const saved = localStorage.getItem(WAVEFORM_MODE_STORAGE_KEY);
    if (saved === 'ribbon' || saved === 'bars' || saved === 'hybrid') return saved;
  } catch {
    // Ignore storage issues
  }
  return 'hybrid';
}

interface VoiceRecorderProps {
  onRecordingComplete: (audioBlob: Blob, base64Audio: string, mimeType: string, durationSeconds: number) => void;
  onReset: () => void;
  selectedText?: PracticeText | null;
  sectionLabel?: string;
  onStepText?: (direction: 'prev' | 'next' | 'random') => void;
  onClearText?: () => void;
  isAuthenticated?: boolean;
  guestTrialUsed?: boolean;
  onRequireAuth?: () => void;
}

export default function VoiceRecorder({
  onRecordingComplete,
  onReset,
  selectedText,
  sectionLabel = 'همه بخش‌ها',
  onStepText,
  onClearText,
  isAuthenticated = false,
  guestTrialUsed = false,
  onRequireAuth,
}: VoiceRecorderProps) {
  const isGuestTrialMode = !isAuthenticated && !guestTrialUsed;
  const canRecord = isAuthenticated || !guestTrialUsed;
  const [isRecording, setIsRecording] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioURL, setAudioURL] = useState<string | null>(null);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [hasRecorded, setHasRecorded] = useState(false);
  const [activeAnalyser, setActiveAnalyser] = useState<AnalyserNode | null>(null);
  const [waveformMode, setWaveformMode] = useState<WaveformMode>(loadWaveformMode);
  const [liveLevel, setLiveLevel] = useState<{ rms: number; peak: number; clipping: boolean }>({
    rms: 0,
    peak: 0,
    clipping: false,
  });

  const isRecordingRef = useRef(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioURLRef = useRef<string | null>(null);
  const recordingStartTimeRef = useRef<number>(0);
  const peakLevelRef = useRef<number>(0);

  const handleSelectWaveformMode = (nextMode: WaveformMode) => {
    setWaveformMode(nextMode);
    try {
      localStorage.setItem(WAVEFORM_MODE_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage issues
    }
  };

  useEffect(() => {
    return () => {
      cleanupAudio();
      if (audioURLRef.current) {
        URL.revokeObjectURL(audioURLRef.current);
      }
    };
  }, []);

  const cleanupAudio = () => {
    isRecordingRef.current = false;
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    setActiveAnalyser(null);
    setLiveLevel({ rms: 0, peak: 0, clipping: false });
  };

  const startVisualizer = (stream: MediaStream) => {
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.78;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;
      setActiveAnalyser(analyser);
    } catch (err) {
      console.error('Visualization error', err);
    }
  };

  const handleLevelChange = (level: { rms: number; peak: number; clipping: boolean }) => {
    if (level.peak > peakLevelRef.current) {
      peakLevelRef.current = level.peak;
    }
    setLiveLevel(level);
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
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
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
          setPermissionError('صدایی از میکروفون دریافت نشد یا میکروفون روی سکوت (Mute) است. لطفاً با صدای رسا دوباره ضبط کنید.');
          return;
        }
        const audioBlob = new Blob(audioChunksRef.current, { type: actualMimeType });
        const url = URL.createObjectURL(audioBlob);
        audioURLRef.current = url;
        setAudioURL(url);
        setRecordedBlob(audioBlob);
        setHasRecorded(true);

        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64data = reader.result as string;
          const rawBase64 = base64data.split(',')[1] || '';
          onRecordingComplete(audioBlob, rawBase64, actualMimeType, elapsedSeconds);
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
      console.error('Microphone access denied', err);
      setPermissionError(
        'دسترسی به میکروفون داده نشد. لطفاً در تنظیمات مرورگر اجازه استفاده از میکروفون را بدهید تا صدایتان تحلیل شود.'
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
      cleanupAudio();
    }
  };

  const discardRecording = () => {
    cleanupAudio();
    if (audioURLRef.current) {
      URL.revokeObjectURL(audioURLRef.current);
      audioURLRef.current = null;
    }
    setAudioURL(null);
    setRecordedBlob(null);
    setHasRecorded(false);
    setRecordingDuration(0);
    onReset();
  };

  const formatTime = (seconds: number) => {
    const min = Math.floor(seconds / 60);
    const sec = seconds % 60;
    return `${min.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };

  return (
    <div id="voice-recorder-container" className="bg-[#221729]/90 backdrop-blur-sm border border-[#F3E6DA]/12 rounded-3xl p-6 relative overflow-hidden">
      <SectionWatermark variant="mic" />
      <div className="relative z-10 flex flex-col items-center justify-center space-y-5 text-center">
        <div className="space-y-2 w-full flex flex-col items-center">
          <span className="text-xs font-medium text-[#E9BE82]">
            استودیوی ضبط صدا · بخش فعال: {sectionLabel}
          </span>
          <h3 className="font-poem text-2xl font-bold text-[#FAF3EA]">
            {selectedText ? `در حال خوانش: ${selectedText.title}` : 'تمرین گفتار یا آواز آزاد'}
          </h3>

          {/* Instant Switcher Controls right inside Recorder */}
          {onStepText && !isRecording && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onStepText('prev')}
                className="px-3 py-1 rounded-full bg-[#160F1C]/80 hover:bg-[#33243B] border border-[#F3E6DA]/12 text-[11px] font-semibold text-[#ECE1E8] flex items-center gap-1 transition cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
                <span>اثر قبلی</span>
              </button>

              <button
                type="button"
                onClick={() => onStepText('next')}
                className="px-3.5 py-1 rounded-full bg-[#B84A69]/25 hover:bg-[#B84A69]/35 border border-[#E2859B]/45 text-[11px] font-bold text-[#FAF3EA] flex items-center gap-1 transition cursor-pointer"
              >
                <span>شعر / متن بعدی</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => onStepText('random')}
                className="px-2.5 py-1 rounded-full bg-[#160F1C]/80 hover:bg-[#33243B] border border-[#F3E6DA]/12 text-[11px] font-medium text-[#E9BE82] flex items-center gap-1 transition cursor-pointer"
                title="انتخاب تصادفی شعر یا متن دیگر"
              >
                <Shuffle className="w-3 h-3" />
                <span>تصادفی</span>
              </button>

              {selectedText && onClearText && (
                <button
                  type="button"
                  onClick={onClearText}
                  className="px-2.5 py-1 rounded-full bg-[#160F1C]/80 hover:bg-[#33243B] border border-[#F3E6DA]/12 text-[11px] font-medium text-[#B9A7B8] hover:text-[#FAF3EA] flex items-center gap-1 transition cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  <span>آزاد</span>
                </button>
              )}
            </div>
          )}

          {selectedText ? (
            <div className="w-full max-w-lg bg-[#160F1C]/85 border border-[#E9BE82]/22 rounded-2xl px-6 py-4 font-poem text-lg sm:text-xl leading-[1.95] text-[#FAF3EA] whitespace-pre-line text-center mt-2">
              {selectedText.text}
            </div>
          ) : (
            <p className="text-xs text-[#B9A7B8] mt-1 max-w-sm leading-relaxed">
              دکمه ضبط زیر را بزن تا صدایت شنیده شود، یا با «شعر / متن بعدی» یک قطعه شاعرانه انتخاب کن.
            </p>
          )}
        </div>

        {/* Studio Waveform Stage & Mode Switcher */}
        <div className="w-full max-w-xl space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1 p-0.5 bg-[#160F1C]/90 rounded-lg border border-[#F3E6DA]/12">
              {(
                [
                  { id: 'hybrid', label: 'ترکیبی' },
                  { id: 'ribbon', label: 'موج روان' },
                  { id: 'bars', label: 'میله متقارن' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectWaveformMode(m.id)}
                  className={`px-2.5 py-1 rounded-md font-semibold whitespace-nowrap shrink-0 transition cursor-pointer ${
                    waveformMode === m.id
                      ? 'bg-gradient-to-l from-[#B84A69] to-[#B65678] text-[#FAF3EA]'
                      : 'text-[#B9A7B8] hover:text-[#FAF3EA]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {isRecording ? (
              <div className="flex items-center gap-2 text-[11px] tabular-nums">
                <span
                  className={
                    liveLevel.clipping
                      ? 'text-rose-400 font-bold'
                      : liveLevel.rms > 0.14
                        ? 'text-emerald-300 font-semibold'
                        : 'text-[#B9A7B8]'
                  }
                >
                  {liveLevel.clipping
                    ? 'صدا بیش‌ازحد قوی است'
                    : liveLevel.rms > 0.14
                      ? 'سطح صدا عالی است'
                      : 'کمی رساتر بخوانید'}
                </span>
                <div className="w-16 h-1.5 bg-[#160F1C] rounded-full overflow-hidden border border-[#F3E6DA]/12">
                  <div
                    className={`h-full transition-all duration-75 ${
                      liveLevel.clipping
                        ? 'bg-rose-500'
                        : liveLevel.rms > 0.14
                          ? 'bg-emerald-300'
                          : 'bg-[#E9BE82]'
                    }`}
                    style={{ width: `${Math.min(100, Math.round(liveLevel.rms * 100))}%` }}
                  />
                </div>
              </div>
            ) : (
              <span className="text-[#9E8D9B]">
                موج‌نگار زنده ۶۰ فریم
              </span>
            )}
          </div>

          <div className="w-full h-32 sm:h-36 bg-[#160F1C]/90 rounded-2xl border border-[#F3E6DA]/12 relative flex items-center justify-center overflow-hidden">
            {isRecording ? (
              <LiveWaveformCanvas
                analyser={activeAnalyser}
                isRecording={isRecording}
                mode={waveformMode}
                onLevelChange={handleLevelChange}
              />
            ) : hasRecorded && audioURL ? (
              <div className="flex flex-col items-center justify-center text-[#ECE1E8] space-y-2">
                <Volume2 className="w-6 h-6 text-[#E9BE82]" />
                <span className="text-xs">صدایت آماده بازبینی و تحلیل است</span>
              </div>
            ) : !canRecord ? (
              <div className="flex flex-col items-center justify-center text-[#ECE1E8] text-xs space-y-1 px-4">
                <span className="text-[#E9BE82] font-bold text-sm">فرصت تست ۳۰ ثانیه‌ای مهمان انجام شد</span>
                <span className="text-[#B9A7B8]">برای ضبط‌های بعدی، ذخیره پیشرفت و حضور در رادیو نوا رایگان وارد شوید</span>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center text-[#B9A7B8] text-xs space-y-1 px-4">
                <span className="text-[#F0B6C2] font-semibold text-sm">
                  {isGuestTrialMode ? '۱ فرصت تست رایگان مهمان (حداکثر ۳۰ ثانیه)' : 'میکروفون آماده شنیدن توست'}
                </span>
                <span>برای شروع روی دکمه ضبط کلیک کن</span>
              </div>
            )}

            {(isRecording || hasRecorded) && (
              <div className="absolute top-2.5 left-2.5 bg-[#221729]/90 border border-[#F3E6DA]/12 text-xs font-mono tabular-nums px-2 py-0.5 rounded text-[#FAF3EA] font-bold">
                {isGuestTrialMode && isRecording
                  ? `${formatTime(recordingDuration)} / 00:30`
                  : formatTime(recordingDuration)}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          {!isRecording && !hasRecorded ? (
            canRecord ? (
              <motion.button
                type="button"
                whileHover={{ scale: 1.06 }}
                whileTap={{ scale: 0.95 }}
                onClick={startRecording}
                className="bg-gradient-to-br from-[#E2859B] to-[#C25474] hover:from-[#F09CB0] hover:to-[#B84A69] text-[#FAF3EA] p-5 rounded-full shadow-lg shadow-[#B84A69]/30 focus:outline-none flex items-center justify-center transition-colors cursor-pointer"
                id="start-rec-btn"
                aria-label="شروع ضبط صدا"
              >
                <Mic className="w-6 h-6 text-[#FAF3EA]" />
              </motion.button>
            ) : (
              <button
                type="button"
                onClick={() => onRequireAuth?.()}
                id="start-rec-btn"
                className="bg-gradient-to-l from-[#B84A69] to-[#C25474] hover:from-[#E2859B] hover:to-[#B84A69] text-[#FAF3EA] px-6 py-3.5 rounded-full shadow-lg flex items-center gap-2 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>ثبت‌نام یا ورود رایگان برای ادامه ضبط</span>
              </button>
            )
          ) : isRecording ? (
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className={`absolute inset-0 rounded-full pointer-events-none transition-transform duration-75 ${
                  liveLevel.clipping ? 'bg-rose-500/35' : 'bg-[#E9BE82]/30'
                }`}
                style={{
                  transform: `scale(${1 + Math.min(0.65, liveLevel.rms * 0.72)})`,
                  opacity: 0.25 + Math.min(0.65, liveLevel.rms * 0.8),
                }}
              />
              <motion.button
                type="button"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={stopRecording}
                className="relative z-10 bg-rose-600 hover:bg-rose-500 text-white p-5 rounded-full shadow-lg focus:outline-none flex items-center justify-center transition-colors cursor-pointer"
                id="stop-rec-btn"
                aria-label="توقف ضبط صدا"
              >
                <Square className="w-6 h-6 fill-white stroke-none" />
              </motion.button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-3" id="rec-complete-options">
              {canRecord ? (
                <button
                  type="button"
                  onClick={discardRecording}
                  className="bg-[#33243B] hover:bg-[#46324F] text-[#ECE1E8] px-4 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4 text-rose-300" />
                  <span>ضبط مجدد</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onRequireAuth?.()}
                  className="bg-gradient-to-l from-[#B84A69] to-[#C25474] hover:from-[#E2859B] hover:to-[#B84A69] text-[#FAF3EA] px-5 py-2.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>ثبت‌نام برای ضبط بعدی</span>
                </button>
              )}

              <div className="text-emerald-300 border border-emerald-400/25 bg-emerald-500/10 px-4 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4" />
                <span>ضبط کامل شد</span>
              </div>
            </div>
          )}
        </div>

        {audioURL && !isRecording && (
          <RecordedWaveformPlayer audioUrl={audioURL} audioBlob={recordedBlob} />
        )}

        <AnimatePresence>
          {permissionError && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="bg-rose-500/10 border border-rose-500/25 rounded-2xl p-4 text-rose-200 text-xs flex items-start gap-2 max-w-md"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <p className="text-right leading-relaxed">{permissionError}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
