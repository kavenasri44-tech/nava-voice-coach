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
  Upload,
  FileAudio,
  FileText,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { motion } from 'motion/react';
import { PracticeText } from '../types';
import SectionWatermark from './SectionWatermark';

const GUEST_TRIAL_MAX_SECONDS = 30;

interface KaraokeStudioProps {
  selectedText: PracticeText | null;
  onRecordingComplete: (
    audioBlob: Blob,
    base64Audio: string,
    mimeType: string,
    durationSeconds: number,
    piece: PracticeText
  ) => void;
  isAuthenticated?: boolean;
  guestTrialUsed?: boolean;
  onRequireAuth?: () => void;
}

interface ParsedLyricLine {
  timeSec: number | null;
  text: string;
}

function parseLyricsWithOptionalLrc(raw: string): ParsedLyricLine[] {
  const timestampRegex = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
  const rows = raw.split('\n');
  const parsed: ParsedLyricLine[] = [];

  for (const row of rows) {
    const trimmed = row.trim();
    if (!trimmed) continue;

    // Skip LRC metadata tags like [ar:...], [ti:...]
    if (/^\[[a-zA-Z]+:.*\]$/.test(trimmed)) continue;

    const matches = [...trimmed.matchAll(timestampRegex)];
    const cleanText = trimmed.replace(timestampRegex, '').trim();
    if (!cleanText) continue;

    if (matches.length > 0) {
      for (const m of matches) {
        const min = Number(m[1] || 0);
        const sec = Number(m[2] || 0);
        const fracRaw = m[3] || '0';
        const frac = Number(fracRaw) / (fracRaw.length === 3 ? 1000 : fracRaw.length === 2 ? 100 : 10);
        parsed.push({ timeSec: min * 60 + sec + frac, text: cleanText });
      }
    } else {
      parsed.push({ timeSec: null, text: cleanText });
    }
  }

  // Sort timed lines chronologically if LRC timestamps exist
  const hasAnyTimes = parsed.some((p) => p.timeSec !== null);
  if (hasAnyTimes) {
    parsed.sort((a, b) => (a.timeSec ?? 999999) - (b.timeSec ?? 999999));
  }

  return parsed;
}

export default function KaraokeStudio({
  selectedText,
  onRecordingComplete,
  isAuthenticated = false,
  guestTrialUsed = false,
  onRequireAuth,
}: KaraokeStudioProps) {
  const isGuestTrialMode = !isAuthenticated && !guestTrialUsed;
  const canRecord = isAuthenticated || !guestTrialUsed;
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [customSongTitle, setCustomSongTitle] = useState<string>('آهنگ کارائوکه من');
  const [customLyricsText, setCustomLyricsText] = useState<string>(
    'خط اول شعر یا ترانه خود را اینجا بنویسید\nخط دوم هم‌زمان هنگام پخش آهنگ در پایین صحنه نمایش داده می‌شود\nمی‌توانید فایل زیرنویس .lrc هم بارگذاری کنید تا سطرها سر ثانیه دقیق روشن شوند\nپس از پایان خواندن، صدای شما برای امتیازدهی هوشمند تحلیل می‌شود'
  );

  const [vocalRemoverEnabled, setVocalRemoverEnabled] = useState<boolean>(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [musicVolume, setMusicVolume] = useState<number>(0.75);
  const [withMicRecording, setWithMicRecording] = useState<boolean>(true);
  const [responsibilityAccepted, setResponsibilityAccepted] = useState<boolean>(true);

  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [currentLineIdx, setCurrentLineIdx] = useState<number>(0);
  const [uploadTime, setUploadTime] = useState<{ current: number; duration: number }>({
    current: 0,
    duration: 0,
  });
  const [micError, setMicError] = useState<string | null>(null);
  const [recordedNotice, setRecordedNotice] = useState<boolean>(false);
  const [recDuration, setRecDuration] = useState<number>(0);

  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Mic Recorder Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recStartRef = useRef<number>(0);
  const micAnalyserCtxRef = useRef<AudioContext | null>(null);
  const peakMicLevelRef = useRef<number>(0);
  const micRafRef = useRef<number | null>(null);

  // Uploaded Audio Web Audio Vocal Remover Graph Refs
  const uploadAudioRef = useRef<HTMLAudioElement | null>(null);
  const uploadCtxRef = useRef<AudioContext | null>(null);
  const uploadSourceConnectedRef = useRef<boolean>(false);
  const dryGainRef = useRef<GainNode | null>(null);
  const karaokeGainRef = useRef<GainNode | null>(null);
  const uploadMasterGainRef = useRef<GainNode | null>(null);

  const parsedLines = parseLyricsWithOptionalLrc(customLyricsText);
  const hasLrcTimestamps = parsedLines.some((l) => l.timeSec !== null);

  // Pre-fill custom poem if user already created one in PracticeTexts
  useEffect(() => {
    if (selectedText?.isCustom) {
      setCustomSongTitle(selectedText.title);
      setCustomLyricsText(selectedText.text);
    }
  }, [selectedText?.id]);

  // Live update audio speed, volume, and Mid/Side vocal remover mix
  useEffect(() => {
    if (uploadAudioRef.current) {
      uploadAudioRef.current.playbackRate = playbackRate;
      if (!uploadSourceConnectedRef.current) {
        uploadAudioRef.current.volume = musicVolume;
      }
    }
    if (uploadMasterGainRef.current && uploadCtxRef.current) {
      uploadMasterGainRef.current.gain.setTargetAtTime(
        musicVolume,
        uploadCtxRef.current.currentTime,
        0.05
      );
    }
    if (dryGainRef.current && karaokeGainRef.current && uploadCtxRef.current) {
      const now = uploadCtxRef.current.currentTime;
      dryGainRef.current.gain.setTargetAtTime(vocalRemoverEnabled ? 0 : 1, now, 0.06);
      karaokeGainRef.current.gain.setTargetAtTime(vocalRemoverEnabled ? 1.35 : 0, now, 0.06);
    }
  }, [vocalRemoverEnabled, musicVolume, playbackRate]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      if (recTimerRef.current) clearInterval(recTimerRef.current);
      stopMicMonitor();
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore
        }
      }
      stopMicStreamOnly();
      if (uploadCtxRef.current && uploadCtxRef.current.state !== 'closed') {
        uploadCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Revoke previous blob URL when replaced
  useEffect(() => {
    return () => {
      if (uploadedUrl) {
        URL.revokeObjectURL(uploadedUrl);
      }
    };
  }, [uploadedUrl]);

  const stopMicMonitor = () => {
    if (micRafRef.current) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = null;
    }
    if (micAnalyserCtxRef.current && micAnalyserCtxRef.current.state !== 'closed') {
      micAnalyserCtxRef.current.close().catch(() => {});
      micAnalyserCtxRef.current = null;
    }
  };

  const stopMicStreamOnly = () => {
    stopMicMonitor();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const startMicEnergyMonitor = (stream: MediaStream) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        peakMicLevelRef.current = 100;
        return;
      }
      const ctx = new AudioCtx();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const src = ctx.createMediaStreamSource(stream);
      src.connect(analyser);
      micAnalyserCtxRef.current = ctx;
      peakMicLevelRef.current = 0;

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!micAnalyserCtxRef.current) return;
        analyser.getByteFrequencyData(data);
        for (let i = 0; i < data.length; i++) {
          if (data[i] > peakMicLevelRef.current) peakMicLevelRef.current = data[i];
        }
        micRafRef.current = requestAnimationFrame(tick);
      };
      tick();
    } catch {
      peakMicLevelRef.current = 100;
    }
  };

  const setupUploadVocalRemoverGraph = () => {
    const audioEl = uploadAudioRef.current;
    if (!audioEl) return;
    if (uploadSourceConnectedRef.current) {
      if (uploadCtxRef.current?.state === 'suspended') {
        uploadCtxRef.current.resume().catch(() => {});
      }
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      const source = ctx.createMediaElementSource(audioEl);

      const master = ctx.createGain();
      master.gain.setValueAtTime(musicVolume, ctx.currentTime);
      master.connect(ctx.destination);

      // Dry stereo branch
      const dryGain = ctx.createGain();
      dryGain.gain.setValueAtTime(vocalRemoverEnabled ? 0 : 1, ctx.currentTime);
      source.connect(dryGain);
      dryGain.connect(master);

      // Mid-Side Karaoke Vocal Suppression branch (L - R + <185Hz bass crossover preservation)
      const karaokeGain = ctx.createGain();
      karaokeGain.gain.setValueAtTime(vocalRemoverEnabled ? 1.35 : 0, ctx.currentTime);

      const splitter = ctx.createChannelSplitter(2);
      const invertR = ctx.createGain();
      invertR.gain.setValueAtTime(-1, ctx.currentTime);
      const sideSum = ctx.createGain();

      const bassLP = ctx.createBiquadFilter();
      bassLP.type = 'lowpass';
      bassLP.frequency.setValueAtTime(185, ctx.currentTime);
      const bassKeepGain = ctx.createGain();
      bassKeepGain.gain.setValueAtTime(0.65, ctx.currentTime);

      source.connect(splitter);
      splitter.connect(sideSum, 0);
      splitter.connect(invertR, 1);
      invertR.connect(sideSum);
      sideSum.connect(karaokeGain);

      source.connect(bassLP);
      bassLP.connect(bassKeepGain);
      bassKeepGain.connect(karaokeGain);

      karaokeGain.connect(master);

      uploadCtxRef.current = ctx;
      dryGainRef.current = dryGain;
      karaokeGainRef.current = karaokeGain;
      uploadMasterGainRef.current = master;
      uploadSourceConnectedRef.current = true;
    } catch {
      // Fallback gracefully to direct HTMLAudioElement playback
    }
  };

  const buildPieceMetadata = (): PracticeText => {
    const cleanLyrics = parsedLines.map((l) => l.text).join('\n').trim();
    return {
      id: `karaoke-upload-${Date.now()}`,
      title: customSongTitle.trim() || uploadedFileName || 'اجرای کارائوکه با آهنگ کاربر',
      category: 'singing',
      sectionGroup: 'singing',
      farsiCategory: 'کارائوکه با آهنگ دلخواه',
      text: cleanLyrics || customSongTitle,
      author: 'اجرای کاربر',
      difficulty: 'medium',
      farsiDifficulty: 'اجرای کارائوکه',
      suggestedTempo: 'هم‌خوانی با فایل بارگذاری‌شده کاربر',
      radioEligible: cleanLyrics.length >= 25 && responsibilityAccepted,
      isCustom: true,
    };
  };

  const stopAll = () => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    if (recTimerRef.current) {
      clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    if (uploadAudioRef.current && !uploadAudioRef.current.paused) {
      uploadAudioRef.current.pause();
    }

    setIsPlaying(false);
    setCountdown(null);

    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    } else {
      stopMicStreamOnly();
    }
    setIsRecording(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (isPlaying) stopAll();

    const nextUrl = URL.createObjectURL(file);
    setUploadedUrl(nextUrl);
    setUploadedFileName(file.name);
    const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
    setCustomSongTitle(cleanName || 'آهنگ دلخواه من');
    setUploadTime({ current: 0, duration: 0 });
    setCurrentLineIdx(0);
    setMicError(null);
  };

  const handleLrcUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (text.trim()) {
        setCustomLyricsText(text);
        setCurrentLineIdx(0);
      }
    } catch {
      setMicError('خواندن فایل متن با خطا مواجه شد.');
    }
  };

  const handleStartKaraoke = async () => {
    if (withMicRecording && !canRecord) {
      onRequireAuth?.();
      return;
    }
    if (!uploadedUrl) {
      setMicError('لطفاً ابتدا یک فایل صوتی (MP3, WAV, M4A, OGG) از دستگاه خود انتخاب کنید.');
      return;
    }
    if (withMicRecording && !responsibilityAccepted) {
      setMicError('لطفاً پیش از ضبط هم‌زمان، تاییدیه استفاده از هدفون و مسئولیت محتوا را فعال کنید.');
      return;
    }

    setMicError(null);
    setRecordedNotice(false);

    if (withMicRecording) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setMicError('مرورگر امکان ضبط هم‌زمان ندارد؛ فایل صوتی بدون ضبط پخش می‌شود.');
      } else {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamRef.current = stream;
          startMicEnergyMonitor(stream);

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

          const capturedPiece = buildPieceMetadata();
          mr.onstop = () => {
            const elapsed = Math.max(1, Math.round((Date.now() - recStartRef.current) / 1000));
            const peak = peakMicLevelRef.current;
            const blob = new Blob(chunksRef.current, { type: actualMime });
            stopMicStreamOnly();

            if (peak < 8) {
              setMicError('صدایی از میکروفون دریافت نشد. لطفاً میکروفون را بررسی کرده و هنگام پخش بخوانید.');
              return;
            }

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
          setRecDuration(0);
          mr.start(150);
          setIsRecording(true);
          const enforceGuestLimit = isGuestTrialMode;
          if (recTimerRef.current) clearInterval(recTimerRef.current);
          recTimerRef.current = setInterval(() => {
            const elapsedMs = Date.now() - recStartRef.current;
            const elapsedSec = Math.floor(elapsedMs / 1000);
            setRecDuration(
              enforceGuestLimit ? Math.min(GUEST_TRIAL_MAX_SECONDS, elapsedSec) : elapsedSec
            );
            if (enforceGuestLimit && elapsedMs >= GUEST_TRIAL_MAX_SECONDS * 1000) {
              stopAll();
            }
          }, 250);
        } catch {
          setMicError('اجازه میکروفون داده نشد؛ موسیقی بدون ضبط صوت پخش می‌شود.');
        }
      }
    }

    setIsPlaying(true);
    setCountdown(3);

    let count = 3;
    countdownTimerRef.current = setInterval(() => {
      count -= 1;
      if (count <= 0) {
        if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
        countdownTimerRef.current = null;
        setCountdown(null);

        if (uploadAudioRef.current) {
          setupUploadVocalRemoverGraph();
          uploadAudioRef.current.currentTime = uploadTime.current || 0;
          uploadAudioRef.current.play().catch(() => {
            setMicError('امکان پخش این فایل صوتی وجود نداشت؛ فرمت MP3 یا WAV استاندارد را امتحان کنید.');
          });
        }
      } else {
        setCountdown(count);
      }
    }, 750);
  };

  const safeLineIdx = Math.min(currentLineIdx, Math.max(0, parsedLines.length - 1));
  const currentLine = parsedLines[safeLineIdx]?.text ?? '';
  const nextLine =
    parsedLines[safeLineIdx + 1]?.text ?? (parsedLines.length > 1 ? parsedLines[0]?.text : '');

  const formatSeconds = (sec: number) => {
    if (!Number.isFinite(sec) || sec <= 0) return '00:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div id="karaoke-studio-workspace" className="space-y-6">
      {/* Top Privacy & Responsibility Banner */}
      <div className="bg-[#17171B] border border-emerald-500/25 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="text-right space-y-1">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
            <Music2 className="w-4 h-4" />
            <span>استودیوی کارائوکه با آهنگ دلخواه شما</span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            فایل صوتی خودتان را در مرورگر بارگذاری کنید، صدای خواننده را کاهش دهید و هم‌زمان با متن شعر روی آن بخوانید.
          </p>
        </div>

        <div className="bg-[#101013] border border-white/10 rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-[11px] text-slate-300 shrink-0">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>پردازش ۱۰۰٪ در مرورگر شما · مسئولیت قانونی فایل بر عهده کاربر است</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Audio & Lyrics Upload Controls */}
        <div className="lg:col-span-5 bg-[#17171B] border border-white/10 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-4 relative overflow-hidden">
          <SectionWatermark variant="radio" />

          <div className="relative z-10 space-y-4 text-right">
            <div className="border-b border-white/10 pb-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileAudio className="w-4 h-4 text-emerald-400" />
                <span>۱. انتخاب فایل آهنگ و متن شعر</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">
                هیچ فایل آهنگی روی سرور سایت آپلود یا نگهداری نمی‌شود.
              </p>
            </div>

            {/* Audio File Picker */}
            <label className="block border-2 border-dashed border-emerald-500/40 hover:border-emerald-400 bg-[#101013] rounded-2xl p-5 text-center cursor-pointer transition">
              <input type="file" accept="audio/*" onChange={handleFileUpload} className="hidden" />
              <Upload className="w-7 h-7 text-emerald-400 mx-auto mb-2" />
              <div className="text-xs font-bold text-white">
                {uploadedFileName
                  ? `آهنگ انتخاب‌شده: ${uploadedFileName}`
                  : 'انتخاب فایل آهنگ از دستگاه (MP3, WAV, M4A, OGG)'}
              </div>
              <span className="text-[11px] text-slate-400 mt-1 block">
                پشتیبانی هم از فایل بیکلام و هم از آهنگ اصلی خواننده‌دار
              </span>
            </label>

            {uploadedUrl && (
              <audio
                ref={uploadAudioRef}
                src={uploadedUrl}
                onLoadedMetadata={(e) => {
                  const dur = e.currentTarget.duration;
                  setUploadTime({ current: 0, duration: Number.isFinite(dur) ? dur : 0 });
                }}
                onTimeUpdate={(e) => {
                  const cur = e.currentTarget.currentTime;
                  const dur = e.currentTarget.duration || 0;
                  setUploadTime({ current: cur, duration: dur });

                  if (parsedLines.length > 0) {
                    if (hasLrcTimestamps) {
                      let matched = 0;
                      for (let i = 0; i < parsedLines.length; i++) {
                        const ts = parsedLines[i].timeSec;
                        if (ts !== null && cur >= ts) {
                          matched = i;
                        }
                      }
                      setCurrentLineIdx(matched);
                    } else if (dur > 0) {
                      const autoIdx = Math.min(
                        parsedLines.length - 1,
                        Math.floor((cur / dur) * parsedLines.length)
                      );
                      setCurrentLineIdx(autoIdx);
                    }
                  }
                }}
                onEnded={() => {
                  if (isPlaying) stopAll();
                }}
                className="hidden"
              />
            )}

            <div>
              <label className="text-xs font-semibold text-slate-300 block mb-1">عنوان قطعه / آهنگ</label>
              <input
                type="text"
                value={customSongTitle}
                onChange={(e) => setCustomSongTitle(e.target.value)}
                className="w-full bg-[#101013] border border-white/15 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none"
              />
            </div>

            {/* Vocal Remover Toggle */}
            <div className="bg-[#101013] border border-emerald-500/30 rounded-xl p-3.5 flex items-center justify-between gap-3">
              <div className="text-right">
                <div className="text-xs font-bold text-white">کاهش صدای خواننده (حالت کارائوکه)</div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  فیلتر حذف نسبی صدای خواننده با حفظ بیس و ریتم آهنگ
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVocalRemoverEnabled((prev) => !prev)}
                className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition cursor-pointer shrink-0 ${
                  vocalRemoverEnabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#17171B] border border-white/15 text-slate-400'
                }`}
              >
                {vocalRemoverEnabled ? 'روشن' : 'خاموش'}
              </button>
            </div>

            {/* Lyrics Input + LRC Upload */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-300">
                  ۲. متن شعر یا فایل زمان‌بندی‌شده (.lrc / .txt):
                </label>
                <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#101013] hover:bg-white/5 border border-white/15 text-[11px] text-[#FFD9A0] font-semibold cursor-pointer transition">
                  <FileText className="w-3 h-3" />
                  <span>بارگذاری فایل LRC</span>
                  <input type="file" accept=".lrc,.txt" onChange={handleLrcUpload} className="hidden" />
                </label>
              </div>
              <textarea
                value={customLyricsText}
                onChange={(e) => setCustomLyricsText(e.target.value)}
                rows={6}
                placeholder="هر مصرع یا سطر را در یک خط بنویسید (فرمت [00:15.00] متن هم پشتیبانی می‌شود)..."
                className="w-full bg-[#101013] border border-white/15 focus:border-emerald-500 rounded-xl p-3 text-xs leading-relaxed text-white placeholder-slate-500 outline-none resize-y"
              />
              {hasLrcTimestamps && (
                <p className="text-[11px] text-emerald-400">
                  زمان‌بندی دقیق LRC شناسایی شد؛ خطوط شعر سر ثانیه دقیق روشن می‌شوند.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Player Controls Top + Synced Lyrics Bottom */}
        <div className="lg:col-span-7 bg-[#17171B] border border-white/10 rounded-2xl p-5 sm:p-6 flex flex-col justify-between min-h-[560px] relative overflow-hidden space-y-5">
          <SectionWatermark variant="mic" />

          {/* TOP: Player & Mix Controls */}
          <div className="relative z-10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="text-right">
                <h4 className="text-base font-extrabold text-white">{customSongTitle}</h4>
                <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                  <span>{uploadedFileName || 'هنوز فایلی انتخاب نشده است'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400">
                    {vocalRemoverEnabled ? 'حذف صدای خواننده فعال' : 'پخش عادی استریو'}
                  </span>
                </div>
              </div>

              <div className="bg-[#101013] border border-white/10 rounded-full px-3.5 py-1.5 text-xs font-mono text-[#FFD9A0] tabular-nums">
                {formatSeconds(uploadTime.current)} / {formatSeconds(uploadTime.duration)}
              </div>
            </div>

            {/* Seek, Speed & Volume Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-[#101013] border border-white/10 rounded-xl p-3.5">
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                  <span>نوار زمان آهنگ</span>
                  <span className="font-mono text-slate-400 tabular-nums">
                    {formatSeconds(uploadTime.current)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, uploadTime.duration)}
                  step={0.5}
                  value={uploadTime.current}
                  disabled={!uploadedUrl}
                  onChange={(e) => {
                    const t = Number(e.target.value);
                    if (uploadAudioRef.current) {
                      uploadAudioRef.current.currentTime = t;
                    }
                    setUploadTime((prev) => ({ ...prev, current: t }));
                  }}
                  className="w-full accent-emerald-500 cursor-pointer disabled:opacity-40"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                  <span>سرعت پخش</span>
                  <span className="font-mono text-emerald-400 tabular-nums">{playbackRate.toFixed(2)}x</span>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.2}
                  step={0.05}
                  value={playbackRate}
                  onChange={(e) => setPlaybackRate(Number(e.target.value))}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                  <span className="flex items-center gap-1">
                    <Volume2 className="w-3 h-3" />
                    <span>ولوم موسیقی</span>
                  </span>
                  <span className="font-mono text-[#FFD9A0] tabular-nums">{Math.round(musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={100}
                  value={Math.round(musicVolume * 100)}
                  onChange={(e) => setMusicVolume(Number(e.target.value) / 100)}
                  className="w-full accent-[#F5B544] cursor-pointer"
                />
              </div>
            </div>

            {/* Mic Recording Toggle & Responsibility Checkbox */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  disabled={isPlaying}
                  onClick={() => setWithMicRecording((prev) => !prev)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50 ${
                    withMicRecording
                      ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300'
                      : 'bg-[#101013] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>ضبط هم‌زمان صدا و دریافت امتیاز: {withMicRecording ? 'فعال' : 'فقط تمرین'}</span>
                </button>
              </div>

              {withMicRecording && (
                <label className="flex items-start gap-2.5 bg-[#101013] border border-white/10 rounded-xl p-3 text-[11px] text-slate-300 leading-relaxed cursor-pointer">
                  <input
                    type="checkbox"
                    checked={responsibilityAccepted}
                    onChange={(e) => setResponsibilityAccepted(e.target.checked)}
                    className="mt-0.5 accent-emerald-500 cursor-pointer shrink-0"
                  />
                  <span>
                    تایید می‌کنم با هدفون می‌خوانم تا موسیقی پس‌زمینه دارای کپی‌رایت وارد صدای ضبط‌شده نشود و مسئولیت حقوقی استفاده از فایل صوتی بارگذاری‌شده بر عهده من است.
                  </span>
                </label>
              )}
            </div>
          </div>

          {/* BOTTOM: Synced Lyrics Teleprompter */}
          <div className="relative z-10 bg-[#101013] border border-[#F5B544]/30 rounded-2xl p-5 sm:p-7 flex-1 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 border-b border-white/10 pb-2.5">
              <span>متن شعر هم‌زمان (پایین پخش‌کننده)</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCurrentLineIdx((i) => Math.max(0, i - 1))}
                  className="p-1 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
                  title="سطر قبلی"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
                <span className="tabular-nums text-[#FFD9A0]">
                  سطر {safeLineIdx + 1} از {Math.max(1, parsedLines.length)}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentLineIdx((i) => (parsedLines.length > 0 ? (i + 1) % parsedLines.length : 0))
                  }
                  className="p-1 rounded-full bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer"
                  title="سطر بعدی"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {countdown !== null ? (
              <motion.div
                key={countdown}
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="py-10 text-center space-y-2"
              >
                <span className="text-6xl font-black text-[#FFD9A0] font-mono tabular-nums block">
                  {countdown}
                </span>
                <span className="text-xs text-slate-300">هدفون روی گوش، نفس عمیق... الان پخش می‌شود!</span>
              </motion.div>
            ) : (
              <div className="space-y-4 text-center py-2">
                <motion.div
                  key={`${safeLineIdx}-${currentLine}`}
                  initial={{ opacity: 0.4, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#F5B544]/15 border border-[#F5B544]/50 rounded-2xl px-5 py-4"
                >
                  <p className="text-base sm:text-xl font-black text-white leading-loose">
                    {currentLine || 'متن شعر اینجا نمایش داده می‌شود'}
                  </p>
                </motion.div>

                {nextLine && parsedLines.length > 1 && (
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    <span className="text-slate-500 ml-1.5">سطر بعدی:</span>
                    <span>{nextLine}</span>
                  </p>
                )}

                {parsedLines.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                    {parsedLines.map((line, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setCurrentLineIdx(i)}
                        className={`px-2.5 py-1 rounded-full text-[11px] transition cursor-pointer ${
                          i === safeLineIdx
                            ? 'bg-[#F5B544] text-[#0A0A0C] font-bold'
                            : 'bg-white/5 text-slate-400 hover:text-[#0A0A0C]'
                        }`}
                        title={line.text}
                      >
                        سطر {i + 1}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Headphones className="w-3.5 h-3.5 text-[#FFD9A0] shrink-0" />
                  <span>با هدفون بخوانید تا فقط صدای زیبای شما ضبط شود.</span>
                </span>
                <span className="text-[#FFD9A0] font-semibold flex items-center gap-1 shrink-0">
                  <Radio className="w-3.5 h-3.5" />
                  <span>امتیاز ۹۰+ با شعر اصیل = رادیو نوا</span>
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
                  <span>اجرای شما ضبط شد و در حال امتیازدهی توسط مربی هوشمند است...</span>
                </div>
              )}

              {withMicRecording && !canRecord && !isPlaying && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-200 bg-amber-500/10 border border-amber-500/30 rounded-xl px-4 py-2.5">
                  <span>فرصت تست ۳۰ ثانیه‌ای مهمان انجام شد. برای ضبط‌های بعدی کارائوکه رایگان ثبت‌نام کنید (یا حالت «فقط تمرین» را انتخاب کنید).</span>
                  <button
                    type="button"
                    onClick={() => onRequireAuth?.()}
                    className="px-3.5 py-1.5 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    ورود / ثبت‌نام
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3">
                {!isPlaying ? (
                  withMicRecording && !canRecord ? (
                    <button
                      type="button"
                      onClick={() => onRequireAuth?.()}
                      className="px-8 py-3.5 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs sm:text-sm font-bold flex items-center gap-2 transition shadow-lg cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" />
                      <span>ثبت‌نام یا ورود رایگان برای ضبط کارائوکه</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleStartKaraoke}
                      className="px-8 py-3.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition shadow-lg shadow-emerald-600/20 cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-white stroke-none" />
                      <span>
                        {withMicRecording
                          ? isGuestTrialMode
                            ? 'شروع تست رایگان (حداکثر ۳۰ ثانیه)'
                            : 'شروع پخش آهنگ و ضبط هم‌زمان'
                          : 'شروع پخش آهنگ (تمرین)'}
                      </span>
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={stopAll}
                    className="px-8 py-3.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer"
                  >
                    <Square className="w-4 h-4 fill-white stroke-none" />
                    <span>
                      {isRecording
                        ? isGuestTrialMode
                          ? `پایان اجرا (${formatSeconds(recDuration)} / 00:30)`
                          : 'پایان اجرا و دریافت امتیاز'
                        : 'توقف پخش'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setCurrentLineIdx(0)}
                  className="px-4 py-3 rounded-full bg-[#17171B] hover:bg-white/5 border border-white/10 text-xs font-semibold text-slate-300 flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>از سطر اول</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
