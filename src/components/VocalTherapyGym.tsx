import React, { useState, useEffect, useRef } from 'react';
import { Wind, Play, Pause, RefreshCw, Sparkles, HeartPulse, HelpCircle, Activity, Info, VolumeX, Volume2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type BreathPhase = 'inhale' | 'hold' | 'exhale' | 'recover' | 'idle';

export default function VocalTherapyGym() {
  const [phase, setPhase] = useState<BreathPhase>('idle');
  const [isActive, setIsActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [rounds, setRounds] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedEx, setSelectedEx] = useState<'calm' | 'power' | 'stamina'>('calm');

  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Exercise definitions
  const exercises = {
    calm: {
      title: 'تنفس آرامش‌بخش دیافراگمی (۴-۴-۴)',
      desc: 'بسیار تایید شده توسط سیمین آوا کمال آرام‌سازی تنش‌های عصبی دور گلو و شل کردن فک پایینی.',
      inhale: 4,
      hold: 4,
      exhale: 4,
      recover: 2,
    },
    power: {
      title: 'افزایش حجم هوای حنجره (سریع و عمیق ۲-۴-۶)',
      desc: 'مناسب برای تمرین خوانندگان آواز سنتی (استاد پرواز) جهت اجرای تحریرهای طولانی و چپ‌کوک.',
      inhale: 2,
      hold: 4,
      exhale: 6,
      recover: 1,
    },
    stamina: {
      title: 'تمرین استقامت و حبس نفس (۵-۷-۴)',
      desc: 'بهینه‌سازی تارهای صوتی و ایجاد سد هوایی در سینه برای خوانش بی‌وقفه در پادکست‌های انگیزشی طنین‌انداز.',
      inhale: 5,
      hold: 7,
      exhale: 4,
      recover: 3,
    }
  };

  const currentEx = exercises[selectedEx];

  // Sound generator
  const playSoundForPhase = (currentPhase: BreathPhase) => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      if (currentPhase === 'inhale') {
        osc.frequency.setValueAtTime(320, ctx.currentTime); // Soft rising pitch
        osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.5);
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      } else if (currentPhase === 'hold') {
        osc.frequency.setValueAtTime(440, ctx.currentTime); // Flat tone
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      } else if (currentPhase === 'exhale') {
        osc.frequency.setValueAtTime(440, ctx.currentTime); // Falling sound
        osc.frequency.exponentialRampToValueAtTime(280, ctx.currentTime + 0.5);
        gain.gain.setValueAtTime(0.05, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      } else {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        gain.gain.setValueAtTime(0.04, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      }

      osc.start();
      osc.stop(ctx.currentTime + 0.6);
    } catch (e) {
      console.warn("WebAudio API not allowed until user interaction", e);
    }
  };

  // State machine loop for breathing
  useEffect(() => {
    if (!isActive) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    playSoundForPhase(phase);

    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          // Transition to next phase
          let nextPhase: BreathPhase = 'idle';
          let nextTime = 4;

          if (phase === 'idle' || phase === 'recover') {
            nextPhase = 'inhale';
            nextTime = currentEx.inhale;
          } else if (phase === 'inhale') {
            nextPhase = 'hold';
            nextTime = currentEx.hold;
          } else if (phase === 'hold') {
            nextPhase = 'exhale';
            nextTime = currentEx.exhale;
          } else if (phase === 'exhale') {
            nextPhase = 'recover';
            nextTime = currentEx.recover;
            setRounds((r) => r + 1);
          }

          playSoundForPhase(nextPhase);
          setPhase(nextPhase);
          return nextTime;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isActive, phase, selectedEx]);

  const handleStart = () => {
    if (!isActive) {
      setPhase('inhale');
      setSecondsLeft(currentEx.inhale);
      setRounds(0);
      setIsActive(true);
    } else {
      setIsActive(false);
      setPhase('idle');
    }
  };

  const handleReset = () => {
    setIsActive(false);
    setPhase('idle');
    setSecondsLeft(4);
    setRounds(0);
  };

  // UI Phase Texts
  const getPhaseDetails = (p: BreathPhase) => {
    switch (p) {
      case 'inhale':
        return {
          title: 'دَم عمیق (شکمی)',
          desc: 'هوا را از دماغ بلعیده و بگذارید شکمتان باد کند (نه شانه‌ها!)',
          color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
          circleScale: 1.5,
          colorCode: '#10b981'
        };
      case 'hold':
        return {
          title: 'حبس نفس گرم',
          desc: 'شکم را محکم نگه داشته و تارهای صوتی را کاملاً رها کنید.',
          color: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
          circleScale: 1.5,
          colorCode: '#f59e0b'
        };
      case 'exhale':
        return {
          title: 'بازدَم یکدست (صدای فوت)',
          desc: 'مانند صدای باد آرام «سسسس» را با یک لرزش ظریف از دندان‌ها خارج کنید.',
          color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
          circleScale: 0.95,
          colorCode: '#6366f1'
        };
      case 'recover':
        return {
          title: 'استراحت و بازیابی ریه',
          desc: 'حنجره را تسکین دهید و برای دور بعدی آماده باشید.',
          color: 'text-slate-400 bg-slate-800/10 border-slate-800/30',
          circleScale: 1.0,
          colorCode: '#475569'
        };
      default:
        return {
          title: 'استودیوی تنفس آماده است',
          desc: 'برای شروع تمرینات گرم‌سازی ریه دکمه شروع زیر را بفشارید.',
          color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20',
          circleScale: 1.0,
          colorCode: '#6366f1'
        };
    }
  };

  const activeDetails = getPhaseDetails(phase);

  return (
    <div id="vocal-therapy-root" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
      
      {/* LEFT COLUMN: Controls & Exercise Selectors (Fills 5 columns) */}
      <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col justify-between">
        
        <div className="space-y-6 text-right">
          <div>
            <span className="text-[10px] font-mono font-black text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/20 inline-block">
              آموزش ریه‌سازی و بهداشت تنفس
            </span>
            <h3 className="text-md font-bold text-slate-100 mt-2.5">تنظیمات تمپوی ورزشی تارهای صوتی</h3>
            <p className="text-xs text-slate-400 mt-1">
              زمان‌بندی مکث و خروج هوا بستگی به حوزه آواز یا دکلمه‌ای دارد که پیش‌رو دارید:
            </p>
          </div>

          {/* Practice selection buttons list */}
          <div className="space-y-3">
            {Object.entries(exercises).map(([key, ex]) => {
              const isSelected = selectedEx === key;
              return (
                <button
                  key={key}
                  disabled={isActive}
                  onClick={() => {
                    setSelectedEx(key as any);
                    setSecondsLeft(ex.inhale);
                  }}
                  className={`w-full text-right p-3.5 rounded-xl border transition ${
                    isActive ? 'opacity-50 cursor-not-allowed' : ''
                  } ${
                    isSelected 
                      ? 'bg-indigo-500/5 border-indigo-500' 
                      : 'bg-slate-950/45 border-slate-850 hover:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5 flex-row-reverse">
                    <h4 className="text-xs font-bold text-slate-100">{ex.title}</h4>
                    <span className="text-[9px] font-mono bg-indigo-500/10 text-indigo-400 px-1.5 rounded">
                      {ex.inhale}د - {ex.hold}ح - {ex.exhale}ب
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{ex.desc}</p>
                </button>
              );
            })}
          </div>

          {/* Sound simulation options */}
          <div className="flex items-center justify-between bg-slate-950/60 p-3 rounded-lg border border-slate-900">
            <button
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`p-2 rounded ${soundEnabled ? 'text-indigo-400' : 'text-slate-500'}`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <div className="text-right">
              <span className="text-[11px] text-slate-300 font-bold block">مترونوم و راهنمای آوایی صوتی</span>
              <span className="text-[9px] text-slate-500">پخش زنگ کوچک هنگام سوییچ گام ها</span>
            </div>
          </div>

        </div>

        <div className="mt-8 pt-5 border-t border-slate-900 font-mono text-[10px] text-slate-500 text-center">
          💡 طنین عالی نیاز به قفسه سینه حجیم و آزاد از تنش‌های فیزیکی دارد.
        </div>

      </div>

      {/* RIGHT COLUMN: Interactive breathing visual circle (Fills 7 columns) */}
      <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col items-center justify-center min-h-[460px] relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-3xl"></div>

        {/* Breathing Circle Interface wrapper */}
        <div className="flex flex-col items-center justify-center space-y-8 w-full max-w-sm text-center">
          
          <div className="space-y-1">
            <h4 className="text-sm font-bold text-slate-200">کره تنفس هوشمند</h4>
            <span className="text-[10px] text-slate-400 block">ریه‌هایتان را با تپش دایره زیر همگام نمایید</span>
          </div>

          {/* Interactive circle */}
          <div className="relative w-48 h-48 flex items-center justify-center">
            {isActive && (
              <motion.div
                animate={{
                  scale: activeDetails.circleScale,
                  opacity: [0.6, 0.2, 0.6]
                }}
                transition={{
                  duration: secondsLeft,
                  ease: 'easeInOut'
                }}
                className="absolute inset-x-0 inset-y-0 rounded-full blur-2xl pointer-events-none"
                style={{ backgroundColor: `${activeDetails.colorCode}20` }}
              />
            )}

            <motion.div
              animate={{
                scale: isActive ? activeDetails.circleScale : 1.0
              }}
              transition={{
                duration: secondsLeft,
                ease: 'easeInOut'
              }}
              className="w-32 h-32 rounded-full border-4 flex flex-col items-center justify-center z-10 transition-colors duration-1000"
              style={{ 
                borderColor: activeDetails.colorCode,
                boxShadow: `0 0 25px ${activeDetails.colorCode}33`,
                background: `radial-gradient(circle, #0e1726 0%, #020617 100%)`
              }}
            >
              <AnimatePresence mode="wait">
                <motion.span
                  key={phase + secondsLeft}
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  className="text-4xl font-extrabold text-slate-100 font-mono"
                >
                  {isActive ? secondsLeft : '۰'}
                </motion.span>
              </AnimatePresence>
              <span className="text-[9px] text-slate-400 uppercase tracking-widest mt-1">زمان باقی‌مانده</span>
            </motion.div>
          </div>

          {/* State indicators */}
          <div className="space-y-2 mt-4 px-4 min-h-[72px]">
            <span className={`text-xs font-bold px-3 py-1 rounded-full border ${activeDetails.color} inline-block transition-colors`}>
              {activeDetails.title}
            </span>
            <p className="text-[11px] text-slate-400 leading-relaxed max-w-xs mx-auto">
              {activeDetails.desc}
            </p>
          </div>

          {/* Action buttons controls */}
          <div className="flex items-center space-x-3 space-x-reverse pt-2">
            
            {isActive && (
              <button
                onClick={handleReset}
                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 p-3 rounded-xl transition"
                title="ریست کردن تمرین"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={handleStart}
              className={`px-8 py-3 rounded-xl text-xs font-black transition flex items-center space-x-2 space-x-reverse ${
                isActive 
                  ? 'bg-rose-600 hover:bg-rose-500 text-slate-100 shadow-lg shadow-rose-600/10' 
                  : 'bg-indigo-600 hover:bg-indigo-500 text-slate-100 shadow-lg shadow-indigo-600/15'
              }`}
            >
              {isActive ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>توقف تمرین صوتی</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-slate-100 stroke-none" />
                  <span>شروع گرم کردن ریه‌ها</span>
                </>
              )}
            </button>

            {isActive && (
              <div className="bg-slate-950 px-3 py-2 border border-slate-900 rounded-xl text-xs font-mono text-indigo-400 flex flex-col items-center">
                <span className="text-[9px] text-slate-500 block">دورها</span>
                <span className="font-bold text-sm block mt-0.5">{rounds}</span>
              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
}
