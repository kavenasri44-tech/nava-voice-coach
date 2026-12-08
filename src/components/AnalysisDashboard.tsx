import React, { useState } from 'react';
import { AnalysisResult } from '../types';
import { Trophy, Check, ArrowRight, Activity, Flame, Music, HelpCircle, Volume2, Star, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { CORNER_WEEP_EXERCISES } from '../data';

interface AnalysisDashboardProps {
  analysis: AnalysisResult;
  isLoading: boolean;
  practiceTextTitle?: string;
  onRetake: () => void;
}

export default function AnalysisDashboard({ analysis, isLoading, practiceTextTitle, onRetake }: AnalysisDashboardProps) {
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);

  if (isLoading) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl flex flex-col items-center justify-center text-center space-y-6 min-h-[400px]">
        {/* Futuristic Radar Pulse */}
        <div className="relative flex items-center justify-center">
          <div className="w-16 h-16 bg-amber-500/20 rounded-full animate-ping absolute"></div>
          <div className="w-12 h-12 bg-indigo-500/20 rounded-full animate-pulse absolute"></div>
          <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center relative">
            <Activity className="w-4 h-4 text-slate-950 animate-bounce" />
          </div>
        </div>
        
        <div className="space-y-2">
          <h4 className="text-base font-bold text-slate-200">کمی شکیبا باشید...</h4>
          <p className="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
            هوش مصنوعی صوت شما را تحلیل می‌کند. تُن، گام، ریتم و آکسان‌گذاری بررسی می‌شوند تا راه‌حل‌های بهبود کیفیت تارهای صوتی آماده شوند.
          </p>
        </div>

        {/* Dynamic Loading Tips */}
        <div className="bg-slate-950 px-4 py-3 rounded-xl border border-slate-800/60 max-w-sm text-right">
          <span className="text-[10px] uppercase tracking-wider font-mono text-amber-500 font-bold block mb-1">💡 فوت کوزه‌گری مربی:</span>
          <p className="text-xs text-slate-400 leading-relaxed">
            قبل از خواندن شعر سنتی یا دکله، همواره فک پایینی خود را ماساژ دهید تا از تنش صدا کاسته شده و رزونانس بهتری داشته باشید.
          </p>
        </div>
      </div>
    );
  }

  const toggleStep = (idx: number) => {
    if (completedSteps.includes(idx)) {
      setCompletedSteps(completedSteps.filter(s => s !== idx));
    } else {
      setCompletedSteps([...completedSteps, idx]);
    }
  };

  const getMetricColor = (val: number) => {
    if (val >= 80) return 'stroke-emerald-500 text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
    if (val >= 60) return 'stroke-amber-500 text-amber-400 bg-amber-500/10 border-amber-500/20';
    return 'stroke-rose-500 text-rose-400 bg-rose-500/10 border-rose-500/20';
  };

  const getPercentageDash = (val: number) => {
    const radius = 30;
    const circ = 2 * Math.PI * radius;
    return `${(val / 100) * circ} ${circ}`;
  };

  // Convert scores to list
  const metrics = [
    { title: 'کنترل زیروبم و گام (Pitch)', value: analysis.score_pitch, desc: 'پایداری طنین صوتی، تحریرها و هماهنگی با گام موسیقی.' },
    { title: 'سرعت و ریتم کلام (Pacing)', value: analysis.score_pacing, desc: 'فواصل مکث، تنظیم تنفس ریتمیک، و دوری از عجله یا تپق.' },
    { title: 'وضوح و تلفظ کلمات (Articulation)', value: analysis.score_articulation, desc: 'تلفظ قرص و محکم صامت‌ها و باز شدن کامل فضا دهان.' },
    { title: 'بیان احساس و فضا (Emotion)', value: analysis.score_emotion, desc: 'میزان عمق بخشیدن احساسی متناسب با تم شعر یا گویندگی.' }
  ];

  return (
    <div id="analysis-dashboard-root" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      
      {/* LEFT COLUMN: Overview Circular score and stats */}
      <div className="lg:col-span-1 flex flex-col space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl relative overflow-hidden flex flex-col items-center">
          <div className="absolute top-0 left-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl"></div>
          
          <span className="text-[10px] font-mono font-bold uppercase tracking-wider bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 px-3 py-1 rounded-full mb-4">
            نتیجه رنکینگ کلی صدا
          </span>

          {/* 3D-like Large Circular Progress Gauge */}
          <div className="relative w-36 h-36 flex items-center justify-center">
            <svg className="w-full h-full transform -rotate-90">
              {/* Background trace ring */}
              <circle cx="72" cy="72" r="60" stroke="#1e293b" strokeWidth="10" fill="transparent" />
              {/* Score filling tracer ring */}
              <circle 
                cx="72" cy="72" r="60" 
                stroke={analysis.score_overall >= 80 ? '#10b981' : analysis.score_overall >= 60 ? '#f59e0b' : '#ef4444'} 
                strokeWidth="10" 
                fill="transparent" 
                strokeDasharray={2 * Math.PI * 60}
                strokeDashoffset={(2 * Math.PI * 60) * (1 - analysis.score_overall / 100)}
                strokeLinecap="round"
                className="transition-all duration-1000 ease-out"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center">
              <span className="text-4xl font-black text-slate-100">{analysis.score_overall}</span>
              <span className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">امتیاز نهایی</span>
            </div>
          </div>

          <div className="text-center mt-4">
            <h4 className="text-sm font-bold text-slate-200">
              {analysis.score_overall >= 80 ? 'بسیار رسا و ایده آل 🌟' : analysis.score_overall >= 60 ? 'آماده برای تکامل و پیشرفت 👍' : 'نیاز به تمرین‌ و گرم کردن جدی  🎤'}
            </h4>
            {practiceTextTitle && (
              <p className="text-xs text-slate-400 mt-1">متن سنجیده شده: <span className="font-semibold text-amber-500">{practiceTextTitle}</span></p>
            )}
          </div>

          {/* Miniature Metrics Table inside sidebar */}
          <div className="grid grid-cols-2 gap-3 w-full mt-6 border-t border-slate-800/60 pt-6">
            {metrics.map((m, idx) => (
              <div key={idx} className="bg-slate-950/40 p-3 rounded-xl border border-slate-800/40 text-center">
                <span className="text-[10px] text-slate-400 block mb-1 truncate">{m.title.split(' ')[2] || m.title}</span>
                <span className={`text-base font-bold ${getMetricColor(m.value).split(' ')[1]}`}>{m.value}%</span>
              </div>
            ))}
          </div>

          <button
            onClick={onRetake}
            className="w-full mt-6 bg-slate-800 hover:bg-slate-700 text-slate-200 py-2.5 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1.5 space-x-reverse"
          >
            <span>ضبط و ارزیابی مجدد</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Transcribed text box */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl">
          <h4 className="text-sm font-bold text-slate-200 mb-3 flex items-center space-x-1.5 space-x-reverse">
            <Volume2 className="w-4 h-4 text-amber-500" />
            <span>متن پیاده شده از صدای شما:</span>
          </h4>
          <div className="bg-slate-950/80 p-3 rounded-lg border border-slate-900 text-xs text-slate-300 leading-relaxed text-right min-h-[60px]">
            {analysis.transcription ? `« ${analysis.transcription} »` : 'هیچ صدایی غیراز نویز محیطی ضبط نگردید یا هوش مصنوعی موفق به استخراج کلمات نشد.'}
          </div>
        </div>
      </div>

      {/* MIDDLE & RIGHT COLUMNS: Detailed coaching & action plan */}
      <div className="lg:col-span-2 flex flex-col space-y-6">
        
        {/* Core Review Card */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col space-y-6">
          
          <div>
            <h3 className="text-lg font-bold text-slate-100 flex items-center space-x-2 space-x-reverse">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <span>آنالیز و ارزیابی تخصصی هوش مصنوعی:</span>
            </h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed text-right whitespace-pre-line bg-slate-950/30 border border-slate-950/50 p-4 rounded-xl">
              {analysis.feedback_farsi}
            </p>
          </div>

          {/* Strengths and areas to improve */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            
            {/* Strengths */}
            <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-xl p-4">
              <h4 className="text-xs font-bold text-emerald-400 mb-3 flex items-center space-x-1.5 space-x-reverse">
                <Check className="w-4 h-4 text-emerald-400 bg-emerald-400/10 rounded-full p-0.5" />
                <span>نقاط قوت بیان صوتی شما</span>
              </h4>
              <ul className="space-y-2">
                {analysis.strengths.map((str, idx) => (
                  <li key={idx} className="text-xs text-emerald-300/80 text-right flex items-start space-x-1.5 space-x-reverse">
                    <span className="text-emerald-500 mt-0.5 text-[8px]">●</span>
                    <span>{str}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Areas of improvement */}
            <div className="bg-amber-500/5 border border-amber-500/10 rounded-xl p-4">
              <h4 className="text-xs font-bold text-amber-400 mb-3 flex items-center space-x-1.5 space-x-reverse">
                <Flame className="w-4 h-4 text-amber-400 bg-amber-400/10 rounded-full p-0.5" />
                <span>فرصت‌های پولیش و ارتقا (نقاط ضعف)</span>
              </h4>
              <ul className="space-y-2">
                {analysis.weaknesses.map((weak, idx) => (
                  <li key={idx} className="text-xs text-amber-300/80 text-right flex items-start space-x-1.5 space-x-reverse">
                    <span className="text-amber-500 mt-0.5 text-[8px]">●</span>
                    <span>{weak}</span>
                  </li>
                ))}
              </ul>
            </div>

          </div>

          {/* Interactive Step-by-Step Training Schedule */}
          <div className="border-t border-slate-800/80 pt-6">
            <h4 className="text-sm font-bold text-slate-200 mb-3 flex items-center space-x-2 space-x-reverse">
              <Star className="w-4 h-4 text-amber-500" />
              <span>پلان گام‌به‌گام مربی صوتی برای رسیدن به صدای ایده آل:</span>
            </h4>
            <p className="text-xs text-slate-400 mb-4 text-right">
              تمرین‌های زیر توسط مدل هوشمند متناسب با اشتباهات صوتی ضبط قبل استخراج شده‌اند. پس از انجام هر تمرین تیک بزنید تا آماده تمرین صوتی بعد شوید:
            </p>

            <div className="space-y-3">
              {analysis.step_by_step_exercises.map((exe, idx) => {
                const isDone = completedSteps.includes(idx);
                return (
                  <div 
                    key={idx}
                    onClick={() => toggleStep(idx)}
                    className={`cursor-pointer border p-3.5 rounded-xl transition flex items-start space-x-3 space-x-reverse text-right ${
                      isDone 
                        ? 'bg-indigo-500/5 border-indigo-500/30 text-indigo-200/60' 
                        : 'bg-slate-950/50 border-slate-800 hover:border-slate-700 text-slate-200'
                    }`}
                  >
                    <div className={`mt-0.5 w-4 h-4 rounded-md border flex items-center justify-center flex-shrink-0 ${
                      isDone ? 'bg-indigo-500 border-indigo-500' : 'border-slate-600'
                    }`}>
                      {isDone && <Check className="w-3 h-3 text-slate-900 stroke-[3px]" />}
                    </div>
                    
                    <div className="space-y-1">
                      <span className={`text-xs font-mono font-bold tracking-wider ${isDone ? 'text-indigo-400/50 line-through' : 'text-indigo-400'}`}>
                        گام {idx + 1}:
                      </span>
                      <p className={`text-xs leading-relaxed ${isDone ? 'line-through text-slate-500' : 'text-slate-300'}`}>
                        {exe}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {completedSteps.length === analysis.step_by_step_exercises.length && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-4 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs rounded-xl flex items-center space-x-2 space-x-reverse justify-center"
              >
                <Trophy className="w-4 h-4 text-amber-500" />
                <span>با آفرین کات! شما تمام مراحل تمرین صوتی خود را به پایان بردید. هم اکنون مجدداً ضبط کرده تا کیفیت خود را بسنجید!</span>
              </motion.div>
            )}
          </div>

        </div>

      </div>

    </div>
  );
}
