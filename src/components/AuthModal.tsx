import React, { useState } from 'react';
import { X, UserPlus, LogIn, Mail, Phone, Lock, User, Music2, Loader2, AlertCircle } from 'lucide-react';
import { AnalysisHistoryEntry, RadioBroadcastTrack, UserProfile, UserSpecialty } from '../types';
import { UserStreakState } from '../../shared/streak';

export interface AuthSuccessPayload {
  token: string;
  user: UserProfile;
  history: AnalysisHistoryEntry[];
  radioTracks: RadioBroadcastTrack[];
  streak?: UserStreakState;
}

interface AuthModalProps {
  isOpen: boolean;
  initialMode?: 'login' | 'register';
  guestStreak?: UserStreakState | null;
  onClose: () => void;
  onAuthSuccess: (payload: AuthSuccessPayload) => void;
}

const SPECIALTY_OPTIONS: Array<{ value: UserSpecialty; label: string }> = [
  { value: 'all', label: 'همه بخش‌ها (آواز، بیان و ساز)' },
  { value: 'singing', label: 'خوانندگی و آواز' },
  { value: 'voiceover', label: 'گویندگی، دکلمه و فن بیان' },
  { value: 'instrument', label: 'نوازندگی ساز و موسیقی' },
];

export default function AuthModal({
  isOpen,
  initialMode = 'register',
  guestStreak = null,
  onClose,
  onAuthSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [specialty, setSpecialty] = useState<UserSpecialty>('all');
  const [favoriteInstrument, setFavoriteInstrument] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);
    setIsSubmitting(true);

    try {
      if (mode === 'register') {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            displayName: displayName.trim(),
            email: email.trim() || undefined,
            phone: phone.trim() || undefined,
            password,
            specialty,
            favoriteInstrument: favoriteInstrument.trim(),
            ...(guestStreak && guestStreak.xp > 0 ? { guestStreak } : {}),
          }),
        });
        const data = (await res.json()) as Partial<AuthSuccessPayload> & { error?: string };
        if (!res.ok || !data.token || !data.user) {
          throw new Error(data.error || 'خطا در ایجاد حساب کاربری.');
        }
        onAuthSuccess({
          token: data.token,
          user: data.user,
          history: Array.isArray(data.history) ? data.history : [],
          radioTracks: Array.isArray(data.radioTracks) ? data.radioTracks : [],
          streak: data.streak,
        });
        onClose();
      } else {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            identifier: loginIdentifier.trim(),
            password,
          }),
        });
        const data = (await res.json()) as Partial<AuthSuccessPayload> & { error?: string };
        if (!res.ok || !data.token || !data.user) {
          throw new Error(data.error || 'ایمیل/شماره تماس یا رمز عبور نادرست است.');
        }
        onAuthSuccess({
          token: data.token,
          user: data.user,
          history: Array.isArray(data.history) ? data.history : [],
          radioTracks: Array.isArray(data.radioTracks) ? data.radioTracks : [],
          streak: data.streak,
        });
        onClose();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطا در ارتباط با سرور.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="حساب کاربری نوا"
    >
      <div className="w-full max-w-md bg-[#17171B] border border-white/15 rounded-2xl p-6 space-y-5 shadow-2xl text-right max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="space-y-0.5">
            <h3 className="text-base font-extrabold text-white">حساب هنرجو و پروفایل نوا</h3>
            <p className="text-[11px] text-slate-400">ذخیره کارنامه پیشرفت و پیگیری آثار ارسالی به رادیو</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن"
            className="w-8 h-8 rounded-full bg-[#101013] border border-white/10 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-[#101013] p-1 rounded-full border border-white/10 text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`py-2 rounded-full flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === 'register' ? 'bg-[#F5B544] text-[#0A0A0C]' : 'text-slate-400 hover:text-[#0A0A0C]'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>ثبت‌نام</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`py-2 rounded-full flex items-center justify-center gap-1.5 transition cursor-pointer ${
              mode === 'login' ? 'bg-[#F5B544] text-[#0A0A0C]' : 'text-slate-400 hover:text-[#0A0A0C]'
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>ورود</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' ? (
            <>
              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">نام یا نام هنری *</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="مثلاً: سارا محمدی یا آرش (تهران)"
                    className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl pr-9 pl-3 py-2 text-xs text-white outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">ایمیل (یا تلفن پایین)</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
                    <input
                      type="email"
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl pr-9 pl-3 py-2 text-xs text-white outline-none text-left"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-slate-300 block mb-1">شماره همراه (اختیاری)</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
                    <input
                      type="tel"
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="09123456789"
                      className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl pr-9 pl-3 py-2 text-xs text-white outline-none text-left font-mono"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">حوزه تمرکز هنری</label>
                <select
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value as UserSpecialty)}
                  className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl px-3 py-2 text-xs text-white outline-none"
                >
                  {SPECIALTY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-slate-300 block mb-1">ساز یا سبک محبوب (اختیاری)</label>
                <div className="relative">
                  <Music2 className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
                  <input
                    type="text"
                    maxLength={60}
                    value={favoriteInstrument}
                    onChange={(e) => setFavoriteInstrument(e.target.value)}
                    placeholder="مثلاً: سه‌تار، آواز سنتی، پیانو، گویندگی..."
                    className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl pr-9 pl-3 py-2 text-xs text-white outline-none"
                  />
                </div>
              </div>
            </>
          ) : (
            <div>
              <label className="text-[11px] font-semibold text-slate-300 block mb-1">ایمیل یا شماره موبایل *</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="name@example.com یا 0912..."
                  className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl pr-9 pl-3 py-2 text-xs text-white outline-none text-left"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-[11px] font-semibold text-slate-300 block mb-1">رمز عبور (حداقل ۸ کاراکتر) *</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute right-3 top-2.5" />
              <input
                type="password"
                required
                minLength={8}
                maxLength={128}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-xl pr-9 pl-3 py-2 text-xs text-white outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/30 rounded-xl p-3 text-xs text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-2.5 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] disabled:opacity-60 text-[#0A0A0C] text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
          >
            {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : mode === 'register' ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
            <span>{mode === 'register' ? 'ساخت پروفایل و ورود به نوا' : 'ورود به پروفایل'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
