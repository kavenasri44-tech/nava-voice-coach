import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Download,
  ExternalLink,
  FileText,
  Heart,
  Loader2,
  MessageSquare,
  MonitorPlay,
  Pause,
  Play,
  Send,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import {
  buildSrtSubtitlesFromScript,
  buildYouTubeMetadataPackage,
  formatRadioDuration,
  PodcastComment,
  RadioEpisode,
} from '../../shared/radio2';
import { useAudioPlayer } from '../context/AudioPlayerContext';
import {
  generateWaveformVideo,
  GeneratedWaveformVideo,
  WaveformVideoFormat,
} from '../utils/waveformVideoGenerator';

interface RadioShowDetailModalProps {
  episodeId: string | null;
  authToken?: string | null;
  onRequireAuth?: () => void;
  onClose: () => void;
  onSelectEpisode: (episodeId: string) => void;
  onEpisodeMutated?: (episode: RadioEpisode) => void;
}

export default function RadioShowDetailModal({
  episodeId,
  authToken,
  onRequireAuth,
  onClose,
  onSelectEpisode,
  onEpisodeMutated,
}: RadioShowDetailModalProps) {
  const { currentTrack, isPlaying, playTrack, togglePlayPause } = useAudioPlayer();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [episode, setEpisode] = useState<RadioEpisode | null>(null);
  const [comments, setComments] = useState<PodcastComment[]>([]);
  const [related, setRelated] = useState<RadioEpisode[]>([]);
  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'transcript' | 'comments'>('overview');
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [generatingFormat, setGeneratingFormat] = useState<WaveformVideoFormat | null>(null);
  const [videoProgress, setVideoProgress] = useState(0);
  const [generatedVideo, setGeneratedVideo] = useState<GeneratedWaveformVideo | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!episodeId) {
      setEpisode(null);
      setComments([]);
      setRelated([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    setActiveTab('overview');
    setGeneratedVideo((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });

    const headers: Record<string, string> = {};
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    fetch(`/api/radio2/episodes/${encodeURIComponent(episodeId)}`, { headers })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'بارگذاری جزئیات قسمت ممکن نشد.');
        }
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setEpisode(data.episode);
        setComments(Array.isArray(data.comments) ? data.comments : []);
        setRelated(Array.isArray(data.relatedEpisodes) ? data.relatedEpisodes : []);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'خطا در دریافت اطلاعات.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      abortRef.current?.abort();
    };
  }, [episodeId, authToken]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (generatedVideo?.url) URL.revokeObjectURL(generatedVideo.url);
    };
  }, [generatedVideo]);

  if (!episodeId) return null;

  const isThisPlaying = Boolean(episode && currentTrack?.id === `radio2_${episode.id}` && isPlaying);

  const handlePlayToggle = () => {
    if (!episode) return;
    if (!episode.audioUrl) {
      setActionNotice('فایل صوتی این قسمت هنوز بارگذاری نشده است.');
      return;
    }
    if (currentTrack?.id === `radio2_${episode.id}`) {
      togglePlayPause();
      return;
    }
    playTrack({
      id: `radio2_${episode.id}`,
      title: episode.title,
      artist: episode.showTitle || episode.hostName,
      audioUrl: episode.audioUrl,
      categoryLabel: episode.categoryLabel,
      durationHint: episode.durationSeconds,
      source: 'radio',
    });
    fetch(`/api/radio2/episodes/${encodeURIComponent(episode.id)}/play`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      },
      body: JSON.stringify({ listenSeconds: 0, completionPct: 0 }),
    }).catch(() => {});
  };

  const handleLike = async () => {
    if (!episode) return;
    if (!authToken) {
      onRequireAuth?.();
      return;
    }
    try {
      const res = await fetch(`/api/radio2/episodes/${encodeURIComponent(episode.id)}/like`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      const updated = { ...episode, likedByMe: data.liked, likesCount: data.likesCount };
      setEpisode(updated);
      onEpisodeMutated?.(updated);
    } catch {
      setActionNotice('ثبت پسند با خطا مواجه شد.');
    }
  };

  const handleBookmark = async () => {
    if (!episode) return;
    if (!authToken) {
      onRequireAuth?.();
      return;
    }
    try {
      const res = await fetch(`/api/radio2/episodes/${encodeURIComponent(episode.id)}/bookmark`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      const updated = { ...episode, bookmarkedByMe: data.bookmarked, bookmarksCount: data.bookmarksCount };
      setEpisode(updated);
      onEpisodeMutated?.(updated);
    } catch {
      setActionNotice('ذخیره قسمت با خطا مواجه شد.');
    }
  };

  const handleVote = async (optionId: string) => {
    if (!episode) return;
    if (!authToken) {
      onRequireAuth?.();
      return;
    }
    try {
      const res = await fetch(`/api/radio2/episodes/${encodeURIComponent(episode.id)}/poll`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ optionId }),
      });
      if (!res.ok) return;
      const data = await res.json();
      setEpisode({
        ...episode,
        pollOptions: data.pollOptions,
        userVotedOptionId: data.userVotedOptionId,
      });
    } catch {
      setActionNotice('ثبت رای با خطا مواجه شد.');
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!episode) return;
    if (!authToken) {
      onRequireAuth?.();
      return;
    }
    const clean = commentText.trim();
    if (!clean) return;
    setSubmittingComment(true);
    try {
      const res = await fetch(`/api/radio2/episodes/${encodeURIComponent(episode.id)}/comments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ text: clean }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'ارسال نظر ناموفق بود.');
      setComments((prev) => [data.comment, ...prev]);
      const updated = { ...episode, commentsCount: data.commentsCount };
      setEpisode(updated);
      onEpisodeMutated?.(updated);
      setCommentText('');
    } catch (err) {
      setActionNotice(err instanceof Error ? err.message : 'ارسال نظر با خطا مواجه شد.');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleShare = async () => {
    if (!episode) return;
    const shareUrl = `${window.location.origin}/?tab=radio&episode=${encodeURIComponent(episode.id)}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(`${episode.title}\n${shareUrl}`);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2200);
      }
    } catch {
      setActionNotice('کپی پیوند ممکن نشد.');
    }
  };

  const handleDownloadText = (fileName: string, content: string, mime = 'text/plain;charset=utf-8') => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleDownloadSrt = () => {
    if (!episode) return;
    const srt = buildSrtSubtitlesFromScript(episode.transcript, episode.durationSeconds);
    if (!srt) {
      setActionNotice('متن گفتار برای ساخت زیرنویس در دسترس نیست.');
      return;
    }
    handleDownloadText(`${episode.id}-fa.srt`, srt);
  };

  const handleDownloadMetadata = () => {
    if (!episode) return;
    const pkg = buildYouTubeMetadataPackage({
      title: episode.title,
      showTitle: episode.showTitle,
      description: episode.description,
      tags: episode.tags,
      aiDisclosureRequired: episode.aiDisclosureRequired,
    });
    const text = [
      `عنوان:\n${pkg.title}`,
      `توضیحات:\n${pkg.description}`,
      `برچسب‌ها:\n${pkg.tags.join(', ')}`,
    ].join('\n\n---\n\n');
    handleDownloadText(`${episode.id}-youtube.txt`, text);
  };

  const handleGenerateVideo = async (format: WaveformVideoFormat) => {
    if (!episode || !episode.audioUrl) {
      setActionNotice('برای ساخت ویدیو، فایل صوتی قسمت باید موجود باشد.');
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setGeneratingFormat(format);
    setVideoProgress(0);
    setGeneratedVideo((prev) => {
      if (prev?.url) URL.revokeObjectURL(prev.url);
      return null;
    });
    try {
      const video = await generateWaveformVideo({
        track: {
          id: episode.id,
          performerName: episode.hostName,
          title: episode.title,
          author: episode.showTitle || 'رادیو نوا',
          farsiCategory: episode.categoryLabel,
          scoreOverall: 95,
          coachFeedback: episode.summary,
          durationSeconds: episode.durationSeconds || 120,
          audioUrl: episode.audioUrl,
        },
        format,
        onProgress: setVideoProgress,
        signal: controller.signal,
      });
      setGeneratedVideo(video);
    } catch (err) {
      if (!controller.signal.aborted) {
        setActionNotice(err instanceof Error ? err.message : 'ساخت ویدیو با خطا مواجه شد.');
      }
    } finally {
      setGeneratingFormat(null);
    }
  };

  const totalVotes = (episode?.pollOptions || []).reduce((acc, o) => acc + o.votes, 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="جزئیات قسمت رادیو نوا"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl bg-[#15121B] border border-[#382D42] rounded-2xl overflow-hidden text-right shadow-2xl my-auto max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`p-5 sm:p-6 border-b border-[#382D42] bg-gradient-to-l ${
            episode?.coverTone || 'from-[#9B6BE0]/30 via-[#211B29] to-[#D66BA6]/20'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                <span className="px-2.5 py-0.5 rounded-full bg-[#292131]/90 border border-[#382D42] text-[#F0A7C8]">
                  {episode?.showTitle || 'رادیو نوا'}
                </span>
                {episode && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#15121B]/70 border border-[#382D42] text-[#AAA0B4]">
                    {episode.categoryLabel}
                  </span>
                )}
                {episode?.aiDisclosureRequired && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#9B6BE0]/20 border border-[#9B6BE0]/40 text-[#F7F3FA]">
                    <Sparkles className="w-3 h-3" />
                    <span>تولید هوشمند بازبینی‌شده</span>
                  </span>
                )}
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-[#F7F3FA] leading-snug">
                {episode?.title || 'در حال بارگذاری...'}
              </h3>
              {episode && (
                <p className="text-xs text-[#AAA0B4]">
                  مجری: <span className="text-[#F7F3FA] font-medium">{episode.hostName}</span> · مدت:{' '}
                  <span className="tabular-nums text-[#F7F3FA]">{formatRadioDuration(episode.durationSeconds)}</span> ·
                  پخش: <span className="tabular-nums text-[#F7F3FA]">{episode.playsCount}</span>
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-[#211B29]/80 border border-[#382D42] text-[#AAA0B4] hover:text-[#F7F3FA] transition cursor-pointer shrink-0"
              aria-label="بستن پنجره"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {episode && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePlayToggle}
                disabled={!episode.audioUrl}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer"
              >
                {isThisPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                <span>{isThisPlaying ? 'توقف پخش' : 'پخش قسمت'}</span>
              </button>

              <button
                type="button"
                onClick={handleLike}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  episode.likedByMe
                    ? 'bg-[#D66BA6]/20 border-[#D66BA6] text-[#F0A7C8]'
                    : 'bg-[#211B29]/90 border-[#382D42] text-[#AAA0B4] hover:text-[#F7F3FA]'
                }`}
              >
                <Heart className={`w-3.5 h-3.5 ${episode.likedByMe ? 'fill-current' : ''}`} />
                <span className="tabular-nums">{episode.likesCount}</span>
              </button>

              <button
                type="button"
                onClick={handleBookmark}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                  episode.bookmarkedByMe
                    ? 'bg-[#9B6BE0]/20 border-[#9B6BE0] text-[#F7F3FA]'
                    : 'bg-[#211B29]/90 border-[#382D42] text-[#AAA0B4] hover:text-[#F7F3FA]'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${episode.bookmarkedByMe ? 'fill-current' : ''}`} />
                <span>{episode.bookmarkedByMe ? 'ذخیره‌شده' : 'ذخیره'}</span>
              </button>

              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#211B29]/90 border border-[#382D42] text-xs font-semibold text-[#AAA0B4] hover:text-[#F7F3FA] transition cursor-pointer"
              >
                {copiedShare ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedShare ? 'کپی شد' : 'اشتراک‌گذاری'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Sub-nav */}
        <div className="flex items-center gap-1 px-5 pt-3 border-b border-[#382D42] bg-[#211B29]">
          {(
            [
              { id: 'overview', label: 'معرفی و خروجی‌ها' },
              { id: 'transcript', label: 'متن گفتار' },
              { id: 'comments', label: `دیدگاه‌ها (${episode?.commentsCount || 0})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-2 text-xs font-bold border-b-2 transition cursor-pointer ${
                activeTab === t.id
                  ? 'border-[#9B6BE0] text-[#F7F3FA]'
                  : 'border-transparent text-[#AAA0B4] hover:text-[#F7F3FA]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {actionNotice && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#292131] border border-[#D66BA6]/40 text-xs text-[#F0A7C8] flex items-center justify-between gap-2">
              <span>{actionNotice}</span>
              <button
                type="button"
                onClick={() => setActionNotice(null)}
                className="text-[#AAA0B4] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {loading ? (
            <div className="py-12 flex items-center justify-center gap-2 text-xs text-[#AAA0B4]">
              <Loader2 className="w-4 h-4 animate-spin text-[#9B6BE0]" />
              <span>در حال دریافت جزئیات قسمت...</span>
            </div>
          ) : error ? (
            <div className="py-10 text-center text-xs text-rose-300">{error}</div>
          ) : episode ? (
            <>
              {activeTab === 'overview' && (
                <div className="space-y-5">
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold text-[#F0A7C8]">توضیحات قسمت</h4>
                    <p className="text-sm text-[#F7F3FA]/90 leading-7 whitespace-pre-line">
                      {episode.description || episode.summary}
                    </p>
                  </div>

                  {episode.licenseLabel && (
                    <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#211B29] border border-[#382D42] text-xs text-[#AAA0B4]">
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>
                        وضعیت مجوز: <span className="text-[#F7F3FA] font-semibold">{episode.licenseLabel}</span>
                      </span>
                    </div>
                  )}

                  {episode.pollQuestion && episode.pollOptions && episode.pollOptions.length > 0 && (
                    <div className="p-4 rounded-xl bg-[#211B29] border border-[#382D42] space-y-3">
                      <h4 className="text-xs font-bold text-[#F7F3FA]">{episode.pollQuestion}</h4>
                      <div className="space-y-2">
                        {episode.pollOptions.map((opt) => {
                          const pct = totalVotes > 0 ? Math.round((opt.votes / totalVotes) * 100) : 0;
                          const selected = episode.userVotedOptionId === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => handleVote(opt.id)}
                              className={`w-full relative overflow-hidden rounded-lg border px-3 py-2 text-right text-xs transition cursor-pointer ${
                                selected
                                  ? 'border-[#9B6BE0] bg-[#9B6BE0]/15 text-[#F7F3FA]'
                                  : 'border-[#382D42] bg-[#15121B] text-[#AAA0B4] hover:border-[#9B6BE0]/60'
                              }`}
                            >
                              <div
                                className="absolute inset-y-0 right-0 bg-[#9B6BE0]/20 transition-all"
                                style={{ width: `${pct}%` }}
                              />
                              <div className="relative z-10 flex items-center justify-between gap-2">
                                <span className="font-medium">{opt.label}</span>
                                <span className="tabular-nums text-[11px]">
                                  {pct}% ({opt.votes})
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* YouTube & Export Pack */}
                  <div className="p-4 rounded-xl bg-[#211B29] border border-[#382D42] space-y-3">
                    <h4 className="text-xs font-bold text-[#F7F3FA]">بسته خروجی و آماده‌سازی انتشار</h4>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadSrt}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#292131] hover:bg-[#382D42] border border-[#382D42] text-xs font-semibold text-[#F7F3FA] transition cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5 text-[#F0A7C8]" />
                        <span>دانلود زیرنویس فارسی</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadMetadata}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#292131] hover:bg-[#382D42] border border-[#382D42] text-xs font-semibold text-[#F7F3FA] transition cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-[#9B6BE0]" />
                        <span>دانلود عنوان و توضیحات</span>
                      </button>
                      {episode.audioUrl && (
                        <>
                          <button
                            type="button"
                            disabled={Boolean(generatingFormat)}
                            onClick={() => handleGenerateVideo('landscape')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#9B6BE0]/20 hover:bg-[#9B6BE0]/30 border border-[#9B6BE0]/40 text-xs font-semibold text-[#F7F3FA] disabled:opacity-50 transition cursor-pointer"
                          >
                            <MonitorPlay className="w-3.5 h-3.5" />
                            <span>ویدیوی افقی ۱۶:۹</span>
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(generatingFormat)}
                            onClick={() => handleGenerateVideo('shorts')}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#D66BA6]/20 hover:bg-[#D66BA6]/30 border border-[#D66BA6]/40 text-xs font-semibold text-[#F0A7C8] disabled:opacity-50 transition cursor-pointer"
                          >
                            <Smartphone className="w-3.5 h-3.5" />
                            <span>ویدیوی عمودی ۹:۱۶</span>
                          </button>
                        </>
                      )}
                    </div>

                    {generatingFormat && (
                      <div className="space-y-1.5 pt-1">
                        <div className="flex items-center justify-between text-[11px] text-[#AAA0B4]">
                          <span>در حال ساخت ویدیوی موج صوتی...</span>
                          <span className="tabular-nums">{videoProgress}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[#15121B] overflow-hidden">
                          <div
                            className="h-full bg-[#9B6BE0] transition-all"
                            style={{ width: `${videoProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {generatedVideo && (
                      <div className="p-3 rounded-lg bg-[#15121B] border border-emerald-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-emerald-300 font-semibold">ویدیو آماده دانلود است.</span>
                        <a
                          href={generatedVideo.url}
                          download={generatedVideo.fileName}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>دانلود فایل</span>
                        </a>
                      </div>
                    )}
                  </div>

                  {episode.sources.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-[#F0A7C8]">منابع پژوهشی</h4>
                      <ul className="space-y-1.5">
                        {episode.sources.map((src, idx) => (
                          <li
                            key={`${src.title}-${idx}`}
                            className="px-3 py-2 rounded-lg bg-[#211B29] border border-[#382D42] text-xs flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-[#F7F3FA] truncate">{src.title}</p>
                              {src.note && <p className="text-[11px] text-[#AAA0B4] mt-0.5">{src.note}</p>}
                            </div>
                            {src.url && /^https?:\/\//i.test(src.url) && (
                              <a
                                href={src.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#9B6BE0] hover:text-[#F0A7C8] shrink-0"
                                aria-label="مشاهده منبع"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {related.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-[#AAA0B4]">قسمت‌های مرتبط</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {related.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => onSelectEpisode(item.id)}
                            className="p-3 rounded-xl bg-[#211B29] hover:bg-[#292131] border border-[#382D42] text-right transition cursor-pointer"
                          >
                            <p className="text-xs font-bold text-[#F7F3FA] line-clamp-1">{item.title}</p>
                            <p className="text-[11px] text-[#AAA0B4] mt-1">
                              {item.showTitle} · {formatRadioDuration(item.durationSeconds)}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'transcript' && (
                <div className="p-4 rounded-xl bg-[#211B29] border border-[#382D42]">
                  {episode.transcript ? (
                    <p className="text-sm text-[#F7F3FA]/90 leading-8 whitespace-pre-line">{episode.transcript}</p>
                  ) : (
                    <p className="text-xs text-[#AAA0B4] text-center py-6">
                      متن گفتار برای این قسمت ثبت نشده است.
                    </p>
                  )}
                </div>
              )}

              {activeTab === 'comments' && (
                <div className="space-y-4">
                  <form onSubmit={handleCommentSubmit} className="space-y-2">
                    <textarea
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      rows={3}
                      maxLength={600}
                      placeholder={
                        authToken
                          ? 'دیدگاه یا پرسش خود را درباره این قسمت بنویسید...'
                          : 'برای ارسال دیدگاه ابتدا وارد حساب کاربری شوید.'
                      }
                      className="w-full rounded-xl bg-[#211B29] border border-[#382D42] px-3.5 py-2.5 text-xs text-[#F7F3FA] placeholder:text-[#AAA0B4]/60 focus:outline-none focus:border-[#9B6BE0]"
                    />
                    <div className="flex items-center justify-end">
                      <button
                        type="submit"
                        disabled={submittingComment}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#9B6BE0] hover:bg-[#8A58D1] disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer"
                      >
                        {submittingComment ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        <span>{authToken ? 'ارسال دیدگاه' : 'ورود و ارسال دیدگاه'}</span>
                      </button>
                    </div>
                  </form>

                  {comments.length === 0 ? (
                    <div className="py-8 text-center text-xs text-[#AAA0B4] flex flex-col items-center gap-2">
                      <MessageSquare className="w-5 h-5 opacity-60" />
                      <span>هنوز دیدگاهی ثبت نشده است. اولین نفر باشید.</span>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {comments.map((c) => (
                        <div
                          key={c.id}
                          className="p-3.5 rounded-xl bg-[#211B29] border border-[#382D42] space-y-1.5"
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-[#F0A7C8]">{c.authorName}</span>
                            <span className="text-[#AAA0B4]">
                              {new Date(c.createdAt).toLocaleDateString('fa-IR')}
                            </span>
                          </div>
                          <p className="text-xs text-[#F7F3FA]/90 leading-6 whitespace-pre-line">{c.text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
