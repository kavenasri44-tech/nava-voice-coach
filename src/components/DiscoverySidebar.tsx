import React, { useMemo } from 'react';
import { Trophy, Play, Pause, Radio, TrendingUp, Users, ArrowLeft } from 'lucide-react';
import { PracticeText, RadioBroadcastTrack } from '../types';
import {
  COMMUNITY_CATEGORY_LABELS,
  CommunityCategory,
  CommunityPost,
} from '../../shared/community';
import LiteraryAvatar from './LiteraryAvatar';
import { PlayableTrack } from '../context/AudioPlayerContext';

export interface ArtistCardProps {
  id: string;
  name: string;
  subtitle: string;
  avatarId?: string;
  postsCount?: number;
  onOpen: (artistId: string) => void;
}

export function ArtistCard({
  id,
  name,
  subtitle,
  avatarId,
  postsCount,
  onOpen,
}: ArtistCardProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(id)}
      className="w-full flex items-center justify-between gap-2.5 p-2 rounded-xl hover:bg-[#1F1F24] transition text-right cursor-pointer"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <LiteraryAvatar avatarId={avatarId} displayName={name} size="sm" />
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#F5F5F2] truncate">{name}</div>
          <div className="text-[11px] text-[#B9B9C0] truncate">
            {subtitle}
            {typeof postsCount === 'number' && postsCount > 0 ? ` · ${postsCount} اجرا` : ''}
          </div>
        </div>
      </div>
      <ArrowLeft className="w-3.5 h-3.5 text-[#B9B9C0] shrink-0" />
    </button>
  );
}

export interface ChallengeCardProps {
  title: string;
  subtitle: string;
  author?: string;
  ctaLabel?: string;
  onStart: () => void;
}

export function ChallengeCard({
  title,
  subtitle,
  author,
  ctaLabel = 'شرکت در چالش',
  onStart,
}: ChallengeCardProps) {
  return (
    <div className="bg-[#16161A] border border-[#2A2A30] rounded-2xl p-4 space-y-3 text-right">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#FFD08A]">
          <Trophy className="w-3.5 h-3.5 text-[#F5B544]" />
          <span>چالش روز و هفته</span>
        </span>
      </div>
      <div className="space-y-1">
        <h3 className="text-sm font-extrabold text-[#F5F5F2] leading-snug">{title}</h3>
        <p className="text-[11px] text-[#B9B9C0] leading-relaxed line-clamp-2">{subtitle}</p>
        {author && <div className="text-[11px] text-[#F5B544] font-semibold pt-0.5">{author}</div>}
      </div>
      <button
        type="button"
        onClick={onStart}
        className="w-full py-2 rounded-xl bg-[#F5B544] hover:bg-[#FFC766] text-[#0A0A0C] text-xs font-extrabold transition cursor-pointer"
      >
        {ctaLabel}
      </button>
    </div>
  );
}

export interface TrendingSectionProps {
  categories: { id: CommunityCategory; label: string; count: number }[];
  onSelectCategory: (cat: CommunityCategory) => void;
}

export function TrendingSection({ categories, onSelectCategory }: TrendingSectionProps) {
  return (
    <div className="bg-[#16161A] border border-[#2A2A30] rounded-2xl p-4 space-y-3 text-right">
      <h3 className="text-xs font-extrabold text-[#F5F5F2] flex items-center gap-1.5">
        <TrendingUp className="w-3.5 h-3.5 text-[#F5B544]" />
        <span>موضوعات داغ</span>
      </h3>
      <div className="flex flex-wrap gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => onSelectCategory(cat.id)}
            className="px-3 py-1.5 rounded-full bg-[#0A0A0C] border border-[#2A2A30] hover:border-[#F5B544] text-[11px] font-semibold text-[#F5F5F2] transition cursor-pointer"
          >
            <span>{cat.label}</span>
            {cat.count > 0 && (
              <span className="text-[#B9B9C0] tabular-nums mr-1.5">{cat.count}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

interface DiscoverySidebarProps {
  featuredChallenge: PracticeText | null;
  weeklyTip: string;
  communityPosts: CommunityPost[];
  radioTracks: RadioBroadcastTrack[];
  currentTrackId?: string;
  isPlaying: boolean;
  onStartChallenge: () => void;
  onSelectCategory: (cat: CommunityCategory) => void;
  onOpenArtist: (artistId: string) => void;
  onOpenCommunity: () => void;
  onOpenRadio: () => void;
  onPlayTrack: (track: PlayableTrack, queue: PlayableTrack[]) => void;
}

export default function DiscoverySidebar({
  featuredChallenge,
  weeklyTip,
  communityPosts,
  radioTracks,
  currentTrackId,
  isPlaying,
  onStartChallenge,
  onSelectCategory,
  onOpenArtist,
  onOpenCommunity,
  onOpenRadio,
  onPlayTrack,
}: DiscoverySidebarProps) {
  const trendingCategories = useMemo(() => {
    const counts = new Map<CommunityCategory, number>();
    const allCats: CommunityCategory[] = ['singing', 'poetry', 'voiceover', 'instrument'];
    allCats.forEach((c) => counts.set(c, 0));
    communityPosts.forEach((p) => {
      counts.set(p.category, (counts.get(p.category) || 0) + 1);
    });
    return allCats
      .map((id) => ({
        id,
        label: COMMUNITY_CATEGORY_LABELS[id],
        count: counts.get(id) || 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [communityPosts]);

  const activeArtists = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; avatarId?: string; subtitle: string; postsCount: number }
    >();
    communityPosts.forEach((p) => {
      const existing = map.get(p.userId);
      if (existing) {
        existing.postsCount += 1;
      } else {
        map.set(p.userId, {
          id: p.userId,
          name: p.author.displayName,
          avatarId: p.author.avatarId,
          subtitle: COMMUNITY_CATEGORY_LABELS[p.category],
          postsCount: 1,
        });
      }
    });
    return Array.from(map.values()).slice(0, 4);
  }, [communityPosts]);

  const featuredRadioTracks = useMemo<PlayableTrack[]>(
    () =>
      radioTracks.slice(0, 4).map((t) => ({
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
    <aside className="hidden xl:flex flex-col gap-4 sticky top-20 h-[calc(100vh-6rem)] overflow-y-auto scrollbar-thin pb-6 text-right">
      {/* Daily/Weekly Challenge */}
      <ChallengeCard
        title={featuredChallenge?.title || 'صدایت را با غزل یا نغمه امروز محک بزن'}
        subtitle={
          weeklyTip ||
          'یک اجرای کوتاه ضبط کن، تحلیل هوشمند گام و ریتم بگیر و اثر برترت را به رادیو نوا بفرست.'
        }
        author={featuredChallenge?.author}
        onStart={onStartChallenge}
      />

      {/* Trending Topics */}
      <TrendingSection categories={trendingCategories} onSelectCategory={onSelectCategory} />

      {/* Active Artists */}
      <div className="bg-[#16161A] border border-[#2A2A30] rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold text-[#F5F5F2] flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[#F5B544]" />
            <span>هنرمندان فعال</span>
          </h3>
          <button
            type="button"
            onClick={onOpenCommunity}
            className="text-[11px] font-semibold text-[#FFD08A] hover:text-[#F5F5F2] cursor-pointer"
          >
            همه
          </button>
        </div>

        {activeArtists.length === 0 ? (
          <p className="text-[11px] text-[#B9B9C0] leading-relaxed">
            اولین نفری باش که اجرای خود را در جامعه نوا منتشر می‌کند تا نامت اینجا بدرخشد.
          </p>
        ) : (
          <div className="space-y-1">
            {activeArtists.map((artist) => (
              <React.Fragment key={artist.id}>
                <ArtistCard
                  id={artist.id}
                  name={artist.name}
                  subtitle={artist.subtitle}
                  avatarId={artist.avatarId}
                  postsCount={artist.postsCount}
                  onOpen={onOpenArtist}
                />
              </React.Fragment>
            ))}
          </div>
        )}
      </div>

      {/* Featured Radio Tracks */}
      <div className="bg-[#16161A] border border-[#2A2A30] rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold text-[#F5F5F2] flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-[#F5B544]" />
            <span>اجراهای منتخب رادیو</span>
          </h3>
          <button
            type="button"
            onClick={onOpenRadio}
            className="text-[11px] font-semibold text-[#FFD08A] hover:text-[#F5F5F2] cursor-pointer"
          >
            رادیو
          </button>
        </div>

        {featuredRadioTracks.length === 0 ? (
          <p className="text-[11px] text-[#B9B9C0] leading-relaxed">
            آثاری که در تحلیل هوشمند امتیاز بالای ۹۰ بگیرند به رادیو نوا راه پیدا می‌کنند.
          </p>
        ) : (
          <div className="space-y-1.5">
            {featuredRadioTracks.map((track) => {
              const active = currentTrackId === track.id;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => onPlayTrack(track, featuredRadioTracks)}
                  className={`w-full flex items-center gap-2.5 p-2 rounded-xl border transition text-right cursor-pointer ${
                    active
                      ? 'bg-[#1F1F24] border-[#F5B544]/50'
                      : 'bg-transparent border-transparent hover:bg-[#1F1F24]'
                  }`}
                >
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      active ? 'bg-[#F5B544] text-[#0A0A0C]' : 'bg-[#0A0A0C] text-[#FFD08A] border border-[#2A2A30]'
                    }`}
                  >
                    {active && isPlaying ? (
                      <Pause className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current translate-x-[0.5px]" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#F5F5F2] truncate">{track.title}</div>
                    <div className="text-[11px] text-[#B9B9C0] truncate">{track.artist}</div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
}
