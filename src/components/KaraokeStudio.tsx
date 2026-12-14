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
  Upload,
  Sparkles,
  Search,
  Sliders,
  FileAudio,
  Minus,
  Plus,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  KARAOKE_CATALOG,
  KARAOKE_STYLE_LABELS,
  KaraokeStyleGroup,
  KaraokeTrack,
} from '../data/karaokeCatalog';
import { KaraokeBandSynth } from '../utils/karaokeSynth';
import { PracticeText } from '../types';
import SectionWatermark from './SectionWatermark';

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

type KaraokeMode = 'library' | 'upload';

function computeActiveLyricLine(track: KaraokeTrack, barIndex: number): number {
  const totalBars = track.lyrics.reduce((sum, item) => sum + item.bars, 0);
  if (totalBars <= 0 || track.lyrics.length === 0) return 0;
  const wrappedBar = barIndex % totalBars;
  let acc = 0;
  for (let i = 0; i < track.lyrics.length; i++) {
    acc += track.lyrics[i].bars;
    if (wrappedBar < acc) return i;
  }
  return 0;
}

export default function KaraokeStudio({ selectedText, onRecordingComplete }: KaraokeStudioProps) {
  const [mode, setMode] = useState<KaraokeMode>('library');

  // Library state
  const [styleFilter, setStyleFilter] = useState<'all' | KaraokeStyleGroup>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTrack, setActiveTrack] = useState<KaraokeTrack>(KARAOKE_CATALOG[0]);
  const [bpm, setBpm] = useState<number>(KARAOKE_CATALOG[0].bpm);
  const [transpose, setTranspose] = useState<number>(0);
  const [guideMelodyEnabled, setGuideMelodyEnabled] = useState<boolean>(true);
  const [musicVolume, setMusicVolume] = useState<number>(0.65);

  // Shared playback & recording state
  const [withMicRecording, setWithMicRecording] = useState<boolean>(true);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [currentLineIdx, setCurrentLineIdx] = useState<number>(0);
  const [barProgress, setBarProgress] = useState<{
    barIndex: number;
    beatInBar: number;
    beatsPerBar: number;
    totalBars: number;
  }>({ barIndex: 0, beatInBar: 0, beatsPerBar: 4, totalBars: 8 });
  const [micError, setMicError] = useState<string | null>(null);
  const [recordedNotice, setRecordedNotice] = useState<boolean>(false);

  // Custom Upload state
  const [uploadedFileName, setUploadedFileName] = useState<string>('');
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [customSongTitle, setCustomSongTitle] = useState<string>('اجرای آهنگ دلخواه من');
  const [customLyricsText, setCustomLyricsText] = useState<string>(
    'خط اول شعر یا ترانه خود را اینجا بنویسید\nخط دوم با ریتم موسیقی هم‌زمان پایین نمایش داده می‌شود\nمی‌توانید صدای خواننده را کاهش دهید و همراه آهنگ بخوانید\nپس از پایان، هوش مصنوعی اجرای شما را ارزیابی می‌کند'
  );
  const [vocalRemoverEnabled, setVocalRemoverEnabled] = useState<boolean>(true);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [uploadTime, setUploadTime] = useState<{ current: number; duration: number }>({
    current: 0,
    duration: 0,
  });

  // Synth & Timer Refs
  const synthRef = useRef<KaraokeBandSynth | null>(null);
  const countdownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Mic Recorder Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recStartRef = useRef<number>(0);
  const micAnalyserCtxRef = useRef<AudioContext | null>(null);
  const peakMicLevelRef = useRef<number>(0);
  const micRafRef = useRef<number | null>(null);

  // Custom Upload Web Audio Graph Refs
  const uploadAudioRef = useRef<HTMLAudioElement | null>(null);
  const uploadCtxRef = useRef<AudioContext | null>(null);
  const uploadSourceConnectedRef = useRef<boolean>(false);
  const dryGainRef = useRef<GainNode | null>(null);
  const karaokeGainRef = useRef<GainNode | null>(null);
  const uploadMasterGainRef = useRef<GainNode | null>(null);

  // Filtered tracks for library
  const filteredTracks = KARAOKE_CATALOG.filter((t) => {
    const matchesStyle = styleFilter === 'all' || t.styleGroup === styleFilter;
    const q = searchQuery.trim();
    const matchesSearch =
      !q ||
      t.title.includes(q) ||
      t.author.includes(q) ||
      t.farsiStyle.includes(q) ||
      t.inspiredBy.includes(q);
    return matchesStyle && matchesSearch;
  });

  const activeTrackIdx = filteredTracks.findIndex((t) => t.id === activeTrack.id);

  // Sync if user picked a custom poem in PracticeTexts
  useEffect(() => {
    if (selectedText?.isCustom && mode === 'upload') {
      setCustomSongTitle(selectedText.title);
      setCustomLyricsText(selectedText.text);
    }
  }, [selectedText?.id, mode]);

  // Update synth live params
  useEffect(() => {
    synthRef.current?.updateSettings({
      bpm,
      transpose,
      guideMelodyEnabled,
      musicVolume,
    });
  }, [bpm, transpose, guideMelodyEnabled, musicVolume]);

  // Update uploaded audio volume, speed, and vocal remover mix live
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

  // Cleanup everything on unmount
  useEffect(() => {
    return () => {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      synthRef.current?.destroy();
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

  // Revoke previous object URL when replaced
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

      // Branch A: Normal Stereo (Dry)
      const dryGain = ctx.createGain();
      dryGain.gain.setValueAtTime(vocalRemoverEnabled ? 0 : 1, ctx.currentTime);
      source.connect(dryGain);
      dryGain.connect(master);

      // Branch B: Karaoke Vocal Reduction (Mid/Center cancellation L - R + Bass preservation < 180Hz)
      const karaokeGain = ctx.createGain();
      karaokeGain.gain.setValueAtTime(vocalRemoverEnabled ? 1.35 : 0, ctx.currentTime);

      const splitter = ctx.createChannelSplitter(2);
      const invertR = ctx.createGain();
      invertR.gain.setValueAtTime(-1, ctx.currentTime);
      const sideSum = ctx.createGain();

      // Low-pass bass keep so kick & bassline stay strong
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
      // Fallback: native HTML audio playback without Web Audio node attachment
    }
  };

  const buildPieceMetadata = (): PracticeText => {
    if (mode === 'upload') {
      const cleanLines = customLyricsText.trim() || customSongTitle;
      return {
        id: `karaoke-upload-${Date.now()}`,
        title: customSongTitle.trim() || uploadedFileName || 'اجرای کارائوکه دلخواه',
        category: 'singing',
        sectionGroup: 'singing',
        farsiCategory: 'کارائوکه با آهنگ دلخواه',
        text: cleanLines,
        author: 'اجرای کاربر',
        difficulty: 'medium',
        farsiDifficulty: 'اجرای کارائوکه',
        suggestedTempo: 'هم‌خوانی با موسیقی',
        radioEligible: customLyricsText.trim().length >= 25,
        isCustom: true,
      };
    }

    return {
      id: activeTrack.id,
      title: activeTrack.title,
      category: activeTrack.styleGroup === 'epic' ? 'voiceover' : 'singing',
      sectionGroup: activeTrack.styleGroup === 'epic' ? 'epic' : 'singing',
      farsiCategory: activeTrack.farsiStyle,
      text: activeTrack.lyrics.map((l) => l.text).join('\n'),
      author: activeTrack.author,
      difficulty: 'medium',
      farsiDifficulty: activeTrack.difficultyLabel,
      suggestedTempo: activeTrack.inspiredBy,
      radioEligible: activeTrack.radioEligible,
    };
  };

  const stopAll = () => {
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
    synthRef.current?.stop();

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

  const selectTrack = (track: KaraokeTrack) => {
    if (isPlaying) return;
    setActiveTrack(track);
    setBpm(track.bpm);
    setCurrentLineIdx(0);
    setBarProgress({
      barIndex: 0,
      beatInBar: 0,
      beatsPerBar: track.meter === '4/4' ? 4 : 3,
      totalBars: track.lyrics.reduce((s, l) => s + l.bars, 0) || 8,
    });
  };

  const stepTrack = (dir: 'prev' | 'next' | 'random') => {
    if (isPlaying || filteredTracks.length === 0) return;
    const idx = filteredTracks.findIndex((t) => t.id === activeTrack.id);
    let nextIdx = 0;
    if (dir === 'next') {
      nextIdx = idx >= 0 ? (idx + 1) % filteredTracks.length : 0;
    } else if (dir === 'prev') {
      nextIdx = idx >= 0 ? (idx - 1 + filteredTracks.length) % filteredTracks.length : 0;
    } else if (filteredTracks.length > 1) {
      do {
        nextIdx = Math.floor(Math.random() * filteredTracks.length);
      } while (nextIdx === idx);
    }
    selectTrack(filteredTracks[nextIdx]);
  };

  const handleStyleFilter = (nextStyle: 'all' | KaraokeStyleGroup) => {
    if (isPlaying) return;
    setStyleFilter(nextStyle);
    const nextList = KARAOKE_CATALOG.filter((t) => {
      const matchesStyle = nextStyle === 'all' || t.styleGroup === nextStyle;
      const q = searchQuery.trim();
      const matchesSearch = !q || t.title.includes(q) || t.author.includes(q);
      return matchesStyle && matchesSearch;
    });
    if (nextList.length > 0 && !nextList.some((t) => t.id === activeTrack.id)) {
      selectTrack(nextList[0]);
    }
  };

  const handleStartKaraoke = async () => {
    if (mode === 'upload' && !uploadedUrl) {
      setMicError('ابتدا فایل آهنگ دلخواه خودتان (MP3 یا WAV) را انتخاب کنید.');
      return;
    }

    setMicError(null);
    setRecordedNotice(false);

    if (withMicRecording) {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setMicError('مرورگر امکان ضبط هم‌زمان ندارد؛ موسیقی کارائوکه بدون ضبط پخش می‌شود.');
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
              setMicError('صدایی از میکروفون دریافت نشد. لطفاً میکروفون را بررسی کرده و هنگام پخش کارائوکه بخوانید.');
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
          mr.start(150);
          setIsRecording(true);
        } catch {
          setMicError('اجازه میکروفون داده نشد؛ موسیقی بدون ضبط صوت پخش می‌شود.');
        }
      }
    }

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

        if (mode === 'library') {
          synthRef.current?.destroy();
          const band = new KaraokeBandSynth(activeTrack, {
            bpm,
            transpose,
            guideMelodyEnabled,
            musicVolume,
            onStepUpdate: (info) => {
              setBarProgress(info);
              setCurrentLineIdx(computeActiveLyricLine(activeTrack, info.barIndex));
            },
          });
          synthRef.current = band;
          band.start();
        } else if (uploadAudioRef.current) {
          setupUploadVocalRemoverGraph();
          uploadAudioRef.current.currentTime = uploadTime.current || 0;
          uploadAudioRef.current.play().catch(() => {
            setMicError('امکان پخش فایل صوتی انتخاب‌شده وجود نداشت؛ فرمت MP3 یا WAV استاندارد را امتحان کنید.');
          });
        }
      } else {
        setCountdown(count);
      }
    }, 780);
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

  // Compute lyric array for active mode
  const activeLines: string[] =
    mode === 'library'
      ? activeTrack.lyrics.map((l) => l.text)
      : customLyricsText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);

  const safeLineIdx = Math.min(currentLineIdx, Math.max(0, activeLines.length - 1));
  const currentLine = activeLines[safeLineIdx] ?? '';
  const nextLine = activeLines[safeLineIdx + 1] ?? (activeLines.length > 1 ? activeLines[0] : '');

  const formatSeconds = (sec: number) => {
    if (!Number.isFinite(sec) || sec <= 0) return '00:00';
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div id="karaoke-studio-workspace" className="space-y-6">
      {/* Top Mode Selector Bar */}
      <div className="bg-[#18161E] border border-white/10 rounded-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="text-right">
          <div className="flex items-center gap-2 text-[#C884FF] text-xs font-bold">
            <Music2 className="w-4 h-4" />
            <span>استودیوی کارائوکه حرفه‌ای نوا</span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            با ارکستر چندلایه (درام، بیس، آکورد و ملودی راهنما) هم‌خوانی کنید یا آهنگ دلخواه خودتان را آپلود کنید.
          </p>
        </div>

        <div className="flex bg-[#0F0D13] p-1 rounded-full border border-white/10 w-fit shrink-0 text-xs font-bold gap-1">
          <button
            type="button"
            disabled={isPlaying}
            onClick={() => setMode('library')}
            className={`px-4 py-2 rounded-full transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50 ${
              mode === 'library' ? 'bg-[#A238FF] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>مخزن ۲۴ قطعه (۵ سبک)</span>
          </button>
          <button
            type="button"
            disabled={isPlaying}
            onClick={() => setMode('upload')}
            className={`px-4 py-2 rounded-full transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50 ${
              mode === 'upload' ? 'bg-emerald-600 text-white' : 'text-emerald-300 hover:text-white'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>آپلود آهنگ دلخواه من</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Catalog Browser OR Custom Upload Panel */}
        <div className="lg:col-span-5 bg-[#18161E] border border-white/10 rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-5 relative overflow-hidden">
          <SectionWatermark variant="radio" />

          {mode === 'library' ? (
            <div className="relative z-10 space-y-4 text-right">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">انتخاب از ۲۴ قطعه در ۵ سبک</h3>
                <span className="text-[11px] text-[#C884FF] tabular-nums">
                  {activeTrackIdx >= 0 ? `${activeTrackIdx + 1} از ${filteredTracks.length}` : `${filteredTracks.length} اثر`}
                </span>
              </div>

              {/* Search Input */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجو بر اساس نام قطعه، سبک یا شاعر..."
                  className="w-full bg-[#0F0D13] border border-white/15 focus:border-[#A238FF] rounded-xl pr-9 pl-3 py-2 text-xs text-white placeholder-slate-500 outline-none"
                />
              </div>

              {/* 5 Style Filter Tabs */}
              <div className="flex flex-wrap gap-1.5">
                {(['all', 'nostalgia', 'folk', 'traditional', 'modern', 'epic'] as const).map((style) => (
                  <button
                    key={style}
                    type="button"
                    disabled={isPlaying}
                    onClick={() => handleStyleFilter(style)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer disabled:opacity-50 ${
                      styleFilter === style
                        ? 'bg-[#A238FF] text-white'
                        : 'bg-[#0F0D13] border border-white/10 text-slate-300 hover:text-white'
                    }`}
                  >
                    {KARAOKE_STYLE_LABELS[style]}
                  </button>
                ))}
              </div>

              {/* Next / Prev / Shuffle Quick Switcher */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isPlaying || filteredTracks.length <= 1}
                  onClick={() => stepTrack('prev')}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#0F0D13] hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-200 flex items-center justify-center gap-1 transition cursor-pointer disabled:opacity-40"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                  <span>قطعه قبلی</span>
                </button>
                <button
                  type="button"
                  disabled={isPlaying || filteredTracks.length <= 1}
                  onClick={() => stepTrack('next')}
                  className="flex-1 py-2 px-3 rounded-xl bg-[#A238FF]/20 hover:bg-[#A238FF]/30 border border-[#A238FF]/40 text-[11px] font-bold text-[#C884FF] flex items-center justify-center gap-1 transition cursor-pointer disabled:opacity-40"
                >
                  <span>آهنگ بعدی</span>
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={isPlaying || filteredTracks.length <= 1}
                  onClick={() => stepTrack('random')}
                  className="py-2 px-3 rounded-xl bg-[#0F0D13] hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-slate-300 flex items-center justify-center transition cursor-pointer disabled:opacity-40"
                  title="انتخاب تصادفی"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Scrollable Track List */}
              <div className="max-h-[360px] overflow-y-auto space-y-2 pl-1 scrollbar-thin">
                {filteredTracks.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">اثری با این جستجو یافت نشد.</p>
                ) : (
                  filteredTracks.map((track) => {
                    const isSelected = activeTrack.id === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        disabled={isPlaying}
                        onClick={() => selectTrack(track)}
                        className={`w-full text-right p-3.5 rounded-xl border transition cursor-pointer disabled:cursor-not-allowed ${
                          isSelected
                            ? 'bg-[#A238FF]/15 border-[#A238FF]'
                            : 'bg-[#0F0D13] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{track.title}</span>
                          <span className="text-[10px] font-mono text-[#C884FF] shrink-0">
                            {track.meter} · {track.bpm} BPM
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-1 flex items-center justify-between gap-2">
                          <span className="truncate">{track.inspiredBy}</span>
                          <span className="text-[10px] text-slate-300 shrink-0">{track.farsiStyle}</span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            /* UPLOAD CUSTOM SONG MODE */
            <div className="relative z-10 space-y-4 text-right">
              <div className="border-b border-white/10 pb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <FileAudio className="w-4 h-4 text-emerald-400" />
                  <span>بارگذاری آهنگ دلخواه شما (در مرورگر)</span>
                </h3>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  آهنگ MP3 یا WAV خود را انتخاب کنید؛ فایل روی سرور ذخیره نمی‌شود و بلافاصله با کنترل حذف صدای خواننده و متن شعر آماده هم‌خوانی است.
                </p>
              </div>

              <label className="block border-2 border-dashed border-emerald-500/40 hover:border-emerald-400 bg-[#0F0D13] rounded-2xl p-5 text-center cursor-pointer transition">
                <input
                  type="file"
                  accept="audio/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <Upload className="w-7 h-7 text-emerald-400 mx-auto mb-2" />
                <div className="text-xs font-bold text-white">
                  {uploadedFileName ? `فایل انتخاب‌شده: ${uploadedFileName}` : 'انتخاب فایل صوتی (MP3, WAV, M4A, OGG)'}
                </div>
                <span className="text-[11px] text-slate-400 mt-1 block">
                  هم فایل بیکلام و هم آهنگ اصلی خواننده‌دار پشتیبانی می‌شود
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
                    if (dur > 0 && activeLines.length > 0) {
                      const autoIdx = Math.min(
                        activeLines.length - 1,
                        Math.floor((cur / dur) * activeLines.length)
                      );
                      setCurrentLineIdx(autoIdx);
                    }
                  }}
                  onEnded={() => {
                    if (isPlaying) stopAll();
                  }}
                  className="hidden"
                />
              )}

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">عنوان اثر / ترانه</label>
                <input
                  type="text"
                  value={customSongTitle}
                  onChange={(e) => setCustomSongTitle(e.target.value)}
                  className="w-full bg-[#0F0D13] border border-white/15 focus:border-emerald-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none"
                />
              </div>

              {/* Vocal Remover Toggle */}
              <div className="bg-[#0F0D13] border border-emerald-500/30 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="text-right">
                  <div className="text-xs font-bold text-white">کاهش صدای خواننده (حالت کارائوکه)</div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    فیلتر استریو برای کم‌کردن صدای خواننده وسط میکس و حفظ بیس آهنگ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setVocalRemoverEnabled((prev) => !prev)}
                  className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold transition cursor-pointer shrink-0 ${
                    vocalRemoverEnabled
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#18161E] border border-white/15 text-slate-400'
                  }`}
                >
                  {vocalRemoverEnabled ? 'روشن' : 'خاموش'}
                </button>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  شعر یا متن برای نمایش هم‌زمان در پایین صحنه:
                </label>
                <textarea
                  value={customLyricsText}
                  onChange={(e) => setCustomLyricsText(e.target.value)}
                  rows={5}
                  placeholder="هر خط یا بیت را در یک سطر بنویسید..."
                  className="w-full bg-[#0F0D13] border border-white/15 focus:border-emerald-500 rounded-xl p-3 text-xs leading-relaxed text-white placeholder-slate-500 outline-none resize-y"
                />
              </div>
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: Studio Controls Top + Lyrics Teleprompter Bottom */}
        <div className="lg:col-span-7 bg-[#18161E] border border-white/10 rounded-2xl p-5 sm:p-6 flex flex-col justify-between min-h-[580px] relative overflow-hidden space-y-5">
          <SectionWatermark variant="mic" />

          {/* TOP: Active Track & Studio Mixer Controls */}
          <div className="relative z-10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
              <div className="text-right">
                <h4 className="text-base font-extrabold text-white">
                  {mode === 'library' ? activeTrack.title : customSongTitle}
                </h4>
                <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
                  <span>{mode === 'library' ? activeTrack.author : uploadedFileName || 'فایل آماده نیست'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#C884FF]">
                    {mode === 'library' ? activeTrack.difficultyLabel : 'آپلود اختصاصی'}
                  </span>
                </div>
              </div>

              {/* Beat Indicator */}
              <div className="flex items-center gap-1.5 bg-[#0F0D13] border border-white/10 rounded-full px-3 py-1.5">
                {Array.from({ length: barProgress.beatsPerBar }).map((_, dot) => {
                  const activeBeat = isPlaying && countdown === null && barProgress.beatInBar === dot;
                  return (
                    <span
                      key={dot}
                      className={`w-2 h-2 rounded-full transition-transform ${
                        activeBeat ? 'bg-[#A238FF] scale-125' : 'bg-white/15'
                      }`}
                    />
                  );
                })}
                <span className="text-[11px] font-mono text-slate-300 mr-1 tabular-nums">
                  {mode === 'library'
                    ? isPlaying
                      ? countdown
                        ? `شروع ${countdown}...`
                        : `میزان ${barProgress.barIndex + 1}`
                      : `${activeTrack.meter}`
                    : `${formatSeconds(uploadTime.current)} / ${formatSeconds(uploadTime.duration)}`}
                </span>
              </div>
            </div>

            {/* Mixer / Band Parameter Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 bg-[#0F0D13] border border-white/10 rounded-xl p-3.5">
              {mode === 'library' ? (
                <>
                  {/* Tempo */}
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                      <span>سرعت ریتم</span>
                      <span className="font-mono text-[#C884FF] tabular-nums">{bpm} BPM</span>
                    </div>
                    <input
                      type="range"
                      min={56}
                      max={124}
                      value={bpm}
                      onChange={(e) => setBpm(Number(e.target.value))}
                      className="w-full accent-[#A238FF] cursor-pointer"
                    />
                  </div>

                  {/* Transpose Pitch */}
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                      <span className="flex items-center gap-1">
                        <Sliders className="w-3 h-3" />
                        <span>کوک و گام صدا</span>
                      </span>
                      <span className="font-mono text-[#C884FF] tabular-nums">
                        {transpose > 0 ? `+${transpose}` : transpose}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => setTranspose((t) => Math.max(-4, t - 1))}
                        className="p-1.5 rounded-lg bg-[#18161E] border border-white/10 hover:bg-white/10 text-slate-200 cursor-pointer"
                        title="بم‌تر کردن گام"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTranspose(0)}
                        className="text-[10px] text-slate-400 hover:text-white cursor-pointer"
                      >
                        کوک اصلی
                      </button>
                      <button
                        type="button"
                        onClick={() => setTranspose((t) => Math.min(4, t + 1))}
                        className="p-1.5 rounded-lg bg-[#18161E] border border-white/10 hover:bg-white/10 text-slate-200 cursor-pointer"
                        title="زیرتر کردن گام"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Playback Speed for Uploaded Track */}
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                      <span>سرعت پخش آهنگ</span>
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

                  {/* Audio Seek Bar */}
                  <div>
                    <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                      <span>موقعیت آهنگ</span>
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
                </>
              )}

              {/* Music Volume */}
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-300 mb-1">
                  <span className="flex items-center gap-1">
                    <Volume2 className="w-3 h-3" />
                    <span>ولوم موسیقی</span>
                  </span>
                  <span className="font-mono text-[#C884FF] tabular-nums">{Math.round(musicVolume * 100)}%</span>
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

            {/* Guide Melody & Mic Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {mode === 'library' && (
                <button
                  type="button"
                  onClick={() => setGuideMelodyEnabled((prev) => !prev)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer flex items-center gap-1.5 ${
                    guideMelodyEnabled
                      ? 'bg-[#A238FF]/15 border-[#A238FF]/50 text-[#C884FF]'
                      : 'bg-[#0F0D13] border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  <Music2 className="w-3.5 h-3.5" />
                  <span>ملودی راهنمای خواننده: {guideMelodyEnabled ? 'روشن' : 'خاموش'}</span>
                </button>
              )}

              <button
                type="button"
                disabled={isPlaying}
                onClick={() => setWithMicRecording((prev) => !prev)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50 ${
                  withMicRecording
                    ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300'
                    : 'bg-[#0F0D13] border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                <span>ضبط هم‌زمان و امتیاز (+۹۰ رادیو): {withMicRecording ? 'فعال' : 'فقط تمرین'}</span>
              </button>
            </div>
          </div>

          {/* BOTTOM: Synchronized Karaoke Lyrics Screen */}
          <div className="relative z-10 bg-[#0F0D13] border border-[#A238FF]/30 rounded-2xl p-5 sm:p-7 flex-1 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-white/10 pb-2.5">
              <span>متن هم‌زمان شعر برای خواندن</span>
              <span className="tabular-nums text-[#C884FF]">
                سطر {safeLineIdx + 1} از {Math.max(1, activeLines.length)}
              </span>
            </div>

            {countdown !== null ? (
              <motion.div
                key={countdown}
                initial={{ scale: 0.7, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="py-10 text-center space-y-2"
              >
                <span className="text-6xl font-black text-[#C884FF] font-mono tabular-nums block">
                  {countdown}
                </span>
                <span className="text-xs text-slate-300">نفس عمیق بکشید، موسیقی الان شروع می‌شود...</span>
              </motion.div>
            ) : (
              <div className="space-y-4 text-center py-2">
                {/* Active Highlighted Verse */}
                <motion.div
                  key={`${safeLineIdx}-${currentLine}`}
                  initial={{ opacity: 0.4, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-[#A238FF]/15 border border-[#A238FF]/50 rounded-2xl px-5 py-4"
                >
                  <p className="text-base sm:text-xl font-black text-white leading-loose">
                    {currentLine || 'متن شعر اینجا نمایش داده می‌شود'}
                  </p>
                </motion.div>

                {/* Next Line Preview */}
                {nextLine && activeLines.length > 1 && (
                  <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                    <span className="text-slate-500 ml-1.5">سطر بعدی:</span>
                    <span>{nextLine}</span>
                  </p>
                )}

                {/* Clickable Full Verses Strip */}
                {activeLines.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5 pt-2">
                    {activeLines.map((line, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setCurrentLineIdx(i)}
                        className={`px-2.5 py-1 rounded-full text-[11px] transition cursor-pointer ${
                          i === safeLineIdx
                            ? 'bg-[#A238FF] text-white font-bold'
                            : 'bg-white/5 text-slate-400 hover:text-white'
                        }`}
                        title={line}
                      >
                        سطر {i + 1}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Playback & Recording CTA Row */}
            <div className="space-y-3 pt-2 border-t border-white/10">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-400">
                <span className="flex items-center gap-1.5">
                  <Headphones className="w-3.5 h-3.5 text-[#C884FF] shrink-0" />
                  <span>برای تفکیک دقیق صدا و موسیقی، خواندن با هدفون پیشنهاد می‌شود.</span>
                </span>
                <span className="text-[#C884FF] font-semibold flex items-center gap-1 shrink-0">
                  <Radio className="w-3.5 h-3.5" />
                  <span>امتیاز ۹۰+ = پخش در رادیو</span>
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
                  <span>اجرای کارائوکه ضبط شد و در حال امتیازدهی توسط مربی هوشمند است...</span>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3">
                {!isPlaying ? (
                  <button
                    type="button"
                    onClick={handleStartKaraoke}
                    className="px-8 py-3.5 rounded-full bg-[#A238FF] hover:bg-[#8E24F0] text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition shadow-lg shadow-[#A238FF]/20 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-white stroke-none" />
                    <span>
                      {withMicRecording
                        ? 'شروع موسیقی کارائوکه و ضبط هم‌زمان'
                        : 'شروع پخش موسیقی کارائوکه'}
                    </span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopAll}
                    className="px-8 py-3.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer"
                  >
                    <Square className="w-4 h-4 fill-white stroke-none" />
                    <span>{isRecording ? 'پایان اجرا و دریافت امتیاز' : 'توقف کارائوکه'}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setCurrentLineIdx(0)}
                  className="px-4 py-3 rounded-full bg-[#18161E] hover:bg-white/5 border border-white/10 text-xs font-semibold text-slate-300 flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>شروع از سطر اول</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
