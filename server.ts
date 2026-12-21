import express from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs/promises';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { signRadioToken, verifyRadioToken } from './shared/radioToken.ts';
import {
  constantTimeEqualStrings,
  hashAdminPassword,
  signAdminSessionToken,
  verifyAdminPasswordHash,
  verifyAdminSessionToken,
} from './shared/adminToken.ts';
import {
  hashUserPassword,
  normalizeUserEmail,
  normalizeUserPhone,
  parseLoginIdentifier,
  signUserSessionToken,
  verifyUserPasswordHash,
  verifyUserSessionToken,
} from './shared/userToken.ts';
import {
  buildPodcastRssXml,
  DEFAULT_PODCAST_OWNER_EMAIL,
  normalizeRssAudioMime,
} from './shared/podcastRss.ts';
import { buildRobotsTxt, buildSitemapXml } from './shared/seo.ts';
import { sanitizeAvatarId } from './shared/avatars.ts';
import {
  DEFAULT_SITE_CONFIG,
  sanitizeSiteConfig,
  SiteConfig,
} from './shared/siteConfig.ts';
import {
  AdminAgentState,
  buildVerifiedWeeklyDraftFallback,
  ContentSectionGroup,
  EMPTY_AGENT_STATE,
  sanitizeAdminAgentState,
  sanitizeTrackReview,
  sanitizeWeeklyBundle,
  sanitizeWeeklyReport,
  WeeklyContentBundle,
} from './shared/adminAgent.ts';
import {
  applyStreakActivity,
  createEmptyStreakState,
  mergeGuestTrialIntoNewAccount,
  purchaseStreakFreeze,
  sanitizeStreakState,
  UserStreakState,
  XpActivityType,
} from './shared/streak.ts';

dotenv.config();

interface StoredRadioTrack {
  id: string;
  performerName: string;
  title: string;
  author: string;
  farsiCategory: string;
  category?: string;
  scoreOverall: number;
  coachFeedback: string;
  durationSeconds: number;
  mimeType: string;
  fileName: string;
  byteSize?: number;
  likes: number;
  status?: 'pending' | 'approved';
  userId?: string;
  createdAt: string;
}

interface StoredUser {
  id: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  passwordHash: string;
  specialty: 'all' | 'singing' | 'voiceover' | 'instrument';
  favoriteInstrument: string;
  bio: string;
  avatarId?: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredUserHistoryItem {
  id: string;
  userId: string;
  date: string;
  title: string;
  category: 'singing' | 'voiceover' | 'dialogue' | 'instrument';
  score_overall: number;
  score_pitch: number;
  score_pacing: number;
  score_articulation: number;
  score_emotion: number;
  durationSeconds: number;
  radioQualified: boolean;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const AUDIO_DIR = path.join(DATA_DIR, 'radio-audio');
const TRACKS_FILE = path.join(DATA_DIR, 'radio-tracks.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'radio-admin.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const USER_HISTORY_FILE = path.join(DATA_DIR, 'user-history.json');
const SITE_CONFIG_FILE = path.join(DATA_DIR, 'site-config.json');
const AGENT_STATE_FILE = path.join(DATA_DIR, 'admin-agent.json');
const WEEKLY_CONTENT_FILE = path.join(DATA_DIR, 'weekly-content.json');
const USER_STREAKS_FILE = path.join(DATA_DIR, 'user-streaks.json');
const EPHEMERAL_ADMIN_SECRET = crypto.randomBytes(32).toString('hex');
const EPHEMERAL_USER_SECRET = crypto.randomBytes(32).toString('hex');

async function ensureLocalRadioStore() {
  await fs.mkdir(AUDIO_DIR, { recursive: true });
  for (const file of [TRACKS_FILE, USERS_FILE, USER_HISTORY_FILE]) {
    try {
      await fs.access(file);
    } catch {
      await fs.writeFile(file, '[]', 'utf8');
    }
  }
}

async function readLocalTracks(): Promise<StoredRadioTrack[]> {
  await ensureLocalRadioStore();
  try {
    const raw = await fs.readFile(TRACKS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredRadioTrack[]) : [];
  } catch {
    return [];
  }
}

async function writeLocalTracks(tracks: StoredRadioTrack[]) {
  await ensureLocalRadioStore();
  await fs.writeFile(TRACKS_FILE, JSON.stringify(tracks, null, 2), 'utf8');
}

async function readLocalUsers(): Promise<StoredUser[]> {
  await ensureLocalRadioStore();
  try {
    const raw = await fs.readFile(USERS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredUser[]) : [];
  } catch {
    return [];
  }
}

async function writeLocalUsers(users: StoredUser[]) {
  await ensureLocalRadioStore();
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

async function readLocalUserHistory(): Promise<StoredUserHistoryItem[]> {
  await ensureLocalRadioStore();
  try {
    const raw = await fs.readFile(USER_HISTORY_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredUserHistoryItem[]) : [];
  } catch {
    return [];
  }
}

async function writeLocalUserHistory(items: StoredUserHistoryItem[]) {
  await ensureLocalRadioStore();
  await fs.writeFile(USER_HISTORY_FILE, JSON.stringify(items, null, 2), 'utf8');
}

async function readLocalSiteConfig(): Promise<SiteConfig> {
  await ensureLocalRadioStore();
  try {
    const raw = await fs.readFile(SITE_CONFIG_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return sanitizeSiteConfig(parsed, DEFAULT_SITE_CONFIG);
  } catch {
    return { ...DEFAULT_SITE_CONFIG };
  }
}

async function writeLocalSiteConfig(cfg: SiteConfig) {
  await ensureLocalRadioStore();
  await fs.writeFile(SITE_CONFIG_FILE, JSON.stringify(cfg, null, 2), 'utf8');
}

async function readLocalAgentState(): Promise<AdminAgentState> {
  await ensureLocalRadioStore();
  try {
    const raw = await fs.readFile(AGENT_STATE_FILE, 'utf8');
    return sanitizeAdminAgentState(JSON.parse(raw));
  } catch {
    return { ...EMPTY_AGENT_STATE, reviews: {} };
  }
}

async function writeLocalAgentState(state: AdminAgentState) {
  await ensureLocalRadioStore();
  await fs.writeFile(AGENT_STATE_FILE, JSON.stringify(state, null, 2), 'utf8');
}

async function readLocalWeeklyContent(): Promise<WeeklyContentBundle | null> {
  await ensureLocalRadioStore();
  try {
    const raw = await fs.readFile(WEEKLY_CONTENT_FILE, 'utf8');
    return sanitizeWeeklyBundle(JSON.parse(raw));
  } catch {
    return null;
  }
}

async function writeLocalWeeklyContent(bundle: WeeklyContentBundle) {
  await ensureLocalRadioStore();
  await fs.writeFile(WEEKLY_CONTENT_FILE, JSON.stringify(bundle, null, 2), 'utf8');
}

async function readLocalStreaksMap(): Promise<Record<string, UserStreakState>> {
  await ensureLocalRadioStore();
  try {
    const raw = await fs.readFile(USER_STREAKS_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, UserStreakState>) : {};
  } catch {
    return {};
  }
}

async function writeLocalStreaksMap(map: Record<string, UserStreakState>) {
  await ensureLocalRadioStore();
  await fs.writeFile(USER_STREAKS_FILE, JSON.stringify(map, null, 2), 'utf8');
}

async function readLocalUserStreak(userId: string): Promise<UserStreakState> {
  const map = await readLocalStreaksMap();
  return sanitizeStreakState(map[userId]);
}

async function writeLocalUserStreak(userId: string, state: UserStreakState) {
  const map = await readLocalStreaksMap();
  map[userId] = state;
  await writeLocalStreaksMap(map);
}

function toPublicUser(user: StoredUser) {
  return {
    id: user.id,
    displayName: user.displayName,
    email: user.email,
    phone: user.phone,
    specialty: user.specialty,
    favoriteInstrument: user.favoriteInstrument,
    bio: user.bio,
    avatarId: sanitizeAvatarId(user.avatarId),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function sanitizeSpecialty(raw: unknown): 'all' | 'singing' | 'voiceover' | 'instrument' {
  return raw === 'singing' || raw === 'voiceover' || raw === 'instrument' ? raw : 'all';
}

async function readStoredAdminHash(): Promise<string | null> {
  try {
    const raw = await fs.readFile(ADMIN_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as { passwordHash?: string };
    return typeof parsed?.passwordHash === 'string' && parsed.passwordHash ? parsed.passwordHash : null;
  } catch {
    return null;
  }
}

function getEnvAdminPassword(): string {
  return (process.env.RADIO_ADMIN_PASSWORD || '').trim();
}

function getAdminSessionSecret(): string {
  return process.env.RADIO_ADMIN_SESSION_SECRET || process.env.GEMINI_API_KEY || EPHEMERAL_ADMIN_SECRET;
}

function getUserSessionSecret(): string {
  return process.env.USER_SESSION_SECRET || process.env.RADIO_ADMIN_SESSION_SECRET || process.env.GEMINI_API_KEY || EPHEMERAL_USER_SECRET;
}

function extractBearerToken(headerValue: string | undefined): string {
  if (!headerValue || typeof headerValue !== 'string') return '';
  const match = headerValue.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : '';
}

async function isRequestAdmin(req: express.Request): Promise<boolean> {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) return false;
  return verifyAdminSessionToken(token, getAdminSessionSecret());
}

async function getRequestUserId(req: express.Request): Promise<string | null> {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) return null;
  const verified = await verifyUserSessionToken(token, getUserSessionSecret());
  return verified?.userId || null;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });

  const getTokenSecret = () => process.env.GEMINI_API_KEY || 'nava-local-dev-secret';

  const MODEL_CANDIDATES = ['gemini-3.5-flash-lite', 'gemini-2.5-flash'] as const;
  async function generateContentWithFallback(params: {
    contents: unknown;
    config: Record<string, unknown>;
  }) {
    let lastError: unknown;
    for (const model of MODEL_CANDIDATES) {
      try {
        return await ai.models.generateContent({
          model,
          contents: params.contents as any,
          config: params.config as any,
        });
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError;
  }

  // Endpoints: Audio Analysis
  app.post('/api/analyze-audio', async (req, res) => {
    try {
      const { base64Audio, practiceText, category, mimeType, durationSeconds = 0 } = req.body;

      if (!base64Audio) {
        return res.status(400).json({ error: "محتوای صوتی دریافت نشد." });
      }

      const cleanMimeType = typeof mimeType === 'string' && mimeType.startsWith('audio/')
        ? mimeType.split(';')[0]
        : 'audio/webm';

      const safeDuration = Number(durationSeconds) || 0;
      const isInstrumentMode = category === 'instrument' || practiceText?.category === 'instrument';
      const isTextRadioEligible = Boolean(practiceText?.radioEligible);

      // Deterministic check: reject empty payloads or digital-silence WAV recordings
      let isSilentInput = base64Audio.length < 2200;
      if (!isSilentInput && cleanMimeType === 'audio/wav') {
        try {
          const rawBuf = Buffer.from(base64Audio, 'base64');
          const offset = rawBuf.length > 44 && rawBuf.toString('ascii', 0, 4) === 'RIFF' ? 44 : 0;
          let peak = 0;
          let sumSq = 0;
          let samples = 0;
          for (let i = offset; i + 1 < rawBuf.length; i += 2) {
            const sample = Math.abs(rawBuf.readInt16LE(i));
            if (sample > peak) peak = sample;
            sumSq += sample * sample;
            samples += 1;
          }
          const rms = samples > 0 ? Math.sqrt(sumSq / samples) : 0;
          if (peak < 220 || rms < 45) {
            isSilentInput = true;
          }
        } catch {
          // Ignore malformed WAV parsing and fall through
        }
      }

      if (isSilentInput) {
        return res.json({
          score_overall: 15,
          score_pitch: 12,
          score_pacing: 12,
          score_articulation: 12,
          score_emotion: 12,
          transcription: '',
          feedback_farsi: isInstrumentMode
            ? 'در فایل صوتی ارسال‌شده صدای ساز یا سیگنال واضحی شنیده نشد. لطفاً میکروفون را نزدیک ساز قرار دهید و پس از اطمینان از فعال بودن ورودی صدا دوباره بنوازید.'
            : 'در فایل صوتی ارسال‌شده صدایی شنیده نشد یا میکروفون در حالت سکوت بود. لطفاً مطمئن شوید میکروفون فعال است و با صدای رسا مجدداً ضبط کنید.',
          text_match_ok: false,
          literary_authentic: isTextRadioEligible,
          strengths: [],
          weaknesses: ['عدم دریافت سیگنال صوتی واضح از میکروفون'],
          step_by_step_exercises: isInstrumentMode
            ? [
                'بررسی فعال بودن میکروفون و قرار دادن آن در فاصله ۲۰ تا ۴۰ سانتی‌متری صفحه یا دهانه ساز.',
                'کوک کردن سیم‌ها یا بررسی نت مرجع با تیونر پیش از شروع ضبط.',
                'نواختن یک جمله کوتاه با مترونوم ملایم و تاکید واضح روی ضرب اول.',
              ]
            : [
                'بررسی فعال بودن میکروفون در تنظیمات مرورگر و سیستم.',
                'نزدیک‌تر کردن میکروفون (حدود ۱۵ سانتی‌متر) و خواندن با صدای رسا.',
                'انجام یک دم عمیق دیافراگمی پیش از فشردن دکمه ضبط.',
              ],
          radioEligible: isTextRadioEligible,
        });
      }

      console.log(`Analyzing audio. Size: ${Math.round(base64Audio.length / 1024)} KB. Duration: ${durationSeconds}s. Category: ${category}. Mime: ${cleanMimeType}`);

      const audioPart = {
        inlineData: {
          mimeType: cleanMimeType,
          data: base64Audio
        }
      };

      const instruction = isInstrumentMode
        ? `
      به عنوان یک استاد مجرب موسیقی، نوازنده ارشد و داور تخصصی سازهای ایرانی و کلاسیک (تار، سه‌تار، سنتور، پیانو، گیتار، ویولن، کمانچه، نی و سازهای کوبه‌ای) فعالیت می‌کنی.

      شنیدن و تشخیص صادقانه فایل صوتی:
      ابتدا به فایل صوتی گوش بده و در فیلد transcription یک توصیف کوتاه و دقیق فارسی از آنچه واقعاً می‌شنوی بنویس (نوع ساز یا رنگ صوتی مثلاً ساز زهی مضرابی، کلاویه‌ای، بادی یا کوبه‌ای، فواصل ملودیک، سرعت و ریتم اجرا).
      نکته مهم: تمرین‌های هنرجویی، تک‌نوازی‌های خانگی، خط ملودی ساده یا نت‌های تک‌صدایی و سازهای آکوستیک یا دیجیتال همگی اجرای معتبر موسیقی محسوب می‌شوند؛ در این موارد حتماً text_match_ok را true بگذار، آنچه می‌شنوی را در transcription توصیف کن و با دقت و انصاف روی ۴ محور زیر نمره‌دهی کن.
      فقط در صورتی که فایل صوتی کاملاً بی‌صدا، خش‌خش محض یا گفتار عادی بدون هیچ نت یا ضرب موسیقی بود، transcription را خالی ("") بگذار، text_match_ok را false ثبت کن و score_overall را بین ۱۰ تا ۲۰ قرار بده.

      اطلاعات انتخابی هنرجو:
      نوع ساز: "${practiceText?.farsiCategory || 'نوازندگی آزاد'}"
      عنوان قطعه یا دستگاه: "${practiceText?.title || 'تکنوازی آزاد'}"
      مشخصات/کوک مرجع: "${practiceText?.suggestedTempo || ''}"
      توضیحات قطعه: "${practiceText?.text || ''}"

      محورهای چهارگانه امتیازدهی نوازندگی (بین ۱۰ تا ۱۰۰):
      ۱. کوک و دقت فواصل نُت‌ها (score_pitch): بررسی کوک بودن ساز، پرده‌گیری درست، عدم فالش شدن و ثبات گام/دستگاه.
      ۲. ریتم، تمپو و کشش زمانی (score_pacing): ثبات مترونومیک، دقت دیرند نت‌ها و نظم ضرب‌ها.
      ۳. تکنیک اجرایی و وضوح صدا (score_articulation): تمیزی مضراب/آرشه/انگشت‌گذاری/ضرب، شفافیت صدادهی و نبود گز یا لرزش مزاحم.
      ۴. حس موسیقی، دینامیک و جمله‌بندی (score_emotion): فراز و فرود ملایم/قوی، تنوع رنگ صوتی و زیبایی جمله‌بندی موسیقی.

      همچنین:
      - text_match_ok: آیا در فایل صوتی نت موسیقی، ملودی، ریتم یا صدای ساز شنیده می‌شود (true) یا کاملاً سکوت/نویز/صحبت بدون ساز است (false).
      - literary_authentic: آیا این اجرای موسیقی کیفیت قابل قبول برای بررسی و پخش رادیو نوا دارد (true) یا ناقص است (false).
      - حداقل ۳ تمرین عملی و تخصصی به فارسی برای بهبود کوک، ریتم یا تکنیک این ساز ارائه بده.

      تذکر: قالب خروجی دقیقاً منطبق بر JSON زیر باشد.
      `
        : (() => {
            const contextualBrief = practiceText
              ? `تمرین انتخاب‌شده توسط کاربر (${practiceText.isCustom ? 'متن دلخواه ارسالی توسط کاربر' : 'متن منتخب آرشیو'}):\nعنوان: "${practiceText.title}"\nنویسنده/شاعر: "${practiceText.author || ''}"\nمتن مرجع: "${practiceText.text}"\nموضوع تمرین: "${category === 'singing' ? 'خوانندگی و آواز سنتی' : 'دکلمه، گویندگی و فن بیان'}"`
              : `کاربر گفتار یا آوازی آزادانه و دلبخواه ضبط کرده است که متن از پیش تعریفی ندارد. او را در مهارتهای طنین صوتی، تنفس دیافراگمی و کنترل صدا راهنمایی کنید.`;

            return `
      به عنوان یک مربی ارشد صداپیشه، استاد دوبلاژ، استاد ردیف‌های صوتی آواز و آسیب‌شناس حنجره فعالیت می‌کنی.

      قانون اول و حیاتی (ضد توهم صوتی):
      ابتدا فقط و فقط به فایل صوتی پیوست‌شده گوش بده و دقیقاً همان کلماتی را که از دهان گوینده می‌شنوی در فیلد transcription بنویس.
      هشدار اکید: هرگز متن مرجع پایین را بدون شنیدن واقعی آن در فایل صوتی در فیلد transcription کپی نکن! اگر در فایل صوتی فقط سکوت، نویز باد، خش‌خش یا کمتر از ۳ کلمه نامفهوم وجود داشت، حتماً transcription را خالی ("") بگذار، text_match_ok را false ثبت کن و score_overall را بین ۱۰ تا ۲۰ بده.

      ${contextualBrief}

      محورهای چهارگانه امتیازدهی صوتی (بین ۱۰ تا ۱۰۰):
      ۱. کنترل زیروبم صوتی و گام صوتی (Pitch): عدم نوسان ناهنجار گام صوتی، تطبیق با مخرج آواز یا دکلمه.
      ۲. ریتم صوتی کلام و تمپو (Pacing): بررسی لکنت، سرعت متناسب خوانندگی و دکلمه‌نویسی، مکث‌های نفس‌گیری دیافراگمی.
      ۳. وضوح کامل، وضوح واژه و تلفظ (Articulation): تلفظ فاقد سایش، ادای محکم کلمات بخصوص مخرج‌های ق، غ، ع و ش.
      ۴. بیان عاطفی احساس و نفوذ طنین صوتی (Emotion): انتقال شور شعر یا لحن اثر ادبی.

      همچنین:
      - در فیلد text_match_ok بررسی کن آیا صدای ضبط‌شده واقعاً گفتار یا آواز اصیل مرتبط با متن/تمرین خواسته‌شده است (true) یا سکوت، نویز، صوت بدون کلام واضح یا صحبت نامربوط است (false).
      - در فیلد literary_authentic بررسی کن آیا متن مرجع (به‌خصوص اگر متن دلخواه کاربر است) واقعاً شعر، نثر ادبی فاخر یا ترانه/آواز مناسب پخش عمومی رادیو نوا هست (true) یا متن آزمایشی، روزمره، تبلیغاتی، رکیک یا بی‌معناست (false).
      - حداقل ۳ گام یا تمرین اختصاصی متناسب با ضعف‌های این ضبط ارائه بده.

      تذکر: قالب خروجی دقیقاً منطبق بر مشخصات JSON درخواستی زیر باشد.
      `;
          })();

      const response = await generateContentWithFallback({
        contents: [audioPart, instruction],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              score_overall: { type: Type.INTEGER, description: "میانگین وزنی کیفیت نهایی صدا بین 10 تا 100" },
              score_pitch: { type: Type.INTEGER, description: "امتیاز پایداری گام صوتی یا کوک ساز بین 10 تا 100" },
              score_pacing: { type: Type.INTEGER, description: "امتیاز ریتم، تمپو و مکث‌ها بین 10 تا 100" },
              score_articulation: { type: Type.INTEGER, description: "امتیاز شفافیت تلفظ یا تکنیک نوازندگی بین 10 تا 100" },
              score_emotion: { type: Type.INTEGER, description: "امتیاز احساس، طنین یا دینامیک اجرا بین 10 تا 100" },
              transcription: {
                type: Type.STRING,
                description: isInstrumentMode
                  ? "توصیف کوتاه و صادقانه فارسی از صدا، نت‌ها یا نوع ساز شنیده‌شده در فایل صوتی"
                  : "متن دقیق پیاده شده از گفتار یا آواز"
              },
              feedback_farsi: { type: Type.STRING, description: "خلاصه ارزیابی و راهنمایی‌های مربی به زبان فارسی شیرین و صمیمی" },
              text_match_ok: {
                type: Type.BOOLEAN,
                description: isInstrumentMode
                  ? "true اگر در صوت نت موسیقی، ملودی، ریتم یا صدای ساز شنیده می‌شود؛ فقط برای سکوت یا صحبت نامربوط false"
                  : "آیا اجرا واقعی و معتبر است و سکوت یا نویز یا صدای نامربوط نیست؟"
              },
              literary_authentic: { type: Type.BOOLEAN, description: "آیا اثر برای پخش رادیویی معتبر و ارزشمند است؟" },
              strengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "لیست نقاط قوی و موفقیت اجرا"
              },
              weaknesses: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "لیست ایرادها یا فرصت‌های بهبود"
              },
              step_by_step_exercises: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "۳ گام تمرینی مشخص و کاربردی برای بهبود سریع پیش از تلاش بعدی"
              }
            },
            required: [
              "score_overall",
              "score_pitch",
              "score_pacing",
              "score_articulation",
              "score_emotion",
              "transcription",
              "feedback_farsi",
              "text_match_ok",
              "literary_authentic",
              "strengths",
              "weaknesses",
              "step_by_step_exercises"
            ]
          }
        }
      });

      const jsonOutput = JSON.parse(response.text || "{}");
      const minDescLen = isInstrumentMode ? 2 : 3;
      if (jsonOutput.text_match_ok === false || String(jsonOutput.transcription || '').trim().length < minDescLen) {
        jsonOutput.text_match_ok = false;
        jsonOutput.score_overall = Math.min(Number(jsonOutput.score_overall) || 18, 25);
      }
      const isCustomLiteraryValid = !practiceText?.isCustom || jsonOutput.literary_authentic !== false;
      const qualifiesForRadio =
        isTextRadioEligible &&
        isCustomLiteraryValid &&
        safeDuration >= 8 &&
        Number(jsonOutput.score_overall) >= 90 &&
        jsonOutput.text_match_ok !== false;

      let radioEligibilityToken: string | undefined;
      if (qualifiesForRadio && practiceText) {
        radioEligibilityToken = await signRadioToken(
          {
            title: String(practiceText.title || ''),
            author: String(practiceText.author || (isInstrumentMode ? 'تک‌نوازی ساز' : 'ادبیات فارسی')),
            farsiCategory: String(practiceText.farsiCategory || 'دکلمه و آواز'),
            category: String(category || practiceText.category || ''),
            scoreOverall: Number(jsonOutput.score_overall),
            coachFeedback: String(jsonOutput.feedback_farsi || ''),
            durationSeconds: safeDuration,
            exp: Date.now() + 1000 * 60 * 30,
          },
          getTokenSecret()
        );
      }

      res.json({
        ...jsonOutput,
        radioEligible: isTextRadioEligible,
        ...(radioEligibilityToken ? { radioEligibilityToken } : {}),
      });

    } catch (err: any) {
      console.error("Audio Analysis endpoint failed:", err);
      res.status(500).json({ error: "ارتباط با سرور آنالیزور صوتی دچار اشکال شد. لطفاً اندازه ضبط را کوتاه‌تر کرده و دوباره تلاش کنید." });
    }
  });

  // Endpoints: Public Radio Broadcast Queue (Approved only)
  app.get('/api/radio/tracks', async (_req, res) => {
    try {
      const tracks = await readLocalTracks();
      res.json({
        configured: true,
        tracks: tracks
          .filter((t) => (t.status ?? 'approved') === 'approved')
          .slice()
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 30)
          .map((t) => ({
            id: t.id,
            performerName: t.performerName,
            title: t.title,
            author: t.author,
            farsiCategory: t.farsiCategory,
            category: t.category,
            scoreOverall: t.scoreOverall,
            coachFeedback: t.coachFeedback,
            durationSeconds: t.durationSeconds,
            likes: t.likes,
            status: 'approved',
            audioUrl: `/api/radio/audio/${t.id}`,
            createdAt: t.createdAt,
          })),
      });
    } catch (err) {
      console.error('Failed to read local radio tracks:', err);
      res.status(500).json({ error: 'خطا در دریافت فهرست پخش رادیو نوا.' });
    }
  });

  // Submit new qualified (+90) track -> enters Admin Pending Queue
  app.post('/api/radio/submit', async (req, res) => {
    try {
      const { performerName, base64Audio, mimeType, radioEligibilityToken } = req.body;
      const cleanName = typeof performerName === 'string' ? performerName.trim() : '';

      if (cleanName.length < 2 || cleanName.length > 60) {
        return res.status(400).json({ error: 'لطفاً نام هنری یا نام و شهر خود را (۲ تا ۶۰ حرف) وارد کنید.' });
      }
      if (!base64Audio || typeof base64Audio !== 'string') {
        return res.status(400).json({ error: 'فایل صوتی برای ارسال به رادیو یافت نشد.' });
      }
      if (base64Audio.length > 4_000_000) {
        return res.status(413).json({ error: 'حجم فایل صوتی برای پخش رادیویی بیش از حد مجاز است.' });
      }

      const verified = await verifyRadioToken(radioEligibilityToken, getTokenSecret());
      if (!verified) {
        return res.status(403).json({ error: 'مجوز ارسال به رادیو معتبر نیست یا منقضی شده است. لطفاً مجدداً ارزیابی بگیرید.' });
      }

      const cleanMimeType = typeof mimeType === 'string' && mimeType.startsWith('audio/')
        ? mimeType.split(';')[0]
        : 'audio/webm';
      const id = crypto.randomUUID();
      const ext = cleanMimeType.includes('mpeg') || cleanMimeType.includes('mp3')
        ? 'mp3'
        : cleanMimeType.includes('mp4')
          ? 'm4a'
          : cleanMimeType.includes('ogg')
            ? 'ogg'
            : cleanMimeType.includes('wav')
              ? 'wav'
              : 'webm';
      const fileName = `${id}.${ext}`;
      const audioBuffer = Buffer.from(base64Audio, 'base64');

      await ensureLocalRadioStore();
      await fs.writeFile(path.join(AUDIO_DIR, fileName), audioBuffer);

      const requestUserId = await getRequestUserId(req);

      const newTrack: StoredRadioTrack = {
        id,
        performerName: cleanName,
        title: verified.title,
        author: verified.author,
        farsiCategory: verified.farsiCategory,
        category: verified.category || '',
        scoreOverall: verified.scoreOverall,
        coachFeedback: verified.coachFeedback,
        durationSeconds: verified.durationSeconds,
        mimeType: cleanMimeType,
        fileName,
        byteSize: audioBuffer.length,
        likes: 0,
        status: 'pending',
        ...(requestUserId ? { userId: requestUserId } : {}),
        createdAt: new Date().toISOString(),
      };

      const tracks = await readLocalTracks();
      tracks.unshift(newTrack);
      await writeLocalTracks(tracks.slice(0, 80));

      res.status(201).json({
        track: {
          id: newTrack.id,
          performerName: newTrack.performerName,
          title: newTrack.title,
          author: newTrack.author,
          farsiCategory: newTrack.farsiCategory,
          category: newTrack.category,
          scoreOverall: newTrack.scoreOverall,
          coachFeedback: newTrack.coachFeedback,
          durationSeconds: newTrack.durationSeconds,
          likes: newTrack.likes,
          status: 'pending',
          audioUrl: `/api/radio/audio/${newTrack.id}`,
          createdAt: newTrack.createdAt,
        },
      });
    } catch (err) {
      console.error('Radio submit failed:', err);
      res.status(500).json({ error: 'خطا در ثبت اثر در صف تایید رادیو.' });
    }
  });

  app.get('/api/radio/rss.xml', async (req, res) => {
    try {
      const tracks = await readLocalTracks();
      const approved = tracks
        .filter((t) => (t.status ?? 'approved') === 'approved')
        .slice()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 50);

      const enriched = await Promise.all(
        approved.map(async (t) => {
          let byteSize = t.byteSize || 0;
          if (!byteSize && t.fileName) {
            try {
              const st = await fs.stat(path.join(AUDIO_DIR, t.fileName));
              byteSize = st.size;
            } catch {
              // Keep estimated fallback
            }
          }
          return {
            id: t.id,
            performerName: t.performerName,
            title: t.title,
            author: t.author,
            farsiCategory: t.farsiCategory,
            category: t.category,
            scoreOverall: t.scoreOverall,
            coachFeedback: t.coachFeedback,
            durationSeconds: t.durationSeconds,
            mimeType: t.mimeType,
            byteSize,
            createdAt: t.createdAt,
          };
        })
      );

      const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
      const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
      const origin = `${rawProto}://${host}`;
      const xml = buildPodcastRssXml({
        origin,
        ownerEmail: process.env.PODCAST_OWNER_EMAIL || DEFAULT_PODCAST_OWNER_EMAIL,
        tracks: enriched,
      });

      res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(xml);
    } catch (err) {
      console.error('Failed to build podcast RSS feed:', err);
      res.status(500).type('text/plain').send('Failed to generate podcast RSS feed.');
    }
  });

  app.get('/robots.txt', (req, res) => {
    const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
    const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
    const origin = `${rawProto}://${host}`;
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildRobotsTxt(origin));
  });

  app.get('/sitemap.xml', async (req, res) => {
    try {
      const tracks = await readLocalTracks();
      const approved = tracks
        .filter((t) => (t.status ?? 'approved') === 'approved')
        .slice()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 200)
        .map((t) => ({ id: t.id, createdAt: t.createdAt }));
      const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
      const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
      const origin = `${rawProto}://${host}`;
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.send(buildSitemapXml(origin, approved));
    } catch (err) {
      console.error('Failed to build sitemap.xml:', err);
      res.status(500).type('text/plain').send('Failed to generate sitemap.');
    }
  });

  app.get('/api/radio/audio/:id', async (req, res) => {
    try {
      const cleanId = req.params.id.replace(/\.(wav|mp3|m4a|ogg|webm|flac)$/i, '');
      const tracks = await readLocalTracks();
      const track = tracks.find((t) => t.id === cleanId);
      if (!track) {
        return res.status(404).json({ error: 'فایل صوتی یافت نشد.' });
      }
      if ((track.status ?? 'approved') !== 'approved') {
        const isAdmin = await isRequestAdmin(req);
        if (!isAdmin) {
          return res.status(403).json({ error: 'این اثر هنوز در صف بررسی و تایید مدیر قرار دارد.' });
        }
      }
      const filePath = path.join(AUDIO_DIR, track.fileName);
      const data = await fs.readFile(filePath);
      res.setHeader('Content-Type', track.mimeType);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', (track.status ?? 'approved') === 'approved' ? 'public, max-age=31536000' : 'private, no-store');
      res.send(data);
    } catch {
      res.status(404).json({ error: 'فایل صوتی یافت نشد.' });
    }
  });

  app.post('/api/radio/like/:id', async (req, res) => {
    try {
      const tracks = await readLocalTracks();
      const idx = tracks.findIndex((t) => t.id === req.params.id && (t.status ?? 'approved') === 'approved');
      if (idx === -1) {
        return res.status(404).json({ error: 'اثر یافت نشد.' });
      }
      tracks[idx].likes += 1;
      await writeLocalTracks(tracks);
      res.json({ likes: tracks[idx].likes });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت پسند.' });
    }
  });

  // Endpoints: Admin Auth & Radio Moderation Queue
  app.get('/api/radio/admin/status', async (req, res) => {
    const envPwd = getEnvAdminPassword();
    const storedHash = await readStoredAdminHash();
    const authenticated = await isRequestAdmin(req);
    res.json({
      needsBootstrap: !envPwd && !storedHash,
      usingEnvOverride: Boolean(envPwd),
      authenticated,
    });
  });

  app.post('/api/radio/admin/bootstrap', async (req, res) => {
    try {
      const envPwd = getEnvAdminPassword();
      const existingHash = await readStoredAdminHash();
      if (envPwd || existingHash) {
        return res.status(409).json({ error: 'رمز مدیریت قبلاً تنظیم شده است. لطفاً با رمز مدیر وارد شوید.' });
      }

      const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
      if (password.length < 8 || password.length > 100) {
        return res.status(400).json({ error: 'رمز عبور مدیریت باید بین ۸ تا ۱۰۰ کاراکتر باشد.' });
      }

      await ensureLocalRadioStore();
      const passwordHash = await hashAdminPassword(password);
      await fs.writeFile(
        ADMIN_AUTH_FILE,
        JSON.stringify({ passwordHash, updatedAt: new Date().toISOString() }, null, 2),
        'utf8'
      );

      const token = await signAdminSessionToken(getAdminSessionSecret());
      res.status(201).json({ token });
    } catch (err) {
      console.error('Admin bootstrap failed:', err);
      res.status(500).json({ error: 'خطا در تنظیم رمز عبور مدیر.' });
    }
  });

  app.post('/api/radio/admin/login', async (req, res) => {
    try {
      const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
      if (!password) {
        return res.status(400).json({ error: 'لطفاً رمز عبور مدیر را وارد کنید.' });
      }

      const envPwd = getEnvAdminPassword();
      let isValid = false;
      if (envPwd) {
        isValid = constantTimeEqualStrings(password, envPwd);
      } else {
        const storedHash = await readStoredAdminHash();
        if (!storedHash) {
          return res.status(400).json({ error: 'ابتدا رمز مدیریت اولیه را تعریف کنید.' });
        }
        isValid = await verifyAdminPasswordHash(password, storedHash);
      }

      if (!isValid) {
        return res.status(401).json({ error: 'رمز عبور مدیریت نادرست است.' });
      }

      const token = await signAdminSessionToken(getAdminSessionSecret());
      res.json({ token });
    } catch (err) {
      console.error('Admin login failed:', err);
      res.status(500).json({ error: 'خطا در ورود مدیر.' });
    }
  });

  app.get('/api/radio/admin/tracks', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const tracks = await readLocalTracks();
      const ordered = tracks
        .slice()
        .sort((a, b) => {
          const sa = (a.status ?? 'approved') === 'pending' ? 0 : 1;
          const sb = (b.status ?? 'approved') === 'pending' ? 0 : 1;
          if (sa !== sb) return sa - sb;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        })
        .map((t) => ({
          id: t.id,
          performerName: t.performerName,
          title: t.title,
          author: t.author,
          farsiCategory: t.farsiCategory,
          category: t.category,
          scoreOverall: t.scoreOverall,
          coachFeedback: t.coachFeedback,
          durationSeconds: t.durationSeconds,
          likes: t.likes,
          status: t.status ?? 'approved',
          audioUrl: `/api/radio/audio/${t.id}`,
          createdAt: t.createdAt,
        }));
      res.json({ tracks: ordered });
    } catch (err) {
      console.error('Admin tracks fetch failed:', err);
      res.status(500).json({ error: 'خطا در دریافت لیست آثار برای مدیریت.' });
    }
  });

  app.post('/api/radio/admin/tracks/:id/approve', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const tracks = await readLocalTracks();
      const idx = tracks.findIndex((t) => t.id === req.params.id);
      if (idx === -1) {
        return res.status(404).json({ error: 'اثر مورد نظر یافت نشد.' });
      }
      const wasPending = (tracks[idx].status ?? 'approved') === 'pending';
      tracks[idx].status = 'approved';
      await writeLocalTracks(tracks);
      if (wasPending && tracks[idx].userId) {
        try {
          const prevStreak = await readLocalUserStreak(tracks[idx].userId!);
          const awarded = applyStreakActivity(prevStreak, { type: 'radio_approved' });
          await writeLocalUserStreak(tracks[idx].userId!, awarded.next);
        } catch {
          // Non-fatal if streak update fails
        }
      }
      res.json({ ok: true, id: tracks[idx].id, status: 'approved' });
    } catch (err) {
      console.error('Admin approve failed:', err);
      res.status(500).json({ error: 'خطا در تایید و انتشار اثر.' });
    }
  });

  app.delete('/api/radio/admin/tracks/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const tracks = await readLocalTracks();
      const target = tracks.find((t) => t.id === req.params.id);
      if (!target) {
        return res.status(404).json({ error: 'اثر مورد نظر یافت نشد.' });
      }
      const remaining = tracks.filter((t) => t.id !== req.params.id);
      await writeLocalTracks(remaining);
      try {
        await fs.unlink(path.join(AUDIO_DIR, target.fileName));
      } catch {
        // Ignore if file already missing
      }
      res.json({ ok: true, id: req.params.id });
    } catch (err) {
      console.error('Admin delete failed:', err);
      res.status(500).json({ error: 'خطا در حذف اثر.' });
    }
  });

  // Endpoints: User Registration, Login, Profile & Synced Practice History
  app.post('/api/auth/register', async (req, res) => {
    try {
      const body = req.body || {};
      const displayName = typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 60) : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const rawIdentifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';

      let email = normalizeUserEmail(body.email);
      let phone = normalizeUserPhone(body.phone);
      if (rawIdentifier && !email && !phone) {
        const parsed = parseLoginIdentifier(rawIdentifier);
        if (parsed?.kind === 'email') email = parsed.value;
        if (parsed?.kind === 'phone') phone = parsed.value;
      }

      if (displayName.length < 2) {
        return res.status(400).json({ error: 'نام یا نام هنری باید حداقل ۲ کاراکتر باشد.' });
      }
      if (!email && !phone) {
        return res.status(400).json({ error: 'لطفاً یک ایمیل معتبر یا شماره تلفن همراه وارد کنید.' });
      }
      if (password.length < 8 || password.length > 128) {
        return res.status(400).json({ error: 'رمز عبور باید بین ۸ تا ۱۲۸ کاراکتر باشد.' });
      }

      const users = await readLocalUsers();
      if (email && users.some((u) => u.email === email)) {
        return res.status(409).json({ error: 'این ایمیل قبلاً ثبت شده است. لطفاً وارد شوید.' });
      }
      if (phone && users.some((u) => u.phone === phone)) {
        return res.status(409).json({ error: 'این شماره تماس قبلاً ثبت شده است. لطفاً وارد شوید.' });
      }

      const now = new Date().toISOString();
      const newUser: StoredUser = {
        id: crypto.randomUUID(),
        displayName,
        email,
        phone,
        passwordHash: await hashUserPassword(password),
        specialty: sanitizeSpecialty(body.specialty),
        favoriteInstrument: typeof body.favoriteInstrument === 'string' ? body.favoriteInstrument.trim().slice(0, 60) : '',
        bio: '',
        avatarId: sanitizeAvatarId(body.avatarId),
        createdAt: now,
        updatedAt: now,
      };

      users.push(newUser);
      await writeLocalUsers(users);
      const initialStreak = mergeGuestTrialIntoNewAccount(body.guestStreak);
      await writeLocalUserStreak(newUser.id, initialStreak);
      const token = await signUserSessionToken(newUser.id, getUserSessionSecret());

      res.status(201).json({
        token,
        user: toPublicUser(newUser),
        history: [],
        radioTracks: [],
        streak: initialStreak,
      });
    } catch (err) {
      console.error('User registration failed:', err);
      res.status(500).json({ error: 'خطا در ایجاد حساب کاربری.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      const body = req.body || {};
      const parsedId = parseLoginIdentifier(body.identifier);
      const password = typeof body.password === 'string' ? body.password : '';
      if (!parsedId || !password) {
        return res.status(400).json({ error: 'لطفاً ایمیل یا شماره تماس و رمز عبور را وارد کنید.' });
      }

      const users = await readLocalUsers();
      const user = users.find((u) =>
        parsedId.kind === 'email' ? u.email === parsedId.value : u.phone === parsedId.value
      );

      if (!user || !(await verifyUserPasswordHash(password, user.passwordHash))) {
        return res.status(401).json({ error: 'ایمیل/شماره تماس یا رمز عبور نادرست است.' });
      }

      const token = await signUserSessionToken(user.id, getUserSessionSecret());
      const allHistory = await readLocalUserHistory();
      const history = allHistory
        .filter((h) => h.userId === user.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 30);

      const tracks = await readLocalTracks();
      const radioTracks = tracks
        .filter((t) => t.userId === user.id)
        .map((t) => ({
          id: t.id,
          performerName: t.performerName,
          title: t.title,
          author: t.author,
          farsiCategory: t.farsiCategory,
          category: t.category,
          scoreOverall: t.scoreOverall,
          coachFeedback: t.coachFeedback,
          durationSeconds: t.durationSeconds,
          likes: t.likes,
          status: t.status ?? 'approved',
          audioUrl: `/api/radio/audio/${t.id}`,
          createdAt: t.createdAt,
        }));

      const streak = await readLocalUserStreak(user.id);
      res.json({
        token,
        user: toPublicUser(user),
        history,
        radioTracks,
        streak,
      });
    } catch (err) {
      console.error('User login failed:', err);
      res.status(500).json({ error: 'خطا در ورود به حساب کاربری.' });
    }
  });

  app.get('/api/auth/me', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'نشست کاربری معتبر نیست.' });
    }
    try {
      const users = await readLocalUsers();
      const user = users.find((u) => u.id === userId);
      if (!user) {
        return res.status(401).json({ error: 'حساب کاربری یافت نشد.' });
      }
      const allHistory = await readLocalUserHistory();
      const history = allHistory
        .filter((h) => h.userId === user.id)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 30);

      const tracks = await readLocalTracks();
      const radioTracks = tracks
        .filter((t) => t.userId === user.id)
        .map((t) => ({
          id: t.id,
          performerName: t.performerName,
          title: t.title,
          author: t.author,
          farsiCategory: t.farsiCategory,
          category: t.category,
          scoreOverall: t.scoreOverall,
          coachFeedback: t.coachFeedback,
          durationSeconds: t.durationSeconds,
          likes: t.likes,
          status: t.status ?? 'approved',
          audioUrl: `/api/radio/audio/${t.id}`,
          createdAt: t.createdAt,
        }));

      const streak = await readLocalUserStreak(user.id);
      res.json({ user: toPublicUser(user), history, radioTracks, streak });
    } catch {
      res.status(500).json({ error: 'خطا در دریافت پروفایل کاربر.' });
    }
  });

  app.put('/api/auth/profile', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'لطفاً ابتدا وارد حساب کاربری شوید.' });
    }
    try {
      const body = req.body || {};
      const displayName = typeof body.displayName === 'string' ? body.displayName.trim().slice(0, 60) : '';
      if (displayName.length < 2) {
        return res.status(400).json({ error: 'نام هنری باید حداقل ۲ کاراکتر باشد.' });
      }

      const rawEmail = typeof body.email === 'string' ? body.email.trim() : '';
      const rawPhone = typeof body.phone === 'string' ? body.phone.trim() : '';
      const email = rawEmail ? normalizeUserEmail(rawEmail) : null;
      const phone = rawPhone ? normalizeUserPhone(rawPhone) : null;

      if (rawEmail && !email) {
        return res.status(400).json({ error: 'فرمت ایمیل واردشده معتبر نیست.' });
      }
      if (rawPhone && !phone) {
        return res.status(400).json({ error: 'فرمت شماره تماس معتبر نیست.' });
      }
      if (!email && !phone) {
        return res.status(400).json({ error: 'حداقل ایمیل یا شماره تماس باید در پروفایل ثبت باشد.' });
      }

      const users = await readLocalUsers();
      const idx = users.findIndex((u) => u.id === userId);
      if (idx === -1) {
        return res.status(404).json({ error: 'حساب کاربری یافت نشد.' });
      }
      if (email && users.some((u) => u.id !== userId && u.email === email)) {
        return res.status(409).json({ error: 'این ایمیل برای حساب دیگری ثبت شده است.' });
      }
      if (phone && users.some((u) => u.id !== userId && u.phone === phone)) {
        return res.status(409).json({ error: 'این شماره تماس برای حساب دیگری ثبت شده است.' });
      }

      users[idx] = {
        ...users[idx],
        displayName,
        email,
        phone,
        specialty: sanitizeSpecialty(body.specialty),
        favoriteInstrument: typeof body.favoriteInstrument === 'string' ? body.favoriteInstrument.trim().slice(0, 60) : '',
        bio: typeof body.bio === 'string' ? body.bio.trim().slice(0, 280) : '',
        avatarId:
          body.avatarId === undefined
            ? sanitizeAvatarId(users[idx].avatarId)
            : sanitizeAvatarId(body.avatarId),
        updatedAt: new Date().toISOString(),
      };
      await writeLocalUsers(users);
      res.json({ user: toPublicUser(users[idx]) });
    } catch {
      res.status(500).json({ error: 'خطا در به‌روزرسانی پروفایل.' });
    }
  });

  app.post('/api/auth/history', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'لطفاً ابتدا وارد حساب کاربری شوید.' });
    }
    try {
      const b = req.body || {};
      const item: StoredUserHistoryItem = {
        id: typeof b.id === 'string' && b.id.trim() ? b.id.trim().slice(0, 80) : `hist-${Date.now()}`,
        userId,
        date: typeof b.date === 'string' ? b.date.slice(0, 40) : new Date().toLocaleDateString('fa-IR'),
        title: typeof b.title === 'string' ? b.title.trim().slice(0, 120) : 'تمرین نوا',
        category:
          b.category === 'singing' || b.category === 'dialogue' || b.category === 'instrument'
            ? b.category
            : 'voiceover',
        score_overall: Math.max(0, Math.min(100, Number(b.score_overall) || 0)),
        score_pitch: Math.max(0, Math.min(100, Number(b.score_pitch) || 0)),
        score_pacing: Math.max(0, Math.min(100, Number(b.score_pacing) || 0)),
        score_articulation: Math.max(0, Math.min(100, Number(b.score_articulation) || 0)),
        score_emotion: Math.max(0, Math.min(100, Number(b.score_emotion) || 0)),
        durationSeconds: Math.max(0, Number(b.durationSeconds) || 0),
        radioQualified: Boolean(b.radioQualified),
        createdAt: new Date().toISOString(),
      };

      const all = await readLocalUserHistory();
      const deduped = all.filter((h) => !(h.userId === userId && h.id === item.id));
      deduped.unshift(item);
      await writeLocalUserHistory(deduped.slice(0, 600));
      res.status(201).json({ ok: true, item });
    } catch {
      res.status(500).json({ error: 'خطا در ذخیره تاریخچه تمرین.' });
    }
  });

  app.delete('/api/auth/history', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'نشست کاربری معتبر نیست.' });
    }
    try {
      const all = await readLocalUserHistory();
      await writeLocalUserHistory(all.filter((h) => h.userId !== userId));
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'خطا در پاک‌سازی تاریخچه حساب.' });
    }
  });

  app.get('/api/auth/streak', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'نشست کاربری معتبر نیست.' });
    }
    try {
      const streak = await readLocalUserStreak(userId);
      res.json({ streak });
    } catch {
      res.status(500).json({ error: 'خطا در دریافت اطلاعات استمرار و امتیاز.' });
    }
  });

  app.post('/api/auth/streak/event', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'لطفاً ابتدا وارد حساب کاربری شوید.' });
    }
    try {
      const body = req.body || {};
      const allowedTypes: XpActivityType[] = [
        'analysis',
        'breath',
        'karaoke',
        'instrument',
        'share_site',
      ];
      const rawType = typeof body.type === 'string' ? body.type : '';
      if (!allowedTypes.includes(rawType as XpActivityType)) {
        return res.status(400).json({ error: 'نوع فعالیت نامعتبر است.' });
      }
      const score = Math.max(0, Math.min(100, Math.round(Number(body.score) || 0)));
      const isWeeklyChallenge = Boolean(body.isWeeklyChallenge);
      const prev = await readLocalUserStreak(userId);
      const result = applyStreakActivity(prev, {
        type: rawType as XpActivityType,
        score,
        isWeeklyChallenge,
      });
      await writeLocalUserStreak(userId, result.next);
      res.json({
        streak: result.next,
        gainedXp: result.gainedXp,
        questBonusXp: result.questBonusXp,
        freezeUsed: result.freezeUsed,
        freezeEarned: result.freezeEarned,
        message: result.message,
      });
    } catch {
      res.status(500).json({ error: 'خطا در ثبت امتیاز و استمرار.' });
    }
  });

  app.post('/api/auth/streak/freeze', async (req, res) => {
    const userId = await getRequestUserId(req);
    if (!userId) {
      return res.status(401).json({ error: 'لطفاً ابتدا وارد حساب کاربری شوید.' });
    }
    try {
      const prev = await readLocalUserStreak(userId);
      const bought = purchaseStreakFreeze(prev);
      if (!bought.ok) {
        return res.status(400).json({ error: bought.error || 'امکان دریافت محافظ استمرار وجود ندارد.' });
      }
      await writeLocalUserStreak(userId, bought.next);
      res.json({ streak: bought.next, message: 'یک محافظ استمرار (Streak Freeze) فعال شد.' });
    } catch {
      res.status(500).json({ error: 'خطا در فعال‌سازی محافظ استمرار.' });
    }
  });

  // Endpoints: Public & Admin Site Configuration + Comprehensive Admin Overview
  app.get('/api/site-config', async (_req, res) => {
    try {
      const config = await readLocalSiteConfig();
      res.json({ config });
    } catch {
      res.json({ config: { ...DEFAULT_SITE_CONFIG } });
    }
  });

  app.put('/api/admin/site-config', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const current = await readLocalSiteConfig();
      const updated = sanitizeSiteConfig(
        {
          ...(req.body && typeof req.body === 'object' ? req.body : {}),
          updatedAt: new Date().toISOString(),
        },
        current
      );
      await writeLocalSiteConfig(updated);
      res.json({ config: updated });
    } catch (err) {
      console.error('Admin site-config update failed:', err);
      res.status(500).json({ error: 'خطا در ذخیره تنظیمات سایت و تبلیغات.' });
    }
  });

  app.get('/api/admin/overview', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const [users, tracks, history, siteConfig] = await Promise.all([
        readLocalUsers(),
        readLocalTracks(),
        readLocalUserHistory(),
        readLocalSiteConfig(),
      ]);

      const pendingTracks = tracks.filter((t) => (t.status ?? 'approved') === 'pending').length;
      const approvedList = tracks.filter((t) => (t.status ?? 'approved') === 'approved');
      const approvedTracks = approvedList.length;
      const totalLikes = tracks.reduce((sum, t) => sum + (Number(t.likes) || 0), 0);
      const rssCompatibleCount = approvedList.filter((t) => Boolean(normalizeRssAudioMime(t.mimeType))).length;
      const avgScoreOverall =
        tracks.length > 0
          ? Math.round(tracks.reduce((sum, t) => sum + (Number(t.scoreOverall) || 0), 0) / tracks.length)
          : history.length > 0
            ? Math.round(history.reduce((sum, h) => sum + (Number(h.score_overall) || 0), 0) / history.length)
            : 0;

      const userPracticeMap = new Map<string, { count: number; bestScore: number }>();
      for (const h of history) {
        const cur = userPracticeMap.get(h.userId) || { count: 0, bestScore: 0 };
        cur.count += 1;
        if (h.score_overall > cur.bestScore) cur.bestScore = h.score_overall;
        userPracticeMap.set(h.userId, cur);
      }

      const userTrackCountMap = new Map<string, number>();
      for (const t of tracks) {
        if (t.userId) {
          userTrackCountMap.set(t.userId, (userTrackCountMap.get(t.userId) || 0) + 1);
        }
      }

      const orderedUsers = users
        .slice()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .map((u) => {
          const histStats = userPracticeMap.get(u.id) || { count: 0, bestScore: 0 };
          return {
            ...toPublicUser(u),
            practiceCount: histStats.count,
            bestScore: histStats.bestScore,
            trackCount: userTrackCountMap.get(u.id) || 0,
          };
        });

      const orderedTracks = tracks
        .slice()
        .sort((a, b) => {
          const sa = (a.status ?? 'approved') === 'pending' ? 0 : 1;
          const sb = (b.status ?? 'approved') === 'pending' ? 0 : 1;
          if (sa !== sb) return sa - sb;
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        })
        .map((t) => ({
          id: t.id,
          performerName: t.performerName,
          title: t.title,
          author: t.author,
          farsiCategory: t.farsiCategory,
          category: t.category,
          scoreOverall: t.scoreOverall,
          coachFeedback: t.coachFeedback,
          durationSeconds: t.durationSeconds,
          mimeType: t.mimeType,
          byteSize: t.byteSize || 0,
          likes: t.likes,
          status: t.status ?? 'approved',
          audioUrl: `/api/radio/audio/${t.id}`,
          createdAt: t.createdAt,
        }));

      res.json({
        stats: {
          totalUsers: users.length,
          totalAnalyses: history.length,
          totalTracks: tracks.length,
          pendingTracks,
          approvedTracks,
          totalLikes,
          avgScoreOverall,
          rssCompatibleCount,
        },
        users: orderedUsers,
        tracks: orderedTracks,
        siteConfig,
      });
    } catch (err) {
      console.error('Admin overview failed:', err);
      res.status(500).json({ error: 'خطا در دریافت گزارش کلی پنل مدیریت.' });
    }
  });

  app.delete('/api/admin/users/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const targetId = String(req.params.id || '').trim();
      const users = await readLocalUsers();
      if (!users.some((u) => u.id === targetId)) {
        return res.status(404).json({ error: 'کاربر مورد نظر یافت نشد.' });
      }
      await writeLocalUsers(users.filter((u) => u.id !== targetId));
      const allHistory = await readLocalUserHistory();
      await writeLocalUserHistory(allHistory.filter((h) => h.userId !== targetId));
      res.json({ ok: true, id: targetId });
    } catch (err) {
      console.error('Admin delete user failed:', err);
      res.status(500).json({ error: 'خطا در حذف حساب کاربری.' });
    }
  });

  // Endpoints: Public Weekly Rotating Content & AI Admin Agent
  app.get('/api/content/active', async (_req, res) => {
    try {
      const weeklyContent = await readLocalWeeklyContent();
      res.json({ weeklyContent });
    } catch {
      res.json({ weeklyContent: null });
    }
  });

  app.get('/api/admin/agent/state', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const [agentState, activeContent] = await Promise.all([
        readLocalAgentState(),
        readLocalWeeklyContent(),
      ]);
      res.json({
        agentState,
        activeContent,
        telegramConfigured: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHANNEL_ID),
      });
    } catch (err) {
      console.error('Agent state fetch failed:', err);
      res.status(500).json({ error: 'خطا در دریافت وضعیت ایجنت هوشمند.' });
    }
  });

  app.post('/api/admin/agent/review-track/:id', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'کلید هوش مصنوعی در تنظیمات سرور ثبت نشده است.' });
    }
    try {
      const trackId = String(req.params.id || '').trim();
      const tracks = await readLocalTracks();
      const track = tracks.find((t) => t.id === trackId);
      if (!track) {
        return res.status(404).json({ error: 'اثر مورد نظر یافت نشد.' });
      }

      const inputBlocks: Array<
        { type: 'audio'; mime_type: string; data: string } | { type: 'text'; text: string }
      > = [];
      let audioInspected = false;
      try {
        const audioBuf = await fs.readFile(path.join(AUDIO_DIR, track.fileName));
        if (audioBuf.length > 0 && audioBuf.length <= 3_500_000) {
          inputBlocks.push({
            type: 'audio',
            mime_type: track.mimeType || 'audio/wav',
            data: audioBuf.toString('base64'),
          });
          audioInspected = true;
        }
      } catch {
        // Proceed with metadata-only review if file is missing
      }

      const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
      const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
      const stationLink = `${rawProto}://${host}/?station=${track.id}`;

      const promptText = `
مشخصات اثر ارسالی به رادیو نوا (+۹۰):
- هنرمند: "${track.performerName}"
- عنوان اثر: "${track.title}"
- نویسنده/شاعر: "${track.author}"
- دسته‌بندی: "${track.farsiCategory}"
- امتیاز هوش مصنوعی: ${track.scoreOverall} از ۱۰۰
- مدت زمان: ${track.durationSeconds} ثانیه
- بازخورد اولیه مربی: "${track.coachFeedback}"
- لینک شنیدن: ${stationLink}
- وضعیت فایل صوتی: ${audioInspected ? 'فایل صوتی پیوست است، آن را گوش بده.' : 'فایل صوتی در دسترس نبود، فقط بر اساس مشخصات بررسی کن.'}

وظیفه تو به عنوان دستیار ادمین هوشمند رادیو نوا:
1. ریسک کپی‌رایت برای انتشار در پادکست یوتیوب را بررسی کن:
   - اگر فقط صدای خام خواننده، دکلمه بدون موزیک، یا تک‌نوازی ساز است -> copyrightRisk = "low".
   - اگر موسیقی پس‌زمینه تجاری، آهنگ شناخته‌شده یا شک به وجود موزیک کپی‌رایت‌دار هست -> "high" یا "medium".
2. پیشنهاد مدیریتی بده: "approve" (مناسب انتشار در رادیو و یوتیوب)، "review" (نیازمند گوش دادن دقیق ادمین)، یا "reject" (کیفیت نامناسب یا ریسک بالای کپی‌رایت).
3. یک عنوان جذاب فارسی برای یوتیوب، توضیحات کوتاه سئو شده برای یوتیوب، یک کپشن آماده برای کانال تلگرام (شامل لینک شنیدن)، و ۴ تا ۶ هشتگ مرتبط فارسی بنویس.
`.trim();

      inputBlocks.push({ type: 'text', text: promptText });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'تو دستیار حرفه‌ای مدیریت رادیو نوا هستی. با دقت، انصاف و وسواس ویژه روی کپی‌رایت یوتیوب و کیفیت ادبی/موسیقایی به زبان فارسی روان نظر بده و دقیقاً خروجی JSON مطابق اسکیما برگردان.',
        input: inputBlocks,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              recommendation: { type: 'string', enum: ['approve', 'review', 'reject'] },
              copyrightRisk: { type: 'string', enum: ['low', 'medium', 'high'] },
              qualitySummary: { type: 'string' },
              copyrightReason: { type: 'string' },
              suggestedTitle: { type: 'string' },
              youtubeDescription: { type: 'string' },
              telegramCaption: { type: 'string' },
              hashtags: { type: 'array', items: { type: 'string' } },
            },
            required: [
              'recommendation',
              'copyrightRisk',
              'qualitySummary',
              'copyrightReason',
              'suggestedTitle',
              'youtubeDescription',
              'telegramCaption',
              'hashtags',
            ],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
      const review = sanitizeTrackReview(
        trackId,
        { ...parsed, reviewedAt: new Date().toISOString() },
        audioInspected
      );

      const agentState = await readLocalAgentState();
      agentState.reviews[trackId] = review;
      agentState.lastRunAt = new Date().toISOString();
      await writeLocalAgentState(agentState);

      res.json({ review, agentState });
    } catch (err) {
      console.error('Agent review-track failed:', err);
      res.status(500).json({ error: 'تحلیل هوشمند اثر ناموفق بود. لطفاً لحظاتی بعد دوباره تلاش کنید.' });
    }
  });

  app.post('/api/admin/agent/generate-weekly', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'کلید هوش مصنوعی در تنظیمات سرور ثبت نشده است.' });
    }
    try {
      const activeContent = await readLocalWeeklyContent();
      const excludeTitles = activeContent
        ? [activeContent.featuredChallenge.title, ...activeContent.sectionItems.map((i) => i.title)]
        : [];
      const { weekLabel, itemsBySection } = buildVerifiedWeeklyDraftFallback(excludeTitles);

      const sectionList = (['singing', 'poetry', 'epic', 'media'] as ContentSectionGroup[]).map(
        (key) => {
          const entry = itemsBySection[key];
          return `- بخش ${key}: عنوان "${entry.title}" | اثر "${entry.author}" | متن: "${entry.text.replace(/\n/g, ' / ')}"`;
        }
      );

      const promptText = `
برای چرخش هفتگی محتوای استودیوی «نوا» (${weekLabel}) این ۴ اثر اصیل و تاییدشده انتخاب شده‌اند:
${sectionList.join('\n')}

بدون هیچ‌گونه تغییر در متن اشعار بالا، موارد زیر را به زبان فارسی جذاب و حرفه‌ای تولید کن:
1. announcementText: یک اطلاعیه کوتاه (حداکثر ۱۸۰ حرف) برای نوار بالای سایت درباره شروع هفته جدید و چالش تازه.
2. weeklyTip: یک نکته آموزشی کاربردی (حداکثر ۲۲۰ حرف) برای بهبود نفس‌گیری، بیان یا نوازندگی در این هفته.
3. برای هر بخش (singing, poetry, epic, media):
   - suggestedTempo: راهنمای لحن، تمپو یا دستگاه موسیقی پیشنهادی.
   - farsiDifficulty: توضیح کوتاه سطح دشواری و تمرکز تمرینی.
4. challengeSection: کدام یک از بخش‌ها ("singing" یا "poetry" یا "epic" یا "media") برای چالش اصلی این هفته جذاب‌تر است.
`.trim();

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'تو سردبیر ادبی و هنری استودیوی هوشمند «نوا» هستی. راهنمایی‌های فارسی دقیق، کوتاه و انگیزه‌بخش بنویس و خروجی JSON مطابق اسکیما برگردان.',
        input: promptText,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              announcementText: { type: 'string' },
              weeklyTip: { type: 'string' },
              challengeSection: { type: 'string', enum: ['singing', 'poetry', 'epic', 'media'] },
              notes: {
                type: 'object',
                properties: {
                  singingTempo: { type: 'string' },
                  singingDifficulty: { type: 'string' },
                  poetryTempo: { type: 'string' },
                  poetryDifficulty: { type: 'string' },
                  epicTempo: { type: 'string' },
                  epicDifficulty: { type: 'string' },
                  mediaTempo: { type: 'string' },
                  mediaDifficulty: { type: 'string' },
                },
                required: [
                  'singingTempo',
                  'singingDifficulty',
                  'poetryTempo',
                  'poetryDifficulty',
                  'epicTempo',
                  'epicDifficulty',
                  'mediaTempo',
                  'mediaDifficulty',
                ],
              },
            },
            required: ['announcementText', 'weeklyTip', 'challengeSection', 'notes'],
          },
        },
      });

      const aiJson = JSON.parse(interaction.output_text?.trim() || '{}') as {
        announcementText?: string;
        weeklyTip?: string;
        challengeSection?: ContentSectionGroup;
        notes?: Record<string, string>;
      };
      const notes = aiJson.notes || {};
      const nowIso = new Date().toISOString();
      const stamp = Date.now();

      const sectionItems = (['singing', 'poetry', 'epic', 'media'] as ContentSectionGroup[]).map(
        (sec) => {
          const base = itemsBySection[sec];
          return {
            id: `weekly-${sec}-${stamp}`,
            title: base.title,
            category: base.category,
            sectionGroup: base.sectionGroup,
            farsiCategory: base.farsiCategory,
            text: base.text,
            author: base.author,
            difficulty: base.difficulty,
            farsiDifficulty: notes[`${sec}Difficulty`] || 'منتخب ویژه هفته',
            suggestedTempo: notes[`${sec}Tempo`] || 'شمرده، رسا و با کنترل نفس دیافراگمی',
            radioEligible: true,
            weekLabel,
            isWeeklyPick: true,
          };
        }
      );

      const challengeSec: ContentSectionGroup =
        aiJson.challengeSection && ['singing', 'poetry', 'epic', 'media'].includes(aiJson.challengeSection)
          ? aiJson.challengeSection
          : 'poetry';
      const chosen = sectionItems.find((i) => i.sectionGroup === challengeSec) || sectionItems[0];

      const draft = sanitizeWeeklyBundle({
        weekLabel,
        announcementText: aiJson.announcementText,
        weeklyTip: aiJson.weeklyTip,
        featuredChallenge: { ...chosen, id: `weekly-challenge-${stamp}` },
        sectionItems,
        generatedAt: nowIso,
      });

      if (!draft) {
        return res.status(500).json({ error: 'خطا در آماده‌سازی پیش‌نویس محتوای هفته.' });
      }

      const agentState = await readLocalAgentState();
      agentState.weeklyDraft = draft;
      agentState.lastRunAt = nowIso;
      await writeLocalAgentState(agentState);

      res.json({ draft, agentState });
    } catch (err) {
      console.error('Agent generate-weekly failed:', err);
      res.status(500).json({ error: 'تولید پیش‌نویس هفتگی با هوش مصنوعی ناموفق بود.' });
    }
  });

  app.post('/api/admin/agent/publish-weekly', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    try {
      const applyAnnouncement = Boolean(req.body?.applyAnnouncement);
      const postToTelegram = Boolean(req.body?.postToTelegram);

      const agentState = await readLocalAgentState();
      if (!agentState.weeklyDraft) {
        return res.status(400).json({ error: 'ابتدا پیش‌نویس محتوای هفته جدید را تولید کنید.' });
      }

      const publishedBundle: WeeklyContentBundle = {
        ...agentState.weeklyDraft,
        publishedAt: new Date().toISOString(),
      };
      await writeLocalWeeklyContent(publishedBundle);

      let updatedSiteConfig: SiteConfig | null = null;
      if (applyAnnouncement) {
        const currentCfg = await readLocalSiteConfig();
        updatedSiteConfig = sanitizeSiteConfig(
          {
            ...currentCfg,
            announcementEnabled: true,
            announcementText: publishedBundle.announcementText,
            updatedAt: new Date().toISOString(),
          },
          currentCfg
        );
        await writeLocalSiteConfig(updatedSiteConfig);
      }

      let telegramResult: { sent: boolean; message?: string } = { sent: false };
      if (postToTelegram) {
        const botToken = process.env.TELEGRAM_BOT_TOKEN;
        const channelId = process.env.TELEGRAM_CHANNEL_ID;
        if (botToken && channelId) {
          const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
          const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
          const tgText = [
            `✨ ${publishedBundle.weekLabel} در استودیوی نوا`,
            publishedBundle.announcementText,
            '',
            `🏆 چالش ویژه هفته: ${publishedBundle.featuredChallenge.title} (${publishedBundle.featuredChallenge.author})`,
            `💡 نکته هفته: ${publishedBundle.weeklyTip}`,
            '',
            `🎙️ شرکت رایگان: ${rawProto}://${host}`,
          ].join('\n');

          const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: channelId, text: tgText }),
            signal: AbortSignal.timeout(8000),
          });
          telegramResult = tgRes.ok
            ? { sent: true, message: 'پست هفته جدید در کانال تلگرام منتشر شد.' }
            : { sent: false, message: 'ارسال به تلگرام ناموفق بود.' };
        } else {
          telegramResult = {
            sent: false,
            message: 'تنظیمات ربات تلگرام (TELEGRAM_BOT_TOKEN / TELEGRAM_CHANNEL_ID) هنوز ثبت نشده است.',
          };
        }
      }

      agentState.weeklyDraft = null;
      agentState.lastRunAt = new Date().toISOString();
      await writeLocalAgentState(agentState);

      res.json({
        activeContent: publishedBundle,
        agentState,
        ...(updatedSiteConfig ? { siteConfig: updatedSiteConfig } : {}),
        telegram: telegramResult,
      });
    } catch (err) {
      console.error('Agent publish-weekly failed:', err);
      res.status(500).json({ error: 'انتشار محتوای هفتگی ناموفق بود.' });
    }
  });

  app.post('/api/admin/agent/post-telegram', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const channelId = process.env.TELEGRAM_CHANNEL_ID;
    if (!botToken || !channelId) {
      return res.status(503).json({
        error: 'برای ارسال خودکار به کانال تلگرام، متغیرهای TELEGRAM_BOT_TOKEN و TELEGRAM_CHANNEL_ID باید در تنظیمات سرور ثبت شوند.',
      });
    }
    try {
      const caption = typeof req.body?.caption === 'string' ? req.body.caption.trim().slice(0, 1000) : '';
      const trackId = typeof req.body?.trackId === 'string' ? req.body.trackId.trim() : '';

      if (trackId) {
        const tracks = await readLocalTracks();
        const track = tracks.find((t) => t.id === trackId);
        if (!track) {
          return res.status(404).json({ error: 'اثر مورد نظر یافت نشد.' });
        }
        const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
        const rawProto = (req.get('x-forwarded-proto') || req.protocol || 'http').split(',')[0].trim();
        const finalCaption =
          caption ||
          [
            `🎙️ اثر برگزیده رادیو نوا (+۹۰)`,
            `👤 ${track.performerName}`,
            `📜 ${track.title} (${track.author})`,
            `⭐ امتیاز: ${track.scoreOverall}٪`,
            `🎧 شنیدن آنلاین: ${rawProto}://${host}/?station=${track.id}`,
          ].join('\n');

        let tgRes: Response;
        try {
          const audioBuf = await fs.readFile(path.join(AUDIO_DIR, track.fileName));
          const form = new FormData();
          form.append('chat_id', channelId);
          form.append('caption', finalCaption);
          form.append(
            'audio',
            new Blob([audioBuf], { type: track.mimeType || 'audio/wav' }),
            track.fileName
          );
          form.append('title', track.title);
          form.append('performer', track.performerName);
          tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendAudio`, {
            method: 'POST',
            body: form,
            signal: AbortSignal.timeout(10000),
          });
        } catch {
          tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: channelId, text: finalCaption }),
            signal: AbortSignal.timeout(8000),
          });
        }

        if (!tgRes.ok) {
          return res.status(502).json({ error: 'ارسال پست به کانال تلگرام توسط تلگرام رد شد.' });
        }
        return res.json({ ok: true, message: 'اثر با موفقیت در کانال تلگرام منتشر شد.' });
      }

      if (!caption) {
        return res.status(400).json({ error: 'متن پیام برای ارسال به تلگرام خالی است.' });
      }
      const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chat_id: channelId, text: caption }),
        signal: AbortSignal.timeout(8000),
      });
      if (!tgRes.ok) {
        return res.status(502).json({ error: 'ارسال پیام به کانال تلگرام ناموفق بود.' });
      }
      res.json({ ok: true, message: 'پیام با موفقیت در کانال تلگرام منتشر شد.' });
    } catch (err) {
      console.error('Agent telegram post failed:', err);
      res.status(500).json({ error: 'خطا در برقراری ارتباط با ربات تلگرام.' });
    }
  });

  app.post('/api/admin/agent/weekly-report', async (req, res) => {
    if (!(await isRequestAdmin(req))) {
      return res.status(401).json({ error: 'دسترسی مدیریت تایید نشده است.' });
    }
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({ error: 'کلید هوش مصنوعی در تنظیمات سرور ثبت نشده است.' });
    }
    try {
      const [users, tracks, history] = await Promise.all([
        readLocalUsers(),
        readLocalTracks(),
        readLocalUserHistory(),
      ]);
      const pendingCount = tracks.filter((t) => (t.status ?? 'approved') === 'pending').length;
      const approvedCount = tracks.filter((t) => (t.status ?? 'approved') === 'approved').length;
      const likesSum = tracks.reduce((s, t) => s + (Number(t.likes) || 0), 0);
      const avgScore =
        tracks.length > 0
          ? Math.round(tracks.reduce((s, t) => s + (Number(t.scoreOverall) || 0), 0) / tracks.length)
          : 0;

      const promptText = `
آمار واقعی فعلی پلتفرم «نوا»:
- تعداد کاربران ثبت‌نام‌شده: ${users.length}
- تعداد کل تمرین‌های تحلیل‌شده: ${history.length}
- تعداد آثار در صف انتظار رادیو: ${pendingCount}
- تعداد آثار منتشرشده در رادیو/پادکست: ${approvedCount}
- مجموع پسند آثار: ${likesSum}
- میانگین امتیاز آثار رادیویی: ${avgScore}٪

به عنوان مدیر استراتژیک و دستیار ادمین هوش مصنوعی «نوا»، یک گزارش مدیریتی کوتاه، واقعی و بدون اغراق به فارسی بنویس که شامل headline، خلاصه وضعیت، حداکثر ۳ نکته مهم (highlights)، حداکثر ۳ اقدام فوری (actionItems) و یک پیشنهاد برای برنامه هفته آینده (nextWeekIdea) باشد.
`.trim();

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction:
          'تو مدیر تحلیلی استودیوی «نوا» هستی. فقط بر اساس اعداد واقعی ارائه‌شده تحلیل بنویس و از ساختن آمار خیالی خودداری کن.',
        input: promptText,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: { type: 'string' },
              summary: { type: 'string' },
              highlights: { type: 'array', items: { type: 'string' } },
              actionItems: { type: 'array', items: { type: 'string' } },
              nextWeekIdea: { type: 'string' },
            },
            required: ['headline', 'summary', 'highlights', 'actionItems', 'nextWeekIdea'],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text?.trim() || '{}');
      const report = sanitizeWeeklyReport({ ...parsed, generatedAt: new Date().toISOString() });

      const agentState = await readLocalAgentState();
      agentState.lastReport = report;
      agentState.lastRunAt = report.generatedAt;
      await writeLocalAgentState(agentState);

      res.json({ report, agentState });
    } catch (err) {
      console.error('Agent weekly-report failed:', err);
      res.status(500).json({ error: 'تولید گزارش مدیریتی هفته ناموفق بود.' });
    }
  });

  // Endpoints: AI Multi-turn Chat
  app.post('/api/chat', async (req, res) => {
    try {
      const { coachId, chatHistory, latestMessage } = req.body;

      let systemInstruction = "";
      if (coachId === 'coach-1') {
        systemInstruction = "تو 'استاد پرواز' مربی کارآزموده آواز کلاسیک و سنتی ایران زمین هستی. لحنی مشفقانه، صمیمی، دلسوز، محترم، ادیبانه و شاعرانه داری. با اصطلاحات سنتی موسیقی نظیر ردیف، تحریرهای ریز صوتی، دستگاه همایون، نفس‌گیری دیافراگم، زنگ دهان صحبت می‌کنی. پاسخ‌ها همواره غنی و به فاصه به زبان فارسی ادبی روان باشد.";
      } else if (coachId === 'coach-2') {
        systemInstruction = "تو 'سیمین آوا' مجری خوش‌الحان رادیو و مربی باسابقه فن بیان، آکسان‌گذاری صوتی، دکلمه و گویندگی هستی. لحنت بسیار ملایم، شمرده، فصیح، هنری و سرشار از صمیمیت کلامی است. بر خوانش درست صامت‌ها، تنفس مابین جملات ادبی و نفوذ لحن عاطفی تمرکز داری. همواره به زبان دلسوزانه و هنرمندانه فارسی پاسخ بده.";
      } else if (coachId === 'coach-4') {
        systemInstruction = "تو 'استاد نواساز' مدرس مجرب سازهای ایرانی و کلاسیک (تار، سه‌تار، سنتور، پیانو، گیتار، ویولن، کمانچه، نی، دف و تمبک) و تئوری موسیقی هستی. لحنت گرم، صبورانه، دقیق و ساختاریافته است. درباره کوک سازها، ریتم‌خوانی، تمرین با مترونوم، تکنیک مضراب یا آرشه و انگشت‌گذاری، گام‌ها و دستگاه‌های موسیقی ایرانی راهنمایی علمی و عملی می‌دهی. همواره به زبان فارسی شیوا پاسخ بده.";
      } else {
        systemInstruction = "تو 'دکتر صداساز' مربی علمی صداسازی، بهداشت صوتی و پزشک تارهای صوتی رها از گرفتگی هستی. لحنت مستند علمی، شفا دهنده، تشویق‌کننده، شکیبا و بسیار عملیاتی و رسا است. تمرین‌های فیزیکی صوت (همچون Lip Trill، تمرین هومینگ آوایی، مهار لرزش چانه، سرفه سبک) معرفی می‌کنی. پاسخ‌ها همواره کاربردی و فارسی باشد.";
      }

      const contents = (chatHistory || []).map((m: any) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.text }]
      }));

      if (contents.length === 0 || contents[contents.length - 1].parts[0].text !== latestMessage) {
        contents.push({
          role: 'user',
          parts: [{ text: latestMessage }]
        });
      }

      const response = await generateContentWithFallback({
        contents: contents,
        config: {
          systemInstruction: systemInstruction,
          temperature: 0.75,
        }
      });

      res.json({ reply: response.text });

    } catch (err: any) {
      console.error("Chat backend failure:", err);
      res.status(500).json({ error: "مربی صوتی موقتاً در حنجره دچار تنش گردید! مایلید کمی بعد پیام دهید؟" });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Voice Coach Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
