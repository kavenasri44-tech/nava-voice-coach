import React, { useState } from 'react';
import { ShieldCheck, Check, Sparkles, Zap, Award, Crown, CreditCard, RefreshCw, Star } from 'lucide-react';
import { motion } from 'motion/react';

interface PremiumBillingProps {
  isVip: boolean;
  onActivateVip: (active: boolean) => void;
}

export default function PremiumBilling({ isVip, onActivateVip }: PremiumBillingProps) {
  const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('yearly');
  const [isProcessing, setIsProcessing] = useState(false);
  const [step, setStep] = useState<'plans' | 'gateway' | 'success'>('plans');

  const plans = {
    monthly: {
      name: 'اشتراک ماهانه طنین مربی',
      price: '۷۹,۰۰۰',
      period: 'ماهانه',
      savings: null,
      farsiPrice: '۷۹ هزار تومان'
    },
    yearly: {
      name: 'اشتراک سالانه طلایی آکادمی (به صرفه ترین)',
      price: '۴۹۰,۰۰۰',
      period: 'سالانه',
      savings: 'حدود ۵۰٪ صرفه‌جویی مادی',
      farsiPrice: '۴۹۰ هزار تومان'
    }
  };

  const currentPlan = plans[selectedPlan];

  const handleSimulatePayment = () => {
    setIsProcessing(true);
    setStep('gateway');
    setTimeout(() => {
      setIsProcessing(false);
      onActivateVip(true);
      setStep('success');
    }, 2800);
  };

  const handleCancelVip = () => {
    onActivateVip(false);
    setStep('plans');
  };

  return (
    <div id="premium-billing-workspace" className="space-y-8">
      
      {/* Monetization Concept Blueprint Header */}
      <div className="bg-gradient-to-l from-indigo-950/40 via-slate-900 to-indigo-950/40 border border-slate-800 rounded-2xl p-6 shadow-2xl">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="text-right">
            <span className="text-[10px] uppercase font-mono tracking-wider font-bold bg-amber-500/10 text-amber-500 px-2.5 py-1 rounded-full border border-amber-500/20">
              استراتژی و نقشه راه مارکتینگ آکادمی صدا
            </span>
            <h3 className="text-md font-bold text-slate-100 mt-2">نحوه پیاده‌سازی مدل کسب درآمد (Freemium)</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
              مدل پیشنهادی شما «رایگان با اشتراک ویژه» بهترین حالت برای اپ‌های مربی صوتی است. در این مدل، ضبط‌های معمولی و مربی فن‌بیان پایه رایگان است اما برای استفاده نامحدود، آنالیز آواز سنتی و راهنمایی‌های آسیب‌شناسی حنجره کاربر اشتراک تهیه می‌کند.
            </p>
          </div>
          <div className="flex flex-col items-center md:items-end font-mono">
            <span className="text-xs text-indigo-400 font-semibold mb-1">درگاه‌های پرداخت پیشنهادی:</span>
            <div className="flex space-x-1 space-x-reverse text-[10px] text-slate-400">
              <span className="px-2 py-0.5 bg-slate-950 rounded border border-slate-800 font-bold">زرین‌پال / شتاب</span>
              <span className="px-2 py-0.5 bg-slate-950 rounded border border-slate-800 font-bold">Stripe / Paypal</span>
            </div>
          </div>
        </div>
      </div>

      {step === 'plans' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* LEFT: Premium Advantages (Fills 7 cols) */}
          <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col justify-between">
            <div className="space-y-6 text-right">
              <div>
                <h4 className="text-sm font-bold text-slate-100 flex items-center space-x-2 space-x-reverse">
                  <Crown className="w-5 h-5 text-amber-500 animate-pulse" />
                  <span>مزایای بی‌رقیب اشتراک طلایی نوا (Nava VIP)</span>
                </h4>
                <p className="text-xs text-slate-400 mt-1">
                  با فعال‌سازی هرکدام از اشتراک‌های زیر، قفل تمام حوزه‌ها و اساتید صوتی برای شما باز خواهد شد:
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-950/50 border border-slate-800/80 p-4 rounded-xl space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center border border-amber-500/20">
                    <Sparkles className="w-4 h-4 text-amber-500" />
                  </div>
                  <h5 className="text-xs font-bold text-slate-200">دسترسی به تمام مربیان ارشد</h5>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    قفل «استاد پرواز» مربی موسیقی و آواز سنتی به‌همراه تحریرهای کلاسیک تنها برای اعضای VIP باز است.
                  </p>
                </div>

                <div className="bg-slate-950/50 border border-slate-800/80 p-4 rounded-xl space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
                    <Zap className="w-4 h-4 text-indigo-400" />
                  </div>
                  <h5 className="text-xs font-bold text-slate-200">آنالیز صوتی و ضبط نامحدود</h5>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    برخلاف کاربران رایگان با محدودیت روزانه، اعضای طلایی بی‌نهایت ضبط و تحلیل حنجره دارند.
                  </p>
                </div>

                <div className="bg-slate-950/50 border border-slate-800/80 p-4 rounded-xl space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center border border-emerald-500/20">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  </div>
                  <h5 className="text-xs font-bold text-slate-200">آسیب‌شناسی عمیق هنجارها</h5>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    دریافت گام‌های تمرینی پزشکی و تارهای صوتی رها از دکتر صداساز در تمام شرایط بالینی.
                  </p>
                </div>

                <div className="bg-slate-950/50 border border-slate-800/80 p-4 rounded-xl space-y-2">
                  <div className="w-8 h-8 rounded-lg bg-rose-500/10 flex items-center justify-center border border-rose-500/20">
                    <Award className="w-4 h-4 text-rose-400" />
                  </div>
                  <h5 className="text-xs font-bold text-slate-200">خروجی PDF کارنامه صوتی</h5>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    ایجاد فایل ارزیابی استاندارد با درج امضای دیجیتالی اساتید جهت رزومه‌ها و پذیرش‌های آکادمیک.
                  </p>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-800/60 pt-5 mt-6 flex justify-between items-center text-xs">
              <span className="text-slate-500 font-mono">Secure SSL Certification Gateways</span>
              <p className="text-slate-400 text-right font-medium">🛡️ ۷ روز ضمانت بازگشت بدون سوال وجه</p>
            </div>
          </div>

          {/* RIGHT: Pricing Packages Selector (Fills 5 cols) */}
          <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col justify-between relative overflow-hidden">
            {isVip && (
              <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-sm z-30 flex flex-col items-center justify-center p-6 text-center">
                <Crown className="w-12 h-12 text-amber-500 animate-bounce mb-3" />
                <h4 className="text-md font-bold text-slate-100">اشتراک طلایی شما فعال است!</h4>
                <p className="text-xs text-slate-400 mt-1 max-w-xs leading-normal">
                  شما در حال حاضر عضویت طلایی فعال نوا دارید. قفل تمام اساتید صوتی، متن‌های سنتی و آواز رها باز شدند.
                </p>
                <button
                  onClick={handleCancelVip}
                  className="mt-6 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 text-rose-400 px-4 py-2 rounded-xl text-xs font-bold transition"
                >
                  غیرفعال‌سازی آزمایشی اشتراک (تست حالت رایگان)
                </button>
              </div>
            )}

            <div className="space-y-6 text-right">
              <div>
                <span className="text-[9px] font-mono tracking-widest text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">PACKAGES</span>
                <h4 className="text-sm font-bold text-slate-100 mt-2">انتخاب پلن عضویت</h4>
              </div>

              {/* Plans toggles */}
              <div className="space-y-3">
                
                {/* Monthly card */}
                <div 
                  onClick={() => setSelectedPlan('monthly')}
                  className={`cursor-pointer border p-4 rounded-xl transition flex justify-between items-center ${
                    selectedPlan === 'monthly'
                      ? 'bg-indigo-500/5 border-indigo-500' 
                      : 'bg-slate-950/40 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="text-left">
                    <span className="text-lg font-black text-slate-100">{plans.monthly.price}</span>
                    <span className="text-[10px] text-slate-400 block">تومان / ماهانه</span>
                  </div>
                  <div className="text-right flex items-center space-x-3 space-x-reverse">
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      selectedPlan === 'monthly' ? 'border-indigo-500' : 'border-slate-600'
                    }`}>
                      {selectedPlan === 'monthly' && <div className="w-2.5 h-2.5 bg-indigo-500 rounded-full" />}
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-slate-200">اشتراک معمولی ۳۰ روزه</h5>
                      <span className="text-[9px] text-slate-400 block mt-0.5">امکان لغو در هر زمان</span>
                    </div>
                  </div>
                </div>

                {/* Yearly card */}
                <div 
                  onClick={() => setSelectedPlan('yearly')}
                  className={`cursor-pointer border p-4 rounded-xl transition flex justify-between items-center relative overflow-hidden ${
                    selectedPlan === 'yearly'
                      ? 'bg-indigo-500/5 border-indigo-500 ring-1 ring-indigo-500/20' 
                      : 'bg-slate-950/40 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="absolute top-0 left-0 bg-amber-500 text-slate-900 font-bold text-[9px] px-2.5 py-0.5 rounded-br-lg uppercase">
                    ⭐ ویژه اقتصادی
                  </div>
                  <div className="text-left mt-1">
                    <span className="text-lg font-black text-slate-100">{plans.yearly.price}</span>
                    <span className="text-[10px] text-slate-400 block">تومان / سالانه</span>
                  </div>
                  <div className="text-right flex items-center space-x-3 space-x-reverse">
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      selectedPlan === 'yearly' ? 'border-indigo-500' : 'border-slate-600'
                    }`}>
                      {selectedPlan === 'yearly' && <div className="w-2.5 h-2.5 bg-indigo-500 rounded-full" />}
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-slate-200">اشتراک حرفه‌ای یک ساله</h5>
                      <span className="text-[9px] text-amber-500 block mt-0.5">۵۰٪ به صرفه‌تر - کل سال آسوده</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>

            <div className="mt-8 border-t border-slate-850 pt-5 space-y-4">
              <div className="flex justify-between items-center text-xs">
                <span className="font-bold text-slate-200 font-mono">{currentPlan.price} تومان</span>
                <span className="text-slate-400">مجموع پرداختی شما:</span>
              </div>

              <button
                onClick={handleSimulatePayment}
                className="w-full bg-gradient-to-l from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 py-3 rounded-xl text-xs font-black transition flex items-center justify-center space-x-1.5 space-x-reverse shadow-lg shadow-amber-500/10"
              >
                <CreditCard className="w-4 h-4" />
                <span>شبیه‌سازی ارتباط با درگاه شتاب ایران</span>
              </button>

              <span className="text-[9px] text-slate-500 block text-center leading-relaxed">
                با کلیک بر دکمه بالا، روند خرید و ارتقای متغیر کاربری به صورت سرتاپا (End-to-End) شبیه‌سازی خواهد شد.
              </span>
            </div>

          </div>

        </div>
      )}

      {step === 'gateway' && (
        <div className="bg-slate-900 border border-slate-850 p-12 rounded-2xl shadow-2xl flex flex-col items-center justify-center text-center space-y-6 min-h-[350px]">
          <RefreshCw className="w-12 h-12 text-amber-500 animate-spin" />
          <div className="space-y-2">
            <h4 className="text-md font-bold text-slate-200">اتصال به درگاه امن شتاب (شبیه‌ساز زرین‌پال)...</h4>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              سیستم در حال ارسال شناسه تراکنش صوتی به شبکه بانکی شاپرک جهت تایید صحت تراکنش و تخصیص کلید رمزنگاری است. صبور باشید...
            </p>
          </div>
          <div className="bg-slate-950 px-4 py-2.5 rounded-lg border border-slate-800 text-xs font-mono text-slate-400">
            TRANSACTION_REF: <span className="text-indigo-400 font-bold">{Math.floor(Math.random() * 90000000 + 10000000)}</span>
          </div>
        </div>
      )}

      {step === 'success' && (
        <div className="bg-slate-900 border border-emerald-500/20 p-8 rounded-2xl shadow-2xl flex flex-col items-center justify-center text-center space-y-6 min-h-[350px]">
          <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center text-emerald-400">
            <Crown className="w-8 h-8 text-emerald-400 animate-bounce" />
          </div>
          <div className="space-y-2">
            <h4 className="text-lg font-bold text-emerald-400">تبریک! اشتراک طلایی نوا با موفقیت فعال شد 🥳</h4>
            <p className="text-xs text-slate-300 max-w-md mx-auto leading-relaxed">
              پرداخت شبیه‌سازی شده با موفقیت به اتمام رسید. تمام محدودیت‌های آنالیز صوتی، متون ادبی پیچیده سنتی و راهنمایی‌های مربیان دکلمه به صورت کامل برداشته شد.
            </p>
          </div>
          
          <div className="flex space-x-3 space-x-reverse">
            <button
              onClick={() => setStep('plans')}
              className="bg-indigo-600 hover:bg-indigo-500 text-slate-100 px-6 py-2.5 rounded-xl text-xs font-bold transition"
            >
              شروع لذت تمرین VIP
            </button>
            <button
              onClick={handleCancelVip}
              className="bg-slate-800 hover:bg-slate-700 text-slate-400 px-5 py-2.5 rounded-xl text-xs transition"
            >
              تست بازگشت به حالت رایگان
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
