import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export interface PlayableTrack {
  id: string;
  title: string;
  artist: string;
  audioUrl: string;
  categoryLabel?: string;
  avatarId?: string;
  coverUrl?: string;
  durationHint?: number;
  source: 'community' | 'radio';
  artistUserId?: string;
}

interface AudioPlayerContextValue {
  currentTrack: PlayableTrack | null;
  queue: PlayableTrack[];
  isPlaying: boolean;
  isLoading: boolean;
  error: string | null;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isExpanded: boolean;
  playTrack: (track: PlayableTrack, queue?: PlayableTrack[]) => void;
  togglePlayPause: () => void;
  pause: () => void;
  seek: (seconds: number) => void;
  setVolume: (next: number) => void;
  toggleMute: () => void;
  playNext: () => void;
  playPrev: () => void;
  closePlayer: () => void;
  setExpanded: (open: boolean) => void;
}

const AudioPlayerContext = createContext<AudioPlayerContextValue | null>(null);

export function formatPlayerTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function buildDeterministicWaveform(seed: string, count = 42): number[] {
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const bars: number[] = [];
  for (let i = 0; i < count; i += 1) {
    hash ^= i * 1103515245;
    hash = Math.imul(hash, 1664525) + 1013904223;
    const raw = ((hash >>> 0) % 100) / 100;
    const envelope = Math.sin((i / Math.max(1, count - 1)) * Math.PI);
    const height = 0.24 + (raw * 0.56 + envelope * 0.2);
    bars.push(Math.min(1, Math.max(0.2, height)));
  }
  return bars;
}

export function AudioPlayerProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTrack, setCurrentTrack] = useState<PlayableTrack | null>(null);
  const [queue, setQueue] = useState<PlayableTrack[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [isExpanded, setExpanded] = useState(false);

  const playNextRef = useRef<() => void>(() => {});

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.volume = volume;
    audioRef.current = audio;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const handleDurationChange = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const handleCanPlay = () => setIsLoading(false);
    const handleWaiting = () => setIsLoading(true);
    const handlePlay = () => {
      setIsPlaying(true);
      setIsLoading(false);
      setError(null);
    };
    const handlePause = () => setIsPlaying(false);
    const handleEnded = () => {
      setIsPlaying(false);
      playNextRef.current();
    };
    const handleError = () => {
      setIsPlaying(false);
      setIsLoading(false);
      setError('امکان پخش این فایل صوتی در حال حاضر وجود ندارد.');
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleDurationChange);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.src = '';
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleDurationChange);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : volume;
  }, [volume, isMuted]);

  const startTrack = useCallback((track: PlayableTrack) => {
    const audio = audioRef.current;
    if (!audio) return;
    setError(null);
    setCurrentTrack(track);
    setCurrentTime(0);
    setDuration(track.durationHint || 0);
    setIsLoading(true);
    if (audio.src !== new URL(track.audioUrl, window.location.origin).href) {
      audio.src = track.audioUrl;
    }
    audio.play().catch(() => {
      setIsPlaying(false);
      setIsLoading(false);
    });
  }, []);

  const playTrack = useCallback(
    (track: PlayableTrack, nextQueue?: PlayableTrack[]) => {
      if (nextQueue && nextQueue.length > 0) {
        setQueue(nextQueue);
      } else {
        setQueue((prev) => (prev.some((t) => t.id === track.id) ? prev : [track, ...prev]));
      }

      if (currentTrack?.id === track.id && audioRef.current) {
        if (audioRef.current.paused) {
          setError(null);
          audioRef.current.play().catch(() => setIsPlaying(false));
        } else {
          audioRef.current.pause();
        }
        return;
      }

      startTrack(track);
    },
    [currentTrack?.id, startTrack]
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (audio.paused) {
      setError(null);
      audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  }, [currentTrack]);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const clamped = Math.max(0, Math.min(seconds, audio.duration || seconds));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, []);

  const setVolume = useCallback((next: number) => {
    const clamped = Math.max(0, Math.min(1, next));
    setVolumeState(clamped);
    if (clamped > 0) setIsMuted(false);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const playNext = useCallback(() => {
    if (!currentTrack || queue.length <= 1) return;
    const idx = queue.findIndex((t) => t.id === currentTrack.id);
    const nextIdx = idx >= 0 ? (idx + 1) % queue.length : 0;
    startTrack(queue[nextIdx]);
  }, [currentTrack, queue, startTrack]);

  const playPrev = useCallback(() => {
    const audio = audioRef.current;
    if (audio && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    if (!currentTrack || queue.length <= 1) return;
    const idx = queue.findIndex((t) => t.id === currentTrack.id);
    const prevIdx = idx > 0 ? idx - 1 : queue.length - 1;
    startTrack(queue[prevIdx]);
  }, [currentTrack, queue, startTrack]);

  useEffect(() => {
    playNextRef.current = playNext;
  }, [playNext]);

  const closePlayer = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.src = '';
    }
    setCurrentTrack(null);
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentTime(0);
    setDuration(0);
    setError(null);
    setExpanded(false);
  }, []);

  const value = useMemo<AudioPlayerContextValue>(
    () => ({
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
      playTrack,
      togglePlayPause,
      pause,
      seek,
      setVolume,
      toggleMute,
      playNext,
      playPrev,
      closePlayer,
      setExpanded,
    }),
    [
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
      playTrack,
      togglePlayPause,
      pause,
      seek,
      setVolume,
      toggleMute,
      playNext,
      playPrev,
      closePlayer,
    ]
  );

  return <AudioPlayerContext.Provider value={value}>{children}</AudioPlayerContext.Provider>;
}

export function useAudioPlayer(): AudioPlayerContextValue {
  const ctx = useContext(AudioPlayerContext);
  if (!ctx) {
    throw new Error('useAudioPlayer must be used within AudioPlayerProvider');
  }
  return ctx;
}
