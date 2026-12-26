import React, { useCallback, useEffect, useState } from 'react';
import {
  Plus,
  Heart,
  MessageSquare,
  UserPlus,
  UserCheck,
  Flag,
  Trash2,
  Loader2,
  Send,
  Users,
  Video,
  Mic,
  X,
  CheckCircle2,
  Sparkles,
  Play,
  Pause,
} from 'lucide-react';
import {
  COMMUNITY_CATEGORY_LABELS,
  COMMUNITY_FILTER_OPTIONS,
  COMMUNITY_REPORT_REASONS,
  CommunityCategoryFilter,
  CommunityComment,
  CommunityFeedTab,
  CommunityPost,
  CommunityReportReason,
  formatCommunityDuration,
  formatCommunityRelativeTime,
} from '../../shared/community';
import { UserProfile } from '../types';
import LiteraryAvatar from './LiteraryAvatar';
import CommunityComposerModal from './CommunityComposerModal';
import PublicArtistProfile from './PublicArtistProfile';
import { PlayableTrack, useAudioPlayer, buildDeterministicWaveform } from '../context/AudioPlayerContext';

interface CommunityHubProps {
  currentUser: UserProfile | null;
  authToken: string | null;
  onRequireAuth: () => void;
  onPostsChanged?: (posts: CommunityPost[]) => void;
  composerSignal?: number;
}

const FEED_TABS: readonly { id: CommunityFeedTab; label: string }[] = [
  { id: 'all', label: 'همه اجراها' },
  { id: 'following', label: 'دنبال‌شده‌ها' },
  { id: 'popular', label: 'محبوب‌ترین‌ها' },
];

export default function CommunityHub({
  currentUser,
  authToken,
  onRequireAuth,
  onPostsChanged,
  composerSignal,
}: CommunityHubProps) {
  const { currentTrack, isPlaying, currentTime, duration, playTrack, seek } = useAudioPlayer();
  const [tab, setTab] = useState<CommunityFeedTab>('all');
  const [category, setCategory] = useState<CommunityCategoryFilter>('all');
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [activeArtistId, setActiveArtistId] = useState<string | null>(null);

  // Comments state keyed by postId
  const [expandedCommentsPostId, setExpandedCommentsPostId] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, CommunityComment[]>>({});
  const [loadingCommentsPostId, setLoadingCommentsPostId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [sendingComment, setSendingComment] = useState(false);

  // Report modal state
  const [reportingPost, setReportingPost] = useState<CommunityPost | null>(null);
  const [reportReason, setReportReason] = useState<CommunityReportReason>('inappropriate');
  const [reportDetails, setReportDetails] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const headers: Record<string, string> = {};
      if (authToken) headers.Authorization = `Bearer ${authToken}`;
      const query = new URLSearchParams({ tab, category, limit: '40' });
      const res = await fetch(`/api/community/posts?${query.toString()}`, { headers });
      const data = (await res.json()) as { posts?: CommunityPost[]; error?: string };
      if (!res.ok) throw new Error(data.error || 'خطا در دریافت اجراها.');
      const loaded = data.posts || [];
      setPosts(loaded);
      onPostsChanged?.(loaded);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در بارگذاری فید جامعه نوا.');
    } finally {
      setLoading(false);
    }
  }, [tab, category, authToken, onPostsChanged]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  useEffect(() => {
    if (composerSignal && composerSignal > 0 && authToken) {
      setIsComposerOpen(true);
    }
  }, [composerSignal, authToken]);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleToggleLike = async (post: CommunityPost) => {
    if (!authToken) {
      onRequireAuth();
      return;
    }
    try {
      const res = await fetch(`/api/community/posts/${encodeURIComponent(post.id)}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json()) as { liked?: boolean; likesCount?: number };
      if (res.ok && typeof data.liked === 'boolean') {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === post.id
              ? {
                  ...p,
                  likedByMe: data.liked!,
                  likesCount: typeof data.likesCount === 'number' ? data.likesCount : p.likesCount,
                }
              : p
          )
        );
      }
    } catch {
      // Ignore transient error
    }
  };

  const handleToggleFollow = async (authorId: string) => {
    if (!authToken) {
      onRequireAuth();
      return;
    }
    try {
      const res = await fetch(`/api/community/users/${encodeURIComponent(authorId)}/follow`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json()) as { following?: boolean };
      if (res.ok && typeof data.following === 'boolean') {
        setPosts((prev) =>
          prev.map((p) =>
            p.userId === authorId ? { ...p, followedByMe: data.following! } : p
          )
        );
      }
    } catch {
      // Ignore transient error
    }
  };

  const handleOpenComments = async (postId: string) => {
    if (expandedCommentsPostId === postId) {
      setExpandedCommentsPostId(null);
      return;
    }
    setExpandedCommentsPostId(postId);
    setCommentDraft('');
    setLoadingCommentsPostId(postId);
    try {
      const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}/comments`);
      const data = (await res.json()) as { comments?: CommunityComment[] };
      if (res.ok) {
        setCommentsByPost((prev) => ({ ...prev, [postId]: data.comments || [] }));
      }
    } finally {
      setLoadingCommentsPostId(null);
    }
  };

  const handleAddComment = async (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    if (!authToken) {
      onRequireAuth();
      return;
    }
    const text = commentDraft.trim();
    if (!text || sendingComment) return;
    setSendingComment(true);
    try {
      const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ text }),
      });
      const data = (await res.json()) as {
        comment?: CommunityComment;
        commentsCount?: number;
        error?: string;
      };
      if (!res.ok || !data.comment) throw new Error(data.error || 'خطا در ثبت نظر.');
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] || []), data.comment!],
      }));
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId
            ? { ...p, commentsCount: data.commentsCount ?? p.commentsCount + 1 }
            : p
        )
      );
      setCommentDraft('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'ثبت نظر انجام نشد.');
    } finally {
      setSendingComment(false);
    }
  };

  const handleDeleteComment = async (postId: string, commentId: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/community/comments/${encodeURIComponent(commentId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json()) as { ok?: boolean; commentsCount?: number };
      if (res.ok && data.ok) {
        setCommentsByPost((prev) => ({
          ...prev,
          [postId]: (prev[postId] || []).filter((c) => c.id !== commentId),
        }));
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, commentsCount: data.commentsCount ?? Math.max(0, p.commentsCount - 1) }
              : p
          )
        );
      }
    } catch {
      // Ignore error
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!authToken) return;
    try {
      const res = await fetch(`/api/community/posts/${encodeURIComponent(postId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p.id !== postId));
        showToast('اجرا با موفقیت حذف شد.');
      }
    } catch {
      setError('حذف اجرا انجام نشد.');
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportingPost || !authToken || submittingReport) return;
    setSubmittingReport(true);
    try {
      const res = await fetch(`/api/community/posts/${encodeURIComponent(reportingPost.id)}/report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          reason: reportReason,
          details: reportDetails.trim(),
        }),
      });
      if (res.ok) {
        setReportingPost(null);
        setReportDetails('');
        setReportReason('inappropriate');
        showToast('گزارش شما ثبت شد و توسط مدیریت بررسی می‌شود.');
      }
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <section className="space-y-5 text-right" aria-label="جامعه نوا">
      {/* Header Banner */}
      <div className="bg-[#16161A] border border-[#2A2A30] rounded-2xl p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#FFD08A]">
            <Sparkles className="w-3.5 h-3.5 text-[#F5B544]" />
            <span>جامعه هنرمندان نوا</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#F5F5F2]">
            فید اجراهای صوتی و ویدئویی کاربران
          </h2>
          <p className="text-xs text-[#B9B9C0] leading-relaxed max-w-xl">
            اجرای آواز، دکلمه، گویندگی یا ساز خود را منتشر کنید، هنرمندان هم‌سلیقه را دنبال کنید و با نقد و نظر سازنده در کنار هم رشد کنید.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            if (!authToken) {
              onRequireAuth();
              return;
            }
            setIsComposerOpen(true);
          }}
          className="px-5 py-3 rounded-full bg-[#F5B544] hover:bg-[#FFC766] text-[#0A0A0C] text-xs font-extrabold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>انتشار اجرای جدید</span>
        </button>
      </div>

      {/* Feed Tabs & Category Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-[#16161A] border border-[#2A2A30] p-1 rounded-full self-start">
          {FEED_TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  if (t.id === 'following' && !authToken) {
                    onRequireAuth();
                    return;
                  }
                  setTab(t.id);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  active ? 'bg-[#F5B544] text-[#0A0A0C]' : 'text-[#B9B9C0] hover:text-[#F5F5F2]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {COMMUNITY_FILTER_OPTIONS.map((opt) => {
            const active = category === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCategory(opt.id)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                  active
                    ? 'bg-[#F5B544]/15 border-[#F5B544]/55 text-[#F5B544]'
                    : 'bg-[#101013] border-white/10 text-slate-300 hover:border-white/25'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-2xl px-4 py-3 text-xs text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/25 rounded-2xl px-4 py-3 text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Feed Content */}
      {loading ? (
        <div className="bg-[#17171B]/70 border border-white/10 rounded-3xl py-14 flex flex-col items-center gap-2.5 text-xs text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin text-[#F5B544]" />
          <span>در حال بارگذاری اجراهای جامعه نوا...</span>
        </div>
      ) : posts.length === 0 ? (
        <div className="bg-[#17171B]/70 border border-white/10 rounded-3xl py-12 px-6 text-center space-y-3">
          <Users className="w-8 h-8 text-[#F5B544] mx-auto opacity-80" />
          <div className="text-sm font-bold text-white">
            {tab === 'following'
              ? 'هنوز اجرایی از هنرمندانی که دنبال می‌کنید منتشر نشده است.'
              : 'هنوز اجرایی در این بخش منتشر نشده است.'}
          </div>
          <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
            اولین نفری باشید که صدای آواز، دکلمه یا نوازندگی خود را در جامعه نوا منتشر می‌کند!
          </p>
          <button
            type="button"
            onClick={() => {
              if (!authToken) {
                onRequireAuth();
                return;
              }
              setIsComposerOpen(true);
            }}
            className="px-5 py-2.5 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>انتشار اولین اجرا</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {posts.map((post) => {
            const isOwner = Boolean(currentUser && currentUser.id === post.userId);
            const commentsOpen = expandedCommentsPostId === post.id;
            const postComments = commentsByPost[post.id] || [];

            return (
              <article
                key={post.id}
                className="bg-[#17171B] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3.5 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  {/* Author Row */}
                  <div className="flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveArtistId(post.userId)}
                      className="flex items-center gap-2.5 min-w-0 text-right group cursor-pointer"
                    >
                      <LiteraryAvatar
                        avatarId={post.author.avatarId}
                        displayName={post.author.displayName}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white group-hover:text-[#F5B544] transition truncate">
                          {post.author.displayName}
                        </div>
                        <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                          <span>{COMMUNITY_CATEGORY_LABELS[post.category]}</span>
                          <span>•</span>
                          <span>{formatCommunityRelativeTime(post.createdAt)}</span>
                        </div>
                      </div>
                    </button>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isOwner && (
                        <button
                          type="button"
                          onClick={() => handleToggleFollow(post.userId)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1 border transition cursor-pointer ${
                            post.followedByMe
                              ? 'bg-white/10 border-white/20 text-[#F5B544]'
                              : 'bg-[#F5B544]/15 hover:bg-[#F5B544]/30 border-[#FFD08A]/40 text-[#F5F5F2]'
                          }`}
                        >
                          {post.followedByMe ? (
                            <>
                              <UserCheck className="w-3 h-3" />
                              <span>دنبال‌شده</span>
                            </>
                          ) : (
                            <>
                              <UserPlus className="w-3 h-3" />
                              <span>دنبال</span>
                            </>
                          )}
                        </button>
                      )}
                      {isOwner && (
                        <button
                          type="button"
                          onClick={() => handleDeletePost(post.id)}
                          aria-label="حذف اجرا"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Title & Caption */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-white leading-snug">{post.title}</h3>
                      <span className="inline-flex items-center gap-1 text-[10px] text-[#F5B544] bg-[#101013] border border-white/10 px-2 py-0.5 rounded-full shrink-0">
                        {post.mediaType === 'video' ? <Video className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                        <span>{post.mediaType === 'video' ? 'ویدئو' : 'صوت'}</span>
                        {post.durationSeconds > 0 && (
                          <span className="font-mono">{formatCommunityDuration(post.durationSeconds)}</span>
                        )}
                      </span>
                    </div>
                    {post.caption && (
                      <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
                        {post.caption}
                      </p>
                    )}
                  </div>

                  {/* Media Player */}
                  <div className="bg-[#0A0A0C] border border-[#2A2A30] rounded-xl p-2.5">
                    {post.mediaType === 'video' ? (
                      <video
                        src={post.mediaUrl}
                        controls
                        preload="metadata"
                        playsInline
                        className="w-full max-h-[300px] rounded-lg bg-black"
                      />
                    ) : (() => {
                      const trackId = `community-${post.id}`;
                      const isCurrent = currentTrack?.id === trackId;
                      const isThisPlaying = isCurrent && isPlaying;
                      const progress = isCurrent && duration > 0 ? Math.min(1, currentTime / duration) : 0;
                      const bars = buildDeterministicWaveform(trackId, 32);
                      const queue: PlayableTrack[] = posts
                        .filter((p) => p.mediaType === 'audio')
                        .map((p) => ({
                          id: `community-${p.id}`,
                          title: p.title,
                          artist: p.author.displayName,
                          categoryLabel: COMMUNITY_CATEGORY_LABELS[p.category],
                          audioUrl: p.mediaUrl,
                          avatarId: p.author.avatarId,
                          durationHint: p.durationSeconds,
                          source: 'community',
                          artistUserId: p.userId,
                        }));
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
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => playTrack(playable, queue)}
                            aria-label={isThisPlaying ? 'توقف پخش' : 'پخش اجرا'}
                            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 transition cursor-pointer ${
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
                            className="flex-1 flex items-center gap-[3px] h-9 cursor-pointer min-w-0"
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
                        </div>
                      );
                    })()}
                  </div>
                </div>

                {/* Action Bar */}
                <div className="space-y-3 pt-1">
                  <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleLike(post)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                          post.likedByMe
                            ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                            : 'bg-[#101013] border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${post.likedByMe ? 'fill-current' : ''}`} />
                        <span className="tabular-nums">{post.likesCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleOpenComments(post.id)}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 border transition cursor-pointer ${
                          commentsOpen
                            ? 'bg-[#F5B544]/15 border-[#F5B544]/45 text-[#F5B544]'
                            : 'bg-[#101013] border-white/10 text-slate-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span className="tabular-nums">{post.commentsCount}</span>
                      </button>
                    </div>

                    {!isOwner && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!authToken) {
                            onRequireAuth();
                            return;
                          }
                          setReportingPost(post);
                        }}
                        className="px-2.5 py-1.5 rounded-full text-[11px] text-slate-400 hover:text-amber-300 hover:bg-amber-500/10 flex items-center gap-1 transition cursor-pointer"
                      >
                        <Flag className="w-3 h-3" />
                        <span>گزارش</span>
                      </button>
                    )}
                  </div>

                  {/* Comments Drawer */}
                  {commentsOpen && (
                    <div className="bg-[#101013] border border-white/10 rounded-xl p-3 space-y-2.5">
                      {loadingCommentsPostId === post.id ? (
                        <div className="text-[11px] text-slate-400 flex items-center gap-1.5 py-2">
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>در حال دریافت نظرات...</span>
                        </div>
                      ) : postComments.length === 0 ? (
                        <div className="text-[11px] text-slate-500 py-1">
                          هنوز نظری ثبت نشده است. اولین بازخورد سازنده را بنویسید.
                        </div>
                      ) : (
                        <div className="space-y-2 max-h-[200px] overflow-y-auto pl-1">
                          {postComments.map((c) => {
                            const canDeleteComment = Boolean(currentUser && currentUser.id === c.userId);
                            return (
                              <div key={c.id} className="flex items-start gap-2 text-xs">
                                <button
                                  type="button"
                                  onClick={() => setActiveArtistId(c.userId)}
                                  className="cursor-pointer shrink-0 mt-0.5"
                                >
                                  <LiteraryAvatar
                                    avatarId={c.author.avatarId}
                                    displayName={c.author.displayName}
                                    size="xs"
                                  />
                                </button>
                                <div className="flex-1 min-w-0 bg-[#17171B] rounded-xl px-2.5 py-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setActiveArtistId(c.userId)}
                                      className="font-bold text-[11px] text-[#F5B544] hover:underline cursor-pointer truncate"
                                    >
                                      {c.author.displayName}
                                    </button>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                      <span className="text-[10px] text-slate-500">
                                        {formatCommunityRelativeTime(c.createdAt)}
                                      </span>
                                      {canDeleteComment && (
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteComment(post.id, c.id)}
                                          aria-label="حذف نظر"
                                          className="text-slate-500 hover:text-rose-300 cursor-pointer"
                                        >
                                          <Trash2 className="w-3 h-3" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                  <p className="text-[11px] text-slate-200 leading-relaxed mt-0.5 break-words">
                                    {c.text}
                                  </p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <form onSubmit={(e) => handleAddComment(e, post.id)} className="flex items-center gap-2 pt-1">
                        <input
                          type="text"
                          maxLength={400}
                          value={commentDraft}
                          onChange={(e) => setCommentDraft(e.target.value)}
                          placeholder={
                            authToken ? 'نظر یا بازخورد خود را بنویسید...' : 'برای ثبت نظر وارد حساب شوید'
                          }
                          className="flex-1 min-w-0 bg-[#17171B] border border-white/15 focus:border-[#F5B544] rounded-full px-3 py-1.5 text-xs text-white outline-none"
                        />
                        <button
                          type="submit"
                          disabled={sendingComment}
                          className="p-2 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] disabled:opacity-50 text-[#0A0A0C] cursor-pointer shrink-0"
                          aria-label="ارسال نظر"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Composer Modal */}
      {authToken && (
        <CommunityComposerModal
          isOpen={isComposerOpen}
          authToken={authToken}
          onClose={() => setIsComposerOpen(false)}
          onPublished={(newPost) => {
            setPosts((prev) => [newPost, ...prev]);
            showToast('اجرای شما با موفقیت در جامعه نوا منتشر شد.');
          }}
        />
      )}

      {/* Public Artist Profile Modal */}
      <PublicArtistProfile
        artistId={activeArtistId}
        authToken={authToken}
        currentUserId={currentUser?.id}
        onClose={() => setActiveArtistId(null)}
        onRequireAuth={onRequireAuth}
        onFollowChanged={(artistId, following) => {
          setPosts((prev) =>
            prev.map((p) =>
              p.userId === artistId ? { ...p, followedByMe: following } : p
            )
          );
        }}
      />

      {/* Report Modal */}
      {reportingPost && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setReportingPost(null)}
        >
          <form
            onSubmit={handleSubmitReport}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-[#17171B] border border-white/15 rounded-2xl p-5 space-y-4 text-right shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Flag className="w-4 h-4 text-amber-400" />
                <span>گزارش محتوا</span>
              </div>
              <button
                type="button"
                onClick={() => setReportingPost(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300">
              اثر گزارش‌شده: <strong className="text-white">{reportingPost.title}</strong>
            </p>
            <div className="space-y-2">
              <label className="text-[11px] font-semibold text-slate-300 block">علت گزارش</label>
              <div className="flex flex-wrap gap-1.5">
                {COMMUNITY_REPORT_REASONS.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setReportReason(r.id)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                      reportReason === r.id
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-[#101013] border-white/10 text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-[11px] font-semibold text-slate-300 block mb-1">
                توضیح تکمیلی (اختیاری)
              </label>
              <textarea
                rows={3}
                maxLength={400}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder="اگر نکته‌ای برای بررسی دقیق‌تر مدیر وجود دارد بنویسید..."
                className="w-full bg-[#101013] border border-white/15 focus:border-amber-400 rounded-xl px-3 py-2 text-xs text-white outline-none resize-none"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReport}
              className="w-full py-2.5 rounded-full bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#101013] text-xs font-extrabold cursor-pointer"
            >
              {submittingReport ? 'در حال ثبت...' : 'ارسال گزارش به مدیریت'}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
