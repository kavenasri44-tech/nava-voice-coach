import React, { useEffect, useRef, useState } from 'react';
import { Mic, Square, Upload, Download, AlertCircle, Palette } from 'lucide-react';
import {
  AcousticFingerprint,
  analyzeAudioFingerprint,
  ArtStyle,
  CardFormat,
  downloadCanvasPng,
  renderVoiceArtCanvas,
  waitFontsReady,
} from '../utils/audioArtAnalyzer';

interface VoiceArtStudioProps {
  defaultName?: string;
  onArtCreated?: () => void;
}

export default function VoiceArtStudio({
  defaultName = '',
  onArtCreated,
}: VoiceArtStudioProps) {
  const [displayName, setDisplayName] = useState(defaultName);
  const [verseLine, setVerseLine] = useState('از صدای سخن عشق ندیدم خوش‌تر / یادگاری که در این گنبد دوّار بماند');
  const [artStyle, setArtStyle] = useState<ArtStyle>('mandala');
  const [cardFormat, setCardFormat] = useState<CardFormat>('story');
  const [isRecording, setIsRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fingerprint, setFingerprint] = useState<AcousticFingerprint | null>(null);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (!fingerprint || !previewCanvasRef.current) return;
    renderVoiceArtCanvas(previewCanvasRef.current, fingerprint, {
      style: artStyle,
      format: cardFormat,
      displayName,
      verseLine,
    });
  }, [fingerprint, artStyle, cardFormat, displayName, verseLine]);

  const processBlob = async (blob: Blob) => {
    setIsProcessing(true);
    setError(null);
    try {
      await waitFontsReady();
      const fp = await analyzeAudioFingerprint(blob);
      setFingerprint(fp);
      onArtCreated?.();
    } catch {
      setError('پردازش این فایل صوتی ممکن نشد. لطفاً یک فایل MP3/WAV یا ضبط مستقیم کوتاه امتحان کنید.');
    } finally {
      setIsProcessing(false);
    }
  };

  const stopRecording = () => {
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

  const startRecording = async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('مرورگر از ضبط صدا پشتیبانی نمی‌کند. می‌توانید یک فایل صوتی آپلود کنید.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const rec = new MediaRecorder(stream);
      recorderRef.current = rec;
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType || 'audio/webm' });
        if (blob.size > 0) {
          processBlob(blob);
        }
      };
      rec.start(120);
      setIsRecording(true);
      setRecSeconds(0);
      const startTs = Date.now();
      timerRef.current = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTs) / 1000);
        setRecSeconds(elapsed);
        if (elapsed >= 15) stopRecording();
      }, 250);
    } catch {
      setError('اجازه میکروفون داده نشد؛ می‌توانید فایل صوتی از گوشی یا کامپیوتر انتخاب کنید.');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processBlob(file);
    e.target.value = '';
  };

  const handleDownload = async () => {
    if (!fingerprint) return;
    await waitFontsReady();
    const exportCanvas = document.createElement('canvas');
    renderVoiceArtCanvas(exportCanvas, fingerprint, {
      style: artStyle,
      format: cardFormat,
      displayName,
      verseLine,
    });
    downloadCanvasPng(exportCanvas, `nava-voice-art-${artStyle}-${cardFormat}.png`);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Controls Column */}
      <div className="lg:col-span-5 bg-[#17171B]/90 border border-[#E8E8EA]/12 rounded-3xl p-6 space-y-5 text-right">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F5B544]">
            <Palette className="w-4 h-4" />
            <span>تابلوی صدای من</span>
          </div>
          <h3 className="font-poem text-2xl sm:text-3xl font-bold text-[#F5F5F2]">
            صدایت را به تصویر هنری تبدیل کن
          </h3>
          <p className="text-xs text-[#D9D9DE] leading-relaxed">
            ۵ تا ۱۵ ثانیه صحبت کن، شعر بخوان یا یک فایل صوتی آپلود کن تا از روی موج واقعی و گرمای صدایت یک پوستر شاعرانه ساخته شود.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!isRecording ? (
            <button
              type="button"
              onClick={startRecording}
              disabled={isProcessing}
              className="flex-1 py-2.5 px-4 rounded-full bg-gradient-to-l from-[#F5B544] to-[#C9852A] hover:from-[#F5B544] hover:to-[#F5B544] text-[#F5F5F2] text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <Mic className="w-4 h-4" />
              <span>ضبط صدا برای نقاشی</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopRecording}
              className="flex-1 py-2.5 px-4 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer tabular-nums"
            >
              <Square className="w-3.5 h-3.5 fill-white stroke-none" />
              <span>توقف و ساخت تابلو ({recSeconds} ثانیه)</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isRecording || isProcessing}
            className="py-2.5 px-4 rounded-full bg-[#101013] hover:bg-[#26262C] border border-[#E8E8EA]/15 text-[#E8E8EA] text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            <Upload className="w-3.5 h-3.5 text-[#F5B544]" />
            <span>آپلود صدا</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        <div className="space-y-3 border-t border-[#E8E8EA]/12 pt-4">
          <div>
            <label className="block text-xs font-semibold text-[#D9D9DE] mb-1.5">نام روی تابلو</label>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={32}
              placeholder="مثلاً: سارا، امیر، یا صدای من"
              className="w-full bg-[#101013] border border-[#E8E8EA]/15 focus:border-[#F5B544]/60 rounded-xl px-3.5 py-2.5 text-xs text-[#F5F5F2] placeholder-[#A8A8B0] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#D9D9DE] mb-1.5">بیت یا جمله دلخواه</label>
            <textarea
              value={verseLine}
              onChange={(e) => setVerseLine(e.target.value)}
              rows={2}
              maxLength={110}
              className="w-full bg-[#101013] border border-[#E8E8EA]/15 focus:border-[#F5B544]/60 rounded-xl px-3.5 py-2.5 text-xs text-[#F5F5F2] outline-none resize-none leading-relaxed"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#D9D9DE] mb-1.5">سبک هنری</span>
            <div className="grid grid-cols-3 gap-1.5 bg-[#101013] p-1 rounded-xl border border-[#E8E8EA]/12 text-[11px]">
              {(
                [
                  { id: 'mandala', label: 'ماندالای صوتی' },
                  { id: 'horizon', label: 'امواج مهتابی' },
                  { id: 'aurora', label: 'هاله رنگ صدا' },
                ] as const
              ).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setArtStyle(s.id)}
                  className={`py-2 px-1 rounded-lg font-semibold transition cursor-pointer whitespace-nowrap ${
                    artStyle === s.id
                      ? 'bg-[#F5B544] text-[#F5F5F2]'
                      : 'text-[#C2C2C9] hover:text-[#F5F5F2]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-[#D9D9DE] mb-1.5">ابعاد دانلود</span>
            <div className="grid grid-cols-2 gap-1.5 bg-[#101013] p-1 rounded-xl border border-[#E8E8EA]/12 text-xs">
              <button
                type="button"
                onClick={() => setCardFormat('story')}
                className={`py-2 rounded-lg font-semibold transition cursor-pointer ${
                  cardFormat === 'story' ? 'bg-[#F5B544] text-[#F5F5F2]' : 'text-[#C2C2C9] hover:text-[#F5F5F2]'
                }`}
              >
                استوری ۹:۱۶
              </button>
              <button
                type="button"
                onClick={() => setCardFormat('square')}
                className={`py-2 rounded-lg font-semibold transition cursor-pointer ${
                  cardFormat === 'square' ? 'bg-[#F5B544] text-[#F5F5F2]' : 'text-[#C2C2C9] hover:text-[#F5F5F2]'
                }`}
              >
                پست مربع ۱:۱
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-rose-500/10 border border-rose-500/25 rounded-xl p-3 text-rose-200 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {fingerprint && (
          <button
            type="button"
            onClick={handleDownload}
            className="w-full py-3 rounded-full bg-gradient-to-l from-[#F5B544] to-[#D49F5F] hover:opacity-95 text-[#1A0F1D] text-xs font-black flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>دانلود پوستر باکیفیت PNG</span>
          </button>
        )}
      </div>

      {/* Live Preview Column */}
      <div className="lg:col-span-7 bg-[#17171B]/85 border border-[#E8E8EA]/12 rounded-3xl p-5 sm:p-6 flex flex-col items-center justify-center min-h-[420px]">
        {isProcessing ? (
          <div className="text-center space-y-2 text-[#D9D9DE] text-sm">
            <Palette className="w-8 h-8 text-[#F5B544] mx-auto" />
            <p>در حال خواندن رنگ و موجِ واقعی صدایت...</p>
          </div>
        ) : fingerprint ? (
          <div className="w-full flex flex-col items-center gap-4">
            <canvas
              ref={previewCanvasRef}
              className={`rounded-2xl border border-[#F5B544]/30 shadow-2xl shadow-black/50 max-h-[540px] w-auto max-w-full ${
                cardFormat === 'story' ? 'aspect-[9/16]' : 'aspect-square'
              }`}
            />
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-[#D9D9DE] tabular-nums">
              <span className="text-[#F5B544] font-bold">حال‌وهوا: {fingerprint.vibe.title}</span>
              <span aria-hidden="true" className="text-[#E8E8EA]/25">·</span>
              <span>گرما {Math.round(fingerprint.warmth * 100)}%</span>
              <span aria-hidden="true" className="text-[#E8E8EA]/25">·</span>
              <span>روشنایی {Math.round(fingerprint.brightness * 100)}%</span>
              <span aria-hidden="true" className="text-[#E8E8EA]/25">·</span>
              <span>پویایی {Math.round(fingerprint.dynamics * 100)}%</span>
            </div>
          </div>
        ) : (
          <div className="text-center space-y-3 max-w-sm py-12">
            <div className="w-16 h-16 rounded-full bg-[#F5B544]/18 border border-[#F5B544]/35 mx-auto flex items-center justify-center">
              <Palette className="w-7 h-7 text-[#F5B544]" />
            </div>
            <h4 className="font-poem text-2xl font-bold text-[#F5F5F2]">
              بومِ صدایت منتظر توست
            </h4>
            <p className="text-xs text-[#C2C2C9] leading-relaxed">
              کافی‌ست یک جمله کوتاه ضبط کنی یا یک قطعه صوتی آپلود کنی تا اثر هنری اختصاصیِ صدایت اینجا جان بگیرد.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
