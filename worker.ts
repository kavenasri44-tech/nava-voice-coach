import { signRadioToken, verifyRadioToken } from "./shared/radioToken.ts";

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
  run(): Promise<{ success: boolean }>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

interface R2ObjectBody {
  body: ReadableStream;
  httpMetadata?: { contentType?: string };
}

interface R2Bucket {
  put(
    key: string,
    value: ArrayBuffer | Uint8Array,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
  get(key: string): Promise<R2ObjectBody | null>;
}

interface Env {
  GEMINI_API_KEY?: string;
  RADIO_DB?: D1Database;
  RADIO_AUDIO?: R2Bucket;
  TELEGRAM_BOT_TOKEN?: string;
  TELEGRAM_CHANNEL_ID?: string;
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
}

interface GeminiRestResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

interface D1RadioTrackRow {
  id: string;
  performer_name: string;
  title: string;
  author: string;
  farsi_category: string;
  score_overall: number;
  coach_feedback: string;
  duration_seconds: number;
  mime_type: string;
  storage_type: string;
  r2_key: string | null;
  likes: number;
  created_at: string;
}

const GEMINI_MODEL_CANDIDATES = [
  "gemini-3.5-flash-lite",
  "gemini-flash-lite-latest",
  "gemini-3.5-flash",
  "gemini-4-hydrogen",
];

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function ensureRadioSchema(db: D1Database) {
  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS radio_tracks (
        id TEXT PRIMARY KEY,
        performer_name TEXT NOT NULL,
        title TEXT NOT NULL,
        author TEXT NOT NULL,
        farsi_category TEXT NOT NULL,
        score_overall INTEGER NOT NULL,
        coach_feedback TEXT NOT NULL,
        duration_seconds INTEGER NOT NULL,
        mime_type TEXT NOT NULL,
        storage_type TEXT NOT NULL,
        r2_key TEXT,
        likes INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL
      )`
    )
    .run();

  await db
    .prepare(
      `CREATE TABLE IF NOT EXISTS radio_audio_chunks (
        track_id TEXT NOT NULL,
        chunk_index INTEGER NOT NULL,
        chunk_data TEXT NOT NULL,
        PRIMARY KEY (track_id, chunk_index)
      )`
    )
    .run();
}

async function callGeminiRest(
  apiKey: string,
  payload: Record<string, unknown>,
  timeoutMs = 15000
): Promise<{ ok: true; text: string; model: string } | { ok: false; status: number; detail: string }> {
  let lastStatus = 500;
  let lastDetail = "Unknown upstream error";

  for (const model of GEMINI_MODEL_CANDIDATES) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent`;

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey.trim(),
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(timeoutMs),
      });

      const data = (await res.json().catch(() => ({}))) as GeminiRestResponse;

      if (res.ok) {
        const text =
          data.candidates?.[0]?.content?.parts
            ?.map((part) => part.text ?? "")
            .join("") ?? "";
        if (!text) {
          lastStatus = 502;
          lastDetail = "پاسخ خالی از مدل دریافت شد.";
          continue;
        }
        return { ok: true, text, model };
      }

      lastStatus = res.status;
      lastDetail = data.error?.message || `HTTP ${res.status}`;

      const shouldFallback =
        res.status === 404 || res.status === 429 || res.status === 500 || res.status === 503;
      if (!shouldFallback) {
        return { ok: false, status: res.status, detail: lastDetail };
      }
    } catch (err) {
      lastStatus = 504;
      lastDetail = err instanceof Error ? err.message : String(err);
      continue;
    }
  }

  return { ok: false, status: lastStatus, detail: lastDetail };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // 1. Audio Analysis Endpoint
    if (url.pathname === "/api/analyze-audio" && request.method === "POST") {
      try {
        if (!env.GEMINI_API_KEY) {
          return Response.json(
            { error: "کلید GEMINI_API_KEY در تنظیمات Cloudflare تعریف نشده است." },
            { status: 500 }
          );
        }

        const body = (await request.json()) as {
          base64Audio?: string;
          practiceText?: {
            title?: string;
            text?: string;
            author?: string;
            farsiCategory?: string;
            radioEligible?: boolean;
            isCustom?: boolean;
          } | null;
          category?: string;
          mimeType?: string;
          durationSeconds?: number;
        };

        const { base64Audio, practiceText, category, mimeType, durationSeconds = 0 } = body;

        if (!base64Audio) {
          return Response.json({ error: "محتوای صوتی دریافت نشد." }, { status: 400 });
        }

        const cleanMimeType =
          typeof mimeType === "string" && mimeType.startsWith("audio/")
            ? mimeType.split(";")[0]
            : "audio/webm";

        const safeDuration = Number(durationSeconds) || 0;
        const isTextRadioEligible = Boolean(practiceText?.radioEligible);

        let isSilentInput = base64Audio.length < 2200;
        if (!isSilentInput && cleanMimeType === "audio/wav") {
          try {
            const rawBytes = base64ToUint8Array(base64Audio);
            const isRiff =
              rawBytes.length > 44 &&
              rawBytes[0] === 0x52 &&
              rawBytes[1] === 0x49 &&
              rawBytes[2] === 0x46 &&
              rawBytes[3] === 0x46;
            const offset = isRiff ? 44 : 0;
            const view = new DataView(rawBytes.buffer, rawBytes.byteOffset, rawBytes.byteLength);
            let peak = 0;
            let sumSq = 0;
            let samples = 0;
            for (let i = offset; i + 1 < rawBytes.length; i += 2) {
              const sample = Math.abs(view.getInt16(i, true));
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
          return Response.json({
            score_overall: 15,
            score_pitch: 12,
            score_pacing: 12,
            score_articulation: 12,
            score_emotion: 12,
            transcription: "",
            feedback_farsi:
              "در فایل صوتی ارسال‌شده صدایی شنیده نشد یا میکروفون در حالت سکوت بود. لطفاً مطمئن شوید میکروفون فعال است و با صدای رسا مجدداً ضبط کنید.",
            text_match_ok: false,
            literary_authentic: isTextRadioEligible,
            strengths: [],
            weaknesses: ["عدم دریافت سیگنال صوتی واضح از میکروفون"],
            step_by_step_exercises: [
              "بررسی فعال بودن میکروفون در تنظیمات مرورگر و سیستم.",
              "نزدیک‌تر کردن میکروفون (حدود ۱۵ سانتی‌متر) و خواندن با صدای رسا.",
              "انجام یک دم عمیق دیافراگمی پیش از فشردن دکمه ضبط.",
            ],
            radioEligible: isTextRadioEligible,
          });
        }

        const contextualBrief = practiceText
          ? `تمرین انتخاب‌شده توسط کاربر (${practiceText.isCustom ? "متن دلخواه ارسالی توسط کاربر" : "متن منتخب آرشیو"}):\nعنوان: "${practiceText.title ?? ""}"\nنویسنده/شاعر: "${practiceText.author ?? ""}"\nمتن مرجع: "${practiceText.text ?? ""}"\nموضوع تمرین: "${category === "singing" ? "خوانندگی و آواز سنتی" : "دکلمه، گویندگی و فن بیان"}"`
          : `کاربر گفتار یا آوازی آزادانه و دلبخواه ضبط کرده است که متن از پیش تعریفی ندارد. او را در مهارتهای طنین صوتی، تنفس دیافراگمی و کنترل صدا راهنمایی کنید.`;

        const instruction = `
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

        const result = await callGeminiRest(
          env.GEMINI_API_KEY,
          {
            contents: [
              {
                role: "user",
                parts: [
                  {
                    inlineData: {
                      mimeType: cleanMimeType,
                      data: base64Audio,
                    },
                  },
                  { text: instruction },
                ],
              },
            ],
            generationConfig: {
              responseMimeType: "application/json",
              responseSchema: {
                type: "OBJECT",
                properties: {
                  score_overall: { type: "INTEGER", description: "میانگین وزنی کیفیت نهایی صدا بین 10 تا 100" },
                  score_pitch: { type: "INTEGER", description: "امتیاز پایداری گام صوتی بین 10 تا 100" },
                  score_pacing: { type: "INTEGER", description: "امتیاز ریتم، سرعت و مکث‌ها بین 10 تا 100" },
                  score_articulation: { type: "INTEGER", description: "امتیاز شفافیت و تلفظ کامل کلمات بین 10 تا 100" },
                  score_emotion: { type: "INTEGER", description: "امتیاز نفوذ، احساس و طنین صوتی بین 10 تا 100" },
                  transcription: { type: "STRING", description: "متن دقیق پیاده شده فارسی استخراج شده از صوت کاربر" },
                  feedback_farsi: { type: "STRING", description: "خلاصه ارزیابی و راهنمایی‌های مربی به زبان فارسی شیرین و صمیمی" },
                  text_match_ok: { type: "BOOLEAN", description: "آیا اجرا واقعی و مرتبط با متن ادبی/آواز است و سکوت یا نویز یا صحبت بی‌ربط نیست؟" },
                  literary_authentic: { type: "BOOLEAN", description: "آیا متن تمرین واقعاً شعر، ادبیات یا آواز ارزشمند و مناسب رادیوست؟" },
                  strengths: {
                    type: "ARRAY",
                    items: { type: "STRING" },
                    description: "لیست نقاط بسیار قوی و موفقیت صوتی کاربر در این ضبط",
                  },
                  weaknesses: {
                    type: "ARRAY",
                    items: { type: "STRING" },
                    description: "لیست ایرادها، تنش‌های عضلانی یا ضعف‌های صامت خوانی",
                  },
                  step_by_step_exercises: {
                    type: "ARRAY",
                    items: { type: "STRING" },
                    description: "۳ گام تمرینی یا ورز صوتی مشخص و کاربردی برای بهسازی سریع صدا پیش از تلاش بعدی",
                  },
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
                  "step_by_step_exercises",
                ],
              },
            },
          },
          22000
        );

        if (result.ok === false) {
          console.error("Worker analyze-audio Gemini error:", result.status, result.detail);
          return Response.json(
            {
              error: "ارتباط با سرور آنالیزور صوتی دچار اشکال شد. لطفاً اندازه ضبط را کوتاه‌تر کرده و دوباره تلاش کنید.",
              detail: result.detail,
            },
            { status: 500 }
          );
        }

        const jsonOutput = JSON.parse(result.text) as Record<string, unknown>;
        if (jsonOutput.text_match_ok === false || String(jsonOutput.transcription ?? "").trim().length < 3) {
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
              title: String(practiceText.title ?? ""),
              author: String(practiceText.author ?? "ادبیات فارسی"),
              farsiCategory: String(practiceText.farsiCategory ?? "دکلمه و آواز"),
              scoreOverall: Number(jsonOutput.score_overall),
              coachFeedback: String(jsonOutput.feedback_farsi ?? ""),
              durationSeconds: safeDuration,
              exp: Date.now() + 1000 * 60 * 30,
            },
            env.GEMINI_API_KEY
          );
        }

        return Response.json({
          ...jsonOutput,
          radioEligible: isTextRadioEligible,
          ...(radioEligibilityToken ? { radioEligibilityToken } : {}),
        });
      } catch (err) {
        console.error("Worker analyze-audio failed:", err);
        return Response.json(
          { error: "ارتباط با سرور آنالیزور صوتی دچار اشکال شد. لطفاً اندازه ضبط را کوتاه‌تر کرده و دوباره تلاش کنید." },
          { status: 500 }
        );
      }
    }

    // 2. Public Radio Broadcast Queue: List Tracks
    if (url.pathname === "/api/radio/tracks" && request.method === "GET") {
      try {
        if (!env.RADIO_DB) {
          return Response.json({ configured: false, tracks: [] });
        }

        await ensureRadioSchema(env.RADIO_DB);
        const { results = [] } = await env.RADIO_DB.prepare(
          `SELECT id, performer_name, title, author, farsi_category, score_overall, coach_feedback, duration_seconds, likes, created_at
           FROM radio_tracks
           ORDER BY created_at DESC
           LIMIT 30`
        ).all<D1RadioTrackRow>();

        return Response.json({
          configured: true,
          tracks: results.map((row) => ({
            id: row.id,
            performerName: row.performer_name,
            title: row.title,
            author: row.author,
            farsiCategory: row.farsi_category,
            scoreOverall: row.score_overall,
            coachFeedback: row.coach_feedback,
            durationSeconds: row.duration_seconds,
            likes: row.likes,
            audioUrl: `/api/radio/audio/${row.id}`,
            createdAt: row.created_at,
          })),
        });
      } catch (err) {
        console.error("Radio tracks query failed:", err);
        return Response.json({ error: "خطا در دریافت فهرست پخش رادیو نوا." }, { status: 500 });
      }
    }

    // 3. Public Radio Broadcast Queue: Submit Qualified Performance (>90)
    if (url.pathname === "/api/radio/submit" && request.method === "POST") {
      try {
        if (!env.RADIO_DB) {
          return Response.json(
            { error: "پایگاه‌داده رادیو نوا (RADIO_DB) هنوز در تنظیمات کلادفلر متصل نشده است." },
            { status: 503 }
          );
        }
        if (!env.GEMINI_API_KEY) {
          return Response.json({ error: "کلید امنیتی سرور تعریف نشده است." }, { status: 500 });
        }

        const body = (await request.json()) as {
          performerName?: string;
          base64Audio?: string;
          mimeType?: string;
          radioEligibilityToken?: string;
        };

        const cleanName = typeof body.performerName === "string" ? body.performerName.trim() : "";
        if (cleanName.length < 2 || cleanName.length > 60) {
          return Response.json(
            { error: "لطفاً نام هنری یا نام و شهر خود را (۲ تا ۶۰ حرف) وارد کنید." },
            { status: 400 }
          );
        }
        if (!body.base64Audio || typeof body.base64Audio !== "string") {
          return Response.json({ error: "فایل صوتی برای ارسال به رادیو یافت نشد." }, { status: 400 });
        }
        if (body.base64Audio.length > 3_500_000) {
          return Response.json(
            { error: "حجم فایل صوتی برای پخش رادیویی بیش از حد مجاز است." },
            { status: 413 }
          );
        }

        const verified = await verifyRadioToken(
          body.radioEligibilityToken ?? "",
          env.GEMINI_API_KEY
        );
        if (!verified) {
          return Response.json(
            { error: "مجوز ارسال به رادیو معتبر نیست یا منقضی شده است. لطفاً دوباره ضبط و ارزیابی بگیرید." },
            { status: 403 }
          );
        }

        await ensureRadioSchema(env.RADIO_DB);

        const cleanMimeType =
          typeof body.mimeType === "string" && body.mimeType.startsWith("audio/")
            ? body.mimeType.split(";")[0]
            : "audio/webm";
        const id = crypto.randomUUID();
        const createdAt = new Date().toISOString();

        let storageType = "d1";
        let r2Key: string | null = null;

        if (env.RADIO_AUDIO) {
          storageType = "r2";
          const ext = cleanMimeType.includes("mp4")
            ? "m4a"
            : cleanMimeType.includes("ogg")
              ? "ogg"
              : cleanMimeType.includes("wav")
                ? "wav"
                : "webm";
          r2Key = `radio/${id}.${ext}`;
          const bytes = base64ToUint8Array(body.base64Audio);
          await env.RADIO_AUDIO.put(r2Key, bytes, {
            httpMetadata: { contentType: cleanMimeType },
          });
        } else {
          const CHUNK_SIZE = 450_000;
          const totalChunks = Math.ceil(body.base64Audio.length / CHUNK_SIZE);
          for (let i = 0; i < totalChunks; i++) {
            const chunk = body.base64Audio.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE);
            await env.RADIO_DB.prepare(
              `INSERT INTO radio_audio_chunks (track_id, chunk_index, chunk_data) VALUES (?, ?, ?)`
            )
              .bind(id, i, chunk)
              .run();
          }
        }

        await env.RADIO_DB.prepare(
          `INSERT INTO radio_tracks (
            id, performer_name, title, author, farsi_category, score_overall, coach_feedback,
            duration_seconds, mime_type, storage_type, r2_key, likes, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)`
        )
          .bind(
            id,
            cleanName,
            verified.title,
            verified.author,
            verified.farsiCategory,
            verified.scoreOverall,
            verified.coachFeedback,
            verified.durationSeconds,
            cleanMimeType,
            storageType,
            r2Key,
            createdAt
          )
          .run();

        // Optional non-blocking auto-post if TELEGRAM_BOT_TOKEN & TELEGRAM_CHANNEL_ID are configured later
        if (env.TELEGRAM_BOT_TOKEN && env.TELEGRAM_CHANNEL_ID) {
          try {
            const caption = [
              `🎙️ اثر برگزیده جدید در رادیو نوا (+۹۰)`,
              `👤 هنرمند: ${cleanName}`,
              `📜 اثر: ${verified.title} (${verified.author})`,
              `⭐ امتیاز ارزیابی هوشمند: ${verified.scoreOverall}%`,
              `🎧 شنیدن آنلاین: ${url.origin}/?station=${id}`,
            ].join("\n");
            const form = new FormData();
            form.append("chat_id", env.TELEGRAM_CHANNEL_ID);
            form.append("caption", caption);
            const ext = cleanMimeType.includes("mp4") ? "m4a" : cleanMimeType.includes("ogg") ? "ogg" : cleanMimeType.includes("wav") ? "wav" : "webm";
            const audioBytes = base64ToUint8Array(body.base64Audio);
            const audioBlob = new Blob([audioBytes.buffer as ArrayBuffer], { type: cleanMimeType });
            form.append("audio", audioBlob, `nava-${id}.${ext}`);
            form.append("title", verified.title);
            form.append("performer", cleanName);
            await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendAudio`, {
              method: "POST",
              body: form,
              signal: AbortSignal.timeout(8000),
            });
          } catch {
            // Non-blocking: ignore Telegram error so submission always succeeds
          }
        }

        return Response.json(
          {
            track: {
              id,
              performerName: cleanName,
              title: verified.title,
              author: verified.author,
              farsiCategory: verified.farsiCategory,
              scoreOverall: verified.scoreOverall,
              coachFeedback: verified.coachFeedback,
              durationSeconds: verified.durationSeconds,
              likes: 0,
              audioUrl: `/api/radio/audio/${id}`,
              createdAt,
            },
          },
          { status: 201 }
        );
      } catch (err) {
        console.error("Worker radio submit failed:", err);
        return Response.json({ error: "خطا در ثبت اثر در صف پخش رادیو نوا." }, { status: 500 });
      }
    }

    // 4. Public Radio Broadcast Queue: Stream Real Audio File
    if (url.pathname.startsWith("/api/radio/audio/") && request.method === "GET") {
      try {
        if (!env.RADIO_DB) {
          return Response.json({ error: "رادیو آماده نیست." }, { status: 404 });
        }
        const id = decodeURIComponent(url.pathname.replace("/api/radio/audio/", "")).trim();
        if (!id) {
          return Response.json({ error: "شناسه صوت نامعتبر است." }, { status: 400 });
        }

        await ensureRadioSchema(env.RADIO_DB);
        const row = await env.RADIO_DB.prepare(
          `SELECT mime_type, storage_type, r2_key FROM radio_tracks WHERE id = ?`
        )
          .bind(id)
          .first<{ mime_type: string; storage_type: string; r2_key: string | null }>();

        if (!row) {
          return Response.json({ error: "فایل صوتی یافت نشد." }, { status: 404 });
        }

        if (row.storage_type === "r2" && row.r2_key && env.RADIO_AUDIO) {
          const obj = await env.RADIO_AUDIO.get(row.r2_key);
          if (!obj) {
            return Response.json({ error: "فایل صوتی در حافظه یافت نشد." }, { status: 404 });
          }
          return new Response(obj.body, {
            headers: {
              "Content-Type": row.mime_type || "audio/webm",
              "Accept-Ranges": "bytes",
              "Cache-Control": "public, max-age=31536000",
            },
          });
        }

        const { results = [] } = await env.RADIO_DB.prepare(
          `SELECT chunk_data FROM radio_audio_chunks WHERE track_id = ? ORDER BY chunk_index ASC`
        )
          .bind(id)
          .all<{ chunk_data: string }>();

        if (results.length === 0) {
          return Response.json({ error: "فایل صوتی یافت نشد." }, { status: 404 });
        }

        const fullBase64 = results.map((c) => c.chunk_data).join("");
        const bytes = base64ToUint8Array(fullBase64);
        return new Response(bytes, {
          headers: {
            "Content-Type": row.mime_type || "audio/webm",
            "Accept-Ranges": "bytes",
            "Cache-Control": "public, max-age=31536000",
          },
        });
      } catch (err) {
        console.error("Worker radio audio fetch failed:", err);
        return Response.json({ error: "خطا در پخش صوت." }, { status: 500 });
      }
    }

    // 5. Public Radio Broadcast Queue: Like Track
    if (url.pathname.startsWith("/api/radio/like/") && request.method === "POST") {
      try {
        if (!env.RADIO_DB) {
          return Response.json({ error: "رادیو آماده نیست." }, { status: 503 });
        }
        const id = decodeURIComponent(url.pathname.replace("/api/radio/like/", "")).trim();
        if (!id) {
          return Response.json({ error: "شناسه اثر نامعتبر است." }, { status: 400 });
        }

        await ensureRadioSchema(env.RADIO_DB);
        await env.RADIO_DB.prepare(`UPDATE radio_tracks SET likes = likes + 1 WHERE id = ?`)
          .bind(id)
          .run();
        const updated = await env.RADIO_DB.prepare(`SELECT likes FROM radio_tracks WHERE id = ?`)
          .bind(id)
          .first<{ likes: number }>();

        if (!updated) {
          return Response.json({ error: "اثر یافت نشد." }, { status: 404 });
        }
        return Response.json({ likes: updated.likes });
      } catch (err) {
        console.error("Worker radio like failed:", err);
        return Response.json({ error: "خطا در ثبت پسند." }, { status: 500 });
      }
    }

    // 6. AI Coaching Multi-turn Chat
    if (url.pathname === "/api/chat" && request.method === "POST") {
      try {
        if (!env.GEMINI_API_KEY) {
          return Response.json(
            { error: "کلید GEMINI_API_KEY در تنظیمات Cloudflare تعریف نشده است." },
            { status: 500 }
          );
        }

        const body = (await request.json()) as {
          coachId?: string;
          chatHistory?: Array<{ role: string; text: string }>;
          latestMessage?: string;
        };

        const { coachId, chatHistory = [], latestMessage = "" } = body;

        let systemInstruction = "";
        if (coachId === "coach-1") {
          systemInstruction =
            "تو 'استاد پرواز' مربی کارآزموده آواز کلاسیک و سنتی ایران زمین هستی. لحنی مشفقانه، صمیمی، دلسوز، محترم، ادیبانه و شاعرانه داری. با اصطلاحات سنتی موسیقی نظیر ردیف، تحریرهای ریز صوتی، دستگاه همایون، نفس‌گیری دیافراگم، زنگ دهان صحبت می‌کنی. پاسخ‌ها همواره غنی و به زبان فارسی ادبی روان باشد.";
        } else if (coachId === "coach-2") {
          systemInstruction =
            "تو 'سیمین آوا' مجری خوش‌الحان رادیو و مربی باسابقه فن بیان، آکسان‌گذاری صوتی، دکلمه و گویندگی هستی. لحنت بسیار ملایم، شمرده، فصیح، هنری و سرشار از صمیمیت کلامی است. بر خوانش درست صامت‌ها، تنفس مابین جملات ادبی و نفوذ لحن عاطفی تمرکز داری. همواره به زبان دلسوزانه و هنرمندانه فارسی پاسخ بده.";
        } else {
          systemInstruction =
            "تو 'دکتر صداساز' مربی علمی صداسازی، بهداشت صوتی و پزشک تارهای صوتی رها از گرفتگی هستی. لحنت مستند علمی، شفادهنده، تشویق‌کننده، شکیبا و بسیار عملیاتی و رسا است. تمرین‌های فیزیکی صوت (همچون Lip Trill، تمرین هومینگ آوایی، مهار لرزش چانه، سرفه سبک) معرفی می‌کنی. پاسخ‌ها همواره کاربردی و فارسی باشد.";
        }

        const contents = chatHistory.map((m) => ({
          role: m.role === "user" ? "user" : "model",
          parts: [{ text: m.text }],
        }));

        if (contents.length === 0 || contents[contents.length - 1].parts[0].text !== latestMessage) {
          contents.push({
            role: "user",
            parts: [{ text: latestMessage }],
          });
        }

        const result = await callGeminiRest(env.GEMINI_API_KEY, {
          systemInstruction: {
            parts: [{ text: systemInstruction }],
          },
          contents,
          generationConfig: {
            temperature: 0.75,
          },
        });

        if (result.ok === false) {
          console.error("Worker chat Gemini error:", result.status, result.detail);
          return Response.json(
            {
              error: "مربی صوتی موقتاً در حنجره دچار تنش گردید! مایلید کمی بعد پیام دهید؟",
              detail: result.detail,
            },
            { status: 500 }
          );
        }

        return Response.json({ reply: result.text });
      } catch (err) {
        console.error("Worker chat failed:", err);
        return Response.json(
          { error: "مربی صوتی موقتاً در حنجره دچار تنش گردید! مایلید کمی بعد پیام دهید؟" },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  },
};
