import type { PlayableTrack } from '../context/AudioPlayerContext';
import { classifyEpisodeDuration, RADIO_DURATION_CLASS_LABELS, type Radio2OverviewResponse, type RadioDurationClass } from '../../shared/radio2';
import type { RadioBroadcastTrack } from '../types';

/**
 * Continuous 24/7 radio queue with Kave's rhythm:
 * main programme (10–30 min) -> interlude (1–3 min) -> archival music ->
 * next main. Existing short episodes are the interludes. Starts from the
 * episode currently on air, then follows the pattern from its class.
 */
const CONDUCTOR_KIND_LABELS: Record<string, string> = {
  episode: 'برنامه',
  spoken: 'شعر و گفتار',
  music: 'موسیقی',
  listener: 'صدای شما',
  interstitial: 'میان‌برنامه',
};

/**
 * Queue from the daily conductor (date-seeded, no repeats inside the
 * anti-repeat windows), starting with the item on air now. Empty when the
 * overview carries no conductor, so callers fall back to the old rotation.
 */
export function buildConductorQueue(overview: Radio2OverviewResponse | null): PlayableTrack[] {
  const upcoming = overview?.conductor?.upcoming || [];
  return upcoming
    .filter((it) => Boolean(it.audioUrl))
    .map((it) => ({
      id: `conductor_${it.index}_${it.id}`,
      title: it.introText && it.kind === 'interstitial' ? it.introText : it.title,
      artist: it.kind === 'listener' ? `${it.artist} · صدای شما` : it.artist,
      audioUrl: it.audioUrl,
      categoryLabel: `${it.block} · ${CONDUCTOR_KIND_LABELS[it.kind] || ''}`,
      durationHint: it.durationSeconds,
      source: 'radio' as const,
    }));
}

export function buildRadioQueue(
  overview: Radio2OverviewResponse | null,
  archiveTracks: RadioBroadcastTrack[]
): PlayableTrack[] {
  const conductorQueue = buildConductorQueue(overview);
  if (conductorQueue.length > 0) return conductorQueue;
  const playableEpisodes = (overview?.episodes || []).filter((e) => Boolean(e.audioUrl));
  const nowId = overview?.nowPlaying?.episode?.id;
  const startIdx = Math.max(0, playableEpisodes.findIndex((e) => e.id === nowId));
  const rotated = [...playableEpisodes.slice(startIdx), ...playableEpisodes.slice(0, startIdx)];

  const pools: Record<RadioDurationClass, PlayableTrack[]> = { main: [], interlude: [], music: [] };
  for (const e of rotated) {
    const cls = classifyEpisodeDuration(e.durationSeconds || 0);
    pools[cls].push({
      id: `radio2_${e.id}`,
      title: e.title,
      artist: e.showTitle || e.hostName,
      audioUrl: e.audioUrl as string,
      categoryLabel: `${RADIO_DURATION_CLASS_LABELS[cls]} · ${e.categoryLabel}`,
      durationHint: e.durationSeconds,
      source: 'radio',
    });
  }
  for (const t of archiveTracks.filter((t) => Boolean(t.audioUrl))) {
    pools.music.push({
      id: `archive_${t.id}`,
      title: t.title,
      artist: t.performerName,
      audioUrl: t.audioUrl,
      categoryLabel: `${RADIO_DURATION_CLASS_LABELS.music} · ${t.farsiCategory}`,
      durationHint: t.durationSeconds,
      source: 'radio',
    });
  }

  const nowEpisode = rotated[0];
  const startClass: RadioDurationClass = nowEpisode
    ? classifyEpisodeDuration(nowEpisode.durationSeconds || 0)
    : 'main';
  const pattern: RadioDurationClass[] = ['main', 'interlude', 'music'];
  const startAt = pattern.indexOf(startClass);
  const order = [...pattern.slice(startAt), ...pattern.slice(0, startAt)];

  const queue: PlayableTrack[] = [];
  const total = pools.main.length + pools.interlude.length + pools.music.length;
  let guard = 0;
  while (queue.length < total && guard < total * 3 + 3) {
    guard += 1;
    let progressed = false;
    for (const cls of order) {
      const next = pools[cls].shift();
      if (next) {
        queue.push(next);
        progressed = true;
      }
    }
    if (!progressed) break;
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
