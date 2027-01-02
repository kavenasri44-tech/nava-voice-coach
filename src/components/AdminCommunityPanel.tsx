import React, { useCallback, useEffect, useState } from 'react';
import {
  Flag,
  EyeOff,
  Eye,
  Trash2,
  CheckCircle2,
  RefreshCw,
  Loader2,
  Heart,
  MessageSquare,
  Video,
  Mic,
} from 'lucide-react';
import {
  COMMUNITY_CATEGORY_LABELS,
  COMMUNITY_REPORT_REASON_LABELS,
  CommunityPost,
  CommunityReportItem,
  formatCommunityRelativeTime,
} from '../../shared/community';
import LiteraryAvatar from './LiteraryAvatar';

interface AdminCommunityStats {
  totalPosts: number;
  hiddenPosts: number;
  openReports: number;
  totalComments: number;
  totalLikes: number;
}

interface AdminCommunityPanelProps {
  adminToken: string;
}

export default function AdminCommunityPanel({ adminToken }: AdminCommunityPanelProps) {
  const [stats, setStats] = useState<AdminCommunityStats>({
    totalPosts: 0,
    hiddenPosts: 0,
    openReports: 0,
    totalComments: 0,
    totalLikes: 0,
  });
  const [reports, setReports] = useState<CommunityReportItem[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/community/overview', {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      const data = (await res.json()) as {
        stats?: AdminCommunityStats;
        reports?: CommunityReportItem[];
        posts?: CommunityPost[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || 'خطا در بارگذاری مدیریت انجمن.');
      if (data.stats) setStats(data.stats);
      setReports(data.reports || []);
      setPosts(data.posts || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در بارگذاری داده‌ها.');
    } finally {
      setLoading(false);
    }
  }, [adminToken]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleResolveReport = async (reportId: string, action: 'dismiss' | 'hide' | 'delete') => {
    setBusyKey(`report-${reportId}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/community/reports/${encodeURIComponent(reportId)}/resolve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) throw new Error('رسیدگی به گزارش ناموفق بود.');
      setNotice(
        action === 'dismiss'
          ? 'گزارش رد و بسته شد.'
          : action === 'hide'
            ? 'اثر از فید عمومی مخفی شد.'
            : 'اثر و فایل آن به‌طور کامل حذف شدند.'
      );
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در انجام عملیات.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleTogglePostStatus = async (post: CommunityPost) => {
    const nextStatus = post.status === 'hidden' ? 'published' : 'hidden';
    setBusyKey(`post-${post.id}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/community/posts/${encodeURIComponent(post.id)}/status`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error('تغییر وضعیت اثر انجام نشد.');
      setNotice(nextStatus === 'hidden' ? 'اثر مخفی شد.' : 'اثر دوباره در فید منتشر شد.');
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در تغییر وضعیت.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeletePost = async (postId: string) => {
    setBusyKey(`del-${postId}`);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/community/posts/${encodeURIComponent(postId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) throw new Error('حذف اثر ناموفق بود.');
      setNotice('اثر از جامعه نوا حذف شد.');
      await loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در حذف اثر.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-5 text-right">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-extrabold text-white">مدیریت جامعه نوا و صف گزارش‌ها</h3>
          <p className="text-[11px] text-slate-400 mt-0.5">
            بررسی گزارش تخلف کاربران، مخفی‌سازی یا حذف اجراهای صوتی و ویدئویی
          </p>
        </div>
        <button
          type="button"
          onClick={loadData}
          disabled={loading}
          className="px-3.5 py-2 rounded-xl bg-[#101013] hover:bg-white/5 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>بروزرسانی</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        <div className="bg-[#17171B] border border-white/10 rounded-xl p-3">
          <div className="text-[11px] text-slate-400">کل اجراها</div>
          <div className="text-lg font-black text-white tabular-nums mt-0.5">{stats.totalPosts}</div>
        </div>
        <div className="bg-[#17171B] border border-white/10 rounded-xl p-3">
          <div className="text-[11px] text-slate-400">گزارش‌های باز</div>
          <div className="text-lg font-black text-amber-300 tabular-nums mt-0.5">{stats.openReports}</div>
        </div>
        <div className="bg-[#17171B] border border-white/10 rounded-xl p-3">
          <div className="text-[11px] text-slate-400">مخفی‌شده</div>
          <div className="text-lg font-black text-rose-300 tabular-nums mt-0.5">{stats.hiddenPosts}</div>
        </div>
        <div className="bg-[#17171B] border border-white/10 rounded-xl p-3">
          <div className="text-[11px] text-slate-400">کل نظرات</div>
          <div className="text-lg font-black text-[#F5B544] tabular-nums mt-0.5">{stats.totalComments}</div>
        </div>
        <div className="bg-[#17171B] border border-white/10 rounded-xl p-3">
          <div className="text-[11px] text-slate-400">کل پسندها</div>
          <div className="text-lg font-black text-[#FFD9A0] tabular-nums mt-0.5">{stats.totalLikes}</div>
        </div>
      </div>

      {error && (
        <div className="bg-rose-500/10 border border-rose-500/25 rounded-xl px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}
      {notice && (
        <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-4 py-2.5 text-xs text-emerald-300 flex items-center gap-1.5">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {loading ? (
        <div className="py-10 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#F5B544]" />
        </div>
      ) : (
        <>
          {/* Reports Queue */}
          <div className="bg-[#17171B] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3">
            <h4 className="text-xs font-bold text-white flex items-center gap-2">
              <Flag className="w-4 h-4 text-amber-400" />
              <span>صف گزارش‌های تخلف</span>
            </h4>
            {reports.length === 0 ? (
              <div className="text-xs text-slate-400 bg-[#101013] border border-white/10 rounded-xl p-4">
                فعلاً هیچ گزارشی برای بررسی ثبت نشده است.
              </div>
            ) : (
              <div className="space-y-2.5">
                {reports.map((rep) => (
                  <div
                    key={rep.id}
                    className="bg-[#101013] border border-white/10 rounded-xl p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-0.5">
                        <div className="text-xs font-bold text-white">
                          {rep.postTitle}{' '}
                          <span className="text-slate-400 font-normal">({rep.postAuthorName})</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          گزارش‌دهنده: {rep.reporterName} • علت:{' '}
                          <span className="text-amber-300 font-semibold">
                            {COMMUNITY_REPORT_REASON_LABELS[rep.reason]}
                          </span>{' '}
                          • {formatCommunityRelativeTime(rep.createdAt)}
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          rep.status === 'open'
                            ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                            : rep.status === 'actioned'
                              ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                              : 'bg-white/5 border-white/15 text-slate-400'
                        }`}
                      >
                        {rep.status === 'open'
                          ? 'باز'
                          : rep.status === 'actioned'
                            ? 'برخورد شد'
                            : 'رد شد'}
                      </span>
                    </div>

                    {rep.details && (
                      <p className="text-[11px] text-slate-300 bg-[#17171B] rounded-lg px-3 py-2">
                        {rep.details}
                      </p>
                    )}

                    {rep.status === 'open' && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={busyKey === `report-${rep.id}`}
                          onClick={() => handleResolveReport(rep.id, 'dismiss')}
                          className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-[11px] font-bold text-slate-200 cursor-pointer"
                        >
                          رد گزارش
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === `report-${rep.id}`}
                          onClick={() => handleResolveReport(rep.id, 'hide')}
                          className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-[11px] font-bold text-amber-200 cursor-pointer"
                        >
                          مخفی‌کردن اثر
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === `report-${rep.id}`}
                          onClick={() => handleResolveReport(rep.id, 'delete')}
                          className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/40 text-[11px] font-bold text-rose-200 cursor-pointer"
                        >
                          حذف کامل اثر
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* All Community Posts */}
          <div className="bg-[#17171B] border border-white/10 rounded-2xl p-4 sm:p-5 space-y-3">
            <h4 className="text-xs font-bold text-white">تمام اجراهای منتشرشده در انجمن</h4>
            {posts.length === 0 ? (
              <div className="text-xs text-slate-400 bg-[#101013] border border-white/10 rounded-xl p-4">
                هنوز اثری توسط کاربران در جامعه نوا منتشر نشده است.
              </div>
            ) : (
              <div className="space-y-2.5">
                {posts.map((post) => (
                  <div
                    key={post.id}
                    className="bg-[#101013] border border-white/10 rounded-xl p-3.5 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <LiteraryAvatar
                          avatarId={post.author.avatarId}
                          displayName={post.author.displayName}
                          size="xs"
                        />
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-white truncate">
                            {post.title}{' '}
                            <span className="text-slate-400 font-normal">
                              — {post.author.displayName}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-2">
                            <span>{COMMUNITY_CATEGORY_LABELS[post.category]}</span>
                            <span className="inline-flex items-center gap-1">
                              {post.mediaType === 'video' ? <Video className="w-3 h-3" /> : <Mic className="w-3 h-3" />}
                              {post.mediaType === 'video' ? 'ویدئو' : 'صوت'}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Heart className="w-3 h-3 text-rose-400" />
                              {post.likesCount}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare className="w-3 h-3 text-[#F5B544]" />
                              {post.commentsCount}
                            </span>
                            <span>{formatCommunityRelativeTime(post.createdAt)}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={busyKey === `post-${post.id}`}
                          onClick={() => handleTogglePostStatus(post)}
                          className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/15 text-[11px] font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
                        >
                          {post.status === 'hidden' ? (
                            <>
                              <Eye className="w-3 h-3 text-emerald-400" />
                              <span>نمایش مجدد</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3 text-amber-300" />
                              <span>مخفی‌کردن</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === `del-${post.id}`}
                          onClick={() => handleDeletePost(post.id)}
                          aria-label="حذف اثر"
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {post.status === 'hidden' && (
                      <div className="text-[10px] text-amber-300 font-semibold">
                        این اثر در حال حاضر از فید عمومی مخفی شده است.
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
