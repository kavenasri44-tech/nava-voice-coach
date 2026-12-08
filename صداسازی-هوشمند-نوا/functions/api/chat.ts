import { GoogleGenAI } from "@google/genai";

interface Env {
  GEMINI_API_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

export async function onRequestPost(context: PagesContext): Promise<Response> {
  try {
    const apiKey = context.env.GEMINI_API_KEY;
    if (!apiKey) {
      return Response.json(
        { error: "کلید GEMINI_API_KEY در تنظیمات Cloudflare Pages تعریف نشده است." },
        { status: 500 }
      );
    }

    const body = (await context.request.json()) as {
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

    const ai = new GoogleGenAI({ apiKey });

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
    console.error("Cloudflare chat failed:", err);
    return Response.json(
      { error: "مربی صوتی موقتاً در حنجره دچار تنش گردید! مایلید کمی بعد پیام دهید؟" },
      { status: 500 }
    );
  }
}
