import React, { useState, useRef, useEffect } from 'react';
import { VoiceCoach, ChatMessage } from '../types';
import { VOICE_COACHES } from '../data';
import { MessageSquare, Send, Bot, User, Award, Loader2, Sparkles, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface VoiceCoachChatProps {
  onRecordingCompletePayload?: { base64Audio: string; selectedTextId?: string } | null;
  isVip: boolean;
  onTriggerUpgrade: () => void;
}

export default function VoiceCoachChat({ onRecordingCompletePayload, isVip, onTriggerUpgrade }: VoiceCoachChatProps) {
  const [selectedCoach, setSelectedCoach] = useState<VoiceCoach>(isVip ? VOICE_COACHES[0] : VOICE_COACHES[1]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  // Synchronize initial selection if status changes
  useEffect(() => {
    if (!isVip && selectedCoach.id === 'coach-1') {
      setSelectedCoach(VOICE_COACHES[1]);
    }
  }, [isVip]);

  // Initialize with coach greetings
  useEffect(() => {
    resetChat(selectedCoach);
  }, [selectedCoach]);

  const resetChat = (coach: VoiceCoach) => {
    setChatError(null);
    let greeting = '';
    if (coach.id === 'coach-1') {
      greeting = `درود بر تو فرزند هنردوست من. سیم‌های صوتی همواره امانت بزرگ الهی هستند. برای هموار کردن مسیرِ پرفرازونشیب آواز سنتی، تحریرهای داوودی و ردیف‌خوانی آماده‌ام. چه مبحثی از صدا را تشنه آموزش هستی؟ می‌خواهی با هم صدایت را صیقل دهیم؟`;
    } else if (coach.id === 'coach-2') {
      greeting = `سلام و احترام هم‌سفر مهربان کلمات. من سیمین آوا هستم، همراه شما عهده‌دار گویندگی و دکلومه در رادیو. تارهای صوتی رسا و نفوذِ لحن، یک کلام جادویی ایجاد می‌کنند. خوشحال خواهم شد تکنیک آکسان‌گذاری، کنترل طنین و ریتم متون هنری را با هم تمرین کنیم. بفرمایید شنوا هستم.`;
    } else {
      greeting = `سلام خدمت شما دوست گرامی و جویای سلامت صدا. من دکتر صداساز هستم، آماده‌ام تا به پشتوانه ساختار فیزیولوژی صوتی، تنش شانه، حنجره و گرفتگی‌های صوتی شما را کاهش دهم. تمرینات لرزش فکی، گلیساندو و ارتقای بهداشت صوتی کارهایی است که باهم آغاز می‌کنیم!`;
    }

    setMessages([
      {
        id: 'welcome-msg',
        role: 'model',
        text: greeting,
        timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  const scrollToBottom = () => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isSending]);

  const handleSend = async (textToSend?: string) => {
    const text = textToSend || input;
    if (!text.trim() || isSending) return;

    if (!textToSend) setInput('');
    setChatError(null);

    const userMsg: ChatMessage = {
      id: Math.random().toString(),
      role: 'user',
      text: text,
      timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setIsSending(true);

    try {
      // Build standard model chat request format: Map our message interface array
      const chatHistory = updatedMessages.map(m => ({
        role: m.role,
        text: m.text
      }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          coachId: selectedCoach.id,
          chatHistory: chatHistory,
          latestMessage: text
        })
      });

      if (!response.ok) {
        throw new Error('سیستم مربی موقتاً با خطا مواجه شد. لطفاً ثانیه‌ای دیگر تلاش کنید.');
      }

      const data = await response.json();
      
      const coachMsg: ChatMessage = {
        id: Math.random().toString(),
        role: 'model',
        text: data.reply,
        timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })
      };

      setMessages(prev => [...prev, coachMsg]);
    } catch (err: any) {
      console.error('Chat routing error', err);
      setChatError(err.message || 'خطا در برقراری ارتباط با مربی هوشمند.');
    } finally {
      setIsSending(false);
    }
  };

  // Pre-configured Persian prompt quick questions for fast feedback loops
  const quickPrompts = [
    { title: 'تقویت نتها و آوا', prompt: 'چگونه طنین و رزونانس صوتی خود را تقویت کنم که صدا زنگدار شود؟' },
    { title: 'درمان خشکی صدا', prompt: 'برای درمان تنش شدید تارهای صوتی و گرفتگی گلو قبل از ضبط چه تمرینی پیشنهاد میکنید؟' },
    { title: 'کنترل سرعت و تپق', prompt: 'چگونه نفس کم نیاورم و کلمات سنگین را شفاف و بدون تپق زدن بیان کنم؟' }
  ];

  return (
    <div id="voice-coach-chat-root" className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl flex flex-col h-[650px] relative overflow-hidden">
      
      {/* HEADER: Coach selectors */}
      <div className="border-b border-slate-800/60 pb-4 mb-4">
        <span className="text-xs font-mono font-semibold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded-full mb-3 inline-block">
          گفتگوی خصوصی با اساتید صوتی ایران
        </span>
        <h3 className="text-base font-bold text-slate-100 mb-4 text-right">
          یک مربی اختصاصی برای هدایت گام‌به‌گام صدای خود تا ایده آل برگزینید:
        </h3>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {VOICE_COACHES.map((coach) => {
            const isActive = selectedCoach.id === coach.id;
            const isLocked = coach.id === 'coach-1' && !isVip;
            return (
              <button
                key={coach.id}
                onClick={() => {
                  if (isLocked) {
                    onTriggerUpgrade();
                  } else {
                    if (!isSending) setSelectedCoach(coach);
                  }
                }}
                disabled={isSending && !isLocked}
                className={`p-3 rounded-xl border text-right transition flex items-center space-x-3 space-x-reverse relative ${
                  isActive 
                    ? `bg-gradient-to-l ${coach.accentColor}/10 border-indigo-500 ring-1 ring-indigo-500/30` 
                    : isLocked
                      ? 'bg-slate-950/20 border-slate-900 opacity-60 hover:opacity-90 hover:border-amber-500/30'
                      : 'bg-slate-950/40 border-slate-800/80 hover:bg-slate-950/80 hover:border-slate-700'
                }`}
              >
                {isLocked && (
                  <span className="absolute top-1 left-1.5 text-[8px] font-bold px-1 py-0.5 bg-amber-500 text-slate-950 rounded uppercase">
                    طلایی 🔐
                  </span>
                )}
                <span className="text-2xl bg-slate-900 w-10 h-10 rounded-lg flex items-center justify-center border border-slate-800/50">
                  {coach.avatarEmoji}
                </span>
                <div className="overflow-hidden">
                  <h4 className="text-xs font-bold text-slate-100 truncate">{coach.name}</h4>
                  <span className="text-[10px] text-slate-400 block truncate mt-0.5">{coach.farsiRole}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* MESSAGES VIEWPORT CONTAINER */}
      <div className="flex-1 overflow-y-auto px-1 py-2 space-y-4 flex flex-col scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
        <AnimatePresence initial={false}>
          {messages.map((m) => {
            const isBot = m.role === 'model';
            return (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`flex w-full ${isBot ? 'justify-start' : 'justify-end'}`}
              >
                <div className={`flex items-start space-x-2 space-x-reverse max-w-[85%] ${isBot ? 'flex-row' : 'flex-row-reverse'}`}>
                  {/* Avatar bubble */}
                  <div className={`w-8 h-8 rounded-full border flex items-center justify-center flex-shrink-0 text-xs ${
                    isBot 
                      ? 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400' 
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-500'
                  }`}>
                    {isBot ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                  </div>

                  <div className="space-y-1">
                    {/* Chat dialog bubble itself */}
                    <div className={`p-3.5 rounded-2xl text-xs leading-relaxed text-right whitespace-pre-line ${
                      isBot 
                        ? 'bg-slate-950 border border-slate-800 text-slate-300 rounded-tr-none' 
                        : 'bg-gradient-to-l from-indigo-600 to-indigo-700 text-slate-100 rounded-tl-none shadow-md shadow-indigo-600/10'
                    }`}>
                      {m.text}
                    </div>
                    {/* Time meta */}
                    <span className="text-[9px] text-slate-500 block text-right font-mono px-1">
                      {m.timestamp}
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>

        {isSending && (
          <div className="flex justify-start">
            <div className="flex items-center space-x-2 space-x-reverse bg-slate-950 border border-slate-800/80 p-3 rounded-2xl rounded-tr-none text-xs text-slate-400">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
              <span>مربی در حال اندیشیدن و پاسخ‌نویسی صوتی...</span>
            </div>
          </div>
        )}

        {chatError && (
          <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 text-rose-300 text-xs flex items-center space-x-2 space-x-reverse">
            <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
            <span className="text-right">{chatError}</span>
          </div>
        )}

        <div ref={threadEndRef} />
      </div>

      {/* QUICK PROMPTS PANELS */}
      <div className="pt-2 border-t border-slate-800/50 flex flex-wrap gap-2 justify-end mb-2">
        {quickPrompts.map((qp, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(qp.prompt)}
            disabled={isSending}
            className="bg-slate-950 hover:bg-slate-8 hover:border-slate-700 border border-slate-800/80 text-[10px] text-indigo-400 hover:text-indigo-300 px-3 py-1.5 rounded-lg font-medium transition text-right max-w-full truncate"
          >
            ⭐ {qp.title}
          </button>
        ))}
      </div>

      {/* CHAT INPUT FORM */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center space-x-2 space-x-reverse"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`پیامی برای ${selectedCoach.name} بنویسید...`}
          disabled={isSending}
          className="flex-1 bg-slate-950 text-slate-200 border border-slate-800/80 rounded-xl px-4 py-3 text-xs focus:outline-none focus:border-indigo-500 transition text-right font-medium"
        />
        <button
          type="submit"
          disabled={!input.trim() || isSending}
          className="bg-indigo-600 hover:bg-indigo-500 text-slate-100 p-3 rounded-xl transition focus:outline-none flex items-center justify-center disabled:opacity-40"
        >
          <Send className="w-4 h-4 transform rotate-180" />
        </button>
      </form>
    </div>
  );
}
