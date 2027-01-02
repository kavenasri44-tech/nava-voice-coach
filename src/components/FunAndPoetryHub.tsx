import React, { useEffect, useState } from 'react';
import { BookOpen, Palette, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import FalHafezStudio from './FalHafezStudio';
import VoiceArtStudio from './VoiceArtStudio';
import VoiceVibeQuiz from './VoiceVibeQuiz';
import { PracticeText } from '../types';

export type FunHubMode = 'hafez' | 'art' | 'vibe';

interface FunAndPoetryHubProps {
  defaultName?: string;
  initialMode?: FunHubMode;
  onPracticeGhazal: (text: PracticeText) => void;
  onShareBonus?: () => void;
}

export default function FunAndPoetryHub({
  defaultName = '',
  initialMode = 'hafez',
  onPracticeGhazal,
  onShareBonus,
}: FunAndPoetryHubProps) {
  const [mode, setMode] = useState<FunHubMode>(initialMode);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  const modes: Array<{ id: FunHubMode; label: string; icon: React.ReactNode }> = [
    { id: 'hafez', label: 'فال حافظ صوتی', icon: <BookOpen className="w-4 h-4" /> },
    { id: 'art', label: 'تابلوی صدای من', icon: <Palette className="w-4 h-4" /> },
    { id: 'vibe', label: 'حال‌وهوای صدا', icon: <Sparkles className="w-4 h-4" /> },
  ];

  return (
    <section aria-label="فال حافظ، تابلوی صدا و سرگرمی" className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#F3E6DA]/12 pb-4">
        <div className="text-right space-y-1">
          <h2 className="font-poem text-2xl sm:text-3xl font-bold text-[#FAF3EA]">
            گوشه‌ی دل، فال و هنر صدا
          </h2>
          <p className="text-xs text-[#B9A7B8]">
            لحظه‌ای برای سرگرمی شاعرانه، ساخت پوستر از صدایت و اشتراک‌گذاری با دوستان.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#221729] border border-[#F3E6DA]/12 rounded-full w-fit text-xs font-semibold">
          {modes.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`relative px-4 py-2 rounded-full transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                  active ? 'text-[#FAF3EA]' : 'text-[#B9A7B8] hover:text-[#FAF3EA]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="funHubActiveTab"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-gradient-to-l from-[#B84A69] to-[#9E3B59]"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {m.icon}
                  <span>{m.label}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {mode === 'hafez' ? (
          <motion.div
            key="hub-hafez"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <FalHafezStudio
              onPracticeGhazal={onPracticeGhazal}
              onShareBonus={onShareBonus}
            />
          </motion.div>
        ) : mode === 'art' ? (
          <motion.div
            key="hub-art"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <VoiceArtStudio
              defaultName={defaultName}
              onArtCreated={onShareBonus}
            />
          </motion.div>
        ) : (
          <motion.div
            key="hub-vibe"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <VoiceVibeQuiz
              defaultName={defaultName}
              onShareBonus={onShareBonus}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
