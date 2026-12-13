import React from 'react';
import { Mic, ArrowUpLeft, MessageSquare, Wind } from 'lucide-react';
import NavaLogo from './NavaLogo';

interface BrandShowcaseProps {
  onStartPractice: () => void;
  onNavigateTab: (tab: 'practice' | 'coach' | 'breath' | 'radio' | 'challenge') => void;
}

export default function BrandShowcase({ onStartPractice, onNavigateTab }: BrandShowcaseProps) {
  return (
    <section aria-label="معرفی نوا" className="space-y-6">
      {/* DEEZER-INSPIRED BOLD OBSIDIAN & ELECTRIC VIOLET HERO */}
      <div className="relative overflow-hidden bg-[#18161E] border border-white/10 rounded-3xl px-6 py-9 md:px-12 md:py-12">
        <div
          className="absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl pointer-events-none opacity-25"
          style={{ background: '#A238FF' }}
        />

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5 text-right">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#C884FF]">
              <span>استودیوی هوشمند صدا</span>
              <span aria-hidden="true">·</span>
              <span>آواز، گویندگی و بیان فارسی</span>
            </div>

            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight leading-[1.15] text-balance max-w-xl">
              با صدایت زندگی کن.
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
              ضبط کن، تحلیل دقیق گام، ریتم و تلفظ بگیر و با تمرین‌های اختصاصی مربی هوشمند، صدایت را به سطح استودیویی برسان.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onStartPractice}
                className="bg-[#A238FF] hover:bg-[#8E24F0] text-white font-bold text-sm px-7 py-3 rounded-full transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                <span>شروع رایگان سنجش صدا</span>
                <ArrowUpLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigateTab('coach')}
                className="border border-white/20 hover:border-white/40 text-white text-sm font-semibold px-6 py-3 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                گفتگو با مربی خصوصی
              </button>
            </div>
          </div>

          {/* RIGHT VISUAL: BOLD SOUNDWAVE EMBLEM */}
          <div className="lg:col-span-5 flex items-center justify-center lg:justify-end">
            <div className="w-full max-w-sm bg-[#0F0D13] border border-white/10 rounded-2xl p-6 space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <NavaLogo size="md" />
                  <div>
                    <div className="text-sm font-extrabold text-white">نوا استودیو</div>
                    <div className="text-xs text-slate-400">تحلیل زنده آوا و لحن</div>
                  </div>
                </div>
                <span className="text-xs font-mono text-[#C884FF] tabular-nums">48 kHz</span>
              </div>

              {/* Expressive equalizer wave artwork */}
              <div className="flex items-end justify-between gap-2 h-24 px-2 pt-2" aria-hidden="true">
                {[38, 62, 85, 50, 96, 72, 100, 65, 88, 46, 78, 54].map((height, idx) => (
                  <div
                    key={idx}
                    className="flex-1 rounded-full transition-transform"
                    style={{
                      height: `${height}%`,
                      background:
                        idx % 3 === 0
                          ? '#FFFFFF'
                          : idx % 2 === 0
                            ? '#A238FF'
                            : '#5E2499',
                    }}
                  />
                ))}
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-4 text-right">
                <div>
                  <div className="text-sm font-bold text-white tabular-nums">۴ محور</div>
                  <div className="text-[11px] text-slate-400">امتیازدهی دقیق</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-white tabular-nums">۳ مربی</div>
                  <div className="text-[11px] text-slate-400">آواز و دوبلاژ</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-white tabular-nums">آنی</div>
                  <div className="text-[11px] text-slate-400">بازخورد فارسی</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* DEEZER-STYLE 3-CARD QUICK ENTRY STRIP */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <button
          type="button"
          onClick={() => onNavigateTab('practice')}
          className="text-right bg-[#18161E] hover:bg-[#1F1C27] border border-white/10 hover:border-[#A238FF]/60 rounded-2xl p-5 transition-colors flex items-start gap-3.5 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-[#A238FF]/15 text-[#C884FF] flex items-center justify-center shrink-0">
            <Mic className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="text-sm font-bold text-white">ضبط و آنالیز هوشمند</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              سنجش دقیق گام صوتی، سرعت کلام، وضوح تلفظ و انتقال احساس.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('coach')}
          className="text-right bg-[#18161E] hover:bg-[#1F1C27] border border-white/10 hover:border-[#A238FF]/60 rounded-2xl p-5 transition-colors flex items-start gap-3.5 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-[#A238FF]/15 text-[#C884FF] flex items-center justify-center shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="text-sm font-bold text-white">مربی اختصاصی صدا</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              پرسش و پاسخ مستقیم با استاد آواز سنتی، مجری رادیو یا پزشک حنجره.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('breath')}
          className="text-right bg-[#18161E] hover:bg-[#1F1C27] border border-white/10 hover:border-[#A238FF]/60 rounded-2xl p-5 transition-colors flex items-start gap-3.5 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-[#A238FF]/15 text-[#C884FF] flex items-center justify-center shrink-0">
            <Wind className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="text-sm font-bold text-white">تنفس دیافراگمی و آرامش</div>
            <p className="text-xs text-slate-400 leading-relaxed">
              تمرین بصری ریتم تنفس پیش از اجرا برای صدای محکم‌تر و بدون لرزش.
            </p>
          </div>
        </button>
      </div>
    </section>
  );
}
