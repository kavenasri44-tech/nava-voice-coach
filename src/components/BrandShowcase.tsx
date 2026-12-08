import React, { useState } from 'react';
import { Sparkles, Heart, Flame, ShieldCheck, Copy, Check, MessageSquare, Volume2, Award, ArrowUpRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface SloganItem {
  id: string;
  slogan: string;
  english: string;
  badge: string;
  desc: string;
  icon: string;
}

export default function BrandShowcase() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'slogans' | 'identity' | 'palettes'>('slogans');
  const [logoPulse, setLogoPulse] = useState(false);

  const slogans: SloganItem[] = [
    {
      id: 'slo-1',
      slogan: '«طنین بی‌مرز حنجره‌ی تو، با فن‌آوری فردا»',
      english: 'Unleash your vocal resonance with futuristic intelligence',
      badge: 'شعار طلایی برند',
      desc: 'انعکاس قدرت، اصالت و پیوند جاودانه هنر سخنوری با الگوهای شبکه‌ای هوش مصنوعی.',
      icon: '🎙️'
    },
    {
      id: 'slo-2',
      slogan: '«از کلام خام تا اعجاز آوا با راهنمای هوشمند نوا»',
      english: 'From raw words to vocal mastery, guided by Nava AI',
      badge: 'شعار کاربردی',
      desc: 'توصیف‌کننده مسیر تحول تارهای صوتی هنرجو تحت هدایت زنده و بی‌وقفه مربی صوتی.',
      icon: '🔥'
    },
    {
      id: 'slo-3',
      slogan: '«حس ناب خوانش، مهندسی فرکانس»',
      english: 'Pure literary emotion, precision frequency engineering',
      badge: 'شعار تخصصی',
      desc: 'آمیزه‌ای از لحن تغزلی اصیل فارسی و محاسبات علمی فرکانس، بم، گام و تنفس.',
      icon: '✨'
    }
  ];

  const brandColors = [
    { name: 'کهربایی طلایی (Amber Gold)', hex: '#f59e0b', desc: 'نماد حنجره طلایی، جوایز تالار مشاهیر و کیفیت پرمیوم نسخه طلایی نوا.' },
    { name: 'سرمه عمیق (Deep Slate)', hex: '#020617', desc: 'رنگ‌آمیزی پس‌زمینه آرامش‌بخش برای القای سکوت مطلق استودیویی و کاهش تنش چشمی.' },
    { name: 'نیلی جادویی (Indigo Glow)', hex: '#4f46e5', desc: 'به نشانه دقت شبکه‌ای هوش مصنوعی مربی و سیستم تحلیل موج صوتی زنده.' },
  ];

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div id="nava-branding-identity-board" className="bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 border border-indigo-500/15 rounded-2xl p-6 shadow-2xl relative overflow-hidden text-right">
      
      {/* Background radial reflections */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-600/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-64 h-64 bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>

      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-850 pb-5 gap-4">
        
        {/* Branding Navigation Tabs (Left side) */}
        <div className="flex items-center space-x-2 space-x-reverse bg-slate-950 p-1.5 rounded-xl border border-slate-850 self-start md:self-auto">
          <button
            onClick={() => setActiveTab('palettes')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'palettes' ? 'bg-indigo-600 text-slate-100' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            پالت رنگی برند نوا
          </button>
          <button
            onClick={() => setActiveTab('identity')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'identity' ? 'bg-indigo-600 text-slate-100' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            کالبدشکافی لوگو
          </button>
          <button
            onClick={() => setActiveTab('slogans')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
              activeTab === 'slogans' ? 'bg-indigo-600 text-slate-100' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            شعارهای تبلیغاتی (Slogans)
          </button>
        </div>

        {/* Title Block & Static badge (Right side) */}
        <div>
          <h2 className="text-base font-black text-slate-100 flex items-center space-x-2 space-x-reverse justify-end">
            <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
            <span>هوادران نوا: مرجع هویت بصری و ویترین هنری برند</span>
          </h2>
          <p className="text-xs text-slate-450 mt-1">
            بررسی و تحلیل عناصر هویتی، شعارهای تاثیرگذار تبلیغاتی و فلسفه زیبایی‌شناسی اپلیکیشن نوا
          </p>
        </div>

      </div>

      <AnimatePresence mode="wait">
        
        {/* TAB 1: CURATED SLOGANS SHOWCASE */}
        {activeTab === 'slogans' && (
          <motion.div
            key="slogans-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6"
          >
            {slogans.map((item) => (
              <div 
                key={item.id} 
                className="bg-slate-950/70 border border-slate-850 hover:border-slate-800 p-5 rounded-xl transition flex flex-col justify-between relative group"
              >
                {/* Slogan Icon overlay */}
                <div className="absolute top-4 left-4 text-xl select-none opacity-40 group-hover:opacity-100 transition duration-300">
                  {item.icon}
                </div>

                <div className="space-y-3">
                  <div>
                    <span className="text-[9px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-md font-bold inline-block">
                      {item.badge}
                    </span>
                  </div>

                  <p className="text-xs font-extrabold text-slate-100 leading-relaxed font-serif tracking-wide select-all">
                    {item.slogan}
                  </p>
                  
                  <p className="text-[10px] font-mono text-slate-500 text-left ltr">
                    {item.english}
                  </p>
                </div>

                <div className="border-t border-slate-900 mt-4 pt-3.5 flex items-center justify-between">
                  <button 
                    onClick={() => handleCopy(item.id, item.slogan)}
                    className="text-[10px] text-slate-500 hover:text-slate-300 flex items-center space-x-1 space-x-reverse"
                    title="کپی کردن شعار برای کمپین‌ها"
                  >
                    {copiedId === item.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400 font-bold" />
                        <span className="text-[9px] text-emerald-400">کپی شد!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>کپی شعار</span>
                      </>
                    )}
                  </button>
                  <span className="text-[10px] text-slate-400 leading-normal line-clamp-2 max-w-[140px]">
                    {item.desc}
                  </span>
                </div>
              </div>
            ))}
          </motion.div>
        )}

        {/* TAB 2: LIVE DYNAMIC LOGO ANALYSIS */}
        {activeTab === 'identity' && (
          <motion.div
            key="identity-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-6 items-center"
          >
            {/* Visual Logo block representation */}
            <div className="lg:col-span-5 bg-slate-950 p-6 rounded-xl border border-slate-850 flex flex-col items-center justify-center text-center space-y-4">
              
              <div 
                className="relative cursor-pointer select-none"
                onClick={() => setLogoPulse(true)}
                onAnimationEnd={() => setLogoPulse(false)}
              >
                {/* Voice ripple animations */}
                <span className="absolute inset-x-0 inset-y-0 rounded-full bg-gradient-to-l from-amber-500/20 to-indigo-600/20 blur-xl scale-125 animate-pulse"></span>
                <div className="relative bg-gradient-to-l from-amber-500 via-indigo-600 to-indigo-700 p-5 rounded-2xl text-slate-950 shadow-2xl flex items-center justify-center">
                  <motion.div
                    animate={{ scale: logoPulse ? [1, 1.2, 1] : 1 }}
                    transition={{ duration: 0.4 }}
                  >
                    <Volume2 className="w-10 h-10 text-slate-950 stroke-[2.5px]" />
                  </motion.div>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-black text-slate-200">نشان‌واره‌ی جنبشی نوا (Dynamic Audio Logo)</h4>
                <p className="text-[10px] text-slate-550 mt-1 leading-normal">
                  ترکیبی از بلندگوی استودیویی و نگارگری امواج فرکانسی. برای تپش تارهای صوتی روی آیکون کلیک فرمایید.
                </p>
              </div>

            </div>

            {/* Explanatory blocks */}
            <div className="lg:col-span-7 space-y-4 text-justify">
              <h4 className="text-xs font-black text-indigo-400">فلسفه طراحی نشان و هویت بصری:</h4>
              
              <div className="space-y-3 text-[11px] text-slate-350 leading-relaxed">
                <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-850/50 flex items-start space-x-3 space-x-reverse">
                  <div className="bg-amber-500/10 text-amber-500 p-1 rounded-md mt-0.5 font-bold">۱</div>
                  <p>
                    <strong>الگوی خمیده کلمات:</strong> انحنای نماد میکروفون در هدر نشان‌دهنده جریان سیال هوا بر روی الحان اصیل پارسی است؛ نمادی از انعطاف تارهای صوتی در گذر از گامهای مختلف موسیقی.
                  </p>
                </div>

                <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-850/50 flex items-start space-x-3 space-x-reverse">
                  <div className="bg-indigo-500/10 text-indigo-400 p-1 rounded-md mt-0.5 font-bold">۲</div>
                  <p>
                    <strong>آمیختگی کلاسیک و مدرنیته:</strong> تضاد میان نگاره‌های قلم نستعلیق ادبی با فونتهای مدرن JetBrains Mono نشان می‌دهد که اپلیکیشن مربی صوتی نوا ریشه در سنت دارد اما با بازوی فن‌آوری روز حرکت می‌کند.
                  </p>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* TAB 3: PALETTE DETAILS */}
        {activeTab === 'palettes' && (
          <motion.div
            key="palettes-tab"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-6"
          >
            {brandColors.map((color, idx) => (
              <div key={idx} className="bg-slate-950/70 border border-slate-850 p-4 rounded-xl flex items-center space-x-4 space-x-reverse text-right">
                <div 
                  className="w-12 h-12 rounded-lg border border-slate-800 shrink-0 shadow-lg"
                  style={{ backgroundColor: color.hex }}
                />
                <div className="space-y-1">
                  <h4 className="text-xs font-extrabold text-slate-100">{color.name}</h4>
                  <span className="text-[9px] font-mono text-indigo-400 bg-indigo-500/10 px-1 rounded">{color.hex}</span>
                  <p className="text-[10px] text-slate-400 leading-relaxed mt-1">
                    {color.desc}
                  </p>
                </div>
              </div>
            ))}
          </motion.div>
        )}

      </AnimatePresence>

      {/* Brand statistics footer banner */}
      <div className="mt-6 pt-4 border-t border-slate-850 flex flex-col md:flex-row md:items-center md:justify-between text-[11px] text-slate-500 gap-3">
        <div className="flex items-center space-x-3 space-x-reverse self-center md:self-auto">
          <span className="flex items-center space-x-1 space-x-reverse text-amber-500 font-bold">
            <Award className="w-3.5 h-3.5" />
            <span>نشان ملی نوآوری و سلامت حنجره ۱۴۰۵</span>
          </span>
          <span className="text-slate-700">|</span>
          <span>سازگار با معیارهای استودیویی رادیو و دوبلاژ کشور</span>
        </div>
        <span className="font-mono">INTELLIGENT MUSICOLOGY & PHONICS LAB</span>
      </div>

    </div>
  );
}
