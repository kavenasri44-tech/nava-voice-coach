import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Trash2, CheckCircle, RefreshCw, Volume2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface VoiceRecorderProps {
  onRecordingComplete: (audioBlob: Blob, base64Audio: string) => void;
  onReset: () => void;
  selectedTextTitle?: string;
}

export default function VoiceRecorder({ onRecordingComplete, onReset, selectedTextTitle }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioURL, setAudioURL] = useState<string | null>(null);
  const [hasRecorded, setHasRecorded] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Clean elements on unmount
  useEffect(() => {
    return () => {
      cleanupAudio();
    };
  }, []);

  const cleanupAudio = () => {
    if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
    }
  };

  // Canvas visualizer logic
  const startVisualizer = (stream: MediaStream) => {
    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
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
        if (!isRecording && !analyserRef.current) return;
        
        animationFrameRef.current = requestAnimationFrame(draw);
        
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const width = canvas.width;
        const height = canvas.height;
        
        analyser.getByteFrequencyData(dataArray);
        
        ctx.clearRect(0, 0, width, height);
        
        // Draw double waveform reflection
        const barWidth = (width / bufferLength) * 1.5;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const percent = dataArray[i] / 255;
          const barHeight = percent * height * 0.8;
          
          // Gradient styling matching saffron-amber theme
          const grad = ctx.createLinearGradient(0, height / 2 - barHeight / 2, 0, height / 2 + barHeight / 2);
          grad.addColorStop(0, '#f59e0b'); // amber-500
          grad.addColorStop(0.5, '#ef4444'); // red-500
          grad.addColorStop(1, '#6366f1'); // indigo-500

          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect ? 
            ctx.roundRect(x, height / 2 - barHeight / 2, barWidth - 2, barHeight, 4) : 
            ctx.fillRect(x, height / 2 - barHeight / 2, barWidth - 2, barHeight);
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
    
    try {
      // Prompt user for mic permission
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      
      // Determine best container format (audio/webm is default and fully supported by Gemini)
      let options = { mimeType: 'audio/webm' };
      if (!MediaRecorder.isTypeSupported('audio/webm')) {
        options = { mimeType: 'audio/ogg' };
      }
      
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: options.mimeType });
        const url = URL.createObjectURL(audioBlob);
        setAudioURL(url);
        setHasRecorded(true);

        // Convert blob to base64
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64data = reader.result as string;
          // Extract pure base64 code (excluding metadata header)
          const rawBase64 = base64data.split(',')[1];
          onRecordingComplete(audioBlob, rawBase64);
        };
      };

      // Start actual recordings
      mediaRecorder.start(100);
      setIsRecording(true);
      setRecordingDuration(0);

      // Animation & clock
      startVisualizer(stream);
      timerIntervalRef.current = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);

    } catch (err: any) {
      console.error('Microphone access denied', err);
      setPermissionError('دسترسی به میکروفون داده نشد. لطفاً دسترسی مرورگر به میکروفون را بازیابی کنید تا بتوانید صدای خود را تحلیل کنید.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      cleanupAudio();
    }
  };

  const discardRecording = () => {
    cleanupAudio();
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
    <div id="voice-recorder-container" className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
      <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl"></div>

      <div className="flex flex-col items-center justify-center space-y-6 text-center">
        {/* Title Header */}
        <div>
          <span className="text-xs font-mono px-3 py-1 bg-amber-500/10 text-amber-500 rounded-full border border-amber-500/20 font-medium">
            بخش تمرین صوتی و ضبط نهایی
          </span>
          <h3 className="text-lg font-bold text-slate-100 mt-3">
            {selectedTextTitle ? `در حال تمرین: ${selectedTextTitle}` : 'تمرین گفتار یا آواز آزاد'}
          </h3>
          <p className="text-xs text-slate-400 mt-1 max-w-sm">
            دکمه ضبط قرمز رنگ زیر را بزنید، شمرده شمرده متن خود را بخوانید و سپس دکمه توقف را بزنید تا ضبط ارسال شود.
          </p>
        </div>

        {/* Real-time Dynamic Waveform Canvas */}
        <div className="w-full max-w-md h-24 bg-slate-950/60 rounded-xl border border-slate-900/50 relative flex items-center justify-center overflow-hidden">
          {isRecording ? (
            <canvas ref={canvasRef} width={400} height={100} className="w-full h-full" />
          ) : hasRecorded && audioURL ? (
            <div className="flex flex-col items-center justify-center text-slate-400 space-y-2">
              <Volume2 className="w-6 h-6 text-indigo-400 animate-pulse" />
              <span className="text-xs">صدای شما ذخیره شد، هم‌اکنون در حال آنالیز...</span>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center text-slate-500 text-xs space-y-1">
              <span className="text-indigo-400 font-semibold text-sm">میکروفون آماده است</span>
              <span>برای شروع صحبت ضبط را فعال کنید</span>
            </div>
          )}

          {/* Time floating badge */}
          {(isRecording || hasRecorded) && (
            <div className="absolute top-2 left-2 bg-slate-900/80 border border-slate-800 text-xs font-mono px-2 py-0.5 rounded text-amber-500 font-bold">
              {formatTime(recordingDuration)}
            </div>
          )}
        </div>

        {/* Action Controls */}
        <div className="flex items-center space-x-4 space-x-reverse">
          {!isRecording && !hasRecorded ? (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={startRecording}
              className="bg-red-500 hover:bg-red-600 text-white p-5 rounded-full shadow-lg shadow-red-500/20 focus:outline-none flex items-center justify-center transition"
              id="start-rec-btn"
            >
              <Mic className="w-6 h-6 text-white" />
            </motion.button>
          ) : isRecording ? (
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ repeat: Infinity, duration: 1.5 }}
              onClick={stopRecording}
              className="bg-amber-500 hover:bg-amber-600 text-slate-900 p-5 rounded-full shadow-lg shadow-amber-500/25 focus:outline-none flex items-center justify-center transition"
              id="stop-rec-btn"
            >
              <Square className="w-6 h-6 fill-slate-900 stroke-none" />
            </motion.button>
          ) : (
            <div className="flex items-center space-x-3 space-x-reverse" id="rec-complete-options">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={discardRecording}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 space-x-reverse transition"
              >
                <Trash2 className="w-4 h-4 text-rose-400" />
                <span>دور انداختن و تلاش مجدد</span>
              </motion.button>

              <div className="text-emerald-500 border border-emerald-500/20 bg-emerald-500/10 px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 space-x-reverse">
                <CheckCircle className="w-4 h-4" />
                <span>ضبط کامل شد</span>
              </div>
            </div>
          )}
        </div>

        {/* Audio Output Player (hidden and plays for review or testing) */}
        {audioURL && !isRecording && (
          <div className="w-full max-w-sm bg-slate-950 p-2.5 rounded-lg border border-slate-8 w-fit mt-2">
            <label className="text-slate-400 text-xs block mb-1 font-semibold text-right">شنیدن مجدد فایل صوتی شما:</label>
            <audio src={audioURL} controls className="w-full h-8 opacity-90 text-amber-500" />
          </div>
        )}

        {/* Permission / Runtime errors */}
        <AnimatePresence>
          {permissionError && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-4 text-rose-300 text-xs flex items-start space-x-2 space-x-reverse max-w-md"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <p className="text-right leading-relaxed">{permissionError}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
