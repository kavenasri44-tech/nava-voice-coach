import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Pause, Play } from 'lucide-react';
import type { CommunityPost } from '../../shared/community';
import type { Radio2OverviewResponse } from '../../shared/radio2';
import type { PracticeText, RadioBroadcastTrack } from '../types';
import { VOICE_COACHES } from '../data';
import { useAudioPlayer, type PlayableTrack } from '../context/AudioPlayerContext';
import { buildRadioQueue, fetchRadioOverview, formatGridTime } from '../utils/radioQueue';
import { NavaMark, NavaMarkBadge, type NavaMarkName } from './NavaMarks';
import { AgentCard, SocialFeed } from './SocialHomeView';
import { ChallengeCard } from './DiscoverySidebar';
import type { FunHubMode } from './FunAndPoetryHub';

export type HomeNavTab =
  | 'discover'
  | 'community'
  | 'karaoke'
  | 'challenge'
  | 'practice'
  | 'coach'
  | 'radio'
  | 'instrument'
  | 'breath'
  | 'fun';

interface RedesignedHomeProps {
  communityPosts: CommunityPost[];
  loadingPosts: boolean;
  radioTracks: RadioBroadcastTrack[];
  featuredChallenge: PracticeText | null;
  weeklyTip: string;
  currentUserId?: string;
  onNavigate: (tab: HomeNavTab) => void;
  onPublish: () => void;
  onOpenFun: (mode: FunHubMode) => void;
  onSelectCoach: (coachId: string) => void;
  onLikePost: (post: CommunityPost) => void;
  onFollowAuthor: (authorId: string) => void;
  onOpenArtist: (artistId: string) => void;
  onSharePost: (post: CommunityPost) => void;
}

const WAVE_HEIGHTS = [38, 62, 84, 52, 96, 70, 44, 88, 58, 100, 66, 42, 80, 54, 92, 48, 74, 60, 86, 40];

function tehranDayOfWeek(): number {
  const short = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tehran',
    weekday: 'short',
  }).format(new Date());
  const map: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return map[short] ?? new Date().getDay();
}

export default function RedesignedHome({
  communityPosts,
  loadingPosts,
  radioTracks,
  featuredChallenge,
  weeklyTip,
  currentUserId,
  onNavigate,
  onPublish,
  onOpenFun,
  onSelectCoach,
  onLikePost,
  onFollowAuthor,
  onOpenArtist,
  onSharePost,
}: RedesignedHomeProps) {
  const { currentTrack, isPlaying, playTrack, togglePlayPause } = useAudioPlayer();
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

  const radioQueue = useMemo(
    () => buildRadioQueue(overview, radioTracks),
    [overview, radioTracks]
  );
  const radioIsCurrent = Boolean(
    currentTrack && radioQueue.some((t) => t.id === currentTrack.id)
  );
  const radioPlaying = radioIsCurrent && isPlaying;

  const playRadio = () => {
    if (radioQueue.length === 0) {
      onNavigate('radio');
      return;
    }
    if (radioIsCurrent) {
      togglePlayPause();
      return;
    }
    playTrack(radioQueue[0], radioQueue);
  };

  const grid = overview?.grid;
  const nowTitle =
    grid?.current?.title || overview?.nowPlaying?.slot?.gridTitle || 'رادیو نوا';
  const nowEpisode =
    overview?.nowPlaying?.episode?.title || grid?.current?.contentTitle || '';
  const nextTitle = grid?.next?.title || overview?.nextUp?.slot?.gridTitle || '';
  const poet = grid?.poetOfWeek || '';

  const todayCells = useMemo(() => {
    if (!grid) return [];
    const today = tehranDayOfWeek();
    return grid.cells
      .filter((cell) => cell.dayOfWeek === today)
      .sort((a, b) => a.startMinute - b.startMinute);
  }, [grid]);

  const programs: Array<{
    mark: NavaMarkName;
    title: string;
    subtitle: string;
    action: () => void;
    playLabel: string;
  }> = [
    {
      mark: 'night-story',
      title: 'قصه شب',
      subtitle: 'قصه و حکایت آرام پیش از خواب',
      action: playRadio,
      playLabel: 'پخش رادیو نوا',
    },
    {
      mark: 'book-summary',
      title: 'خلاصه کتاب',
      subtitle: 'معرفی کتاب‌های ماندگار در چند دقیقه',
      action: playRadio,
      playLabel: 'پخش رادیو نوا',
    },
    {
      mark: 'poet-week',
      title: 'شاعر هفته',
      subtitle: poet ? `این هفته: ${poet}` : 'هر هفته یک شاعر و جهان شعری‌اش',
      action: playRadio,
      playLabel: 'پخش رادیو نوا',
    },
    {
      mark: 'morning',
      title: 'صبح نوا',
      subtitle: 'تمرین صدا و شعر صبحگاهی',
      action: playRadio,
      playLabel: 'پخش رادیو نوا',
    },
    {
      mark: 'education',
      title: 'آموزش نوا',
      subtitle: 'تکنیک آواز، ریتم و سازشناسی',
      action: playRadio,
      playLabel: 'پخش رادیو نوا',
    },
    {
      mark: 'challenge',
      title: 'چالش هفته',
      subtitle: 'اجرا کن و در رادیو شنیده شو',
      action: () => onNavigate('challenge'),
      playLabel: 'رفتن به چالش هفته',
    },
    {
      mark: 'night',
      title: 'شب نوا',
      subtitle: 'دکلمه و موسیقی آرام شبانه',
      action: playRadio,
      playLabel: 'پخش رادیو نوا',
    },
    {
      mark: 'dawn',
      title: 'بامداد نوا',
      subtitle: 'بهترین‌های روز و موسیقی بی‌کلام',
      action: playRadio,
      playLabel: 'پخش رادیو نوا',
    },
  ];

  const sections: Array<{
    mark: NavaMarkName;
    title: string;
    subtitle: string;
    action: () => void;
  }> = [
    { mark: 'hafez', title: 'فال حافظ', subtitle: 'نیت کن و غزلت را بشنو', action: () => onOpenFun('hafez') },
    { mark: 'voice-card', title: 'کارت صدا', subtitle: 'سن و رنگ صدایت را بشناس', action: () => onOpenFun('vibe') },
    { mark: 'challenge', title: 'چالش هفته', subtitle: 'اجرای کوتاه، امتیاز و پخش در رادیو', action: () => onNavigate('challenge') },
    { mark: 'studio', title: 'استودیو ضبط', subtitle: 'ضبط و تحلیل هوشمند صدا', action: () => onNavigate('practice') },
    { mark: 'coaches', title: 'مربیان هوشمند', subtitle: 'گفت‌وگو با مربی آواز و گویندگی', action: () => onNavigate('coach') },
    { mark: 'karaoke', title: 'کارائوکه', subtitle: 'هم‌خوانی با آهنگ‌های آشنا', action: () => onNavigate('karaoke') },
    { mark: 'instrument', title: 'سازشناسی', subtitle: 'آشنایی با سازهای ایرانی', action: () => onNavigate('instrument') },
    { mark: 'poetry', title: 'گنجینه شعر', subtitle: 'متن‌های تمرین دکلمه و آواز', action: () => onNavigate('practice') },
    { mark: 'discover', title: 'کشف اجراها', subtitle: 'آثار برتر و تازه‌های جامعه', action: () => onNavigate('discover') },
    { mark: 'community', title: 'جامعه نوا', subtitle: 'اجراهای کاربران و هنرمندان', action: () => onNavigate('community') },
    { mark: 'breath', title: 'تنفس و تیونر', subtitle: 'تمرین نفس و کوک صدا', action: () => onNavigate('breath') },
    { mark: 'radio', title: 'رادیو نوا', subtitle: 'پخش ۲۴ ساعته و آرشیو پادکست', action: () => onNavigate('radio') },
  ];

  const archiveQueue: PlayableTrack[] = useMemo(
    () =>
      radioTracks.map((t) => ({
        id: `radio-${t.id}`,
        title: t.title,
        artist: t.performerName,
        categoryLabel: t.farsiCategory,
        audioUrl: t.audioUrl || `/api/radio/audio/${encodeURIComponent(t.id)}`,
        durationHint: t.durationSeconds,
        source: 'radio' as const,
      })),
    [radioTracks]
  );

  return (
    <div className="space-y-8 text-right">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-[#2A2A30] bg-[#16161A] px-6 py-8 sm:px-10 sm:py-12 nava-rise">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_60%_80%_at_85%_0%,rgba(245,181,68,0.14),transparent_60%)]"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center gap-8">
          <div className="flex-1 min-w-0 space-y-4">
            <p className="text-xs font-bold text-[#F5B544]">رادیو ۲۴ ساعته نوا · مربی هوشمند صدا و آواز</p>
            <h1 className="text-3xl sm:text-4xl font-black text-[#F5F5F2] leading-tight">
              تنها نواست که می‌ماند
            </h1>
            <p className="text-sm text-[#D9D9DE] leading-7 max-w-xl">
              شعر، آواز، ساز و گفت‌وگو در تمام ساعت‌های شبانه‌روز؛ صدایت را ضبط کن،
              با هوش مصنوعی بسنج و در رادیو نوا شنیده شو.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={playRadio}
                className="inline-flex items-center gap-2.5 rounded-full bg-[#F5B544] hover:bg-[#FFC766] text-[#0A0A0C] text-sm font-extrabold px-6 py-3 transition cursor-pointer"
              >
                {radioPlaying ? (
                  <Pause className="w-5 h-5 fill-current" />
                ) : (
                  <Play className="w-5 h-5 fill-current" />
                )}
                <span>{radioPlaying ? 'توقف رادیو' : 'شنیدن رادیو'}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenFun('hafez')}
                className="inline-flex items-center gap-2 rounded-full border border-[#2A2A30] hover:border-[#F5B544]/60 text-[#F5F5F2] text-sm font-bold px-5 py-3 transition cursor-pointer"
              >
                <NavaMark name="hafez" className="w-4 h-4 text-[#F5B544]" />
                <span>فال حافظ</span>
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#B9B9C0] pt-1">
              <span className="inline-flex items-center gap-2">
                <span className="nava-live-dot w-2 h-2 rounded-full bg-[#F5B544]" aria-hidden="true" />
                <span>
                  الان در حال پخش: <span className="text-[#F5F5F2] font-bold">{nowTitle}</span>
                  {nowEpisode ? <span> · {nowEpisode}</span> : null}
                </span>
              </span>
              {nextTitle ? <span>برنامه بعدی: {nextTitle}</span> : null}
            </div>
          </div>

          {/* Animated sound wave */}
          <div
            aria-hidden="true"
            dir="ltr"
            className="hidden sm:flex items-center gap-[5px] h-32 shrink-0 px-2"
          >
            {WAVE_HEIGHTS.map((h, i) => (
              <span
                key={i}
                className="nava-hero-bar w-[5px] rounded-full bg-[#F5B544]"
                style={{
                  height: `${h}%`,
                  opacity: 0.35 + (h / 100) * 0.65,
                  animationDelay: `${i * 90}ms`,
                  animationDuration: radioPlaying ? '0.9s' : '1.8s',
                }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Radio programs row */}
      <section className="space-y-3 nava-rise" style={{ '--rise-delay': '80ms' } as React.CSSProperties}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#F5F5F2]">برنامه‌های رادیو نوا</h2>
          <button
            type="button"
            onClick={() => onNavigate('radio')}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#F5B544] hover:text-[#FFD08A] cursor-pointer"
          >
            <span>صفحه رادیو</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="nava-row-scroll flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
          {programs.map((program, i) => (
            <article
              key={program.title}
              className="nava-card nava-rise relative w-[168px] shrink-0 rounded-2xl border border-[#2A2A30] bg-[#16161A] hover:bg-[#1F1F24] hover:border-[#F5B544]/45 p-4 space-y-3"
              style={{ '--rise-delay': `${i * 60}ms` } as React.CSSProperties}
            >
              <div className="relative flex items-start justify-between">
                <NavaMarkBadge name={program.mark} size="lg" />
                <button
                  type="button"
                  onClick={program.action}
                  aria-label={program.playLabel}
                  className="nava-card-play w-10 h-10 rounded-full bg-[#F5B544] hover:bg-[#FFC766] text-[#0A0A0C] flex items-center justify-center cursor-pointer shadow-lg"
                >
                  {program.mark !== 'challenge' && radioPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current" />
                  )}
                </button>
              </div>
              <button
                type="button"
                onClick={() => onNavigate(program.mark === 'challenge' ? 'challenge' : 'radio')}
                className="block w-full text-right cursor-pointer"
              >
                <span className="block text-sm font-extrabold text-[#F5F5F2]">{program.title}</span>
                <span className="mt-1 block text-[11px] leading-5 text-[#B9B9C0]">{program.subtitle}</span>
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Today's grid */}
      {todayCells.length > 0 && (
        <section className="space-y-3 nava-rise" style={{ '--rise-delay': '140ms' } as React.CSSProperties}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[#F5F5F2]">کنداکتور امروز</h2>
            <button
              type="button"
              onClick={() => onNavigate('radio')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#F5B544] hover:text-[#FFD08A] cursor-pointer"
            >
              <span>کنداکتور هفتگی</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="overflow-hidden rounded-2xl border border-[#2A2A30] bg-[#16161A] divide-y divide-[#2A2A30]/70">
            {todayCells.map((cell) => {
              const isCurrent =
                grid?.current?.dayOfWeek === cell.dayOfWeek &&
                grid?.current?.blockId === cell.blockId;
              return (
                <button
                  key={`${cell.dayOfWeek}-${cell.blockId}`}
                  type="button"
                  onClick={() => {
                    if (cell.contentAudioUrl && cell.contentId) {
                      playTrack(
                        {
                          id: `grid_${cell.contentId}`,
                          title: cell.contentTitle || cell.title,
                          artist: cell.title,
                          audioUrl: cell.contentAudioUrl,
                          categoryLabel: cell.title,
                          source: 'radio',
                        },
                        radioQueue.length > 0 ? radioQueue : undefined
                      );
                    } else {
                      playRadio();
                    }
                  }}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-right transition cursor-pointer hover:bg-[#1F1F24] ${
                    isCurrent ? 'bg-[#F5B544]/8' : ''
                  }`}
                >
                  <span className="text-[11px] font-bold text-[#B9B9C0] tabular-nums shrink-0 w-[92px]">
                    {formatGridTime(cell.startMinute)} تا {formatGridTime(cell.endMinute)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-sm font-bold text-[#F5F5F2]">
                      <span className="truncate">{cell.title}</span>
                      {isCurrent && (
                        <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold text-[#F5B544] shrink-0">
                          <span className="nava-live-dot w-1.5 h-1.5 rounded-full bg-[#F5B544]" aria-hidden="true" />
                          در حال پخش
                        </span>
                      )}
                    </span>
                    <span className="block truncate text-[11px] text-[#B9B9C0] mt-0.5">
                      {cell.mainTargetLabel ? `${cell.mainTargetLabel} · ` : ''}{cell.contentTitle || cell.description}
                    </span>
                  </span>
                  <Play className="w-4 h-4 text-[#F5B544] shrink-0" />
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Site sections */}
      <section className="space-y-3 nava-rise" style={{ '--rise-delay': '200ms' } as React.CSSProperties}>
        <h2 className="text-base font-extrabold text-[#F5F5F2]">بخش‌های نوا</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {sections.map((section, i) => (
            <button
              key={section.title}
              type="button"
              onClick={section.action}
              className="nava-card nava-rise rounded-2xl border border-[#2A2A30] bg-[#16161A] hover:bg-[#1F1F24] hover:border-[#F5B544]/45 p-4 text-right space-y-3 cursor-pointer"
              style={{ '--rise-delay': `${i * 45}ms` } as React.CSSProperties}
            >
              <NavaMarkBadge name={section.mark} />
              <span className="block">
                <span className="block text-sm font-extrabold text-[#F5F5F2]">{section.title}</span>
                <span className="mt-1 block text-[11px] leading-5 text-[#B9B9C0]">{section.subtitle}</span>
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Weekly challenge */}
      <ChallengeCard
        title={featuredChallenge?.title || 'چالش هفتگی آواز و دکلمه نوا'}
        subtitle={weeklyTip || 'یک اجرای کوتاه ضبط کن و برای راه‌یابی به رادیو نوا امتیاز بگیر.'}
        author={featuredChallenge?.author}
        onStart={() => onNavigate('challenge')}
      />

      {/* Archive picks */}
      {archiveQueue.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[#F5F5F2]">منتخب آرشیو نوا</h2>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#F5B544] hover:text-[#FFD08A] cursor-pointer"
            >
              <span>کشف اجراها</span>
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {radioTracks.slice(0, 6).map((track, idx) => {
              const playable = archiveQueue[idx];
              const isThisPlaying = currentTrack?.id === playable.id && isPlaying;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => playTrack(playable, archiveQueue)}
                  className="nava-card rounded-2xl border border-[#2A2A30] bg-[#16161A] hover:bg-[#1F1F24] hover:border-[#F5B544]/45 p-3.5 text-right flex items-center gap-3 cursor-pointer"
                >
                  <span
                    className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      isThisPlaying
                        ? 'bg-[#F5B544] text-[#0A0A0C]'
                        : 'border border-[#F5B544]/45 text-[#F5B544]'
                    }`}
                  >
                    {isThisPlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-bold text-[#F5F5F2]">{track.title}</span>
                    <span className="block truncate text-[11px] text-[#B9B9C0] mt-0.5">
                      {track.performerName} · {track.farsiCategory}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Community feed */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#F5F5F2]">تازه‌ترین اجراهای جامعه</h2>
          <button
            type="button"
            onClick={() => onNavigate('community')}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#F5B544] hover:text-[#FFD08A] cursor-pointer"
          >
            <span>ورود به جامعه</span>
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
        </div>
        <SocialFeed
          posts={communityPosts.slice(0, 6)}
          loading={loadingPosts}
          currentUserId={currentUserId}
          onPublish={onPublish}
          onLike={onLikePost}
          onFollow={onFollowAuthor}
          onOpenComments={() => onNavigate('community')}
          onOpenArtist={onOpenArtist}
          onShare={onSharePost}
        />
      </section>

      {/* Coaches */}
      <section className="space-y-3">
        <h2 className="text-base font-extrabold text-[#F5F5F2]">مربیان هوشمند نوا</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {VOICE_COACHES.map((coach) => (
            <React.Fragment key={coach.id}>
              <AgentCard coach={coach} onSelect={onSelectCoach} />
            </React.Fragment>
          ))}
        </div>
      </section>
    </div>
  );
}
