import React, { useState } from 'react';
import { AnalysisResult, PracticeText, RadioBroadcastTrack } from '../types';
import {
  Trophy,
  Check,
  ArrowRight,
  Activity,
  Flame,
  Volume2,
  Star,
  Sparkles,
  Radio,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon,
} from 'lucide-react';
import { motion } from 'motion/react';
import RadioCardModal from './RadioCardModal';
import { RadioCardPayload } from '../utils/radioCardGenerator';
import { preparePodcastCompatibleAudio } from '../utils/audioExport';

interface RecordingPayload {
  base64Audio: string;
  mimeType: string;
  durationSeconds: number;
}

interface AnalysisDashboardProps {
  analysis: AnalysisResult;
  isLoading: boolean;
  selectedText?: PracticeText | null;
  recording?: RecordingPayload | null;
  defaultPerformerName?: string;
  userToken?: string | null;
  onRadioSubmitted?: (track: RadioBroadcastTrack) => void;
  onRetake: () => void;
  onOpenRadio?: () => void;
}

export default function AnalysisDashboard({
  analysis,
  isLoading,
  selectedText,
  recording,
  defaultPerformerName = '',
  userToken = null,
  onRadioSubmitted,
  onRetake,
  onOpenRadio,
}: AnalysisDashboardProps) {
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [performerName, setPerformerName] = useState(defaultPerformerName);
  const [isSubmittingRadio, setIsSubmittingRadio] = useState(false);
  const [radioSubmitError, setRadioSubmitError] = useState<string | null>(null);
  const [submittedTrack, setSubmittedTrack] = useState<RadioBroadcastTrack | null>(null);
  const [cardPayload, setCardPayload] = useState<RadioCardPayload | null>(null);

  if (isLoading) {
    return (
      <div className="bg-[#17171B] border border-white/10 rounded-2xl p-8 flex flex-col items-center justify-center text-center space-y-6 min-h-[400px]">
        <div className="relative flex items-center justify-center">
          <div className="w-16 h-16 bg-[#F5B544]/20 rounded-full animate-ping absolute"></div>
          <div className="w-12 h-12 bg-[#F5B544]/30 rounded-full absolute"></div>
          <div className="w-8 h-8 bg-[#F5B544] rounded-full flex items-center justify-center relative">
            <Activity className="w-4 h-4 text-white animate-bounce" />
          </div>
        </div>

        <div className="space-y-2">
          <h4 className="text-base font-bold text-white">کمی شکیبا باشید...</h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
            هوش مصنوعی صوت شما را تحلیل می‌کند. تُن، گام، ریتم و آکسان‌گذاری بررسی می‌شوند تا راه‌حل‌های بهبود کیفیت تارهای صوتی آماده شوند.
          </p>
        </div>

        <div className="bg-[#101013] px-4 py-3 rounded-xl border border-white/10 max-w-sm text-right">
          <span className="text-[11px] font-bold text-[#FFD9A0] block mb-1">نکته مربی:</span>
          <p className="text-xs text-slate-400 leading-relaxed">
            قبل از خواندن شعر سنتی یا دکلمه، همواره فک پایینی خود را ماساژ دهید تا از تنش صدا کاسته شده و رزونانس بهتری داشته باشید.
          </p>
        </div>
      </div>
    );
  }

  const toggleStep = (idx: number) => {
    if (completedSteps.includes(idx)) {
      setCompletedSteps(completedSteps.filter((s) => s !== idx));
    } else {
      setCompletedSteps([...completedSteps, idx]);
    }
  };

  const getMetricColor = (val: number) => {
    if (val >= 80) return 'text-emerald-400';
    if (val >= 60) return 'text-amber-400';
    return 'text-rose-400';
  };

  const handleSubmitToRadio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!analysis.radioEligibilityToken || !recording || isSubmittingRadio || submittedTrack) return;

    const trimmed = performerName.trim();
    if (trimmed.length < 2) {
      setRadioSubmitError('لطفاً نام هنری یا نام و شهر خود را (حداقل ۲ حرف) وارد کنید.');
      return;
    }

    setIsSubmittingRadio(true);
    setRadioSubmitError(null);

    try {
      const preparedAudio = await preparePodcastCompatibleAudio(
        recording.base64Audio,
        recording.mimeType,
        recording.durationSeconds
      );
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (userToken) {
        headers.Authorization = `Bearer ${userToken}`;
      }
      const response = await fetch('/api/radio/submit', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          performerName: trimmed,
          base64Audio: preparedAudio.base64Audio,
          mimeType: preparedAudio.mimeType,
          radioEligibilityToken: analysis.radioEligibilityToken,
        }),
      });

      const data = (await response.json()) as { track?: RadioBroadcastTrack; error?: string };
      if (!response.ok || !data.track) {
        throw new Error(data.error || 'خطا در ثبت اثر در صف پخش رادیو.');
      }

      setSubmittedTrack(data.track);
      onRadioSubmitted?.(data.track);
    } catch (err: unknown) {
      setRadioSubmitError(err instanceof Error ? err.message : 'خطا در ارسال به رادیو نوا.');
    } finally {
      setIsSubmittingRadio(false);
    }
  };

  const isInstrumentMode = selectedText?.category === 'instrument';

  const metrics = isInstrumentMode
    ? [
        { title: 'کوک و فواصل', value: analysis.score_pitch },
        { title: 'ریتم و تمپو', value: analysis.score_pacing },
        { title: 'تکنیک نوازندگی', value: analysis.score_articulation },
        { title: 'حس و دینامیک', value: analysis.score_emotion },
      ]
    : [
        { title: 'گام و زیروبم', value: analysis.score_pitch },
        { title: 'ریتم و سرعت', value: analysis.score_pacing },
        { title: 'وضوح و تلفظ', value: analysis.score_articulation },
        { title: 'احساس و طنین', value: analysis.score_emotion },
      ];

  const durationSeconds = recording?.durationSeconds ?? 0;

  return (
    <div id="analysis-dashboard-root" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <RadioCardModal payload={cardPayload} onClose={() => setCardPayload(null)} />

      {/* LEFT COLUMN: Overview Circular score and stats */}
      <div className="lg:col-span-1 flex flex-col space-y-6">
        <div className="bg-[#17171B] border border-white/10 rounded-2xl p-6 relative overflow-hidden flex flex-col items-center">
          <span className="text-xs font-semibold text-[#FFD9A0] mb-4">
            {isInstrumentMode ? 'نتیجه ارزیابی تخصصی نوازندگی' : 'نتیجه ارزیابی کلی صدا'}
          </span>

          <div className="relative w-36 h-36 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              <circle cx="72" cy="72" r="60" stroke="#26262C" strokeWidth="10" fill="transparent" />
              <circle
                cx="72"
                cy="72"
                r="60"
                stroke={
                  analysis.score_overall >= 80
                    ? '#10b981'
                    : analysis.score_overall >= 60
                      ? '#f59e0b'
                      : '#ef4444'
                }
                strokeWidth="10"
                fill="transparent"
                strokeDasharray={2 * Math.PI * 60}
                strokeDashoffset={2 * Math.PI * 60 * (1 - analysis.score_overall / 100)}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-out"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-4xl font-black text-white tabular-nums">{analysis.score_overall}</span>
              <span className="text-[11px] text-slate-400 mt-0.5">امتیاز نهایی</span>
            </div>
          </div>

          <div className="text-center mt-4">
            <h4 className="text-sm font-bold text-white">
              {analysis.score_overall >= 90
                ? 'درخشش استودیویی و آماده پخش!'
                : analysis.score_overall >= 80
                  ? 'بسیار رسا و ایده‌آل'
                  : analysis.score_overall >= 60
                    ? 'آماده برای تکامل و پیشرفت'
                    : 'نیازمند تمرین و گرم‌کردن صدا'}
            </h4>
            {selectedText?.title && (
              <p className="text-xs text-slate-400 mt-1">
                متن: <span className="font-semibold text-[#FFD9A0]">{selectedText.title}</span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 w-full mt-6 border-t border-white/10 pt-5">
            {metrics.map((m, idx) => (
              <div key={idx} className="bg-[#101013] p-3 rounded-xl border border-white/10 text-center">
                <span className="text-[11px] text-slate-400 block mb-1 truncate">{m.title}</span>
                <span className={`text-base font-bold tabular-nums ${getMetricColor(m.value)}`}>
                  {m.value}%
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={onRetake}
            className="w-full mt-5 bg-[#101013] hover:bg-white/5 border border-white/15 text-white py-2.5 rounded-full text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span>ضبط و ارزیابی مجدد</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-[#17171B] border border-white/10 rounded-2xl p-5">
          <h4 className="text-sm font-bold text-white mb-3 flex items-center gap-1.5">
            <Volume2 className="w-4 h-4 text-[#FFD9A0]" />
            <span>
              {isInstrumentMode ? 'گزارش شنیداری ساز از اجرا:' : 'متن پیاده‌شده از صدای شما:'}
            </span>
          </h4>
          <div className="bg-[#101013] p-3.5 rounded-xl border border-white/10 text-xs text-slate-300 leading-relaxed text-right min-h-[60px]">
            {analysis.transcription
              ? `« ${analysis.transcription} »`
              : isInstrumentMode
                ? 'صدای ساز واضحی در فایل تشخیص داده نشد.'
                : 'کلمه‌ای از روی ضبط استخراج نشد.'}
          </div>
        </div>
      </div>

      {/* RIGHT COLUMNS: Radio Qualification Card + Detailed coaching & action plan */}
      <div className="lg:col-span-2 flex flex-col space-y-6">
        {analysis.radioEligibilityToken && recording ? (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-[#231538] to-[#17171B] border border-[#F5B544]/60 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3 text-right">
                <div className="w-11 h-11 rounded-xl bg-[#F5B544] text-[#0A0A0C] flex items-center justify-center shrink-0">
                  <Radio className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm sm:text-base font-extrabold text-white">
                    تبریک! اثر شما با امتیاز {analysis.score_overall}% واجد شرایط پخش در رادیو نوا شد
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    برای ارسال این اجرا به صف بررسی و پخش «رادیو نوا»، نام هنری یا نام و شهر خود را ثبت کنید (پس از تایید ادمین منتشر می‌شود):
                  </p>
                </div>
              </div>
            </div>

            {submittedTrack ? (
              <div className="bg-[#101013] border border-emerald-500/40 rounded-xl p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    اثر شما با نام «{submittedTrack.performerName}» ثبت شد و پس از تایید ادمین در رادیو نوا منتشر خواهد شد.
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setCardPayload({
                        id: submittedTrack.id,
                        performerName: submittedTrack.performerName,
                        title: submittedTrack.title,
                        author: submittedTrack.author,
                        farsiCategory: submittedTrack.farsiCategory,
                        scoreOverall: submittedTrack.scoreOverall,
                      })
                    }
                    className="px-4 py-2 rounded-full bg-[#229ED9] hover:bg-[#1D8EC4] text-white text-xs font-bold transition flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ImageIcon className="w-4 h-4" />
                    <span>کارت گرافیکی و ارسال به تلگرام</span>
                  </button>

                  {onOpenRadio && (
                    <button
                      type="button"
                      onClick={onOpenRadio}
                      className="px-5 py-2 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      شنیدن در رادیو نوا
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitToRadio} className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={performerName}
                  onChange={(e) => setPerformerName(e.target.value)}
                  maxLength={60}
                  placeholder="نام و نام‌خانوادگی یا نام هنری (مثلاً: سارا رجبی - شیراز)"
                  className="flex-1 bg-[#101013] border border-white/15 focus:border-[#F5B544] rounded-full px-4 py-2.5 text-xs text-white placeholder-slate-500 outline-none"
                />
                <button
                  type="submit"
                  disabled={isSubmittingRadio}
                  className="px-6 py-2.5 rounded-full bg-[#F5B544] hover:bg-[#D99A2B] disabled:opacity-50 text-[#0A0A0C] text-xs font-bold transition flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isSubmittingRadio ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>در حال ثبت...</span>
                    </>
                  ) : (
                    <>
                      <Radio className="w-4 h-4" />
                      <span>ثبت در نوبت پخش رادیو</span>
                    </>
                  )}
                </button>
              </form>
            )}

            {radioSubmitError && (
              <div className="flex items-center gap-1.5 text-xs text-rose-300">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{radioSubmitError}</span>
              </div>
            )}
          </motion.div>
        ) : analysis.score_overall >= 90 ? (
          <div className="bg-[#17171B] border border-[#F5B544]/30 rounded-2xl p-4 text-xs text-slate-300 flex items-center gap-2.5">
            <Radio className="w-4 h-4 text-[#FFD9A0] shrink-0" />
            <span>
              {!analysis.radioEligible
                ? 'امتیاز عالی! برای قرار گرفتن در نوبت پخش رادیو نوا، یکی از متون شعر و آواز (دارای نشان رادیو +۹۰)، تک‌نوازی ساز یا شعر دلخواه ادبی خود را انتخاب و اجرا کنید.'
                : selectedText?.isCustom && analysis.literary_authentic === false
                  ? 'امتیاز بالای ۹۰ کسب شد، اما متن واردشده به‌عنوان شعر یا متن ادبی مناسب پخش رادیو تایید نشد.'
                  : analysis.text_match_ok === false
                    ? isInstrumentMode
                      ? 'امتیاز بالای ۹۰ کسب شد، اما سیگنال یا جمله‌بندی ساز به‌صورت شفاف تایید نشد. لطفاً نزدیک‌تر به میکروفون بنوازید.'
                      : 'امتیاز بالای ۹۰ کسب شد، اما تطابق کامل با متن شعر انتخابی تایید نشد. لطفاً کل شعر را شفاف بخوانید تا وارد صف رادیو شوید.'
                    : durationSeconds < 8
                      ? `امتیاز بالای ۹۰ کسب شد! برای ورود به نوبت پخش رادیو نوا، حداقل ۸ ثانیه ضبط کنید (مدت این ضبط: ${durationSeconds} ثانیه).`
                      : 'برای ورود به صف رادیو نوا دوباره امتحان کنید.'}
            </span>
          </div>
        ) : null}

        {/* Core Review Card */}
        <div className="bg-[#17171B] border border-white/10 rounded-2xl p-6 flex flex-col space-y-6">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#FFD9A0]" />
              <span>آنالیز و ارزیابی تخصصی مربی:</span>
            </h3>
            <p className="text-xs text-slate-300 mt-3 leading-relaxed text-right whitespace-pre-line bg-[#101013] border border-white/10 p-4 rounded-xl">
              {analysis.feedback_farsi}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-xl p-4">
              <h4 className="text-xs font-bold text-emerald-400 mb-3 flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-400" />
                <span>نقاط قوت بیان صوتی شما</span>
              </h4>
              <ul className="space-y-2">
                {analysis.strengths.map((str, idx) => (
                  <li key={idx} className="text-xs text-emerald-200/90 text-right flex items-start gap-2">
                    <span className="text-emerald-400 mt-1 text-[8px]">●</span>
                    <span>{str}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4">
              <h4 className="text-xs font-bold text-amber-400 mb-3 flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-400" />
                <span>فرصت‌های ارتقا</span>
              </h4>
              <ul className="space-y-2">
                {analysis.weaknesses.map((weak, idx) => (
                  <li key={idx} className="text-xs text-amber-200/90 text-right flex items-start gap-2">
                    <span className="text-amber-400 mt-1 text-[8px]">●</span>
                    <span>{weak}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="border-t border-white/10 pt-5">
            <h4 className="text-sm font-bold text-white mb-2 flex items-center gap-2">
              <Star className="w-4 h-4 text-[#FFD9A0]" />
              <span>برنامه گام‌به‌گام مربی برای تمرین بعدی:</span>
            </h4>
            <p className="text-xs text-slate-400 mb-4 text-right">
              تمرین‌های زیر متناسب با همین اجرا استخراج شده‌اند؛ پس از انجام هر گام تیک بزنید:
            </p>

            <div className="space-y-3">
              {analysis.step_by_step_exercises.map((exe, idx) => {
                const isDone = completedSteps.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => toggleStep(idx)}
                    className={`w-full cursor-pointer border p-3.5 rounded-xl transition flex items-start gap-3 text-right ${
                      isDone
                        ? 'bg-[#F5B544]/10 border-[#F5B544]/40 text-slate-400'
                        : 'bg-[#101013] border-white/10 hover:border-white/25 text-slate-200'
                    }`}
                  >
                    <div
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                        isDone ? 'bg-[#F5B544] border-[#F5B544]' : 'border-slate-500'
                      }`}
                    >
                      {isDone && <Check className="w-3 h-3 text-white stroke-[3px]" />}
                    </div>

                    <div className="space-y-1">
                      <span
                        className={`text-xs font-bold block ${
                          isDone ? 'text-[#FFD9A0]/60 line-through' : 'text-[#FFD9A0]'
                        }`}
                      >
                        گام {idx + 1}:
                      </span>
                      <p className={`text-xs leading-relaxed ${isDone ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                        {exe}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {completedSteps.length === analysis.step_by_step_exercises.length && (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-4 p-4 bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 text-xs rounded-xl flex items-center gap-2 justify-center"
              >
                <Trophy className="w-4 h-4 text-emerald-400" />
                <span>آفرین! تمام تمرین‌های این مرحله را انجام دادید؛ می‌توانید مجدداً ضبط و امتیاز خود را بسنجید.</span>
              </motion.div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
