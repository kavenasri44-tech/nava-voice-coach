// Studio Nava Telegram bot (phase 1): audience-acquisition bot logic shared by
// the Cloudflare Worker (production) and the Node server. Pure logic +
// update handling with injected dependencies so it is unit-testable and the
// bot token never appears here.

export const BOT_USERNAME = 'Studionava_radio_bot';
export const SITE_URL = 'https://studionava.ir';

export type BotTopicId = 'practice' | 'poem' | 'episode' | 'challenge';

export interface BotTopic {
  id: BotTopicId;
  label: string;
  description: string;
}

export const BOT_TOPICS: BotTopic[] = [
  { id: 'practice', label: '🎤 تمرین صدا', description: 'تمرین کوتاه روزانه صدا و آواز' },
  { id: 'poem', label: '📜 شعر روز', description: 'یک بیت و نکته خوانش، هر صبح' },
  { id: 'episode', label: '🎧 قسمت جدید رادیو', description: 'خبر انتشار قسمت‌های تازه رادیو نوا' },
  { id: 'challenge', label: '🏆 چالش هفته', description: 'چالش هفتگی آواز و دکلمه' },
];

export const BOT_COMMANDS = [
  { command: 'start', description: 'شروع و منوی اصلی نوا' },
  { command: 'hafez', description: '🔮 فال حافظ' },
  { command: 'voice', description: '🎙 کارت شخصیت صدا' },
  { command: 'radio', description: '🎧 رادیو نوا' },
  { command: 'subscribe', description: '📬 اشتراک موضوعی' },
  { command: 'challenge', description: '🏆 چالش هفته' },
  { command: 'invite', description: '👥 دعوت از دوستان' },
  { command: 'stop', description: 'لغو همه اشتراک‌ها' },
];

export interface InlineButton {
  text: string;
  url?: string;
  callback_data?: string;
}
export type InlineKeyboard = InlineButton[][];

export function botDeepLink(param?: string): string {
  return param ? `https://t.me/${BOT_USERNAME}?start=${encodeURIComponent(param)}` : `https://t.me/${BOT_USERNAME}`;
}

export function mainMenuKeyboard(): InlineKeyboard {
  return [
    [
      { text: '🔮 فال حافظ', callback_data: 'menu:hafez' },
      { text: '🎙 کارت صدا', callback_data: 'menu:voice' },
    ],
    [
      { text: '🎧 رادیو نوا', url: `${SITE_URL}/radio` },
      { text: '🏆 چالش هفته', url: `${SITE_URL}/challenge` },
    ],
    [
      { text: '📬 اشتراک موضوعی', callback_data: 'menu:subscribe' },
      { text: '👥 دعوت دوست', callback_data: 'menu:invite' },
    ],
  ];
}

export function topicKeyboard(subscribed: BotTopicId[]): InlineKeyboard {
  const rows: InlineKeyboard = BOT_TOPICS.map((t) => [
    {
      text: `${subscribed.includes(t.id) ? '✅' : '⬜'} ${t.label}`,
      callback_data: `topic:${t.id}`,
    },
  ]);
  rows.push([{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }]);
  return rows;
}

/** Inline buttons attached under channel posts. */
export function channelPostButtons(sitePath: string): InlineKeyboard {
  const path = sitePath.startsWith('/') ? sitePath : `/${sitePath}`;
  return [
    [
      { text: '🎧 گوش بده', url: `${SITE_URL}${path}` },
      { text: '🔮 فال حافظ', url: botDeepLink('hafez') },
      { text: '🎙 کارت صدا', url: botDeepLink('voice') },
    ],
  ];
}

export type StartAction = 'hafez' | 'voice' | 'radio' | 'challenge' | 'subscribe' | 'home';

export interface ParsedStart {
  action: StartAction;
  referrerId: string | null;
}

export function parseStartParam(param: string | null | undefined): ParsedStart {
  const p = String(param || '').trim();
  if (p.startsWith('ref_')) {
    const id = p.slice(4).replace(/[^0-9]/g, '').slice(0, 20);
    return { action: 'home', referrerId: id || null };
  }
  if (p === 'hafez' || p === 'voice' || p === 'radio' || p === 'challenge' || p === 'subscribe') {
    return { action: p, referrerId: null };
  }
  return { action: 'home', referrerId: null };
}

export function toggleTopic(current: BotTopicId[], topic: BotTopicId): BotTopicId[] {
  return current.includes(topic) ? current.filter((t) => t !== topic) : [...current, topic];
}

export function isBotTopic(value: string): value is BotTopicId {
  return BOT_TOPICS.some((t) => t.id === value);
}

/** Simple per-chat rate limiter (in-memory; resets on isolate restart). */
export class ChatRateLimiter {
  private hits = new Map<string, number[]>();
  constructor(
    private limit = 20,
    private windowMs = 60_000
  ) {}
  allow(chatId: string, now = Date.now()): boolean {
    const arr = (this.hits.get(chatId) || []).filter((t) => now - t < this.windowMs);
    if (arr.length >= this.limit) {
      this.hits.set(chatId, arr);
      return false;
    }
    arr.push(now);
    this.hits.set(chatId, arr);
    if (this.hits.size > 5000) this.hits.clear();
    return true;
  }
}

export interface HafezFalLike {
  id: string;
  title: string;
  ghazalNumber: string;
  verses: string;
  interpretation: string;
  luckyNote?: string;
}

export function buildHafezMessage(fal: HafezFalLike): { text: string; keyboard: InlineKeyboard } {
  const shareText = `🔮 فال حافظ من در استودیو نوا: «${fal.title}» — تو هم نیت کن و فالت رو بگیر:`;
  const text = [
    `🔮 فال حافظ — ${fal.title} (${fal.ghazalNumber})`,
    '',
    fal.verses,
    '',
    `✨ تفسیر: ${fal.interpretation}`,
    fal.luckyNote ? `🍀 ${fal.luckyNote}` : '',
    '',
    'نوا — تنها نواست که می‌ماند 🎙️',
  ]
    .filter(Boolean)
    .join('\n');
  return {
    text,
    keyboard: [
      [
        { text: '🔮 فال دوباره', callback_data: 'menu:hafez' },
        {
          text: '💌 برای دوستم بفرست',
          url: `https://t.me/share/url?url=${encodeURIComponent(botDeepLink('hafez'))}&text=${encodeURIComponent(shareText)}`,
        },
      ],
      [{ text: '🎧 فال صوتی در سایت', url: `${SITE_URL}/hafez` }],
      [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }],
    ],
  };
}

const DAILY_PRACTICES = [
  'تمرین امروز: یک دم عمیق دیافراگمی بگیر و روی صدای «ممم» با لب بسته، لرزش آرام صورت را حس کن؛ سه بار تکرار کن و بعد یک جمله کوتاه بخوان.',
  'تمرین امروز: یک آهنگ آشنا پخش کن و ضربش را با انگشت همراهی کن؛ بعد آهنگ را قطع کن و ۱۰ ثانیه همان ضرب را ثابت ادامه بده.',
  'تمرین امروز: یک بیت شعر را سه بار بخوان؛ بار اول آرام، بار دوم با مکث روی واژه‌های کلیدی، بار سوم با حس و لبخند در صدا.',
  'تمرین امروز: روی نت راحت صدایت، صدای «آ» را ۵ ثانیه نگه دار؛ بدون فشار گلو، فقط با پشتیبانی نفس. سه نوبت انجام بده.',
  'تمرین امروز: یک جمله را با سه حس متفاوت بخوان: شاد، آرام و حماسی. تفاوت رنگ صدایت را گوش کن.',
  'تمرین امروز: ۲ دقیقه با صدای بلند و شمرده بخوان و روی تلفظ «ق» و «غ» دقت کن؛ وضوح کلام، نیمی از زیبایی صداست.',
  'تمرین امروز: پیش از خواندن، شانه‌ها را رها کن و فک را آرام تکان بده؛ صدای آزاد از بدنِ رها می‌آید.',
];

export function dailyTopicMessage(topic: BotTopicId, dateKey: string, poemVerse?: string): string | null {
  const day = Math.floor(new Date(`${dateKey}T12:00:00Z`).getTime() / 86400000);
  if (topic === 'practice') {
    return `🎤 تمرین صدای امروز\n\n${DAILY_PRACTICES[Math.abs(day) % DAILY_PRACTICES.length]}\n\nتمرین و تحلیل رایگان صدا: ${SITE_URL}/studio`;
  }
  if (topic === 'poem' && poemVerse) {
    return `📜 شعر روز نوا\n\n${poemVerse}\n\nفال و خوانش کامل در سایت: ${SITE_URL}/hafez`;
  }
  if (topic === 'challenge') {
    return `🏆 چالش این هفته نوا منتظر صدای توست؛ یک اجرای کوتاه ضبط کن و در چالش شرکت کن:\n${SITE_URL}/challenge`;
  }
  return null;
}

/** Dedupe claim key for a topic broadcast on a given Tehran date. */
export function topicBroadcastKey(topic: BotTopicId, dateKey: string): string {
  return `telegram_topic_${topic}_${dateKey}`;
}

export interface SubscriberRecord {
  chatId: string;
  topics: BotTopicId[];
  referrerId: string | null;
  active: boolean;
}

export interface BotDeps {
  sendMessage: (chatId: string, text: string, keyboard?: InlineKeyboard) => Promise<boolean>;
  answerCallback: (callbackId: string, text?: string) => Promise<void>;
  getSubscriber: (chatId: string) => Promise<SubscriberRecord | null>;
  upsertSubscriber: (rec: SubscriberRecord) => Promise<void>;
  /** Download a Telegram voice file; returns base64 + mime, or null. */
  downloadVoice: (fileId: string) => Promise<{ base64: string; mimeType: string } | null>;
  /** Analyze voice; returns Persian result text, or null when unavailable. */
  analyzeVoice: (base64: string, mimeType: string, durationSeconds: number) => Promise<string | null>;
  fals: HafezFalLike[];
  random?: () => number;
}

const WELCOME =
  '🎙️ به استودیو نوا خوش آمدی؛ خانه شعر، آواز و ساز.\n\nاز منوی زیر انتخاب کن: فال حافظ بگیر، شخصیت صدایت را بشناس، رادیو گوش بده یا برای تمرین روزانه مشترک شو.';

async function sendHafez(deps: BotDeps, chatId: string): Promise<void> {
  if (!deps.fals.length) {
    await deps.sendMessage(chatId, `🔮 فال حافظ را همین حالا در سایت بگیر:\n${SITE_URL}/hafez`);
    return;
  }
  const idx = Math.floor((deps.random ? deps.random() : Math.random()) * deps.fals.length) % deps.fals.length;
  const { text, keyboard } = buildHafezMessage(deps.fals[idx]);
  await deps.sendMessage(chatId, text, keyboard);
}

async function sendSubscribe(deps: BotDeps, chatId: string): Promise<void> {
  const sub = await deps.getSubscriber(chatId);
  const topics = sub?.active ? sub.topics : [];
  await deps.sendMessage(
    chatId,
    '📬 اشتراک موضوعی نوا\n\nموضوع‌هایی را که دوست داری انتخاب کن؛ هر صبح ساعت ۹ فقط همان‌ها را می‌فرستیم. برای لغو همه، /stop را بزن.',
    topicKeyboard(topics)
  );
}

async function sendInvite(deps: BotDeps, chatId: string): Promise<void> {
  const link = botDeepLink(`ref_${chatId}`);
  await deps.sendMessage(
    chatId,
    `👥 دوستانت را به نوا دعوت کن؛ با لینک اختصاصی تو وارد می‌شوند و دعوتت ثبت می‌شود:\n${link}`,
    [
      [
        {
          text: '💌 اشتراک‌گذاری لینک دعوت',
          url: `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent('🎙️ بیا استودیو نوا؛ فال حافظ، کارت صدا و رادیو ۲۴ ساعته شعر و آواز:')}`,
        },
      ],
      [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }],
    ]
  );
}

const VOICE_PROMPT =
  '🎙 کارت شخصیت صدا\n\nیک پیام صوتی (ویس) ۵ تا ۳۰ ثانیه‌ای بفرست؛ یک بیت شعر بخوان یا چند جمله صحبت کن تا رنگ و سن تقریبی صدایت را بگویم.\n\nکارت تصویری کامل را هم در سایت می‌سازی: ' +
  `${SITE_URL}/voice-card`;

export interface TelegramUpdateLike {
  message?: {
    chat?: { id?: number | string; type?: string };
    from?: { id?: number | string };
    text?: string;
    voice?: { file_id?: string; duration?: number; file_size?: number };
    audio?: { file_id?: string; duration?: number; file_size?: number; mime_type?: string };
  };
  callback_query?: {
    id?: string;
    data?: string;
    from?: { id?: number | string };
    message?: { chat?: { id?: number | string } };
  };
}

export const MAX_VOICE_SECONDS = 60;
export const MAX_VOICE_BYTES = 5 * 1024 * 1024;

/** Handle one Telegram update. Never throws. */
export async function handleTelegramUpdate(update: TelegramUpdateLike, deps: BotDeps): Promise<void> {
  try {
    const cb = update?.callback_query;
    if (cb?.id && cb.message?.chat?.id != null) {
      const chatId = String(cb.message.chat.id);
      const data = String(cb.data || '');
      await deps.answerCallback(cb.id);
      if (data === 'menu:hafez') return void (await sendHafez(deps, chatId));
      if (data === 'menu:voice') return void (await deps.sendMessage(chatId, VOICE_PROMPT));
      if (data === 'menu:subscribe') return void (await sendSubscribe(deps, chatId));
      if (data === 'menu:invite') return void (await sendInvite(deps, chatId));
      if (data === 'menu:home') return void (await deps.sendMessage(chatId, WELCOME, mainMenuKeyboard()));
      if (data.startsWith('topic:')) {
        const topic = data.slice(6);
        if (!isBotTopic(topic)) return;
        const existing = await deps.getSubscriber(chatId);
        const current = existing?.active ? existing.topics : [];
        const next = toggleTopic(current, topic);
        await deps.upsertSubscriber({
          chatId,
          topics: next,
          referrerId: existing?.referrerId ?? null,
          active: next.length > 0,
        });
        await sendSubscribe(deps, chatId);
        return;
      }
      return;
    }

    const msg = update?.message;
    if (!msg?.chat?.id) return;
    const chatId = String(msg.chat.id);
    if (msg.chat.type && msg.chat.type !== 'private') return; // private chats only

    const voice = msg.voice || msg.audio;
    if (voice?.file_id) {
      const duration = Number(voice.duration || 0);
      const size = Number(voice.file_size || 0);
      if (duration > MAX_VOICE_SECONDS || size > MAX_VOICE_BYTES) {
        await deps.sendMessage(
          chatId,
          '🎙 این فایل برای تحلیل ربات بلند/بزرگ است؛ یک ویس حداکثر ۶۰ ثانیه‌ای بفرست یا کارت کامل را در سایت بساز:\n' +
            `${SITE_URL}/voice-card`
        );
        return;
      }
      await deps.sendMessage(chatId, '🎧 صدایت رسید؛ دارم گوش می‌دهم…');
      const file = await deps.downloadVoice(voice.file_id).catch(() => null);
      if (!file) {
        await deps.sendMessage(
          chatId,
          'متأسفانه دریافت فایل صوتی از تلگرام ممکن نشد؛ دوباره بفرست یا در سایت کارت صدا بساز:\n' + `${SITE_URL}/voice-card`
        );
        return;
      }
      const result = await deps.analyzeVoice(file.base64, file.mimeType, duration).catch(() => null);
      if (!result) {
        await deps.sendMessage(
          chatId,
          'تحلیل صدا در ربات فعلاً در دسترس نیست؛ نتیجه‌ای ساخته نمی‌شود. کارت شخصیت صدای کامل را در سایت بساز:\n' +
            `${SITE_URL}/voice-card`
        );
        return;
      }
      await deps.sendMessage(chatId, `🎙 نتیجه کارت صدای تو\n\n${result}`, [
        [
          {
            text: '💌 برای دوستم بفرست',
            url: `https://t.me/share/url?url=${encodeURIComponent(botDeepLink('voice'))}&text=${encodeURIComponent('🎙 سن و شخصیت صدات رو با ربات نوا بشناس:')}`,
          },
          { text: '🪪 کارت تصویری در سایت', url: `${SITE_URL}/voice-card` },
        ],
        [{ text: '🏠 منوی اصلی', callback_data: 'menu:home' }],
      ]);
      return;
    }

    const text = String(msg.text || '').trim();
    if (!text) return;
    const [rawCmd, ...rest] = text.split(/\s+/);
    const cmd = rawCmd.split('@')[0].toLowerCase();
    const arg = rest.join(' ');

    if (cmd === '/start') {
      const parsed = parseStartParam(arg);
      if (parsed.referrerId && parsed.referrerId !== chatId) {
        const existing = await deps.getSubscriber(chatId);
        if (!existing?.referrerId) {
          await deps.upsertSubscriber({
            chatId,
            topics: existing?.topics ?? [],
            referrerId: parsed.referrerId,
            active: existing?.active ?? false,
          });
        }
      }
      if (parsed.action === 'hafez') return void (await sendHafez(deps, chatId));
      if (parsed.action === 'voice') return void (await deps.sendMessage(chatId, VOICE_PROMPT));
      if (parsed.action === 'radio')
        return void (await deps.sendMessage(chatId, `🎧 رادیو نوا، ۲۴ ساعته شعر و آواز و ساز:\n${SITE_URL}/radio`, mainMenuKeyboard()));
      if (parsed.action === 'challenge')
        return void (await deps.sendMessage(chatId, `🏆 چالش هفته نوا:\n${SITE_URL}/challenge`, mainMenuKeyboard()));
      if (parsed.action === 'subscribe') return void (await sendSubscribe(deps, chatId));
      await deps.sendMessage(chatId, WELCOME, mainMenuKeyboard());
      return;
    }
    if (cmd === '/hafez') return void (await sendHafez(deps, chatId));
    if (cmd === '/voice') return void (await deps.sendMessage(chatId, VOICE_PROMPT));
    if (cmd === '/radio')
      return void (await deps.sendMessage(chatId, `🎧 رادیو نوا:\n${SITE_URL}/radio`, mainMenuKeyboard()));
    if (cmd === '/challenge')
      return void (await deps.sendMessage(chatId, `🏆 چالش هفته نوا:\n${SITE_URL}/challenge`, mainMenuKeyboard()));
    if (cmd === '/subscribe') return void (await sendSubscribe(deps, chatId));
    if (cmd === '/invite') return void (await sendInvite(deps, chatId));
    if (cmd === '/stop') {
      const existing = await deps.getSubscriber(chatId);
      await deps.upsertSubscriber({
        chatId,
        topics: [],
        referrerId: existing?.referrerId ?? null,
        active: false,
      });
      await deps.sendMessage(chatId, 'اشتراک‌هایت لغو شد. هر وقت خواستی با /subscribe دوباره فعالشان کن. 🌙');
      return;
    }
    await deps.sendMessage(chatId, WELCOME, mainMenuKeyboard());
  } catch (err) {
    console.error('Telegram bot update handling failed:', err instanceof Error ? err.message : 'unknown');
  }
}
