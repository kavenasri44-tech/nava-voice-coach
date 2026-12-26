import React, { useState, useEffect } from 'react';
import {
  User,
  Mail,
  Phone,
  Music2,
  Save,
  LogOut,
  Radio,
  CheckCircle2,
  Clock,
  RefreshCw,
  Loader2,
  Award,
  Share2,
  Copy,
  Check,
  Users,
} from 'lucide-react';
import { AnalysisHistoryEntry, RadioBroadcastTrack, UserProfile, UserSpecialty } from '../types';
import { UserStreakState } from '../../shared/streak';
import { AvatarMeta, getAvatarMeta } from '../../shared/avatars';
import SectionWatermark from './SectionWatermark';
import ProgressReport from './ProgressReport';
import StreakProfileCard from './StreakProfileCard';
import LiteraryAvatar from './LiteraryAvatar';
import AvatarPicker from './AvatarPicker';
import AvatarShareModal from './AvatarShareModal';

interface UserProfilePanelProps {
  user: UserProfile;
  token: string;
  history: AnalysisHistoryEntry[];
  radioTracks: RadioBroadcastTrack[];
  streak: UserStreakState;
  onBuyFreeze: () => void;
  isBuyingFreeze?: boolean;
  onOpenShare: () => void;
  onProfileUpdated: (updated: UserProfile) => void;
  onRefreshAccount: () => Promise<void>;
  onClearHistory: () => void;
  onLogout: () => void;
  onOpenRadio: () => void;
}

const SPECIALTY_LABELS: Record<UserSpecialty, string> = {
  all: 'آواز، بیان و ساز',
  singing: 'خوانندگی و آواز',
  voiceover: 'گویندگی و دکلمه',
  instrument: 'نوازندگی ساز و موسیقی',
};

export default function UserProfilePanel({
  user,
  token,
  history,
  radioTracks,
  streak,
  onBuyFreeze,
  isBuyingFreeze = false,
  onOpenShare,
  onProfileUpdated,
  onRefreshAccount,
  onClearHistory,
  onLogout,
  onOpenRadio,
}: UserProfilePanelProps) {
  const [displayName, setDisplayName] = useState(user.displayName);
  const [email, setEmail] = useState(user.email || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [specialty, setSpecialty] = useState<UserSpecialty>(user.specialty);
  const [favoriteInstrument, setFavoriteInstrument] = useState(user.favoriteInstrument || '');
  const [bio, setBio] = useState(user.bio || '');
  const [avatarId, setAvatarId] = useState(user.avatarId || '');
  const [sharingAvatar, setSharingAvatar] = useState<AvatarMeta | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [referralInfo, setReferralInfo] = useState<{
    referralCode: string;
    referralUrl: string;
    registeredCount: number;
    activatedCount: number;
    points: number;
    tierLabel: string;
  } | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/growth/my-referral', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.referralCode) {
          setReferralInfo(data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [token]);

  const handleCopyReferral = async () => {
    if (!referralInfo?.referralUrl) return;
    try {
      await navigator.clipboard.writeText(referralInfo.referralUrl);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    setDisplayName(user.displayName);
    setEmail(user.email || '');
    setPhone(user.phone || '');
    setSpecialty(user.specialty);
    setFavoriteInstrument(user.favoriteInstrument || '');
    setBio(user.bio || '');
    setAvatarId(user.avatarId || '');
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    setSaveMessage(null);

    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          displayName: displayName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          specialty,
          favoriteInstrument: favoriteInstrument.trim(),
          bio: bio.trim(),
          avatarId,
        }),
      });
      const data = (await res.json()) as { user?: UserProfile; error?: string };
      if (!res.ok || !data.user) {
        throw new Error(data.error || 'خطا در ذخیره تغییرات پروفایل.');
      }
      onProfileUpdated(data.user);
      setSaveMessage('اطلاعات پروفایل شما با موفقیت ذخیره شد.');
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'خطا در به‌روزرسانی پروفایل.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefreshAccount();
    } finally {
      setIsRefreshing(false);
    }
  };

  const bestScore = history.length > 0 ? Math.max(...history.map((h) => h.score_overall)) : 0;

  return (
    <div className="space-y-6">
      <div className="bg-[#16161A] border border-[#2A2A30] rounded-2xl overflow-hidden relative">
        {/* UserProfileHeader Cover Banner */}
        <div
          aria-hidden="true"
          className="h-28 sm:h-36 w-full bg-gradient-to-l from-[#1F1F24] via-[#F5B544]/25 to-[#F5B544]/20 border-b border-[#2A2A30]"
        />

        <div className="px-5 sm:px-8 pb-6 sm:pb-8 space-y-6 relative z-10">
          {/* Profile Banner */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14 border-b border-[#2A2A30] pb-5">
            <div className="flex flex-col sm:flex-row sm:items-end gap-4 text-right">
              <div className="ring-4 ring-[#16161A] rounded-full w-fit">
                <LiteraryAvatar
                  avatarId={avatarId}
                  displayName={displayName || user.displayName}
                  size="xl"
                />
              </div>
              <div className="space-y-1 pb-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-black text-[#F5F5F2]">{user.displayName}</h2>
                  <span className="text-[11px] font-semibold text-[#FFD08A]">
                    · {SPECIALTY_LABELS[user.specialty]}
                  </span>
                </div>
                {user.bio && (
                  <p className="text-xs text-[#D9D9DE] max-w-xl leading-relaxed line-clamp-2">
                    {user.bio}
                  </p>
                )}
                <div className="flex flex-wrap items-center gap-3 text-xs text-[#B9B9C0]">
                  {user.email && (
                    <span dir="ltr" className="inline-flex items-center gap-1 font-mono">
                      <Mail className="w-3.5 h-3.5 text-[#F5B544]" />
                      {user.email}
                    </span>
                  )}
                  {user.phone && (
                    <span dir="ltr" className="inline-flex items-center gap-1 font-mono">
                      <Phone className="w-3.5 h-3.5 text-emerald-400" />
                      {user.phone}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pb-1">
              {getAvatarMeta(avatarId) && (
                <button
                  type="button"
                  onClick={() => {
                    const meta = getAvatarMeta(avatarId);
                    if (meta) setSharingAvatar(meta);
                  }}
                  className="px-4 py-2 rounded-full bg-[#F5B544]/18 hover:bg-[#F5B544]/30 border border-[#F5B544]/45 text-xs font-bold text-[#F5F5F2] flex items-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-[#FFD08A]" />
                  <span>اشتراک چهره</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="px-4 py-2 rounded-full bg-[#0A0A0C] hover:bg-[#1F1F24] border border-[#2A2A30] text-xs font-semibold text-[#F5F5F2] flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>همگام‌سازی</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="px-4 py-2 rounded-full bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-bold text-rose-300 flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>خروج از حساب</span>
              </button>
            </div>
          </div>

        {/* Summary KPI Strip */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 gap-3 text-right">
          <div className="bg-[#101013] border border-white/10 rounded-xl p-4">
            <span className="text-[11px] text-slate-400 block">تمرین‌های ثبت‌شده در حساب</span>
            <span className="text-xl font-black text-white tabular-nums mt-1 block">{history.length}</span>
          </div>
          <div className="bg-[#101013] border border-white/10 rounded-xl p-4">
            <span className="text-[11px] text-slate-400 block">بهترین امتیاز ارزیابی</span>
            <span className="text-xl font-black text-emerald-400 tabular-nums mt-1 block">
              {bestScore > 0 ? `${bestScore}%` : '—'}
            </span>
          </div>
          <div className="bg-[#101013] border border-white/10 rounded-xl p-4">
            <span className="text-[11px] text-slate-400 block">آثار ارسالی به رادیو نوا</span>
            <span className="text-xl font-black text-[#FFD9A0] tabular-nums mt-1 block">{radioTracks.length}</span>
          </div>
        </div>

        {/* Edit Profile Form + Submitted Radio Tracks */}
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSaveProfile} className="lg:col-span-7 bg-[#101013] border border-white/10 rounded-2xl p-5 space-y-4 text-right">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <User className="w-4 h-4 text-[#FFD9A0]" />
              <span>ویرایش مشخصات پروفایل هنرمند</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">نام یا نام هنری *</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full bg-[#17171B] border border-white/15 focus:border-[#F5B544] rounded-xl px-3 py-2 text-xs text-white outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">حوزه تخصصی</label>
                <select
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value as UserSpecialty)}
                  className="w-full bg-[#17171B] border border-white/15 focus:border-[#F5B544] rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  <option value="all">همه بخش‌ها (آواز، بیان و ساز)</option>
                  <option value="singing">خوانندگی و آواز</option>
                  <option value="voiceover">گویندگی، دکلمه و فن بیان</option>
                  <option value="instrument">نوازندگی ساز و موسیقی</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">ایمیل</label>
                <input
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full bg-[#17171B] border border-white/15 focus:border-[#F5B544] rounded-xl px-3 py-2 text-xs text-white outline-none text-left"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-400 block mb-1">شماره تماس</label>
                <input
                  type="tel"
                  dir="ltr"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="09123456789"
                  className="w-full bg-[#17171B] border border-white/15 focus:border-[#F5B544] rounded-xl px-3 py-2 text-xs text-white outline-none text-left font-mono"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">ساز یا سبک موردعلاقه</label>
              <div className="relative">
                <Music2 className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
                <input
                  type="text"
                  maxLength={60}
                  value={favoriteInstrument}
                  onChange={(e) => setFavoriteInstrument(e.target.value)}
                  placeholder="مثلاً: تار و سه‌تار، آواز دشتی، پیانو کلاسیک"
                  className="w-full bg-[#17171B] border border-white/15 focus:border-[#F5B544] rounded-xl pr-9 pl-3 py-2 text-xs text-white outline-none"
                />
              </div>
            </div>

            <div>
              <label className="text-[11px] font-semibold text-slate-400 block mb-1">معرفی کوتاه هنری (اختیاری)</label>
              <textarea
                rows={3}
                maxLength={280}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="درباره سابقه، ساز یا هدف تمرین‌های خود بنویسید..."
                className="w-full bg-[#17171B] border border-white/15 focus:border-[#F5B544] rounded-xl px-3 py-2 text-xs text-white outline-none resize-none"
              />
            </div>

            <AvatarPicker
              selectedAvatarId={avatarId}
              totalXp={streak.xp}
              longestStreak={streak.longestStreak}
              onSelect={setAvatarId}
              onShareAvatar={setSharingAvatar}
            />

            {saveError && (
              <div className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3 py-2">
                {saveError}
              </div>
            )}
            {saveMessage && (
              <div className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-xl px-3 py-2 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{saveMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={isSaving}
              className="px-6 py-2.5 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] disabled:opacity-60 text-[#0A0A0C] text-xs font-bold transition flex items-center gap-2 cursor-pointer"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>ذخیره تغییرات پروفایل</span>
            </button>
          </form>

          {/* Submitted Radio Tracks */}
          <div className="lg:col-span-5 bg-[#101013] border border-white/10 rounded-2xl p-5 space-y-4 text-right flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Radio className="w-4 h-4 text-[#FFD9A0]" />
                  <span>وضعیت آثار ارسالی به رادیو نوا</span>
                </h3>
                <button
                  type="button"
                  onClick={onOpenRadio}
                  className="text-[11px] font-bold text-[#FFD9A0] hover:text-white transition cursor-pointer"
                >
                  باز کردن رادیو ←
                </button>
              </div>

              {radioTracks.length === 0 ? (
                <div className="bg-[#17171B] border border-white/10 rounded-xl p-4 text-xs text-slate-400 leading-relaxed space-y-1">
                  <p>هنوز اثری از این حساب کاربری برای رادیو نوا ارسال نکرده‌اید.</p>
                  <p className="text-[11px] text-slate-500">
                    پس از کسب امتیاز ۹۰ به بالا در تمرین‌های صدا یا ساز، اثر خود را به رادیو بفرستید تا وضعیت تایید آن اینجا نمایش داده شود.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pl-1">
                  {radioTracks.map((track) => {
                    const isApproved = (track.status ?? 'approved') === 'approved';
                    return (
                      <div
                        key={track.id}
                        className="bg-[#17171B] border border-white/10 rounded-xl p-3 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white truncate">{track.title}</span>
                          <span className="text-[11px] font-bold text-emerald-400 tabular-nums shrink-0 flex items-center gap-1">
                            <Award className="w-3 h-3" />
                            {track.scoreOverall}%
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="text-slate-400">{track.farsiCategory}</span>
                          {isApproved ? (
                            <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                              <CheckCircle2 className="w-3 h-3" />
                              منتشر شده روی آنتن
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                              <Clock className="w-3 h-3" />
                              در انتظار تایید ادمین
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="text-[11px] text-[#B9B9C0] border-t border-[#2A2A30] pt-3">
              نام هنری پروفایل شما هنگام ارسال آثار +۹۰ به رادیو به‌صورت خودکار پیشنهاد می‌شود.
            </div>
          </div>
        </div>
        </div>
      </div>

      {referralInfo && (
        <div className="rounded-2xl bg-[#16161A] border border-[#2A2A30] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-[#F5B544]/20 border border-[#F5B544]/40 flex items-center justify-center text-[#FFD08A]">
                <Users className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-[#F5F5F2]">دعوت دوستان و سفیران نوا</h3>
                <p className="text-[11px] text-[#B9B9C0]">
                  لینک اختصاصی خود را با علاقه‌مندان موسیقی به اشتراک بگذارید.
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#F5B544]/15 border border-[#F5B544]/40 text-[#FFD08A] text-[11px] font-bold">
              {referralInfo.tierLabel}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
            <div className="p-3 rounded-xl bg-[#0A0A0C] border border-[#2A2A30]">
              <p className="text-[10px] text-[#B9B9C0]">کد دعوت</p>
              <p className="text-sm font-extrabold text-[#FFD08A] mt-1 font-mono" dir="ltr">
                {referralInfo.referralCode}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#0A0A0C] border border-[#2A2A30]">
              <p className="text-[10px] text-[#B9B9C0]">دعوت‌های معتبر</p>
              <p className="text-sm font-extrabold text-[#F5F5F2] mt-1 tabular-nums">
                {referralInfo.registeredCount}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#0A0A0C] border border-[#2A2A30]">
              <p className="text-[10px] text-[#B9B9C0]">کاربران فعال</p>
              <p className="text-sm font-extrabold text-emerald-300 mt-1 tabular-nums">
                {referralInfo.activatedCount}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-[#0A0A0C] border border-[#2A2A30]">
              <p className="text-[10px] text-[#B9B9C0]">امتیاز سفیر</p>
              <p className="text-sm font-extrabold text-[#F5B544] mt-1 tabular-nums">
                {referralInfo.points}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              readOnly
              value={referralInfo.referralUrl}
              dir="ltr"
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-[#0A0A0C] border border-[#2A2A30] text-[11px] text-[#B9B9C0] font-mono outline-none"
            />
            <button
              type="button"
              onClick={handleCopyReferral}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold transition cursor-pointer shrink-0"
            >
              {copiedRef ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedRef ? 'کپی شد' : 'کپی لینک دعوت'}</span>
            </button>
          </div>
        </div>
      )}

      <StreakProfileCard
        streak={streak}
        onBuyFreeze={onBuyFreeze}
        isBuyingFreeze={isBuyingFreeze}
        onOpenShare={onOpenShare}
      />

      <ProgressReport history={history} onClearHistory={onClearHistory} />

      <AvatarShareModal
        avatar={sharingAvatar}
        displayName={displayName || user.displayName}
        specialtyLabel={SPECIALTY_LABELS[specialty]}
        xp={streak.xp}
        currentStreak={streak.currentStreak}
        userId={user.id}
        onClose={() => setSharingAvatar(null)}
      />
    </div>
  );
}
