import { GoogleGenAI, Type } from "@google/genai";

interface Env {
  GEMINI_API_KEY?: string;
  ASSETS: {
    fetch: (request: Request) => Promise<Response>;
  };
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

        const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

        const audioPart = {
          inlineData: {
            mimeType: cleanMimeType,
            data: base64Audio,
          },
        };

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

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents: [audioPart, instruction],
          config: {
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                score_overall: { type: Type.INTEGER, description: "میانگین وزنی کیفیت نهایی صدا بین 10 تا 100" },
                score_pitch: { type: Type.INTEGER, description: "امتیاز پایداری گام صوتی بین 10 تا 100" },
                score_pacing: { type: Type.INTEGER, description: "امتیاز ریتم، سرعت و مکث‌ها بین 10 تا 100" },
                score_articulation: { type: Type.INTEGER, description: "امتیاز شفافیت و تلفظ کامل کلمات بین 10 تا 100" },
                score_emotion: { type: Type.INTEGER, description: "امتیاز نفوذ، احساس و طنین صوتی بین 10 تا 100" },
                transcription: { type: Type.STRING, description: "متن دقیق پیاده شده فارسی استخراج شده از صوت کاربر" },
                feedback_farsi: { type: Type.STRING, description: "خلاصه ارزیابی و راهنمایی‌های مربی به زبان فارسی شیرین و صمیمی" },
                strengths: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "لیست نقاط بسیار قوی و موفقیت صوتی کاربر در این ضبط",
                },
                weaknesses: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "لیست ایرادها، تنش‌های عضلانی یا ضعف‌های صامت خوانی",
                },
                step_by_step_exercises: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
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

        const jsonOutput = JSON.parse(response.text || "{}");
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
            "تو 'استاد پرواز' مربی کارآزموده آواز کلاسیک و سنتی ایران زمین هستی. لحنی مشفقانه، صمیمی، دلسوز، محترم، ادیبانه و شاعرانه داری. با اصطلاحات سنتی موسیقی نظیر ردیف، تحریرهای ریز صوتی، دستگاه همایون، نفس‌گیری دیافراگم، زنگ دهان صحبت می‌کنی. پاسخ‌ها همواره غنی و به فاصه به زبان فارسی ادبی روان باشد.";
        } else if (coachId === "coach-2") {
          systemInstruction =
            "تو 'سیمین آوا' مجری خوش‌الحان رادیو و مربی باسابقه فن بیان، آکسان‌گذاری صوتی، دکلمه و گویندگی هستی. لحنت بسیار ملایم، شمرده، فصیح، هنری و سرشار از صمیمیت کلامی است. بر خوانش درست صامت‌ها، تنفس مابین جملات ادبی و نفوذ لحن عاطفی تمرکز داری. همواره به زبان دلسوزانه و هنرمدانه فارسی پاسخ بده.";
        } else {
          systemInstruction =
            "تو 'دکتر صداساز' مربی علمی صداسازی، بهداشت صوتی و پزشک تارهای صوتی رها از گرفتگی هستی. لحنت مستند علمی، شفا دهنده، تشویق‌کننده، شکیبا و بسیار عملیاتی و رسا است. تمرین‌های فیزیکی صوت (همچون Lip Trill، تمرین هومینگ آوایی، مهار لرزش چانه، سرفه سبک) معرفی می‌کنی. پاسخ‌ها همواره کاربردی و فارسی باشد.";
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

        const ai = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

        const response = await ai.models.generateContent({
          model: "gemini-3.5-flash",
          contents,
          config: {
            systemInstruction,
            temperature: 0.75,
          },
        });

        return Response.json({ reply: response.text });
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
