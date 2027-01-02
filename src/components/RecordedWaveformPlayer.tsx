import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause } from 'lucide-react';

interface RecordedWaveformPlayerProps {
  audioUrl: string;
  audioBlob: Blob | null;
}

const PEAK_BARS = 68;

function formatSec(sec: number): string {
  const safe = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export default function RecordedWaveformPlayer({
  audioUrl,
  audioBlob,
}: RecordedWaveformPlayerProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [peaks, setPeaks] = useState<number[]>(() =>
    Array.from({ length: PEAK_BARS }, () => 0.14)
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!audioBlob) return;

    const decode = async () => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        try {
          const buf = await audioBlob.arrayBuffer();
          const audioBuf = await ctx.decodeAudioData(buf);
          const channel = audioBuf.getChannelData(0);
          const blockSize = Math.max(1, Math.floor(channel.length / PEAK_BARS));
          const computed: number[] = [];
          let maxVal = 0.01;
          for (let i = 0; i < PEAK_BARS; i++) {
            const start = i * blockSize;
            let sumSq = 0;
            let count = 0;
            for (let j = start; j < start + blockSize && j < channel.length; j += 2) {
              const v = channel[j];
              sumSq += v * v;
              count++;
            }
            const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
            if (rms > maxVal) maxVal = rms;
            computed.push(rms);
          }
          if (!cancelled) {
            setPeaks(computed.map((p) => Math.max(0.08, Math.min(1, p / maxVal))));
            setDuration(audioBuf.duration || 0);
          }
        } finally {
          ctx.close().catch(() => {});
        }
      } catch {
        // Fallback gently if browser cannot decode container
      }
    };

    decode();
    return () => {
      cancelled = true;
    };
  }, [audioBlob]);

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      el.play().catch(() => {});
    } else {
      el.pause();
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = audioRef.current;
    if (!el || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    el.currentTime = ratio * duration;
    setCurrentTime(el.currentTime);
  };

  const progress = duration > 0 ? Math.max(0, Math.min(1, currentTime / duration)) : 0;

  return (
    <div className="w-full max-w-xl bg-[#101013]/85 border border-[#E8E8EA]/14 rounded-2xl p-3.5 space-y-2.5">
      <audio
        ref={audioRef}
        src={audioUrl}
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        className="hidden"
      />

      <div className="flex items-center gap-3" dir="ltr">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={isPlaying ? 'توقف پخش' : 'پخش صدای ضبط‌شده'}
          className="w-10 h-10 rounded-full bg-gradient-to-br from-[#F5B544] to-[#E8A33D] hover:from-[#FFD08A] hover:to-[#F5B544] text-[#F5F5F2] flex items-center justify-center shrink-0 transition cursor-pointer shadow-md shadow-[#F5B544]/25"
        >
          {isPlaying ? (
            <Pause className="w-4 h-4 fill-[#F5F5F2] stroke-none" />
          ) : (
            <Play className="w-4 h-4 fill-[#F5F5F2] stroke-none ml-0.5" />
          )}
        </button>

        <div
          role="slider"
          aria-label="نوار موج صوتی برای جابجایی زمان پخش"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(currentTime)}
          tabIndex={0}
          onClick={handleSeek}
          onKeyDown={(e) => {
            const el = audioRef.current;
            if (!el || !duration) return;
            if (e.key === 'ArrowRight') el.currentTime = Math.min(duration, el.currentTime + 2);
            if (e.key === 'ArrowLeft') el.currentTime = Math.max(0, el.currentTime - 2);
          }}
          className="flex-1 h-14 flex items-center gap-[2px] cursor-pointer select-none px-1"
        >
          {peaks.map((amp, i) => {
            const barPos = i / (peaks.length - 1);
            const active = barPos <= progress;
            return (
              <div
                key={i}
                className="flex-1 h-full flex items-center justify-center"
              >
                <div
                  className={`w-full rounded-full transition-colors duration-100 ${
                    active ? 'bg-gradient-to-t from-[#F5B544] to-[#F5B544]' : 'bg-[#E8E8EA]/20 hover:bg-[#E8E8EA]/35'
                  }`}
                  style={{ height: `${Math.max(12, Math.round(amp * 92))}%` }}
                />
              </div>
            );
          })}
        </div>

        <span className="text-[11px] font-mono tabular-nums text-[#D9D9DE] shrink-0 w-[68px] text-right">
          {formatSec(currentTime)} / {formatSec(duration)}
        </span>
      </div>
    </div>
  );
}
