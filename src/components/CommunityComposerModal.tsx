import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  Mic,
  Square,
  Upload,
  Video,
  Music2,
  Loader2,
  Send,
  Trash2,
} from 'lucide-react';
import {
  COMMUNITY_CATEGORY_LABELS,
  COMMUNITY_MAX_AUDIO_BYTES,
  COMMUNITY_MAX_VIDEO_BYTES,
  CommunityCategory,
  CommunityMediaType,
  CommunityPost,
  formatCommunityDuration,
} from '../../shared/community';

interface CommunityComposerModalProps {
  isOpen: boolean;
  authToken: string;
  onClose: () => void;
  onPublished: (post: CommunityPost) => void;
}

type InputSource = 'record' | 'audio' | 'video';

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const cleaned = result.includes(',') ? result.split(',')[1] : result;
      if (!cleaned) reject(new Error('تبدیل فایل انجام نشد.'));
      else resolve(cleaned);
    };
    reader.onerror = () => reject(new Error('خواندن فایل انجام نشد.'));
    reader.readAsDataURL(blob);
  });
}

function readMediaDuration(url: string, type: CommunityMediaType): Promise<number> {
  return new Promise((resolve) => {
    const el = document.createElement(type);
    el.preload = 'metadata';
    const done = (val: number) => {
      el.removeAttribute('src');
      el.load();
      resolve(Number.isFinite(val) ? Math.round(val) : 0);
    };
    el.onloadedmetadata = () => done(el.duration || 0);
    el.onerror = () => done(0);
    el.src = url;
  });
}

export default function CommunityComposerModal({
  isOpen,
  authToken,
  onClose,
  onPublished,
}: CommunityComposerModalProps) {
  const [source, setSource] = useState<InputSource>('record');
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [category, setCategory] = useState<CommunityCategory>('singing');
  const [mediaBlob, setMediaBlob] = useState<Blob | null>(null);
  const [mediaMime, setMediaMime] = useState('');
  const [mediaType, setMediaType] = useState<CommunityMediaType>('audio');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [durationSeconds, setDurationSeconds] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const clearMedia = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setMediaBlob(null);
    setMediaMime('');
    setDurationSeconds(0);
    setRecordSeconds(0);
  };

  const stopTracks = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
  };

  useEffect(() => {
    if (!isOpen) {
      stopTracks();
      clearMedia();
      setError(null);
    }
    return () => {
      stopTracks();
    };
  }, [isOpen]);

  const startRecording = async () => {
    setError(null);
    clearMedia();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = () => {
        const finalMime = (recorder.mimeType || 'audio/webm').split(';')[0];
        const blob = new Blob(chunksRef.current, { type: finalMime });
        if (blob.size > COMMUNITY_MAX_AUDIO_BYTES) {
          setError('حجم ضبط از ۴ مگابایت بیشتر شد. لطفاً کوتاه‌تر ضبط کنید.');
          stopTracks();
          return;
        }
        const url = URL.createObjectURL(blob);
        setMediaType('audio');
        setMediaMime(finalMime);
        setMediaBlob(blob);
        setPreviewUrl(url);
        setDurationSeconds(recordSecondsRef.current);
        stopTracks();
      };

      recordSecondsRef.current = 0;
      setRecordSeconds(0);
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        recordSecondsRef.current += 1;
        setRecordSeconds(recordSecondsRef.current);
        if (recordSecondsRef.current >= 180) {
          recorder.stop();
        }
      }, 1000);
    } catch {
      setError('دسترسی به میکروفون برقرار نشد. لطفاً مجوز میکروفون را فعال کنید یا فایل آپلود کنید.');
    }
  };

  const recordSecondsRef = useRef(0);

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: CommunityMediaType) => {
    setError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    const maxBytes = type === 'video' ? COMMUNITY_MAX_VIDEO_BYTES : COMMUNITY_MAX_AUDIO_BYTES;
    if (file.size > maxBytes) {
      setError(
        type === 'video'
          ? 'حجم ویدئو نباید بیشتر از ۱۰ مگابایت باشد.'
          : 'حجم فایل صوتی نباید بیشتر از ۴ مگابایت باشد.'
      );
      e.target.value = '';
      return;
    }

    clearMedia();
    const url = URL.createObjectURL(file);
    const rawMime = file.type || (type === 'video' ? 'video/mp4' : 'audio/mpeg');
    setMediaType(type);
    setMediaMime(rawMime.split(';')[0]);
    setMediaBlob(file);
    setPreviewUrl(url);
    const dur = await readMediaDuration(url, type);
    setDurationSeconds(dur);
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (title.trim().length < 2) {
      setError('عنوان اجرا را وارد کنید (حداقل ۲ حرف).');
      return;
    }
    if (!mediaBlob) {
      setError('ابتدا یک فایل صوتی یا ویدئویی ضبط یا انتخاب کنید.');
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const base64Media = await blobToBase64(mediaBlob);
      const res = await fetch('/api/community/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          caption: caption.trim(),
          category,
          mediaType,
          mimeType: mediaMime,
          durationSeconds,
          base64Media,
        }),
      });
      const data = (await res.json()) as { post?: CommunityPost; error?: string };
      if (!res.ok || !data.post) {
        throw new Error(data.error || 'خطا در انتشار اثر.');
      }
      setTitle('');
      setCaption('');
      clearMedia();
      onPublished(data.post);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'انتشار اثر ناموفق بود.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.form
            onSubmit={handleSubmit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="community-composer-title"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#17171B] border border-white/15 rounded-2xl p-5 sm:p-6 space-y-4 text-right shadow-2xl max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <h2 id="community-composer-title" className="text-base font-extrabold text-white">
                  انتشار اجرا در جامعه نوا
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  صدای آواز، دکلمه، گویندگی یا ویدئوی کوتاه نوازندگی خود را با هنرمندان دیگر به اشتراک بگذارید
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن پنجره انتشار"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Source Selector */}
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'record', label: 'ضبط مستقیم صدا', icon: <Mic className="w-3.5 h-3.5" /> },
                  { id: 'audio', label: 'آپلود صوت', icon: <Music2 className="w-3.5 h-3.5" /> },
                  { id: 'video', label: 'آپلود ویدئو', icon: <Video className="w-3.5 h-3.5" /> },
                ] as const
              ).map((opt) => {
                const active = source === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      stopTracks();
                      clearMedia();
                      setError(null);
                      setSource(opt.id);
                    }}
                    className={`py-2.5 px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                      active
                        ? 'bg-[#F5B544]/25 border-[#FFD08A] text-white'
                        : 'bg-[#101013] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Media Capture / Upload Box */}
            <div className="bg-[#101013] border border-white/10 rounded-2xl p-4 space-y-3">
              {source === 'record' && !previewUrl && (
                <div className="flex flex-col items-center gap-3 py-3">
                  <div className="text-sm font-mono text-[#F5B544] tabular-nums">
                    {formatCommunityDuration(recordSeconds)} / 3:00
                  </div>
                  {isRecording ? (
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="px-5 py-2.5 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5 fill-current" />
                      <span>توقف و آماده انتشار</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={startRecording}
                      className="px-5 py-2.5 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold flex items-center gap-2 cursor-pointer"
                    >
                      <Mic className="w-4 h-4" />
                      <span>شروع ضبط صدا</span>
                    </button>
                  )}
                </div>
              )}

              {(source === 'audio' || source === 'video') && !previewUrl && (
                <div className="flex flex-col items-center gap-2.5 py-4 text-center">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept={
                      source === 'video'
                        ? 'video/mp4,video/webm,video/quicktime'
                        : 'audio/mpeg,audio/mp4,audio/wav,audio/ogg,audio/webm,audio/aac'
                    }
                    onChange={(e) => handleFileChange(e, source)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-5 py-2.5 rounded-full bg-[#F5B544]/20 hover:bg-[#F5B544]/35 border border-[#FFD08A]/50 text-[#F5F5F2] text-xs font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-[#F5B544]" />
                    <span>{source === 'video' ? 'انتخاب فایل ویدئو' : 'انتخاب فایل صوتی'}</span>
                  </button>
                  <p className="text-[11px] text-slate-400">
                    {source === 'video'
                      ? 'حداکثر ۱۰ مگابایت — فرمت‌های MP4، WebM یا MOV'
                      : 'حداکثر ۴ مگابایت — فرمت‌های MP3، M4A، WAV یا OGG'}
                  </p>
                </div>
              )}

              {previewUrl && (
                <div className="space-y-2">
                  {mediaType === 'video' ? (
                    <video
                      src={previewUrl}
                      controls
                      preload="metadata"
                      className="w-full max-h-[240px] rounded-xl bg-black"
                    />
                  ) : (
                    <audio src={previewUrl} controls preload="metadata" className="w-full" />
                  )}
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>
                      حجم: {(mediaBlob!.size / (1024 * 1024)).toFixed(2)} مگابایت
                      {durationSeconds > 0 ? ` • مدت: ${formatCommunityDuration(durationSeconds)}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={clearMedia}
                      className="inline-flex items-center gap-1 text-rose-300 hover:text-rose-200 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>حذف و تغییر</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Metadata Inputs */}
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  عنوان اجرا *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثلاً: اجرای کوتاهی از غزل حافظ یا بداهه سه‌تار"
                  className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl px-3.5 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  دسته‌بندی
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(COMMUNITY_CATEGORY_LABELS) as CommunityCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                        category === cat
                          ? 'bg-[#F5B544]/25 border-[#FFD08A] text-white'
                          : 'bg-[#101013] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {COMMUNITY_CATEGORY_LABELS[cat]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                  توضیح کوتاه (اختیاری)
                </label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="درباره قطعه، دستگاه یا حال‌وهوای اجرا بنویسید..."
                  className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl px-3.5 py-2 text-xs text-white outline-none resize-none"
                />
              </div>
            </div>

            {error && (
              <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting || isRecording}
              className="w-full py-2.5 px-4 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] disabled:opacity-50 text-[#0A0A0C] text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>انتشار در فید جامعه نوا</span>
            </button>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
