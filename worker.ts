interface Env {
  GEMINI_API_KEY?: string;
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

const GEMINI_MODEL_CANDIDATES = [
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
  "gemini-4-hydrogen",
  "gemini-3.5-flash",
];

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

      // Retry with the next candidate model on model-not-found or temporary upstream overload/rate-limit
      const shouldFallback =
        res.status === 404 || res.status === 429 || res.status === 500 || res.status === 503;
      if (!shouldFallback) {
        return { ok: false, status: res.status, detail: lastDetail };
      }
    } catch (err) {
      lastStatus = 504;
      lastDetail = err instanceof Error ? err.message : String(err);
      // On timeout or transient network hiccup, try the next candidate model
      continue;
    }
  }

  return { ok: false, status: lastStatus, detail: lastDetail };
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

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
          practiceText?: { title?: string; text?: string } | null;
          category?: string;
          mimeType?: string;
        };

        const { base64Audio, practiceText, category, mimeType } = body;

        if (!base64Audio) {
          return Response.json({ error: "محتوای صوتی دریافت نشد." }, { status: 400 });
        }

        const cleanMimeType =
          typeof mimeType === "string" && mimeType.startsWith("audio/")
            ? mimeType.split(";")[0]
            : "audio/webm";

        const contextualBrief = practiceText
          ? `کاربر قطعه ای صوتی ضبط کرده است که تمرین مجدد متن صوتی زیر است:\nعنوان: "${practiceText.title ?? ""}"\nخوانش/متن: "${practiceText.text ?? ""}"\nموضوع تمرین: "${category === "singing" ? "خوانندگی و آواز سنتی" : "دکلمه، گویندگی و فن بیان"}"`
          : `کاربر گفتار یا آوازی آزادانه و دلبخواه ضبط کرده است که متن از پیش تعریفی ندارد. او را در مهارتهای طنین صوتی، تنفس دیافراگمی و کنترل صدا راهنمایی کنید.`;

        const instruction = `
          به عنوان یک مربی ارشد و کارکشته صداپیشه، استاد رقبای دوبلاژ، استاد ردیف‌های صوتی آواز و آسیب‌شناس حنجره در ایران فعالیت می‌کنی.
          بر مبنای فایل صوتی فرستاده شده، یک آنالیز بسیار تخصصی، دقیق، دلسوزانه و گام‌به‌گام به زبان فارسی سلیس ارائه بده.
          
          جزییات بررسی صوتی فرستاده شده:
          ${contextualBrief}

          محورهای چهارگانه امتیازدهی صوتی (بین ۱ تا ۱۰۰):
          ۱. کنترل زیروبم صوتی و گام صوتی (Pitch): عدم نوسان ناهنجار گام صوتی، تطبیق با مخرج آواز یا دکلمه.
          ۲. ریتم صوتی کلام و تمپو (Pacing): بررسی لکنت، سرعت متناسب خوانندگی و دکلمه‌نویسی، مکث‌های نفس‌گیری دیافراگمی.
          ۳. وضوح کامل، وضوح واژه و تلفظ (Articulation): تلفظ فاقد سایش، ادای محکم کلمات بخصوص مخرج‌های ق، غ، ع و ش.
          ۴. بیان عاطفی احساس و نفوذ طنین صوتی (Emotion): انتقال شور شعر یا رسمیت رسمی خبر دوبلاژ.

          همچنین، متن پیاده شده از روی فایل صوتی را در بخش transcription وارد کن. بسیار حیاتی است که حداقل ۳ گام یا تمرین صلیقه یافته و اختصاصی متناسب با عیب‌های این ضبط به او ارائه دهی تا گام به گام به صدای صیقل یافته و ایده آل نزدیک گردد.

          تذکر: قالب خروجی دقیقاً منطبق بر مشخصات JSON درخواستی زیر باشد.
        `;

        const result = await callGeminiRest(env.GEMINI_API_KEY, {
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
                "strengths",
                "weaknesses",
                "step_by_step_exercises",
              ],
            },
          },
        });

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

        const jsonOutput = JSON.parse(result.text);
        return Response.json(jsonOutput);
      } catch (err) {
        console.error("Worker analyze-audio failed:", err);
        return Response.json(
          { error: "ارتباط با سرور آنالیزور صوتی دچار اشکال شد. لطفاً اندازه ضبط را کوتاه‌تر کرده و دوباره تلاش کنید." },
          { status: 500 }
        );
      }
    }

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
