import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  X,
  UserPlus,
  UserCheck,
  Music2,
  Heart,
  MessageSquare,
  Loader2,
  Video,
  Mic,
} from 'lucide-react';
import {
  COMMUNITY_CATEGORY_LABELS,
  CommunityArtistProfile,
  formatCommunityRelativeTime,
} from '../../shared/community';
import LiteraryAvatar from './LiteraryAvatar';

interface PublicArtistProfileProps {
  artistId: string | null;
  authToken: string | null;
  currentUserId?: string | null;
  onClose: () => void;
  onRequireAuth: () => void;
  onFollowChanged?: (artistId: string, following: boolean) => void;
}

function specialtyLabel(s: CommunityArtistProfile['specialty']): string {
  if (s === 'singing') return 'آواز و خوانندگی';
  if (s === 'voiceover') return 'گویندگی و دکلمه';
  if (s === 'instrument') return 'نوازندگی ساز';
  return 'هنرمند نوا';
}

export default function PublicArtistProfile({
  artistId,
  authToken,
  currentUserId,
  onClose,
  onRequireAuth,
  onFollowChanged,
}: PublicArtistProfileProps) {
  const [profile, setProfile] = useState<CommunityArtistProfile | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [followBusy, setFollowBusy] = useState(false);

  useEffect(() => {
    if (!artistId) {
      setProfile(null);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    const headers: Record<string, string> = {};
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    fetch(`/api/community/users/${encodeURIComponent(artistId)}`, { headers })
      .then(async (res) => {
        const data = (await res.json()) as { profile?: CommunityArtistProfile; error?: string };
        if (!res.ok || !data.profile) throw new Error(data.error || 'پروفایل یافت نشد.');
        return data.profile;
      })
      .then((p) => {
        if (!cancelled) setProfile(p);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'خطا در دریافت پروفایل.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [artistId, authToken]);

  const handleToggleFollow = async () => {
    if (!profile) return;
    if (!authToken) {
      onRequireAuth();
      return;
    }
    if (followBusy) return;
    setFollowBusy(true);
    try {
      const res = await fetch(`/api/community/users/${encodeURIComponent(profile.id)}/follow`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const data = (await res.json()) as { following?: boolean; followersCount?: number };
      if (res.ok && typeof data.following === 'boolean') {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                isFollowing: data.following!,
                followersCount:
                  typeof data.followersCount === 'number'
                    ? data.followersCount
                    : prev.followersCount,
              }
            : prev
        );
        onFollowChanged?.(profile.id, data.following);
      }
    } finally {
      setFollowBusy(false);
    }
  };

  const isOwnProfile = Boolean(currentUserId && profile && currentUserId === profile.id);

  return (
    <AnimatePresence>
      {artistId && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-[#17171B] border border-white/15 rounded-2xl p-5 sm:p-6 space-y-5 text-right shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
              <h2 className="text-sm font-extrabold text-white">پروفایل هنری عمومی</h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="بستن پروفایل"
                className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {loading ? (
              <div className="py-12 flex flex-col items-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin text-[#F5B544]" />
                <span>در حال بارگذاری پروفایل هنری...</span>
              </div>
            ) : error ? (
              <div className="py-8 text-center text-xs text-rose-300">{error}</div>
            ) : profile ? (
              <>
                <div className="h-24 -mx-5 sm:-mx-6 -mt-1 bg-gradient-to-l from-[#1F1F24] via-[#F5B544]/25 to-[#F5B544]/20 border-y border-[#2A2A30]" />
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12">
                  <div className="flex items-end gap-4 min-w-0">
                    <div className="ring-4 ring-[#16161A] rounded-full shrink-0">
                      <LiteraryAvatar
                        avatarId={profile.avatarId}
                        displayName={profile.displayName}
                        size="xl"
                      />
                    </div>
                    <div className="space-y-1 min-w-0 pb-1">
                      <h3 className="text-lg font-extrabold text-[#F5F5F2] truncate">
                        {profile.displayName}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#B9B9C0]">
                        <span className="text-[#FFD08A] font-semibold">
                          {specialtyLabel(profile.specialty)}
                        </span>
                        {profile.favoriteInstrument && (
                          <span className="inline-flex items-center gap-1">
                            <Music2 className="w-3 h-3 text-[#F5B544]" />
                            {profile.favoriteInstrument}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {!isOwnProfile && (
                    <button
                      type="button"
                      disabled={followBusy}
                      onClick={handleToggleFollow}
                      className={`px-5 py-2 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 ${
                        profile.isFollowing
                          ? 'bg-white/10 hover:bg-white/15 border border-white/20 text-[#0A0A0C]'
                          : 'bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C]'
                      }`}
                    >
                      {profile.isFollowing ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5 text-[#F5B544]" />
                          <span>دنبال می‌کنید</span>
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>دنبال کردن</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {profile.bio && (
                  <p className="text-xs text-slate-300 leading-relaxed bg-[#101013] border border-white/10 rounded-xl p-3.5">
                    {profile.bio}
                  </p>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                  <div className="bg-[#101013] border border-white/10 rounded-xl py-3 px-2">
                    <div className="text-lg font-black text-white tabular-nums">{profile.postsCount}</div>
                    <div className="text-[11px] text-slate-400">اجرای منتشرشده</div>
                  </div>
                  <div className="bg-[#101013] border border-white/10 rounded-xl py-3 px-2">
                    <div className="text-lg font-black text-[#F5B544] tabular-nums">{profile.followersCount}</div>
                    <div className="text-[11px] text-slate-400">دنبال‌کننده</div>
                  </div>
                  <div className="bg-[#101013] border border-white/10 rounded-xl py-3 px-2">
                    <div className="text-lg font-black text-white tabular-nums">{profile.followingCount}</div>
                    <div className="text-[11px] text-slate-400">دنبال‌شده</div>
                  </div>
                  <div className="bg-[#101013] border border-white/10 rounded-xl py-3 px-2">
                    <div className="text-lg font-black text-[#FFD9A0] tabular-nums">{profile.totalLikes}</div>
                    <div className="text-[11px] text-slate-400">مجموع پسندها</div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-200">اجراهای منتشرشده</h4>
                  {profile.posts.length === 0 ? (
                    <div className="bg-[#101013] border border-white/10 rounded-xl p-5 text-center text-xs text-slate-400">
                      هنوز اجرایی در پروفایل عمومی این هنرمند منتشر نشده است.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {profile.posts.map((post) => (
                        <div
                          key={post.id}
                          className="bg-[#101013] border border-white/10 rounded-xl p-3.5 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white truncate">{post.title}</div>
                              <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-2">
                                <span>{COMMUNITY_CATEGORY_LABELS[post.category]}</span>
                                <span>•</span>
                                <span>{formatCommunityRelativeTime(post.createdAt)}</span>
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 text-[10px] text-[#F5B544] shrink-0">
                              {post.mediaType === 'video' ? <Video className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                              <span>{post.mediaType === 'video' ? 'ویدئو' : 'صوت'}</span>
                            </span>
                          </div>

                          {post.mediaType === 'video' ? (
                            <video
                              src={post.mediaUrl}
                              controls
                              preload="metadata"
                              className="w-full max-h-[260px] rounded-lg bg-black"
                            />
                          ) : (
                            <audio src={post.mediaUrl} controls preload="metadata" className="w-full" />
                          )}

                          <div className="flex items-center gap-4 text-[11px] text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              <Heart className="w-3 h-3 text-rose-400" />
                              {post.likesCount}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare className="w-3 h-3 text-[#F5B544]" />
                              {post.commentsCount}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
