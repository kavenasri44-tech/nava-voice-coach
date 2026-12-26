import React, { useState, useRef, useEffect } from 'react';
import { VoiceCoach, ChatMessage } from '../types';
import { VOICE_COACHES } from '../data';
import { Send, Bot, User, Loader2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import SectionWatermark from './SectionWatermark';

interface VoiceCoachChatProps {
  initialCoachId?: string;
}

export default function VoiceCoachChat({ initialCoachId }: VoiceCoachChatProps) {
  const [selectedCoach, setSelectedCoach] = useState<VoiceCoach>(() => {
    if (initialCoachId) {
      const found = VOICE_COACHES.find((c) => c.id === initialCoachId);
      if (found) return found;
    }
    return VOICE_COACHES[0];
  });
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialCoachId) {
      const found = VOICE_COACHES.find((c) => c.id === initialCoachId);
      if (found) setSelectedCoach(found);
    }
  }, [initialCoachId]);

  useEffect(() => {
    resetChat(selectedCoach);
  }, [selectedCoach]);

  const resetChat = (coach: VoiceCoach) => {
    setChatError(null);
    let greeting = '';
    if (coach.id === 'coach-1') {
      greeting =
        'درود بر تو دوست هنردوست من. برای هموار کردن مسیر آواز سنتی، تحریرها و نفس‌گیری دیافراگمی آماده‌ام. می‌خواهی روی کدام قطعه یا تکنیک کار کنیم؟';
    } else if (coach.id === 'coach-2') {
      greeting =
        'سلام و احترام. من سیمین آوا هستم، مربی گویندگی و دکلمه. خوشحال می‌شوم تکنیک آکسان‌گذاری، کنترل سرعت و طنین کلام را با هم تمرین کنیم.';
    } else if (coach.id === 'coach-4') {
      greeting =
        'سلام هنرمند عزیز! من استاد نواساز، مربی ساز و تئوری موسیقی هستم. هر سؤالی درباره کوک ساز، مضراب و آرشه، تمرین با مترونوم یا گام و دستگاه‌های موسیقی دارید بپرسید.';
    } else {
      greeting =
        'سلام! من دکتر صداساز هستم. آماده‌ام با تمرین‌های علمی لرزش لب، رهاسازی فک و بهداشت تارهای صوتی، گرفتگی و خستگی صدای شما را برطرف کنم.';
    }

    setMessages([
      {
        id: 'welcome-msg',
        role: 'model',
        text: greeting,
        timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  };

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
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
      timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setIsSending(true);

    try {
      const chatHistory = updatedMessages.map((m) => ({
        role: m.role,
        text: m.text,
      }));

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          coachId: selectedCoach.id,
          chatHistory,
          latestMessage: text,
        }),
      });

      if (!response.ok) {
        throw new Error('سیستم مربی موقتاً پاسخ نداد. لطفاً دوباره امتحان کنید.');
      }

      const data = await response.json();

      const coachMsg: ChatMessage = {
        id: Math.random().toString(),
        role: 'model',
        text: data.reply,
        timestamp: new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, coachMsg]);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'خطا در برقراری ارتباط با مربی هوشمند.';
      setChatError(message);
    } finally {
      setIsSending(false);
    }
  };

  const quickPrompts =
    selectedCoach.id === 'coach-4'
      ? [
          { title: 'برنامه تمرین با مترونوم', prompt: 'چطور سرعت دست و دقت ریتم خود را با مترونوم بدون شتاب‌زدگی افزایش دهم؟' },
          { title: 'رفع فالش بودن و کوک', prompt: 'برای تشخیص و اصلاح نت‌های فالش هنگام نواختن چه تمرین گوشی پیشنهاد می‌کنید؟' },
          { title: 'آشنایی با دستگاه شور و ماهور', prompt: 'تفاوت حال‌وهوا و نت شاهد در دستگاه شور و ماهور را ساده توضیح دهید.' },
        ]
      : [
          { title: 'تقویت طنین و زنگ صدا', prompt: 'چگونه طنین و رزونانس صوتی خود را تقویت کنم که صدا زنگدار شود؟' },
          { title: 'رفع گرفتگی گلو', prompt: 'برای رفع خستگی تارهای صوتی و گرفتگی گلو قبل از ضبط چه تمرینی پیشنهاد می‌کنید؟' },
          { title: 'کنترل سرعت و تپق', prompt: 'چگونه نفس کم نیاورم و کلمات سنگین را شفاف و بدون تپق بیان کنم؟' },
        ];

  return (
    <div id="voice-coach-chat-root" className="bg-[#17171B] border border-white/10 rounded-2xl p-6 flex flex-col h-[680px] relative overflow-hidden">
      <SectionWatermark variant="coach" />
      <div className="relative z-10 border-b border-white/10 pb-4 mb-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-base font-bold text-white">گفتگو با مربی خصوصی صدا و ساز</h3>
          <span className="text-xs font-medium text-[#FFD9A0]">دسترسی رایگان به هر ۴ مربی</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {VOICE_COACHES.map((coach) => {
            const isActive = selectedCoach.id === coach.id;
            return (
              <button
                key={coach.id}
                type="button"
                onClick={() => {
                  if (!isSending) setSelectedCoach(coach);
                }}
                disabled={isSending}
                className={`p-3 rounded-xl border text-right transition-colors flex items-center gap-3 cursor-pointer ${
                  isActive
                    ? 'bg-[#F5B544]/15 border-[#F5B544]'
                    : 'bg-[#101013] border-white/10 hover:border-white/25'
                }`}
              >
                <span className="text-xl bg-[#17171B] w-10 h-10 rounded-lg flex items-center justify-center border border-white/10 shrink-0">
                  {coach.avatarEmoji}
                </span>
                <div className="overflow-hidden">
                  <h4 className="text-xs font-bold text-white truncate">{coach.name}</h4>
                  <span className="text-[11px] text-slate-400 block truncate mt-0.5">{coach.farsiRole}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-1 py-2 space-y-4 flex flex-col scrollbar-thin">
        <AnimatePresence initial={false}>
          {messages.map((m) => {
            const isBot = m.role === 'model';
            return (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className={`flex w-full ${isBot ? 'justify-start' : 'justify-end'}`}
              >
                <div className={`flex items-start gap-2.5 max-w-[85%] ${isBot ? 'flex-row' : 'flex-row-reverse'}`}>
                  <div
                    className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 text-xs ${
                      isBot
                        ? 'bg-[#F5B544]/15 border-[#F5B544]/40 text-[#FFD9A0]'
                        : 'bg-white/10 border-white/20 text-white'
                    }`}
                  >
                    {isBot ? <Bot className="w-4 h-4" /> : <User className="w-4 h-4" />}
                  </div>

                  <div className="space-y-1">
                    <div
                      className={`p-3.5 rounded-2xl text-xs leading-relaxed text-right whitespace-pre-line ${
                        isBot
                          ? 'bg-[#101013] border border-white/10 text-slate-200 rounded-tr-none'
                          : 'bg-[#F5B544] text-[#0A0A0C] rounded-tl-none'
                      }`}
                    >
                      {m.text}
                    </div>
                    <span className="text-[10px] text-slate-500 block text-right font-mono tabular-nums px-1">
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
            <div className="flex items-center gap-2 bg-[#101013] border border-white/10 p-3 rounded-2xl rounded-tr-none text-xs text-slate-300">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FFD9A0]" />
              <span>مربی در حال نوشتن پاسخ است...</span>
            </div>
          </div>
        )}

        {chatError && (
          <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl p-3 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span className="text-right">{chatError}</span>
          </div>
        )}

        <div ref={threadEndRef} />
      </div>

      <div className="pt-3 border-t border-white/10 flex flex-wrap gap-2 justify-start mb-2">
        {quickPrompts.map((qp, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => handleSend(qp.prompt)}
            disabled={isSending}
            className="bg-[#101013] hover:bg-[#26262C] border border-white/10 text-xs text-[#FFD9A0] hover:text-white px-3 py-1.5 rounded-full font-medium transition-colors cursor-pointer"
          >
            {qp.title}
          </button>
        ))}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`پیامی برای ${selectedCoach.name} بنویسید...`}
          disabled={isSending}
          className="flex-1 bg-[#101013] text-white border border-white/15 rounded-full px-5 py-3 text-xs focus:outline-none focus:border-[#F5B544] transition text-right"
        />
        <button
          type="submit"
          disabled={!input.trim() || isSending}
          className="bg-[#F5B544] hover:bg-[#D99A2B] text-[#0A0A0C] p-3 rounded-full transition-colors flex items-center justify-center disabled:opacity-40 cursor-pointer"
          aria-label="ارسال پیام"
        >
          <Send className="w-4 h-4 transform rotate-180" />
        </button>
      </form>
    </div>
  );
}
