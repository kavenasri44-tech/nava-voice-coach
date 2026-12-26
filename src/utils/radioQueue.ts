import type { PlayableTrack } from '../context/AudioPlayerContext';
import type { Radio2OverviewResponse } from '../../shared/radio2';
import type { RadioBroadcastTrack } from '../types';

/**
 * Continuous 24/7 radio queue: published episodes interleaved with archive
 * tracks, starting from the episode currently on air. Same construction the
 * radio page uses, so home and the fixed player play the real radio.
 */
export function buildRadioQueue(
  overview: Radio2OverviewResponse | null,
  archiveTracks: RadioBroadcastTrack[]
): PlayableTrack[] {
  const playableEpisodes = (overview?.episodes || []).filter((e) => Boolean(e.audioUrl));
  const nowId = overview?.nowPlaying?.episode?.id;
  const startIdx = Math.max(0, playableEpisodes.findIndex((e) => e.id === nowId));
  const rotated = [...playableEpisodes.slice(startIdx), ...playableEpisodes.slice(0, startIdx)];
  const episodeTracks: PlayableTrack[] = rotated.map((e) => ({
    id: `radio2_${e.id}`,
    title: e.title,
    artist: e.showTitle || e.hostName,
    audioUrl: e.audioUrl as string,
    categoryLabel: e.categoryLabel,
    durationHint: e.durationSeconds,
    source: 'radio',
  }));
  const archive: PlayableTrack[] = archiveTracks
    .filter((t) => Boolean(t.audioUrl))
    .map((t) => ({
      id: `archive_${t.id}`,
      title: t.title,
      artist: t.performerName,
      audioUrl: t.audioUrl,
      categoryLabel: t.farsiCategory,
      durationHint: t.durationSeconds,
      source: 'radio',
    }));
  const queue: PlayableTrack[] = [];
  const maxLen = Math.max(episodeTracks.length, archive.length);
  for (let i = 0; i < maxLen; i += 1) {
    if (episodeTracks[i]) queue.push(episodeTracks[i]);
    if (archive[i]) queue.push(archive[i]);
  }
  return queue;
}

export async function fetchRadioOverview(): Promise<Radio2OverviewResponse | null> {
  try {
    const res = await fetch('/api/radio2/overview');
    if (!res.ok) return null;
    return (await res.json()) as Radio2OverviewResponse;
  } catch {
    return null;
  }
}

export function formatGridTime(minute: number): string {
  const m = ((minute % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = m % 60;
  const fa = (n: number) => n.toLocaleString('fa-IR', { minimumIntegerDigits: 2, useGrouping: false });
  return `${fa(h)}:${fa(mm)}`;
}
