import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Trash2, CheckCircle, Volume2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import SectionWatermark from './SectionWatermark';

interface VoiceRecorderProps {
  onRecordingComplete: (audioBlob: Blob, base64Audio: string, mimeType: string, durationSeconds: number) => void;
  onReset: () => void;
  selectedTextTitle?: string;
}

export default function VoiceRecorder({ onRecordingComplete, onReset, selectedTextTitle }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioURL, setAudioURL] = useState<string | null>(null);
  const [hasRecorded, setHasRecorded] = useState(false);

  const isRecordingRef = useRef(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioURLRef = useRef<string | null>(null);
  const recordingStartTimeRef = useRef<number>(0);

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
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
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
  };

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

      audioContextRef.current = audioCtx;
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

        const barWidth = (width / bufferLength) * 1.6;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const percent = dataArray[i] / 255;
          const barHeight = Math.max(4, percent * height * 0.85);

          const grad = ctx.createLinearGradient(0, height / 2 - barHeight / 2, 0, height / 2 + barHeight / 2);
          grad.addColorStop(0, '#C884FF');
          grad.addColorStop(0.5, '#A238FF');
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
      console.error('Visualization error', err);
    }
  };

  const startRecording = async () => {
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
        const audioBlob = new Blob(audioChunksRef.current, { type: actualMimeType });
        const url = URL.createObjectURL(audioBlob);
        audioURLRef.current = url;
        setAudioURL(url);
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
      recordingStartTimeRef.current = Date.now();
      mediaRecorder.start(100);
      setIsRecording(true);
      setRecordingDuration(0);

      startVisualizer(stream);
      timerIntervalRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Microphone access denied', err);
      setPermissionError(
        'دسترسی به میکروفون داده نشد. لطفاً در تنظیمات مرورگر اجازه استفاده از میکروفون را بدهید تا صدایتان تحلیل شود.'
      );
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      isRecordingRef.current = false;
      mediaRecorderRef.current.stop();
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
    <div id="voice-recorder-container" className="bg-[#18161E] border border-white/10 rounded-2xl p-6 relative overflow-hidden">
      <SectionWatermark variant="mic" />
      <div className="relative z-10 flex flex-col items-center justify-center space-y-6 text-center">
        <div>
          <span className="text-xs font-medium text-[#C884FF]">
            استودیوی ضبط صدا · کاملاً رایگان
          </span>
          <h3 className="text-lg font-bold text-white mt-2">
            {selectedTextTitle ? `در حال تمرین: ${selectedTextTitle}` : 'تمرین گفتار یا آواز آزاد'}
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            دکمه ضبط زیر را بزنید، قطعه خود را بخوانید و پس از توقف، تحلیل هوشمند صدا را دریافت کنید.
          </p>
        </div>

        <div className="w-full max-w-md h-24 bg-[#0F0D13] rounded-xl border border-white/10 relative flex items-center justify-center overflow-hidden">
          {isRecording ? (
            <canvas ref={canvasRef} width={400} height={100} className="w-full h-full" />
          ) : hasRecorded && audioURL ? (
            <div className="flex flex-col items-center justify-center text-slate-300 space-y-2">
              <Volume2 className="w-6 h-6 text-[#C884FF]" />
              <span className="text-xs">فایل صوتی آماده بازبینی و تحلیل است</span>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-400 text-xs space-y-1">
              <span className="text-[#C884FF] font-semibold text-sm">میکروفون آماده است</span>
              <span>برای شروع روی دکمه ضبط کلیک کنید</span>
            </div>
          )}

          {(isRecording || hasRecorded) && (
            <div className="absolute top-2 left-2 bg-[#18161E] border border-white/10 text-xs font-mono tabular-nums px-2 py-0.5 rounded text-white font-bold">
              {formatTime(recordingDuration)}
            </div>
          )}
        </div>

        <div className="flex items-center gap-4">
          {!isRecording && !hasRecorded ? (
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={startRecording}
              className="bg-[#A238FF] hover:bg-[#8E24F0] text-white p-5 rounded-full shadow-lg focus:outline-none flex items-center justify-center transition-colors cursor-pointer"
              id="start-rec-btn"
              aria-label="شروع ضبط صدا"
            >
              <Mic className="w-6 h-6 text-white" />
            </motion.button>
          ) : isRecording ? (
            <motion.button
              type="button"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              onClick={stopRecording}
              className="bg-rose-600 hover:bg-rose-500 text-white p-5 rounded-full shadow-lg focus:outline-none flex items-center justify-center transition-colors cursor-pointer"
              id="stop-rec-btn"
              aria-label="توقف ضبط صدا"
            >
              <Square className="w-6 h-6 fill-white stroke-none" />
            </motion.button>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-3" id="rec-complete-options">
              <button
                type="button"
                onClick={discardRecording}
                className="bg-[#292533] hover:bg-[#3A3547] text-slate-200 px-4 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4 text-rose-400" />
                <span>ضبط مجدد</span>
              </button>

              <div className="text-emerald-400 border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 rounded-full text-xs font-semibold flex items-center gap-1.5">
                <CheckCircle className="w-4 h-4" />
                <span>ضبط کامل شد</span>
              </div>
            </div>
          )}
        </div>

        {audioURL && !isRecording && (
          <div className="w-full max-w-sm bg-[#0F0D13] p-3 rounded-xl border border-white/10 mt-2">
            <label className="text-slate-300 text-xs block mb-2 font-semibold text-right">
              شنیدن مجدد فایل صوتی شما:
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
  );
}
