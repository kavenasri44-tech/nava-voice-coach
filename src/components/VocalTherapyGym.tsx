import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, RefreshCw, VolumeX, Volume2, Wind, Music } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import LivePitchMonitor from './LivePitchMonitor';
import SectionWatermark from './SectionWatermark';

type BreathPhase = 'inhale' | 'hold' | 'exhale' | 'recover' | 'idle';

interface VocalTherapyGymProps {
  onBreathComplete?: () => void;
}

export default function VocalTherapyGym({ onBreathComplete }: VocalTherapyGymProps) {
  const [subMode, setSubMode] = useState<'breath' | 'pitch'>('breath');
  const [phase, setPhase] = useState<BreathPhase>('idle');
  const [isActive, setIsActive] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [rounds, setRounds] = useState(0);
  const breathAwardedRef = useRef(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [selectedEx, setSelectedEx] = useState<'calm' | 'power' | 'stamina'>('calm');

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);

  const exercises = {
    calm: {
      title: 'تنفس آرامش‌بخش دیافراگمی (۴-۴-۴)',
      desc: 'مناسب برای آرام‌سازی تنش‌های عصبی گلو و رهاسازی فک پایینی پیش از ضبط.',
      inhale: 4,
      hold: 4,
      exhale: 4,
      recover: 2,
    },
    power: {
      title: 'افزایش حجم هوای حنجره (۲-۴-۶)',
      desc: 'مناسب تمرین آواز سنتی و کشیدن تحریرهای طولانی بدون افت فشار هوا.',
      inhale: 2,
      hold: 4,
      exhale: 6,
      recover: 1,
    },
    stamina: {
      title: 'تمرین استقامت و کنترل نفس (۵-۷-۴)',
      desc: 'بهینه‌سازی تارهای صوتی و کنترل بازدم برای خوانش پیوسته در پادکست و دوبلاژ.',
      inhale: 5,
      hold: 7,
      exhale: 4,
      recover: 3,
    },
  };

  const currentEx = exercises[selectedEx];

  const getAudioContext = (): AudioContext | null => {
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new AudioCtx();
      }
      if (audioContextRef.current.state === 'suspended') {
        audioContextRef.current.resume().catch(() => {});
      }
      return audioContextRef.current;
    } catch {
      return null;
    }
  };

  const playSoundForPhase = (currentPhase: BreathPhase) => {
    if (!soundEnabled || currentPhase === 'idle') return;
    const ctx = getAudioContext();
    if (!ctx) return;

    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      const now = ctx.currentTime;
      if (currentPhase === 'inhale') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(440, now + 0.45);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      } else if (currentPhase === 'hold') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        gain.gain.setValueAtTime(0.05, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      } else if (currentPhase === 'exhale') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(280, now + 0.45);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      } else {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        gain.gain.setValueAtTime(0.03, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      }

      osc.start(now);
      osc.stop(now + 0.55);
    } catch {
      // Ignore audio errors when browser blocks autoplay before gesture
    }
  };

  // Close reusable AudioContext on unmount
  useEffect(() => {
    return () => {
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Play phase cue exactly once whenever active phase changes
  useEffect(() => {
    if (isActive && phase !== 'idle') {
      playSoundForPhase(phase);
    }
  }, [isActive, phase]);

  // Breathing timer loop
  useEffect(() => {
    if (!isActive) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }

    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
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
            setRounds((r) => {
              const nextR = r + 1;
              if (nextR >= 2 && !breathAwardedRef.current) {
                breathAwardedRef.current = true;
                onBreathComplete?.();
              }
              return nextR;
            });
          }

          setPhase(nextPhase);
          return nextTime;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isActive, phase, selectedEx, currentEx.inhale, currentEx.hold, currentEx.exhale, currentEx.recover]);

  const handleStart = () => {
    if (!isActive) {
      getAudioContext();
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
    setSecondsLeft(currentEx.inhale);
    setRounds(0);
  };

  const getPhaseDetails = (p: BreathPhase) => {
    switch (p) {
      case 'inhale':
        return {
          title: 'دَم عمیق (شکمی)',
          desc: 'هوا را از بینی بکشید و اجازه دهید شکم منبسط شود (شانه‌ها بالا نروند).',
          color: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
          circleScale: 1.45,
          colorCode: '#10b981',
        };
      case 'hold':
        return {
          title: 'حبس نفس آرام',
          desc: 'حجم هوا را حفظ کنید و عضلات گردن و تارهای صوتی را کاملاً رها نگه دارید.',
          color: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
          circleScale: 1.45,
          colorCode: '#f59e0b',
        };
      case 'exhale':
        return {
          title: 'بازدَم یکنواخت',
          desc: 'هوا را با صدای ملایم «سسسس» به‌صورت کنترل‌شده و پیوسته خارج کنید.',
          color: 'text-[#FFD9A0] bg-[#F5B544]/15 border-[#F5B544]/30',
          circleScale: 0.95,
          colorCode: '#F5B544',
        };
      case 'recover':
        return {
          title: 'استراحت و بازیابی',
          desc: 'گلو را رها کنید و برای دور بعدی آماده شوید.',
          color: 'text-slate-300 bg-white/5 border-white/10',
          circleScale: 1.0,
          colorCode: '#64748b',
        };
      default:
        return {
          title: 'استودیوی تنفس آماده است',
          desc: 'الگوی تنفس را انتخاب کرده و دکمه شروع را بزنید.',
          color: 'text-[#FFD9A0] bg-[#F5B544]/15 border-[#F5B544]/30',
          circleScale: 1.0,
          colorCode: '#F5B544',
        };
    }
  };

  const activeDetails = getPhaseDetails(phase);

  return (
    <div className="space-y-6">
      {/* Sub-mode switcher: Breathing vs Live Pitch Monitor */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#17171B] border border-white/10 rounded-2xl p-4">
        <div className="text-right">
          <h3 className="text-sm font-bold text-white">باشگاه آماده‌سازی حنجره و تیونر آواز</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            بین تمرین تنفس دیافراگمی و تیونر زنده سنجش گام آواز جابه‌جا شوید.
          </p>
        </div>
        <div className="flex bg-[#101013] p-1 rounded-full border border-white/10 text-xs font-semibold gap-1">
          <button
            type="button"
            onClick={() => setSubMode('breath')}
            className={`px-4 py-2 rounded-full flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer ${
              subMode === 'breath' ? 'bg-[#F5B544] text-[#0A0A0C]' : 'text-slate-400 hover:text-[#0A0A0C]'
            }`}
          >
            <Wind className="w-3.5 h-3.5" />
            <span>تمرین تنفس دیافراگمی</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setIsActive(false);
              setPhase('idle');
              setSubMode('pitch');
            }}
            className={`px-4 py-2 rounded-full flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer ${
              subMode === 'pitch' ? 'bg-[#F5B544] text-[#0A0A0C]' : 'text-slate-400 hover:text-[#0A0A0C]'
            }`}
          >
            <Music className="w-3.5 h-3.5" />
            <span>تیونر و کوک‌سنج زنده آواز</span>
          </button>
        </div>
      </div>

      {subMode === 'pitch' ? (
        <LivePitchMonitor />
      ) : (
        <div id="vocal-therapy-root" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN: Controls & Exercise Selectors */}
          <div className="lg:col-span-5 bg-[#17171B] border border-white/10 rounded-2xl p-6 flex flex-col justify-between relative overflow-hidden">
            <SectionWatermark variant="breath" />
        <div className="space-y-5 text-right">
          <div>
            <span className="text-[11px] font-semibold text-[#FFD9A0] block">
              آموزش ریه‌سازی و بهداشت تنفس
            </span>
            <h3 className="text-base font-bold text-white mt-1">تنظیمات الگوی تنفس تارهای صوتی</h3>
            <p className="text-xs text-slate-400 mt-1">
              زمان‌بندی دم، حبس و بازدم متناسب با نیاز آواز یا گویندگی را انتخاب کنید:
            </p>
          </div>

          <div className="space-y-3">
            {Object.entries(exercises).map(([key, ex]) => {
              const isSelected = selectedEx === key;
              return (
                <button
                  key={key}
                  type="button"
                  disabled={isActive}
                  onClick={() => {
                    setSelectedEx(key as 'calm' | 'power' | 'stamina');
                    setSecondsLeft(ex.inhale);
                  }}
                  className={`w-full text-right p-3.5 rounded-xl border transition cursor-pointer ${
                    isActive ? 'opacity-50 cursor-not-allowed' : ''
                  } ${
                    isSelected
                      ? 'bg-[#F5B544]/10 border-[#F5B544]'
                      : 'bg-[#101013] border-white/10 hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <h4 className="text-xs font-bold text-white">{ex.title}</h4>
                    <span className="text-[11px] font-mono text-[#FFD9A0] tabular-nums shrink-0">
                      {ex.inhale}د - {ex.hold}ح - {ex.exhale}ب
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{ex.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between bg-[#101013] p-3.5 rounded-xl border border-white/10">
            <div className="text-right">
              <span className="text-xs text-white font-bold block">راهنمای آوایی تغییر مرحله</span>
              <span className="text-[11px] text-slate-400">پخش زنگ ملایم هنگام تغییر دم و بازدم</span>
            </div>
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`p-2.5 rounded-lg border transition cursor-pointer ${
                soundEnabled
                  ? 'text-[#FFD9A0] bg-[#F5B544]/15 border-[#F5B544]/30'
                  : 'text-slate-500 bg-[#17171B] border-white/10'
              }`}
              title={soundEnabled ? 'قطع صدای راهنما' : 'فعال‌سازی صدای راهنما'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-white/10 text-xs text-slate-400 text-center">
          طنین قدرتمند و بدون فشار نیاز به قفسه سینه باز و تنفس شکمی منظم دارد.
        </div>
      </div>

      {/* RIGHT COLUMN: Interactive breathing visual circle */}
      <div className="lg:col-span-7 bg-[#17171B] border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center min-h-[460px] relative overflow-hidden">
        <div className="flex flex-col items-center justify-center space-y-8 w-full max-w-sm text-center">
          <div className="space-y-1">
            <h4 className="text-base font-bold text-white">دایره تنفس هم‌گام</h4>
            <span className="text-xs text-slate-400 block">ریتم تنفس خود را با تغییر اندازه دایره هماهنگ کنید</span>
          </div>

          <div className="relative w-48 h-48 flex items-center justify-center">
            {isActive && (
              <motion.div
                animate={{
                  scale: activeDetails.circleScale,
                  opacity: [0.5, 0.2, 0.5],
                }}
                transition={{
                  duration: Math.max(secondsLeft, 1),
                  ease: 'easeInOut',
                }}
                className="absolute inset-0 rounded-full blur-2xl pointer-events-none"
                style={{ backgroundColor: `${activeDetails.colorCode}25` }}
              />
            )}

            <motion.div
              animate={{
                scale: isActive ? activeDetails.circleScale : 1.0,
              }}
              transition={{
                duration: Math.max(secondsLeft, 0.8),
                ease: 'easeInOut',
              }}
              className="w-32 h-32 rounded-full border-4 flex flex-col items-center justify-center z-10 transition-colors duration-700 bg-[#101013]"
              style={{
                borderColor: activeDetails.colorCode,
                boxShadow: `0 0 28px ${activeDetails.colorCode}33`,
              }}
            >
              <AnimatePresence mode="wait">
                <motion.span
                  key={phase + secondsLeft}
                  initial={{ scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.85, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="text-4xl font-extrabold text-white font-mono tabular-nums"
                >
                  {isActive ? secondsLeft : '۰'}
                </motion.span>
              </AnimatePresence>
              <span className="text-[10px] text-slate-400 mt-1">ثانیه باقی‌مانده</span>
            </motion.div>
          </div>

          <div className="space-y-2 mt-2 px-4 min-h-[72px]">
            <span className={`text-xs font-bold px-3.5 py-1 rounded-full border ${activeDetails.color} inline-block transition-colors`}>
              {activeDetails.title}
            </span>
            <p className="text-xs text-slate-400 leading-relaxed max-w-xs mx-auto">
              {activeDetails.desc}
            </p>
          </div>

          <div className="flex items-center gap-3 pt-2">
            {isActive && (
              <button
                type="button"
                onClick={handleReset}
                className="bg-[#101013] hover:bg-white/5 border border-white/15 text-slate-300 p-3 rounded-full transition cursor-pointer"
                title="بازنشانی تمرین"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={handleStart}
              className={`px-8 py-3 rounded-full text-xs font-bold transition flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                isActive
                  ? 'bg-rose-600 hover:bg-rose-500 text-[#0A0A0C]'
                  : 'bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C]'
              }`}
            >
              {isActive ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>توقف تمرین</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white stroke-none" />
                  <span>شروع گرم‌کردن ریه‌ها</span>
                </>
              )}
            </button>

            {isActive && (
              <div className="bg-[#101013] px-3.5 py-2 border border-white/10 rounded-xl text-xs font-mono text-[#FFD9A0] flex flex-col items-center">
                <span className="text-[10px] text-slate-400">دورها</span>
                <span className="font-bold text-sm tabular-nums">{rounds}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
      )}
    </div>
  );
}
