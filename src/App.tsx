import React, { useState } from 'react';
import { Mic, BookOpen, MessageSquare, Flame, Coffee, Trophy, Wind, Radio, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import VoiceRecorder from './components/VoiceRecorder';
import AnalysisDashboard from './components/AnalysisDashboard';
import PracticeTexts from './components/PracticeTexts';
import VoiceCoachChat from './components/VoiceCoachChat';
import WeeklyChallenge from './components/WeeklyChallenge';
import VocalTherapyGym from './components/VocalTherapyGym';
import RadioStation from './components/RadioStation';
import BrandShowcase from './components/BrandShowcase';
import SponsorSpace from './components/SponsorSpace';
import NavaLogo from './components/NavaLogo';
import { PracticeText, AnalysisResult } from './types';
import { CORNER_WEEP_EXERCISES } from './data';

type StudioTab = 'practice' | 'coach' | 'challenge' | 'breath' | 'radio';

export default function App() {
  const [activeTab, setActiveTab] = useState<StudioTab>('practice');
  const [selectedText, setSelectedText] = useState<PracticeText | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);

  const handleRecordingComplete = async (_audioBlob: Blob, base64Audio: string, mimeType: string) => {
    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysis(null);

    try {
      const response = await fetch('/api/analyze-audio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          base64Audio,
          mimeType,
          practiceText: selectedText,
          category: selectedText ? selectedText.category : 'voiceover',
        }),
      });

      if (!response.ok) {
        let serverError = 'سیستم ارزیابی با خطا مواجه شد. لطفاً اندازه صدای ضبط شده را کوتاه‌تر کرده و مجدداً امتحان کنید.';
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson?.error) serverError = errJson.error;
        } catch {
          // Use fallback error message
        }
        throw new Error(serverError);
      }

      const result = (await response.json()) as AnalysisResult;
      setAnalysis(result);
    } catch (err: unknown) {
      console.error('Analysis transmission error', err);
      const message = err instanceof Error ? err.message : 'خطا در برقراری ارتباط با سرور هوش مصنوعی.';
      setAnalysisError(message);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setAnalysis(null);
    setAnalysisError(null);
    setIsAnalyzing(false);
  };

  const navigateToStudio = (tab: StudioTab) => {
    setActiveTab(tab);
    document.getElementById('studio-workspace')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div id="app-root" className="min-h-screen bg-[#0F0D13] text-white font-sans antialiased text-right selection:bg-[#A238FF]/30 pb-12">
      {/* CLEAN 3-ZONE TOP BAR */}
      <header className="border-b border-white/10 bg-[#0F0D13]/95 backdrop-blur sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <a
            href="#app-root"
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-white hover:opacity-90 transition-opacity"
          >
            <NavaLogo size="sm" />
            <span className="text-lg font-black tracking-tight">نوا</span>
          </a>

          {/* Zone 2: Concise Navigation Links */}
          <nav className="hidden md:flex items-center gap-7 text-xs font-semibold text-slate-300">
            <button
              type="button"
              onClick={() => navigateToStudio('practice')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'practice' ? 'text-white' : ''
              }`}
            >
              ضبط و سنجش
            </button>
            <button
              type="button"
              onClick={() => navigateToStudio('coach')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'coach' ? 'text-white' : ''
              }`}
            >
              مربی هوشمند
            </button>
            <button
              type="button"
              onClick={() => navigateToStudio('breath')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'breath' ? 'text-white' : ''
              }`}
            >
              تنفس بصری
            </button>
            <button
              type="button"
              onClick={() => navigateToStudio('radio')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'radio' ? 'text-white' : ''
              }`}
            >
              رادیو نوا
            </button>
            <button
              type="button"
              onClick={() => navigateToStudio('challenge')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'challenge' ? 'text-white' : ''
              }`}
            >
              چالش هفتگی
            </button>
          </nav>

          {/* Zone 3: Single Primary Free CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => navigateToStudio('practice')}
              className="px-5 py-2 rounded-full text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer bg-[#A238FF] hover:bg-[#8E24F0] text-white"
            >
              <Mic className="w-3.5 h-3.5" />
              <span>شروع ضبط رایگان</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN LAYOUT WRAPPER */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        {/* FOCUSED DEEZER-INSPIRED HERO & QUICK ENTRY */}
        <BrandShowcase
          onStartPractice={() => navigateToStudio('practice')}
          onNavigateTab={navigateToStudio}
        />

        {/* RESPONSIVE TAB WORKSPACE SELECTOR (5 FREE MODULES) */}
        <div id="studio-workspace" className="scroll-mt-20 flex items-center justify-start md:justify-center border-b border-white/10 pb-4 overflow-x-auto scrollbar-thin">
          <div className="bg-[#18161E] border border-white/10 p-1.5 rounded-full flex items-center gap-1 text-xs font-semibold shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('practice')}
              className={`px-4 py-2 rounded-full transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'practice'
                  ? 'bg-[#A238FF] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>ضبط و سنجش</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('coach')}
              className={`px-4 py-2 rounded-full transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'coach'
                  ? 'bg-[#A238FF] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>مربی هوشمند</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('breath')}
              className={`px-4 py-2 rounded-full transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'breath'
                  ? 'bg-[#A238FF] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Wind className="w-4 h-4 text-emerald-400" />
              <span>تنفس بصری</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('radio')}
              className={`px-4 py-2 rounded-full transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'radio'
                  ? 'bg-[#A238FF] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Radio className="w-4 h-4 text-rose-400" />
              <span>رادیو نوا</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('challenge')}
              className={`px-4 py-2 rounded-full transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'challenge'
                  ? 'bg-[#A238FF] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>چالش هفتگی</span>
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
                {/* WARMUPS SECTION */}
                <div className="lg:col-span-1 space-y-6">
                  <div className="bg-[#18161E] border border-white/10 rounded-2xl p-5 relative overflow-hidden">
                    <h3 className="text-sm font-bold text-[#C884FF] mb-3 flex items-center gap-1.5">
                      <Coffee className="w-4 h-4 text-[#C884FF]" />
                      <span>قوانین بهداشت و سلامت حنجره:</span>
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed text-right">
                      تارهای صوتی فیبرهایی عضلانی و بسیار ظریف هستند. پیش از شروع ضبط در استودیو، حتماً از آب ولرم یا دمنوش ملایم استفاده کنید و از نوشیدن مایعات خیلی سرد یا خیلی داغ پرهیز نمایید.
                    </p>
                  </div>

                  <div className="bg-[#18161E] border border-white/10 rounded-2xl p-5">
                    <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                      <Flame className="w-4 h-4 text-[#C884FF]" />
                      <span>ورزش‌های اولیه گرم‌کردن حنجره:</span>
                    </h3>
                    <div className="space-y-3">
                      {CORNER_WEEP_EXERCISES.map((item, idx) => (
                        <div key={idx} className="bg-[#0F0D13] border border-white/10 p-3.5 rounded-xl hover:border-white/20 transition">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <h4 className="text-xs font-bold text-white">{item.title}</h4>
                            <span className="text-[11px] font-medium text-[#C884FF] tabular-nums shrink-0">
                              {item.duration}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 leading-relaxed mt-1 text-right">{item.desc}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* RECORDER PANEL */}
                <div className="lg:col-span-2 space-y-6">
                  <VoiceRecorder
                    onRecordingComplete={handleRecordingComplete}
                    onReset={handleReset}
                    selectedTextTitle={selectedText ? selectedText.title : undefined}
                  />

                  <AnimatePresence mode="wait">
                    {isAnalyzing && (
                      <motion.div
                        key="loading-analysis"
                        initial={{ opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.98 }}
                      >
                        <AnalysisDashboard
                          analysis={{} as AnalysisResult}
                          isLoading={true}
                          onRetake={handleReset}
                        />
                      </motion.div>
                    )}

                    {analysis && !isAnalyzing && (
                      <motion.div
                        key="ready-analysis"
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
                        key="error-analysis"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="bg-rose-500/10 border border-rose-500/25 rounded-xl p-5 text-rose-300 text-xs text-right leading-relaxed flex items-center gap-2 justify-center"
                      >
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                        <span>{analysisError}</span>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>

              <PracticeTexts
                selectedText={selectedText}
                onSelect={setSelectedText}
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
              <VoiceCoachChat />
            </motion.div>
          ) : activeTab === 'challenge' ? (
            <motion.div
              key="challenge-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <WeeklyChallenge
                onSelectChallengeText={(text) => {
                  setSelectedText(text);
                  navigateToStudio('practice');
                }}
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
              <VocalTherapyGym />
            </motion.div>
          ) : (
            <motion.div
              key="radio-tab"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
            >
              <RadioStation />
            </motion.div>
          )}
        </AnimatePresence>

        {/* NON-INTRUSIVE AD / SPONSOR & SHARE GROWTH SECTION */}
        <SponsorSpace />
      </main>

      {/* QUIET FOOTER */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 border-t border-white/10 pt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-400">
        <p>صداسازی هوشمند نوا · مربی رایگان بیان، گویندگی و آواز فارسی</p>
        <p>تمامی حقوق ادبی متون متعلق به ادبیات فارسی است.</p>
      </footer>
    </div>
  );
}
