import React, { useState } from 'react';
import { Mic, Activity, Volume2, Sparkles, BookOpen, MessageSquare, Info, Music, Flame, Star, Coffee, Crown, Trophy, Wind, Radio } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import VoiceRecorder from './components/VoiceRecorder';
import AnalysisDashboard from './components/AnalysisDashboard';
import PracticeTexts from './components/PracticeTexts';
import VoiceCoachChat from './components/VoiceCoachChat';
import PremiumBilling from './components/PremiumBilling';
import WeeklyChallenge from './components/WeeklyChallenge';
import VocalTherapyGym from './components/VocalTherapyGym';
import RadioStation from './components/RadioStation';
import BrandShowcase from './components/BrandShowcase';
import { PracticeText, AnalysisResult } from './types';
import { CORNER_WEEP_EXERCISES } from './data';

export default function App() {
  const [activeTab, setActiveTab] = useState<'practice' | 'coach' | 'vip' | 'challenge' | 'breath' | 'radio'>('practice');
  const [isVip, setIsVip] = useState(false);
  const [selectedText, setSelectedText] = useState<PracticeText | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);

  const handleTriggerUpgrade = () => {
    setActiveTab('vip');
  };

  // When recording is completed
  const handleRecordingComplete = async (audioBlob: Blob, base64Audio: string) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysis(null);

    try {
      const response = await fetch('/api/analyze-audio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          base64Audio: base64Audio,
          practiceText: selectedText,
          category: selectedText ? selectedText.category : 'voiceover'
        })
      });

      if (!response.ok) {
        throw new Error('سیستم ارزیابی با خطا مواجه شد. لطفاً اندازه صدای ضبط شده را کوتاه‌تر کرده و مجدداً امتحان کنید.');
      }

      const result = await response.json();
      setAnalysis(result);
    } catch (err: any) {
      console.error("Analysis transmission error", err);
      setAnalysisError(err.message || "خطا در برقراری ارتباط با کارور هوش مصنوعی.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setAnalysis(null);
    setAnalysisError(null);
    setIsAnalyzing(false);
  };

  return (
    <div id="app-root" className="min-h-screen bg-slate-950 text-slate-100 font-sans antialiased text-right selection:bg-indigo-500/30 select-none pb-12">
      
      {/* GLOWING HERO CANVAS BACKGROUND */}
      <div className="absolute top-0 right-1/4 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute top-1/3 left-1/4 w-[400px] h-[400px] bg-amber-500/5 rounded-full blur-3xl pointer-events-none"></div>

      {/* HEADER BAR */}
      <header className="border-b border-slate-900 bg-slate-950/80 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between">
          
          {/* Left: Logo brand and Premium Badge */}
          <div className="flex items-center space-x-3.5">
            <div className="hidden md:flex items-center space-x-2.5">
              <span className="text-[10px] text-slate-500 font-mono font-bold bg-slate-900 px-2 py-1 rounded border border-slate-800">
                v1.0.0
              </span>
              <div className="flex flex-col text-left">
                <span className="text-xs font-bold text-slate-100 font-mono tracking-wide">NAVA STUDIO</span>
                <span className="text-[9px] text-amber-500/90 font-mono">INTELLIGENT VOCAL LAB</span>
              </div>
            </div>

            {isVip ? (
              <div onClick={() => setActiveTab('vip')} className="cursor-pointer bg-gradient-to-l from-amber-500 to-amber-600 border border-amber-400/30 text-slate-950 px-3 py-1.5 rounded-lg text-xs font-black flex items-center space-x-1.5 space-x-reverse shadow-md shadow-amber-500/10">
                <Crown className="w-3.5 h-3.5 text-slate-950" />
                <span>نسخه طلایی فعال 👑</span>
              </div>
            ) : (
              <button 
                onClick={() => setActiveTab('vip')}
                className="bg-slate-900 border border-slate-800 hover:bg-slate-800 text-amber-500 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center space-x-1.5 space-x-reverse transition"
              >
                <Crown className="w-3.5 h-3.5 text-amber-500" />
                <span>ارتقا به عضویت طلایی</span>
              </button>
            )}
          </div>

          {/* Persian App Name */}
          <div className="flex items-center space-x-3 space-x-reverse">
            <div className="bg-gradient-to-l from-amber-500 to-indigo-600 p-2.5 rounded-xl text-slate-950">
              <Mic className="w-5 h-5 text-slate-950 stroke-[2.5px]" />
            </div>
            <div>
              <h1 className="text-md font-extrabold text-slate-100 tracking-tight leading-none">صداسازی هوشمند نوا</h1>
              <p className="text-[10px] text-slate-400 mt-1">آنالیز و هدایت گام‌به‌گام تارهای صوتی از کلام خام تا صدای ایده آل</p>
            </div>
          </div>

        </div>
      </header>

      {/* MAIN LAYOUT WRAPPER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        
        {/* BRAND IDENTITY & SLOGANS SHOWCASE */}
        <BrandShowcase />
        
        {/* TAB WORKSPACE SELECTOR */}
        <div className="flex items-center justify-center border-b border-slate-900 pb-3">
          <div className="bg-slate-900/60 border border-slate-800/80 p-1 rounded-xl flex items-center text-xs font-bold">
            <button
              onClick={() => setActiveTab('vip')}
              className={`px-5 py-2 rounded-lg transition-all flex items-center space-x-1.5 space-x-reverse ${
                activeTab === 'vip'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/10'
                  : 'text-amber-500/80 hover:text-amber-400'
              }`}
            >
              <Crown className="w-4 h-4" />
              <span>پلن‌های درآمدزایی و VIP</span>
            </button>
            <button
              onClick={() => setActiveTab('coach')}
              className={`px-5 py-2 rounded-lg transition-all flex items-center space-x-1.5 space-x-reverse ${
                activeTab === 'coach'
                  ? 'bg-indigo-600 text-slate-100 shadow-md shadow-indigo-600/10'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>مربی خصوصی و رفع اشکال صوتی</span>
            </button>
            <button
              onClick={() => setActiveTab('challenge')}
              className={`px-5 py-2 rounded-lg transition-all flex items-center space-x-1.5 space-x-reverse ${
                activeTab === 'challenge'
                  ? 'bg-indigo-600 text-slate-100 shadow-md shadow-indigo-600/10'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Trophy className="w-4 h-4 text-amber-500" />
              <span>چالش هفتگی و تالار مشاهیر</span>
            </button>
            <button
              onClick={() => setActiveTab('radio')}
              className={`px-5 py-2 rounded-lg transition-all flex items-center space-x-1.5 space-x-reverse ${
                activeTab === 'radio'
                  ? 'bg-indigo-600 text-slate-100 shadow-md shadow-indigo-600/10'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Radio className="w-4 h-4 text-rose-400" />
              <span>رادیو سراسری نوا</span>
            </button>
            <button
              onClick={() => setActiveTab('breath')}
              className={`px-5 py-2 rounded-lg transition-all flex items-center space-x-1.5 space-x-reverse ${
                activeTab === 'breath'
                  ? 'bg-indigo-600 text-slate-100 shadow-md shadow-indigo-600/10'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Wind className="w-4 h-4 text-emerald-400" />
              <span>استودیوی تنفس بصری</span>
            </button>
            <button
              onClick={() => setActiveTab('practice')}
              className={`px-5 py-2 rounded-lg transition-all flex items-center space-x-1.5 space-x-reverse ${
                activeTab === 'practice'
                  ? 'bg-indigo-600 text-slate-100 shadow-md shadow-indigo-600/10'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>آزمایشگاه سنجش و ضبط صدا</span>
            </button>
          </div>
        </div>

        {/* WORKSPACE AREA */}
        <AnimatePresence mode="wait">
          {activeTab === 'practice' ? (
            <motion.div
              key="practice-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="space-y-8"
            >
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* WARMUPS SECTION (Right side in Persian) */}
                <div className="lg:col-span-1 space-y-6">
                  
                  {/* General Tips Information */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-600/5 rounded-full blur-2xl"></div>
                    <h3 className="text-sm font-bold text-indigo-400 mb-3 flex items-center space-x-1.5 space-x-reverse">
                      <Coffee className="w-4 h-4 text-indigo-400" />
                      <span>قوانین بهداشت و سلامت حنجره:</span>
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed text-right">
                      تارهای صوتی فیبرهایی عضلانی و بسیار ظریف هستند. پیش از شروع به ضبط در استودیو، حتماً از آب گرم یا دمنوش ملایم استفاده کنید. از تخلیه انفجاری گلو و نوشیدن مایعات تگری یا بسیار داغ پرهیز نمایید.
                    </p>
                  </div>

                  {/* Progressive Warmups Accordion */}
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl">
                    <h3 className="text-sm font-bold text-slate-200 mb-4 flex items-center space-x-2 space-x-reverse">
                      <Flame className="w-4 h-4 text-amber-500" />
                      <span>ورزش‌های اولیه گرم کردن حنجره (گرمایش صوتی):</span>
                    </h3>
                    <div className="space-y-4">
                      {CORNER_WEEP_EXERCISES.map((item, idx) => (
                        <div key={idx} className="bg-slate-950/40 border border-slate-800/60 p-3 rounded-xl hover:border-slate-700/60 transition">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full font-mono">
                              ⏱️ {item.duration}
                            </span>
                            <h4 className="text-xs font-bold text-slate-100">{item.title}</h4>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed mt-1 text-right">{item.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

                {/* RECORDER PANEL (Center side) */}
                <div className="lg:col-span-2 space-y-6">
                  <VoiceRecorder 
                    onRecordingComplete={handleRecordingComplete}
                    onReset={handleReset}
                    selectedTextTitle={selectedText ? selectedText.title : undefined}
                  />

                  {/* Feedback dashboard wrapper */}
                  <AnimatePresence mode="wait">
                    {isAnalyzing && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                      >
                        <AnalysisDashboard 
                          analysis={{} as any}
                          isLoading={true}
                          onRetake={handleReset}
                        />
                      </motion.div>
                    )}

                    {analysis && !isAnalyzing && (
                      <motion.div
                        initial={{ opacity: 0, y: 15 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -15 }}
                      >
                        <AnalysisDashboard 
                          analysis={analysis}
                          isLoading={false}
                          practiceTextTitle={selectedText ? selectedText.title : undefined}
                          onRetake={handleReset}
                        />
                      </motion.div>
                    )}

                    {analysisError && !isAnalyzing && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-5 text-rose-300 text-xs text-right leading-relaxed flex items-center space-x-2 space-x-reverse justify-center"
                      >
                        <span>⚠️ {analysisError} . لطفاً ارتباط اینترنتی خود را مجدد بررسی کنید.</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

              </div>

              {/* LITERARY SELECTIONS TEXT */}
              <PracticeTexts 
                selectedText={selectedText}
                onSelect={setSelectedText}
                isVip={isVip}
                onTriggerUpgrade={handleTriggerUpgrade}
              />
            </motion.div>
          ) : activeTab === 'coach' ? (
            <motion.div
              key="coach-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              {/* VOICE COACH DISCUSSION */}
              <VoiceCoachChat 
                isVip={isVip}
                onTriggerUpgrade={handleTriggerUpgrade}
              />
            </motion.div>
          ) : activeTab === 'challenge' ? (
            <motion.div
              key="challenge-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              {/* WEEKLY CHALLENGE & LEADERBOARD HALL OF FAME */}
              <WeeklyChallenge 
                onSelectChallengeText={(text) => {
                  setSelectedText(text);
                  setActiveTab('practice');
                }}
                isVip={isVip}
                onTriggerUpgrade={handleTriggerUpgrade}
              />
            </motion.div>
          ) : activeTab === 'breath' ? (
            <motion.div
              key="breath-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              {/* INTERACTIVE VISUAL BREATHING COACH */}
              <VocalTherapyGym />
            </motion.div>
          ) : activeTab === 'radio' ? (
            <motion.div
              key="radio-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              {/* RADIO STATION SHOWCASE */}
              <RadioStation />
            </motion.div>
          ) : (
            <motion.div
              key="vip-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              {/* VIP / PREMIUM BILLING HUB */}
              <PremiumBilling 
                isVip={isVip}
                onActivateVip={setIsVip}
              />
            </motion.div>
          )}
        </AnimatePresence>

      </main>

      {/* FOOTER DESIGNS */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 border-t border-slate-900 pt-6 text-center text-xs text-slate-500 leading-relaxed font-mono">
        <p>صداسازی هوشمند نوا ● آکادمی توسعه صداپیشگی و موسیقی با قدرت جادویی هوش مصنوعی Gemini</p>
        <p className="mt-1">تمامی کپی‌رایتهای ادبی متون محفوظ و متعلق به تمدن شعر و ادب پارسی است.</p>
      </footer>

    </div>
  );
}
