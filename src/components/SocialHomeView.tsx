import React, { useMemo, useState } from 'react';
import {
  Play,
  Pause,
  Heart,
  MessageSquare,
  Share2,
  Mic,
  Plus,
  Radio,
  Sparkles,
  BookOpen,
  Palette,
  Compass,
  Award,
  ArrowLeft,
  Video,
  UserPlus,
  UserCheck,
} from 'lucide-react';
import heroStudioImg from '../assets/images/hero_poetic_studio_1797749513569.jpg';
import {
  COMMUNITY_CATEGORY_LABELS,
  COMMUNITY_FILTER_OPTIONS,
  CommunityCategoryFilter,
  CommunityPost,
  formatCommunityDuration,
  formatCommunityRelativeTime,
} from '../../shared/community';
import { PracticeText, RadioBroadcastTrack, VoiceCoach } from '../types';
import { VOICE_COACHES } from '../data';
import LiteraryAvatar from './LiteraryAvatar';
import { ChallengeCard } from './DiscoverySidebar';
import {
  buildDeterministicWaveform,
  PlayableTrack,
  useAudioPlayer,
} from '../context/AudioPlayerContext';
import type { FunHubMode } from './FunAndPoetryHub';
import { NavaMarkBadge } from './NavaMarks';

/* ============================== POST CARD ============================== */

interface PostCardProps {
  post: CommunityPost;
  queue: PlayableTrack[];
  currentUserId?: string;
  onLike: (post: CommunityPost) => void;
  onFollow: (authorId: string) => void;
  onOpenComments: (postId: string) => void;
  onOpenArtist: (artistId: string) => void;
  onShare: (post: CommunityPost) => void;
}

export function PostCard({
  post,
  queue,
  currentUserId,
  onLike,
  onFollow,
  onOpenComments,
  onOpenArtist,
  onShare,
}: PostCardProps) {
  const { currentTrack, isPlaying, currentTime, duration, playTrack, seek } = useAudioPlayer();
  const trackId = `community-${post.id}`;
  const isCurrent = currentTrack?.id === trackId;
  const isThisPlaying = isCurrent && isPlaying;
  const progress = isCurrent && duration > 0 ? Math.min(1, currentTime / duration) : 0;
  const bars = useMemo(() => buildDeterministicWaveform(trackId, 34), [trackId]);
  const isOwner = Boolean(currentUserId && currentUserId === post.userId);

  const playable: PlayableTrack = {
    id: trackId,
    title: post.title,
    artist: post.author.displayName,
    categoryLabel: COMMUNITY_CATEGORY_LABELS[post.category],
    audioUrl: post.mediaUrl,
    avatarId: post.author.avatarId,
    durationHint: post.durationSeconds,
    source: 'community',
    artistUserId: post.userId,
  };

  return (
    <article className="bg-[#16161A] border border-[#2A2A30] hover:border-[#F5B544]/45 rounded-2xl p-4 sm:p-5 space-y-4 transition text-right">
      {/* Author Row */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onOpenArtist(post.userId)}
          className="flex items-center gap-3 min-w-0 cursor-pointer group text-right"
        >
          <LiteraryAvatar
            avatarId={post.author.avatarId}
            displayName={post.author.displayName}
            size="sm"
          />
          <div className="min-w-0">
            <div className="text-sm font-bold text-[#F5F5F2] group-hover:text-[#FFD08A] transition truncate">
              {post.author.displayName}
            </div>
            <div className="text-[11px] text-[#B9B9C0] flex items-center gap-1.5 flex-wrap">
              <span>{COMMUNITY_CATEGORY_LABELS[post.category]}</span>
              <span aria-hidden="true" className="text-[#2A2A30]">·</span>
              <span>{formatCommunityRelativeTime(post.createdAt)}</span>
              {post.mediaType === 'video' && (
                <>
                  <span aria-hidden="true" className="text-[#2A2A30]">·</span>
                  <span className="inline-flex items-center gap-1 text-[#FFD08A]">
                    <Video className="w-3 h-3" />
                    ویدئو
                  </span>
                </>
              )}
            </div>
          </div>
        </button>

        {!isOwner && (
          <button
            type="button"
            onClick={() => onFollow(post.userId)}
            className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 border transition cursor-pointer shrink-0 ${
              post.followedByMe
                ? 'bg-[#1F1F24] border-[#2A2A30] text-[#FFD08A]'
                : 'bg-[#0A0A0C] border-[#2A2A30] hover:border-[#F5B544] text-[#F5F5F2]'
            }`}
          >
            {post.followedByMe ? (
              <>
                <UserCheck className="w-3.5 h-3.5" />
                <span>دنبال‌شده</span>
              </>
            ) : (
              <>
                <UserPlus className="w-3.5 h-3.5" />
                <span>دنبال</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Title & Caption */}
      <div className="space-y-1.5">
        <h3 className="text-[15px] font-extrabold text-[#F5F5F2] leading-snug">{post.title}</h3>
        {post.caption && (
          <p className="text-xs text-[#D9D9DE] leading-relaxed line-clamp-2 whitespace-pre-line">
            {post.caption}
          </p>
        )}
      </div>

      {/* Media / Interactive Waveform */}
      {post.mediaType === 'video' ? (
        <div className="rounded-xl overflow-hidden bg-[#0A0A0C] border border-[#2A2A30]">
          <video
            src={post.mediaUrl}
            controls
            preload="metadata"
            playsInline
            className="w-full max-h-[320px] bg-black"
          />
        </div>
      ) : (
        <div className="bg-[#0A0A0C] border border-[#2A2A30] rounded-xl p-3 flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => playTrack(playable, queue)}
            aria-label={isThisPlaying ? 'توقف اجرا' : 'پخش اجرا'}
            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 transition cursor-pointer ${
              isThisPlaying
                ? 'bg-[#F5B544] text-[#0A0A0C]'
                : 'bg-[#F5B544] hover:bg-[#FFC766] text-[#0A0A0C]'
            }`}
          >
            {isThisPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current translate-x-[1px]" />
            )}
          </button>

          <div
            dir="ltr"
            role="button"
            tabIndex={0}
            aria-label="جلو و عقب بردن صدا"
            onClick={(e) => {
              if (!isCurrent) {
                playTrack(playable, queue);
                return;
              }
              const rect = e.currentTarget.getBoundingClientRect();
              if (rect.width > 0 && duration > 0) {
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                seek(ratio * duration);
              }
            }}
            className="flex-1 flex items-center gap-[3px] h-10 cursor-pointer min-w-0"
          >
            {bars.map((amp, i) => {
              const passed = i / Math.max(1, bars.length - 1) <= progress;
              return (
                <span
                  key={i}
                  className={`flex-1 rounded-full transition-colors ${
                    passed
                      ? 'bg-[#F5B544]'
                      : isThisPlaying
                        ? 'bg-[#2A2A30] nava-eq-bar'
                        : 'bg-[#2A2A30]'
                  }`}
                  style={{
                    height: `${Math.round(amp * 100)}%`,
                    animationDelay: isThisPlaying ? `${(i % 7) * 90}ms` : undefined,
                  }}
                />
              );
            })}
          </div>

          {post.durationSeconds > 0 && (
            <span className="text-[11px] font-mono tabular-nums text-[#B9B9C0] shrink-0">
              {formatCommunityDuration(post.durationSeconds)}
            </span>
          )}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#2A2A30]/80">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => onLike(post)}
            className={`inline-flex items-center gap-1.5 text-xs font-bold py-1 transition cursor-pointer ${
              post.likedByMe ? 'text-[#FFD08A]' : 'text-[#B9B9C0] hover:text-[#F5F5F2]'
            }`}
          >
            <Heart className={`w-4 h-4 ${post.likedByMe ? 'fill-[#F5B544] text-[#F5B544]' : ''}`} />
            <span className="tabular-nums">{post.likesCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenComments(post.id)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B9B9C0] hover:text-[#F5F5F2] py-1 transition cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span className="tabular-nums">{post.commentsCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onShare(post)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B9B9C0] hover:text-[#F5F5F2] py-1 transition cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">اشتراک</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenComments(post.id)}
          className="text-[11px] font-semibold text-[#F5B544] hover:text-[#FFD08A] transition cursor-pointer"
        >
          مشاهده در جامعه ←
        </button>
      </div>
    </article>
  );
}

/* ============================== AGENT CARD ============================== */

export function AgentCard({
  coach,
  onSelect,
}: {
  coach: VoiceCoach;
  onSelect: (coachId: string) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onSelect(coach.id)}
      className="bg-[#16161A] hover:bg-[#1F1F24] border border-[#2A2A30] hover:border-[#F5B544]/50 rounded-2xl p-4 text-right flex flex-col justify-between gap-3 transition cursor-pointer"
    >
      <div className="flex items-start gap-3">
        <NavaMarkBadge name="coaches" size="sm" />
        <div className="min-w-0 space-y-0.5">
          <div className="text-xs font-extrabold text-[#F5F5F2] leading-snug">{coach.name}</div>
          <div className="text-[11px] text-[#F5B544] font-semibold truncate">{coach.farsiRole}</div>
        </div>
      </div>
      <p className="text-[11px] text-[#B9B9C0] leading-relaxed line-clamp-2">{coach.bio}</p>
      <div className="text-[11px] font-bold text-[#F5B544] flex items-center gap-1">
        <span>گفت‌وگو با مربی</span>
        <ArrowLeft className="w-3 h-3" />
      </div>
    </button>
  );
}

/* ============================== SOCIAL FEED ============================== */

export function SocialFeed({
  posts,
  loading,
  currentUserId,
  onPublish,
  onLike,
  onFollow,
  onOpenComments,
  onOpenArtist,
  onShare,
}: {
  posts: CommunityPost[];
  loading: boolean;
  currentUserId?: string;
  onPublish: () => void;
  onLike: (post: CommunityPost) => void;
  onFollow: (authorId: string) => void;
  onOpenComments: (postId: string) => void;
  onOpenArtist: (artistId: string) => void;
  onShare: (post: CommunityPost) => void;
}) {
  const queue = useMemo<PlayableTrack[]>(
    () =>
      posts
        .filter((p) => p.mediaType === 'audio')
        .map((p) => ({
          id: `community-${p.id}`,
          title: p.title,
          artist: p.author.displayName,
          categoryLabel: COMMUNITY_CATEGORY_LABELS[p.category],
          audioUrl: p.mediaUrl,
          avatarId: p.author.avatarId,
          durationHint: p.durationSeconds,
          source: 'community' as const,
          artistUserId: p.userId,
        })),
    [posts]
  );

  if (loading) {
    return (
      <div className="space-y-4" aria-label="در حال بارگذاری فید">
        {[1, 2].map((i) => (
          <div
            key={i}
            className="bg-[#16161A] border border-[#2A2A30] rounded-2xl p-5 space-y-4 animate-pulse"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#1F1F24]" />
              <div className="space-y-2 flex-1">
                <div className="h-3 w-32 bg-[#1F1F24] rounded" />
                <div className="h-2.5 w-24 bg-[#1F1F24] rounded" />
              </div>
            </div>
            <div className="h-14 w-full bg-[#0A0A0C] rounded-xl" />
          </div>
        ))}
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className="bg-[#16161A] border border-[#2A2A30] rounded-2xl p-8 text-center space-y-3">
        <Mic className="w-8 h-8 text-[#F5B544] mx-auto" />
        <div className="text-sm font-extrabold text-[#F5F5F2]">
          صحنه نوا منتظر اولین صدای تازه است
        </div>
        <p className="text-xs text-[#B9B9C0] max-w-md mx-auto leading-relaxed">
          هنوز اجرایی در فید اجتماعی منتشر نشده است. یک دکلمه، آواز یا تکنوازی کوتاه ضبط کن و اولین اجراکننده جامعه نوا باش.
        </p>
        <button
          type="button"
          onClick={onPublish}
          className="px-5 py-2.5 rounded-full bg-[#F5B544] hover:bg-[#FFC766] text-[#0A0A0C] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>انتشار اولین اجرا</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {posts.map((post) => (
        <React.Fragment key={post.id}>
          <PostCard
            post={post}
            queue={queue}
            currentUserId={currentUserId}
            onLike={onLike}
            onFollow={onFollow}
            onOpenComments={onOpenComments}
            onOpenArtist={onOpenArtist}
            onShare={onShare}
          />
        </React.Fragment>
      ))}
    </div>
  );
}

/* ============================== HOME VIEW ============================== */

interface SocialHomeViewProps {
  communityPosts: CommunityPost[];
  loadingPosts: boolean;
  radioTracks: RadioBroadcastTrack[];
  featuredChallenge: PracticeText | null;
  weeklyTip: string;
  currentUserId?: string;
  onStartStudio: () => void;
  onPublish: () => void;
  onOpenDiscover: () => void;
  onOpenCommunity: () => void;
  onOpenRadio: () => void;
  onOpenChallenge: () => void;
  onOpenFun: (mode: FunHubMode) => void;
  onSelectCoach: (coachId: string) => void;
  onLikePost: (post: CommunityPost) => void;
  onFollowAuthor: (authorId: string) => void;
  onOpenArtist: (artistId: string) => void;
  onSharePost: (post: CommunityPost) => void;
}

export function SocialHomeView({
  communityPosts,
  loadingPosts,
  radioTracks,
  featuredChallenge,
  weeklyTip,
  currentUserId,
  onStartStudio,
  onPublish,
  onOpenDiscover,
  onOpenCommunity,
  onOpenRadio,
  onOpenChallenge,
  onOpenFun,
  onSelectCoach,
  onLikePost,
  onFollowAuthor,
  onOpenArtist,
  onSharePost,
}: SocialHomeViewProps) {
  const { currentTrack, isPlaying, playTrack } = useAudioPlayer();

  const radioQueue = useMemo<PlayableTrack[]>(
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
    <div className="space-y-6 text-right">
      {/* Featured Editorial Hero Banner */}
      <section className="relative rounded-2xl overflow-hidden border border-[#2A2A30] bg-[#16161A] min-h-[220px] sm:min-h-[250px] flex items-end">
        <img
          src={heroStudioImg}
          alt="استودیوی شعر، آواز و موسیقی نوا"
          className="absolute inset-0 w-full h-full object-cover opacity-50"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-[#0A0A0C]/70 to-[#0A0A0C]/25"
        />
        <div className="relative z-10 p-6 sm:p-8 max-w-2xl space-y-3">
          <div className="text-[11px] font-bold text-[#FFD08A]">
            نوا · تنها نواست که می‌ماند
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#F5F5F2] leading-tight">
            صدایت را ضبط کن، با هوش مصنوعی بسنج و با جامعه هنرمندان به اشتراک بگذار
          </h1>
          <p className="text-xs sm:text-sm text-[#D9D9DE] leading-relaxed max-w-xl">
            پلتفرم اجتماعی موسیقی، شعر، آواز و ساز فارسی؛ از کارائوکه و مربی هوشمند تا رادیو آثار برتر بالای ۹۰.
          </p>
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onStartStudio}
              className="px-5 py-2.5 rounded-full bg-[#F5B544] hover:bg-[#FFC766] text-[#0A0A0C] text-xs font-extrabold inline-flex items-center gap-2 transition cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              <span>ورود به استودیوی ضبط</span>
            </button>
            <button
              type="button"
              onClick={onPublish}
              className="px-5 py-2.5 rounded-full bg-[#16161A]/90 hover:bg-[#1F1F24] border border-[#2A2A30] text-[#F5F5F2] text-xs font-bold inline-flex items-center gap-2 transition cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#FFD08A]" />
              <span>انتشار اجرا در فید</span>
            </button>
          </div>
        </div>
      </section>

      {/* Quick Entertainment & Viral Tools */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => onOpenFun('hafez')}
          className="bg-[#16161A] hover:bg-[#1F1F24] border border-[#2A2A30] hover:border-[#F5B544]/50 rounded-2xl p-4 text-right flex items-center gap-3 transition cursor-pointer"
        >
          <BookOpen className="w-5 h-5 text-[#FFD08A] shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-[#F5F5F2]">فال حافظ صوتی</div>
            <div className="text-[11px] text-[#B9B9C0] truncate">نیت کن و کارت غزل بگیر</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenFun('art')}
          className="bg-[#16161A] hover:bg-[#1F1F24] border border-[#2A2A30] hover:border-[#F5B544]/50 rounded-2xl p-4 text-right flex items-center gap-3 transition cursor-pointer"
        >
          <Palette className="w-5 h-5 text-[#F5B544] shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-[#F5F5F2]">تابلوی صدای من</div>
            <div className="text-[11px] text-[#B9B9C0] truncate">پوستر هنری از موج صدای تو</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenFun('vibe')}
          className="bg-[#16161A] hover:bg-[#1F1F24] border border-[#2A2A30] hover:border-[#F5B544]/50 rounded-2xl p-4 text-right flex items-center gap-3 transition cursor-pointer"
        >
          <Sparkles className="w-5 h-5 text-[#F5B544] shrink-0" />
          <div className="min-w-0">
            <div className="text-xs font-extrabold text-[#F5F5F2]">حال‌وهوای صدای من</div>
            <div className="text-[11px] text-[#B9B9C0] truncate">کارت شخصیت صوتی ۱۰ ثانیه‌ای</div>
          </div>
        </button>
      </section>

      {/* Mobile/Tablet Challenge Card (shown when xl DiscoverySidebar is hidden) */}
      <div className="xl:hidden">
        <ChallengeCard
          title={featuredChallenge?.title || 'چالش هفتگی آواز و دکلمه نوا'}
          subtitle={
            weeklyTip ||
            'یک اجرای کوتاه ضبط کن و برای راه‌یابی به رادیو نوا امتیاز بگیر.'
          }
          author={featuredChallenge?.author}
          onStart={onOpenChallenge}
        />
      </div>

      {/* Latest Radio Picks Strip */}
      {radioQueue.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-[#F5F5F2] flex items-center gap-2">
              <Radio className="w-4 h-4 text-[#F5B544]" />
              <span>منتخب رادیو نوا (+۹۰)</span>
            </h2>
            <button
              type="button"
              onClick={onOpenRadio}
              className="text-xs font-semibold text-[#FFD08A] hover:text-[#F5F5F2] cursor-pointer"
            >
              مشاهده رادیو ←
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {radioTracks.slice(0, 3).map((t, idx) => {
              const playable = radioQueue[idx];
              const isThisPlaying = currentTrack?.id === playable.id && isPlaying;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => playTrack(playable, radioQueue)}
                  className="bg-[#16161A] hover:bg-[#1F1F24] border border-[#2A2A30] rounded-2xl p-3.5 text-right flex items-center gap-3 transition cursor-pointer"
                >
                  <span
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isThisPlaying
                        ? 'bg-[#F5B544] text-[#0A0A0C]'
                        : 'bg-[#0A0A0C] border border-[#2A2A30] text-[#F5B544]'
                    }`}
                  >
                    {isThisPlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current translate-x-[0.5px]" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-[#F5F5F2] truncate">{t.title}</div>
                    <div className="text-[11px] text-[#B9B9C0] truncate flex items-center gap-1.5">
                      <span>{t.performerName}</span>
                      <span aria-hidden="true" className="text-[#2A2A30]">·</span>
                      <span className="inline-flex items-center gap-0.5 text-[#FFD08A] tabular-nums">
                        <Award className="w-3 h-3" />
                        {t.scoreOverall}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Social Feed */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#F5F5F2]">تازه‌ترین اجراهای جامعه</h2>
          <button
            type="button"
            onClick={onOpenCommunity}
            className="text-xs font-semibold text-[#FFD08A] hover:text-[#F5F5F2] cursor-pointer"
          >
            ورود به جامعه ←
          </button>
        </div>
        <SocialFeed
          posts={communityPosts.slice(0, 6)}
          loading={loadingPosts}
          currentUserId={currentUserId}
          onPublish={onPublish}
          onLike={onLikePost}
          onFollow={onFollowAuthor}
          onOpenComments={onOpenCommunity}
          onOpenArtist={onOpenArtist}
          onShare={onSharePost}
        />
      </section>

      {/* AI Coaches Row */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#F5F5F2]">دستیارها و مربیان هوشمند نوا</h2>
          <button
            type="button"
            onClick={onOpenDiscover}
            className="text-xs font-semibold text-[#F5B544] hover:text-[#FFD08A] cursor-pointer"
          >
            کشف آثار ←
          </button>
        </div>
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

/* ============================== DISCOVER VIEW ============================== */

interface DiscoverViewProps {
  communityPosts: CommunityPost[];
  radioTracks: RadioBroadcastTrack[];
  initialCategory?: CommunityCategoryFilter;
  currentUserId?: string;
  onLikePost: (post: CommunityPost) => void;
  onFollowAuthor: (authorId: string) => void;
  onOpenArtist: (artistId: string) => void;
  onOpenCommunity: () => void;
  onSharePost: (post: CommunityPost) => void;
  onPublish: () => void;
}

export function DiscoverView({
  communityPosts,
  radioTracks,
  initialCategory = 'all',
  currentUserId,
  onLikePost,
  onFollowAuthor,
  onOpenArtist,
  onOpenCommunity,
  onSharePost,
  onPublish,
}: DiscoverViewProps) {
  const [source, setSource] = useState<'all' | 'radio' | 'community'>('all');
  const [category, setCategory] = useState<CommunityCategoryFilter>(initialCategory);
  const { currentTrack, isPlaying, playTrack } = useAudioPlayer();

  const filteredPosts = useMemo(() => {
    if (source === 'radio') return [];
    if (category === 'all') return communityPosts;
    return communityPosts.filter((p) => p.category === category);
  }, [communityPosts, source, category]);

  const filteredRadio = useMemo(() => {
    if (source === 'community') return [];
    if (category === 'all') return radioTracks;
    return radioTracks.filter((t) => {
      const catText = `${t.category} ${t.farsiCategory}`.toLowerCase();
      if (category === 'instrument') return catText.includes('instrument') || catText.includes('ساز');
      if (category === 'singing') return catText.includes('sing') || catText.includes('آواز');
      if (category === 'poetry') return catText.includes('شعر') || catText.includes('دکلمه');
      if (category === 'voiceover') return catText.includes('voiceover') || catText.includes('گویندگی');
      return true;
    });
  }, [radioTracks, source, category]);

  const radioQueue = useMemo<PlayableTrack[]>(
    () =>
      filteredRadio.map((t) => ({
        id: `radio-${t.id}`,
        title: t.title,
        artist: t.performerName,
        categoryLabel: t.farsiCategory,
        audioUrl: t.audioUrl || `/api/radio/audio/${encodeURIComponent(t.id)}`,
        durationHint: t.durationSeconds,
        source: 'radio' as const,
      })),
    [filteredRadio]
  );

  return (
    <div className="space-y-6 text-right">
      <div className="bg-[#16161A] border border-[#2A2A30] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h1 className="text-xl font-black text-[#F5F5F2] flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#F5B544]" />
              <span>کشف موسیقی و اجراهای نوا</span>
            </h1>
            <p className="text-xs text-[#B9B9C0]">
              آثار برتر رادیو نوا (+۹۰) و تازه‌ترین اجراهای کاربران را یکجا بشنوید.
            </p>
          </div>
          <div className="flex items-center gap-1 bg-[#0A0A0C] border border-[#2A2A30] p-1 rounded-full self-start">
            {(
              [
                { id: 'all', label: 'همه' },
                { id: 'radio', label: 'رادیو +۹۰' },
                { id: 'community', label: 'جامعه' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSource(opt.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                  source === opt.id ? 'bg-[#F5B544] text-[#0A0A0C]' : 'text-[#B9B9C0] hover:text-[#F5F5F2]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {COMMUNITY_FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setCategory(opt.id)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                category === opt.id
                  ? 'bg-[#F5B544]/18 border-[#F5B544]/60 text-[#FFD08A]'
                  : 'bg-[#0A0A0C] border-[#2A2A30] text-[#B9B9C0] hover:text-[#F5F5F2]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Radio Results */}
      {filteredRadio.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-[#F5F5F2]">آثار منتخب رادیو نوا</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredRadio.map((track, idx) => {
              const playable = radioQueue[idx];
              const isThisPlaying = currentTrack?.id === playable.id && isPlaying;
              return (
                <button
                  key={track.id}
                  type="button"
                  onClick={() => playTrack(playable, radioQueue)}
                  className="bg-[#16161A] hover:bg-[#1F1F24] border border-[#2A2A30] rounded-2xl p-4 flex items-center gap-3.5 text-right transition cursor-pointer"
                >
                  <span
                    className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${
                      isThisPlaying
                        ? 'bg-[#F5B544] text-[#0A0A0C]'
                        : 'bg-[#F5B544] text-[#0A0A0C]'
                    }`}
                  >
                    {isThisPlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 fill-current translate-x-[1px]" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-sm font-bold text-[#F5F5F2] truncate">{track.title}</div>
                    <div className="text-[11px] text-[#B9B9C0] truncate">
                      {track.performerName} · {track.farsiCategory}
                    </div>
                  </div>
                  <span className="text-xs font-extrabold text-[#FFD08A] tabular-nums shrink-0">
                    {track.scoreOverall}%
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Community Results */}
      {source !== 'radio' && (
        <section className="space-y-3">
          <h2 className="text-sm font-extrabold text-[#F5F5F2]">اجراهای کاربران</h2>
          <SocialFeed
            posts={filteredPosts}
            loading={false}
            currentUserId={currentUserId}
            onPublish={onPublish}
            onLike={onLikePost}
            onFollow={onFollowAuthor}
            onOpenComments={onOpenCommunity}
            onOpenArtist={onOpenArtist}
            onShare={onSharePost}
          />
        </section>
      )}
    </div>
  );
}
