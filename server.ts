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
  likes: number;
  status?: 'pending' | 'approved';
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), '.data');
const AUDIO_DIR = path.join(DATA_DIR, 'radio-audio');
const TRACKS_FILE = path.join(DATA_DIR, 'radio-tracks.json');
const ADMIN_AUTH_FILE = path.join(DATA_DIR, 'radio-admin.json');
const EPHEMERAL_ADMIN_SECRET = crypto.randomBytes(32).toString('hex');

async function ensureLocalRadioStore() {
  await fs.mkdir(AUDIO_DIR, { recursive: true });
  try {
    await fs.access(TRACKS_FILE);
  } catch {
    await fs.writeFile(TRACKS_FILE, '[]', 'utf8');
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

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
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
      const ext = cleanMimeType.includes('mp4') ? 'm4a' : cleanMimeType.includes('ogg') ? 'ogg' : cleanMimeType.includes('wav') ? 'wav' : 'webm';
      const fileName = `${id}.${ext}`;

      await ensureLocalRadioStore();
      await fs.writeFile(path.join(AUDIO_DIR, fileName), Buffer.from(base64Audio, 'base64'));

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
        likes: 0,
        status: 'pending',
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

  app.get('/api/radio/audio/:id', async (req, res) => {
    try {
      const tracks = await readLocalTracks();
      const track = tracks.find((t) => t.id === req.params.id);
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
      tracks[idx].status = 'approved';
      await writeLocalTracks(tracks);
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

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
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
