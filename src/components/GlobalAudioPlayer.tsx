import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
  ChevronUp,
  ChevronDown,
  Loader2,
  Music2,
  Radio,
} from 'lucide-react';
import {
  buildDeterministicWaveform,
  formatPlayerTime,
  useAudioPlayer,
} from '../context/AudioPlayerContext';
import LiteraryAvatar from './LiteraryAvatar';
import { NavaMarkBadge } from './NavaMarks';
import { buildRadioQueue, fetchRadioOverview } from '../utils/radioQueue';
import type { Radio2OverviewResponse } from '../../shared/radio2';
import type { RadioBroadcastTrack } from '../types';

function LiveEq({ playing }: { playing: boolean }) {
  return (
    <span aria-hidden="true" dir="ltr" className="flex items-end gap-[2.5px] h-4 shrink-0">
      {[0.55, 0.95, 0.4, 0.8, 0.62].map((h, i) => (
        <span
          key={i}
          className={`w-[3px] rounded-full bg-[#F5B544] ${playing ? 'nava-eq-bar' : ''}`}
          style={{ height: `${Math.round(h * 100)}%`, animationDelay: `${i * 110}ms` }}
        />
      ))}
    </span>
  );
}

function TrackArtwork({
  avatarId,
  coverUrl,
  title,
  source,
  size = 'sm',
}: {
  avatarId?: string;
  coverUrl?: string;
  title: string;
  source: 'community' | 'radio';
  size?: 'sm' | 'lg';
}) {
  if (avatarId && size === 'sm') {
    return <LiteraryAvatar avatarId={avatarId} displayName={title} size="sm" />;
  }
  if (avatarId && size === 'lg') {
    return <LiteraryAvatar avatarId={avatarId} displayName={title} size="xl" />;
  }
  if (coverUrl) {
    return (
      <img
        src={coverUrl}
        alt={title}
        loading="lazy"
        className={`rounded-xl object-cover border border-[#2A2A30] shrink-0 ${
          size === 'lg' ? 'w-44 h-44 sm:w-52 sm:h-52' : 'w-11 h-11'
        }`}
      />
    );
  }
  return (
    <div
      className={`rounded-xl bg-[#1F1F24] border border-[#2A2A30] flex items-center justify-center shrink-0 text-[#FFD08A] ${
        size === 'lg' ? 'w-44 h-44 sm:w-52 sm:h-52' : 'w-11 h-11'
      }`}
    >
      {source === 'radio' ? (
        <Radio className={size === 'lg' ? 'w-14 h-14' : 'w-5 h-5'} />
      ) : (
        <Music2 className={size === 'lg' ? 'w-14 h-14' : 'w-5 h-5'} />
      )}
    </div>
  );
}

function InteractiveWaveform({
  seed,
  progress,
  onSeekRatio,
  heightClass = 'h-7',
  barCount = 38,
}: {
  seed: string;
  progress: number;
  onSeekRatio: (ratio: number) => void;
  heightClass?: string;
  barCount?: number;
}) {
  const bars = useMemo(() => buildDeterministicWaveform(seed, barCount), [seed, barCount]);

  return (
    <div
      dir="ltr"
      role="slider"
      tabIndex={0}
      aria-label="نوار پیشرفت صدا"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress * 100)}
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        if (rect.width <= 0) return;
        const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        onSeekRatio(ratio);
      }}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') onSeekRatio(Math.min(1, progress + 0.05));
        if (e.key === 'ArrowLeft') onSeekRatio(Math.max(0, progress - 0.05));
      }}
      className={`flex items-center gap-[3px] w-full cursor-pointer select-none ${heightClass}`}
    >
      {bars.map((amp, idx) => {
        const barRatio = idx / Math.max(1, bars.length - 1);
        const isPassed = barRatio <= progress;
        return (
          <span
            key={idx}
            className={`flex-1 rounded-full transition-colors ${
              isPassed ? 'bg-[#F5B544]' : 'bg-[#2A2A30] hover:bg-[#5A486B]'
            }`}
            style={{ height: `${Math.round(amp * 100)}%` }}
          />
        );
      })}
    </div>
  );
}

export default function GlobalAudioPlayer({
  radioTracks = [],
  onOpenRadio,
}: {
  radioTracks?: RadioBroadcastTrack[];
  onOpenRadio?: () => void;
} = {}) {
  const {
    currentTrack,
    queue,
    isPlaying,
    isLoading,
    error,
    currentTime,
    duration,
    volume,
    isMuted,
    isExpanded,
    togglePlayPause,
    playTrack,
    seek,
    setVolume,
    toggleMute,
    playNext,
    playPrev,
    closePlayer,
    setExpanded,
  } = useAudioPlayer();

  const [overview, setOverview] = useState<Radio2OverviewResponse | null>(null);
  useEffect(() => {
    let alive = true;
    fetchRadioOverview().then((data) => {
      if (alive && data) setOverview(data);
    });
    return () => {
      alive = false;
    };
  }, []);

  if (!currentTrack) {
    const queue = buildRadioQueue(overview, radioTracks);
    const nowTitle =
      overview?.grid?.current?.title ||
      overview?.nowPlaying?.slot?.gridTitle ||
      'رادیو نوا';
    const nowEpisode =
      overview?.nowPlaying?.episode?.title || overview?.grid?.current?.contentTitle || '';
    const nextTitle = overview?.grid?.next?.title || overview?.nextUp?.slot?.gridTitle || '';
    const nowClassLabel = overview?.grid?.current?.mainTargetLabel || '';
    const startRadio = () => {
      if (queue.length > 0) {
        playTrack(queue[0], queue);
      } else {
        onOpenRadio?.();
      }
    };
    return (
      <>
        {/* Idle fixed radio bar (desktop) */}
        <aside
          aria-label="پخش‌کننده رادیو نوا"
          className="hidden md:flex fixed bottom-0 inset-x-0 z-40 h-[72px] bg-[#101013]/95 backdrop-blur-md border-t border-[#2A2A30] px-6 items-center gap-4"
        >
          <button
            type="button"
            onClick={startRadio}
            aria-label="شنیدن رادیو نوا"
            className="w-11 h-11 rounded-full bg-[#F5B544] hover:bg-[#FFC766] text-[#0A0A0C] flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <Play className="w-5 h-5 fill-current" />
          </button>
          <NavaMarkBadge name="radio" size="sm" />
          <button type="button" onClick={onOpenRadio} className="min-w-0 flex-1 text-right cursor-pointer">
            <span className="flex items-center gap-2 text-xs font-bold text-[#F5F5F2]">
              <span className="nava-live-dot w-2 h-2 rounded-full bg-[#F5B544] shrink-0" aria-hidden="true" />
              <span className="truncate">الان در حال پخش: {nowTitle}{nowClassLabel ? ` (${nowClassLabel})` : ''}{nowEpisode ? ` · ${nowEpisode}` : ''}</span>
            </span>
            {nextTitle && (
              <span className="block truncate text-[11px] text-[#B9B9C0] mt-0.5">برنامه بعدی: {nextTitle}</span>
            )}
          </button>
          <span className="text-xs font-bold text-[#F5B544] shrink-0">رادیو ۲۴ ساعته</span>
        </aside>
        {/* Idle fixed radio bar (mobile, above bottom nav) */}
        <div className="md:hidden fixed bottom-[62px] inset-x-0 z-40 px-2.5 pb-1">
          <div
            role="region"
            aria-label="پخش‌کننده رادیو نوا"
            className="bg-[#101013]/95 backdrop-blur-md border border-[#2A2A30] rounded-2xl px-3 py-2 flex items-center gap-2.5"
          >
            <button
              type="button"
              onClick={startRadio}
              aria-label="شنیدن رادیو نوا"
              className="w-10 h-10 rounded-full bg-[#F5B544] text-[#0A0A0C] flex items-center justify-center cursor-pointer shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
            </button>
            <button type="button" onClick={onOpenRadio} className="min-w-0 flex-1 text-right cursor-pointer">
              <span className="flex items-center gap-1.5 text-xs font-bold text-[#F5F5F2]">
                <span className="nava-live-dot w-1.5 h-1.5 rounded-full bg-[#F5B544] shrink-0" aria-hidden="true" />
                <span className="truncate">{nowTitle}</span>
              </span>
              <span className="block truncate text-[11px] text-[#B9B9C0]">
                {nextTitle ? `بعدی: ${nextTitle}` : 'رادیو ۲۴ ساعته نوا'}
              </span>
            </button>
          </div>
        </div>
      </>
    );
  }

  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;
  const remaining = duration > 0 ? Math.max(0, duration - currentTime) : 0;
  const hasMultiple = queue.length > 1;

  const handleSeekRatio = (ratio: number) => {
    if (duration > 0) seek(ratio * duration);
  };

  return (
    <>
      {/* DESKTOP FIXED BOTTOM PLAYER */}
      <aside
        aria-label="پخش‌کننده ثابت نوا"
        className="hidden md:flex fixed bottom-0 inset-x-0 z-40 h-[78px] bg-[#16161A]/95 backdrop-blur-md border-t border-[#2A2A30] px-6 items-center justify-between gap-6"
      >
        {/* Track Info */}
        <div className="flex items-center gap-3 min-w-0 w-[260px] shrink-0">
          <TrackArtwork
            avatarId={currentTrack.avatarId}
            coverUrl={currentTrack.coverUrl}
            title={currentTrack.title}
            source={currentTrack.source}
            size="sm"
          />
          <LiveEq playing={isPlaying} />
          <div className="min-w-0 text-right">
            <div className="text-xs font-bold text-[#F5F5F2] truncate">{currentTrack.title}</div>
            <div className="text-[11px] text-[#B9B9C0] truncate flex items-center gap-1.5">
              <span>{currentTrack.artist}</span>
              {currentTrack.categoryLabel && (
                <>
                  <span aria-hidden="true" className="text-[#2A2A30]">·</span>
                  <span>{currentTrack.categoryLabel}</span>
                </>
              )}
            </div>
            {error && <div className="text-[10px] text-rose-300 truncate">{error}</div>}
            {!error && hasMultiple && (
              <div className="text-[10px] text-[#B9B9C0] truncate">
                بعدی: {queue[(queue.findIndex((t) => t.id === currentTrack.id) + 1) % queue.length]?.title}
              </div>
            )}
          </div>
        </div>

        {/* Center Transport & Waveform */}
        <div className="flex-1 max-w-2xl flex items-center gap-4 min-w-0">
          <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
            <button
              type="button"
              onClick={playPrev}
              disabled={!hasMultiple && currentTime <= 3}
              aria-label="اثر قبلی"
              className="p-2 rounded-full text-[#B9B9C0] hover:text-[#F5F5F2] disabled:opacity-35 transition cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={togglePlayPause}
              aria-label={isPlaying ? 'توقف پخش' : 'شروع پخش'}
              className="w-10 h-10 rounded-full bg-[#F5B544] hover:bg-[#FFC766] text-[#0A0A0C] flex items-center justify-center transition cursor-pointer shrink-0"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current translate-x-[1px]" />
              )}
            </button>
            <button
              type="button"
              onClick={playNext}
              disabled={!hasMultiple}
              aria-label="اثر بعدی"
              className="p-2 rounded-full text-[#B9B9C0] hover:text-[#F5F5F2] disabled:opacity-35 transition cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 flex items-center gap-3 min-w-0" dir="ltr">
            <span className="text-[11px] text-[#B9B9C0] font-mono tabular-nums w-9 text-right shrink-0">
              {formatPlayerTime(currentTime)}
            </span>
            <InteractiveWaveform
              seed={currentTrack.id}
              progress={progress}
              onSeekRatio={handleSeekRatio}
              heightClass="h-8"
              barCount={44}
            />
            <span className="text-[11px] text-[#B9B9C0] font-mono tabular-nums w-10 shrink-0">
              {duration > 0 ? `-${formatPlayerTime(remaining)}` : '0:00'}
            </span>
          </div>
        </div>

        {/* Volume & Close */}
        <div className="flex items-center justify-end gap-2.5 w-[180px] shrink-0" dir="ltr">
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? 'وصل صدا' : 'قطع صدا'}
            className="p-1.5 rounded-lg text-[#B9B9C0] hover:text-[#F5F5F2] transition cursor-pointer"
          >
            {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={isMuted ? 0 : volume}
            onChange={(e) => setVolume(Number(e.target.value))}
            aria-label="تنظیم صدا"
            className="nava-range w-24"
          />
          <button
            type="button"
            onClick={closePlayer}
            aria-label="بستن پخش‌کننده"
            className="p-1.5 rounded-lg text-[#B9B9C0] hover:text-[#F5F5F2] hover:bg-[#1F1F24] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* MOBILE MINI PLAYER (sits above MobileBottomNav) */}
      <div className="md:hidden fixed bottom-[62px] inset-x-0 z-40 px-2.5 pb-1">
        <div
          role="region"
          aria-label="پخش‌کننده کوچک نوا"
          className="bg-[#16161A]/95 backdrop-blur-md border border-[#2A2A30] rounded-2xl overflow-hidden"
        >
          <div className="h-[2px] w-full bg-[#2A2A30]" dir="ltr">
            <div
              className="h-full bg-[#F5B544] transition-[width] duration-150"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
          <div className="px-3 py-2 flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="flex items-center gap-2.5 min-w-0 flex-1 text-right cursor-pointer"
            >
              <TrackArtwork
                avatarId={currentTrack.avatarId}
                coverUrl={currentTrack.coverUrl}
                title={currentTrack.title}
                source={currentTrack.source}
                size="sm"
              />
              <LiveEq playing={isPlaying} />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#F5F5F2] truncate">{currentTrack.title}</div>
                <div className="text-[11px] text-[#B9B9C0] truncate">{currentTrack.artist}</div>
              </div>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={togglePlayPause}
                aria-label={isPlaying ? 'توقف' : 'پخش'}
                className="w-9 h-9 rounded-full bg-[#F5B544] text-[#0A0A0C] flex items-center justify-center cursor-pointer"
              >
                {isLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current translate-x-[1px]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setExpanded(true)}
                aria-label="باز کردن صفحه پخش"
                className="p-2 rounded-lg text-[#B9B9C0] hover:text-[#F5F5F2] cursor-pointer"
              >
                <ChevronUp className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* MOBILE EXPANDED NOW PLAYING SHEET */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ duration: 0.2 }}
            className="md:hidden fixed inset-0 z-50 bg-[#0A0A0C] flex flex-col justify-between p-6 text-right"
          >
            <div className="flex items-center justify-between border-b border-[#2A2A30] pb-4">
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="کوچک کردن پخش‌کننده"
                className="p-2 rounded-xl bg-[#16161A] border border-[#2A2A30] text-[#F5F5F2] cursor-pointer"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
              <span className="text-xs font-bold text-[#B9B9C0]">
                {currentTrack.source === 'radio' ? 'رادیو نوا' : 'اجرای کاربران نوا'}
              </span>
              <button
                type="button"
                onClick={closePlayer}
                aria-label="بستن پخش‌کننده"
                className="p-2 rounded-xl bg-[#16161A] border border-[#2A2A30] text-[#B9B9C0] hover:text-[#F5F5F2] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-6 my-auto">
              <TrackArtwork
                avatarId={currentTrack.avatarId}
                coverUrl={currentTrack.coverUrl}
                title={currentTrack.title}
                source={currentTrack.source}
                size="lg"
              />
              <div className="text-center space-y-1 max-w-xs">
                <h3 className="text-lg font-extrabold text-[#F5F5F2] leading-snug">
                  {currentTrack.title}
                </h3>
                <p className="text-sm text-[#B9B9C0]">{currentTrack.artist}</p>
                {currentTrack.categoryLabel && (
                  <p className="text-xs text-[#F5B544]">{currentTrack.categoryLabel}</p>
                )}
                {error && <p className="text-xs text-rose-300 pt-1">{error}</p>}
              </div>

              <div className="w-full space-y-2">
                <InteractiveWaveform
                  seed={currentTrack.id}
                  progress={progress}
                  onSeekRatio={handleSeekRatio}
                  heightClass="h-12"
                  barCount={36}
                />
                <div className="flex items-center justify-between text-xs font-mono tabular-nums text-[#B9B9C0]" dir="ltr">
                  <span>{formatPlayerTime(currentTime)}</span>
                  <span>{duration > 0 ? `-${formatPlayerTime(remaining)}` : '0:00'}</span>
                </div>
              </div>
            </div>

            <div className="space-y-5 pb-4">
              <div className="flex items-center justify-center gap-6" dir="ltr">
                <button
                  type="button"
                  onClick={playPrev}
                  aria-label="اثر قبلی"
                  className="p-3 rounded-full text-[#F5F5F2] bg-[#16161A] border border-[#2A2A30] cursor-pointer"
                >
                  <SkipBack className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={togglePlayPause}
                  aria-label={isPlaying ? 'توقف' : 'پخش'}
                  className="w-16 h-16 rounded-full bg-[#F5B544] text-[#0A0A0C] flex items-center justify-center cursor-pointer"
                >
                  {isLoading ? (
                    <Loader2 className="w-6 h-6 animate-spin" />
                  ) : isPlaying ? (
                    <Pause className="w-7 h-7 fill-current" />
                  ) : (
                    <Play className="w-7 h-7 fill-current translate-x-[2px]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={playNext}
                  aria-label="اثر بعدی"
                  className="p-3 rounded-full text-[#F5F5F2] bg-[#16161A] border border-[#2A2A30] cursor-pointer"
                >
                  <SkipForward className="w-5 h-5" />
                </button>
              </div>

              <div className="flex items-center gap-3 px-2" dir="ltr">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'وصل صدا' : 'قطع صدا'}
                  className="text-[#B9B9C0] hover:text-[#F5F5F2] cursor-pointer"
                >
                  {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  aria-label="تنظیم صدا"
                  className="nava-range flex-1"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
