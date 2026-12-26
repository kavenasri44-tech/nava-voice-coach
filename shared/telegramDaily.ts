// Daily Telegram post topics for Studio Nava, shared by the Cloudflare
// Worker (cron + manual admin run) and the Node server (manual run only).
//
// Content mix approved by the site owner: every 10-day cycle carries
// 4 educational posts (40%), 3 entertainment/interactive posts (30%),
// 2 radio posts (20%) and only 1 direct promotional post (10%). Every post
// leads with value or entertainment and ends with a soft invitation to the
// relevant site section (the inline buttons also lead to the bot).

export type TelegramDailyCategory = 'educational' | 'entertainment' | 'radio' | 'promo';

export interface TelegramDailyTopic {
  id: string;
  category: TelegramDailyCategory;
  title: string;
  path: string;
  angle: string;
  fallbackBody: string;
  cta: string;
  hashtags: string[];
}

export const TELEGRAM_DAILY_CATEGORY_LABELS: Record<TelegramDailyCategory, string> = {
  educational: 'آموزشی',
  entertainment: 'سرگرمی و تعاملی',
  radio: 'از رادیو نوا',
  promo: 'معرفی بخش سایت',
};

// One 10-day cycle, interleaved so no category runs back-to-back for long:
// آموزشی، سرگرمی، آموزشی، رادیو، آموزشی، سرگرمی، آموزشی، سرگرمی، رادیو، تبلیغی
export const TELEGRAM_DAILY_TOPICS: TelegramDailyTopic[] = [
  {
    id: 'voice-technique',
    category: 'educational',
    title: 'یک دقیقه تکنیک صدا',
    path: '',
    angle:
      'یک تمرین کوتاه و عملی تکنیک صدا (نفس‌گیری، رزونانس، گرم‌کردن یا تحریر) که خواننده همین امروز در یک دقیقه انجام دهد؛ آموزش واقعی، نه تبلیغ',
    fallbackBody:
      'تمرین امروز: شانه‌ها را رها کن، از بینی آرام نفس بکش تا شکمت جلو بیاید، بعد روی «ممم» با لب بسته صدا را بیرون بده و لرزش ملایم صورت را حس کن. همین چرخه را پنج بار تکرار کن؛ صدا بازتر و پایدارتر می‌شود.',
    cta: 'تمرین‌های بیشتر و ارزیابی صدا را در نوا ادامه بده',
    hashtags: ['#تمرین_صدا', '#تکنیک_آواز', '#خوانندگی'],
  },
  {
    id: 'hafez',
    category: 'entertainment',
    title: 'فال حافظ',
    path: '/hafez',
    angle:
      'سرگرمی تعاملی فال حافظ: از مخاطب بخواه نیت کند و حدس بزند غزل امروز چه پیامی برایش دارد؛ سؤال از مخاطب در متن باشد',
    fallbackBody:
      'نیت امروزت چیست؟ گاهی یک بیت، مسیر یک روز را روشن می‌کند. حدس می‌زنی حافظ امروز چه پاسخی برایت دارد؟ غزلی از دیوان بخوان، معنایش را با دلت بسنج و برای کسی بفرست که به این پیام نیاز دارد.',
    cta: 'فال امروزت را همین حالا بگیر',
    hashtags: ['#فال_حافظ', '#حافظ', '#شعر_فارسی'],
  },
  {
    id: 'rhythm-practice',
    category: 'educational',
    title: 'تمرین ریتم',
    path: '/karaoke',
    angle:
      'یک تمرین عملی ریتم و زمان‌بندی برای خواننده و نوازنده، ساده و قابل انجام در خانه بدون ابزار؛ آموزش واقعی، نه تبلیغ',
    fallbackBody:
      'تمرین ریتم امروز: یک آهنگ آشنا پخش کن و ضرب منظمش را با انگشت همراهی کن؛ بعد آهنگ را قطع کن و ده ثانیه همان ضرب را ادامه بده. سرعتت ثابت ماند؟ با سه آهنگ آرام، متوسط و تند تکرارش کن تا حس زمان‌بندی‌ات قوی شود.',
    cta: 'با کارائوکه نوا ریتم و کوک را بازی‌وار تمرین کن',
    hashtags: ['#تمرین_ریتم', '#آموزش_موسیقی', '#کارائوکه'],
  },
  {
    id: 'radio-night-story',
    category: 'radio',
    title: 'قصه شب و خلاصه کتاب رادیو نوا',
    path: '/radio',
    angle:
      'از برنامه‌های رادیو نوا: قصه شب و خلاصه کتاب در بازه شبانه؛ یک نکته یا حس از قصه/کتاب بده و شنونده را به شنیدن قسمت امشب دعوت کن، بدون جعل نام قسمت مشخص',
    fallbackBody:
      'شب، وقت قصه است. در رادیو نوا شب‌ها یکی‌درمیان «قصه شب» و «خلاصه کتاب» پخش می‌شود؛ چند دقیقه آرامش با یک داستان یا چکیده یک کتاب خوب، قبل از خواب. امشب کدام را انتخاب می‌کنی؟',
    cta: 'قسمت امشب را در رادیو نوا بشنو',
    hashtags: ['#رادیو_نوا', '#قصه_شب', '#خلاصه_کتاب'],
  },
  {
    id: 'instrument-knowledge',
    category: 'educational',
    title: 'سازشناسی و دستگاه',
    path: '',
    angle:
      'آموزش کوتاه سازشناسی یا دستگاه‌های موسیقی ایرانی: یک نکته شنیدنی و دقیق درباره یک ساز یا دستگاه که مخاطب چیزی یاد بگیرد؛ بدون ادعای نادرست',
    fallbackBody:
      'نکته امروز: سه‌تار با چهار سیم و صدای لطیفش، ساز خلوت و دل است؛ برخلاف تار که پرطنین و مجلسی است. دفعه بعد که صدای سه‌تار را شنیدی، به نرمی مضرابش دقت کن؛ همین لطافت، امضای این ساز است.',
    cta: 'با سازهای بیشتر در بخش سازشناسی نوا آشنا شو',
    hashtags: ['#سازشناسی', '#ساز_ایرانی', '#موسیقی_ایرانی'],
  },
  {
    id: 'challenge-guess',
    category: 'entertainment',
    title: 'چالش هفته و حدس',
    path: '/challenge',
    angle:
      'سرگرمی تعاملی: چالش هفتگی آواز یا حدس ساز/دستگاه/خواننده؛ حتماً از مخاطب سؤال بپرس و او را به پاسخ در کامنت یا شرکت در چالش دعوت کن',
    fallbackBody:
      'حدس بزن: کدام ساز ایرانی است که صدایش از پوست و چوب می‌آید و قلب ریتم موسیقی خانقاهی است؟ پاسخ را در کامنت بنویس! چالش این هفته نوا هم منتظر اجرای کوتاه توست؛ یک دقیقه ضبط کن و خودت را محک بزن.',
    cta: 'در چالش این هفته شرکت کن',
    hashtags: ['#چالش_آواز', '#حدس_بزن', '#تمرین_صدا'],
  },
  {
    id: 'common-mistake',
    category: 'educational',
    title: 'غلط رایج خوانندگی',
    path: '/coaches',
    angle:
      'یک غلط رایج در خوانندگی و راه اصلاح ساده‌اش؛ آموزش کاربردی و صادقانه، بدون ترساندن و بدون تبلیغ مستقیم',
    fallbackBody:
      'غلط رایج: برای بلندتر خواندن، گلو را فشار می‌دهیم؛ نتیجه‌اش خستگی و گرفتگی صداست. راه درست، تکیه بر نفس و رزونانس است، نه زور گلو. دفعه بعد صدا را از «جای درست» بلند کن، نه با فشار؛ تفاوت را همان لحظه حس می‌کنی.',
    cta: 'مسیر یادگیری اصولی را با مربیان نوا ببین',
    hashtags: ['#آموزش_آواز', '#غلط_رایج', '#مربی_آواز'],
  },
  {
    id: 'voice-card',
    category: 'entertainment',
    title: 'کارت شخصیت صدا',
    path: '/voice-card',
    angle:
      'سرگرمی تعاملی کارت صدا: از مخاطب بپرس صدایش چند ساله و چه رنگی است و او را به ساختن کارت و اشتراک با دوستان دعوت کن؛ سؤال از مخاطب در متن باشد',
    fallbackBody:
      'صدات چند ساله‌ست؟ بعضی صداها پر از انرژی جوانی‌اند و بعضی با وقار و پخته. حدس خودت چیست؟ کارت شخصیت صدا را بساز، نتیجه را با دوستانت مقایسه کن و ببین صدای چه کسی جوان‌تر است!',
    cta: 'کارت صدای خودت را همین حالا بساز',
    hashtags: ['#شخصیت_صدا', '#کارت_صدا', '#استودیو_نوا'],
  },
  {
    id: 'radio-poet-episode',
    category: 'radio',
    title: 'شاعر هفته و قسمت تازه رادیو',
    path: '/radio',
    angle:
      'از برنامه‌های رادیو نوا: شاعر هفته یا قسمت تازه رادیو؛ یک نکته فرهنگی کوتاه بده و به شنیدن دعوت کن، بدون جعل نام قسمت یا بیت ساختگی',
    fallbackBody:
      'هر هفته در رادیو نوا با یک شاعر زندگی می‌کنیم؛ از زندگی‌اش می‌گوییم و آثارش را می‌شنویم. اگر شعر فارسی را دوست داری، قسمت «شاعر هفته» و قسمت‌های تازه رادیو را از دست نده؛ هر روز یک صدای تازه در راه است.',
    cta: 'قسمت‌های رادیو نوا را بشنو',
    hashtags: ['#رادیو_نوا', '#شاعر_هفته', '#شعر_فارسی'],
  },
  {
    id: 'site-section',
    category: 'promo',
    title: 'استودیو ضبط نوا',
    path: '/studio',
    angle:
      'معرفی مستقیم یک بخش سایت (این تنها پست تبلیغی چرخه است): استودیو ضبط در مرورگر، بدون نصب و تجهیزات گران؛ همچنان با یک فایده عملی شروع کن',
    fallbackBody:
      'برای ضبط یک اجرای خوب لازم نیست استودیوی گران داشته باشی؛ یک گوشی و یک فضای آرام کافی است. در استودیو نوا همین حالا در مرورگر صدایت را ضبط کن، بازخورد بگیر و اگر دوست داشتی منتشرش کن.',
    cta: 'اولین اجرات را همین امروز ضبط کن',
    hashtags: ['#ضبط_صدا', '#استودیو_خانگی', '#آواز'],
  },
];

export function tehranDateKey(now: Date = new Date()): string {
  // en-CA gives YYYY-MM-DD; Asia/Tehran pins the day boundary to Tehran.
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Tehran',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function topicForDateKey(dateKey: string): TelegramDailyTopic {
  const [y, m, d] = dateKey.split('-').map(Number);
  // Epoch-day index keeps the 10-day cycle continuous across month and year
  // boundaries, so the 40/30/20/10 mix holds for any 10 consecutive days.
  const epochDay = Math.floor(Date.UTC(y, m - 1, d) / 86400000);
  const index = ((epochDay % TELEGRAM_DAILY_TOPICS.length) + TELEGRAM_DAILY_TOPICS.length) % TELEGRAM_DAILY_TOPICS.length;
  return TELEGRAM_DAILY_TOPICS[index];
}

export function topicUrl(topic: TelegramDailyTopic): string {
  return `https://studionava.ir${topic.path}`;
}

export function buildFallbackTelegramPost(topic: TelegramDailyTopic): string {
  return [
    `🎙️ ${topic.title} | استودیو نوا`,
    '',
    topic.fallbackBody,
    '',
    `👉 ${topic.cta}: ${topicUrl(topic)}`,
    '',
    topic.hashtags.join(' '),
  ].join('\n');
}

const CATEGORY_PROMPT_GUIDANCE: Record<TelegramDailyCategory, string> = {
  educational:
    'این پست «آموزشی» است: اول یک آموزش یا تمرین واقعی و قابل انجام بده که مخاطب همین امروز استفاده کند؛ تبلیغ بخش سایت فقط در دعوت نرم پایانی باشد.',
  entertainment:
    'این پست «سرگرمی و تعاملی» است: اول سرگرمی و حس بازی بده و حتماً یک سؤال از مخاطب بپرس تا پاسخ بدهد یا نتیجه را با دوستانش به اشتراک بگذارد؛ دعوت پایانی نرم باشد.',
  radio:
    'این پست «از رادیو نوا» است: اول یک نکته، حس یا بریده‌ای از فضای برنامه بده و بعد شنونده را به شنیدن دعوت کن؛ نام قسمت مشخصی را جعل نکن.',
  promo:
    'این تنها پست «معرفی بخش سایت» در چرخه است: با یک فایده عملی شروع کن و بخش را روشن معرفی کن، اما خشک و فروش‌محور نباشد.',
};

export function buildTelegramDailyPrompt(topic: TelegramDailyTopic, dateKey: string): string {
  return [
    'تو نویسنده کانال تلگرام «استودیو نوا» هستی؛ خانه رایگان شعر، آواز و ساز با مربی هوشمند صدا.',
    `برای امروز (${dateKey}) یک پست فارسی با موضوع «${topic.title}» بنویس. زاویه محتوا: ${topic.angle}.`,
    CATEGORY_PROMPT_GUIDANCE[topic.category],
    'قانون ترکیب محتوا: پست نباید صرفاً تبلیغاتی باشد؛ اول ارزش آموزشی، سرگرمی یا نکته فرهنگی بده و فقط در انتها دعوت نرم به ادامه در سایت یا ربات تلگرام نوا داشته باش.',
    'قالب دقیق:',
    '- خط اول: تیتر کوتاه و جذاب با یک ایموجی مناسب',
    '- سپس ۲ تا ۳ جمله ارزشمند مرتبط با همین موضوع (آموزش، سرگرمی یا نکته فرهنگی؛ نه تبلیغ خشک)',
    `- سپس دعوت نرم به اقدام همراه این لینک دقیق: ${topicUrl(topic)}`,
    `- خط آخر دقیقاً این سه هشتگ: ${topic.hashtags.join(' ')}`,
    'محدودیت‌ها: کل متن حداکثر حدود ۷۰۰ نویسه؛ فقط متن نهایی پست را برگردان، بدون توضیح اضافه؛ شعر بلندِ تحت کپی‌رایت نیاور (حداکثر یک مصرع کوتاه از شاعران کلاسیک)؛ بیت یا نقل‌قول ساختگی نساز؛ ادعای دروغ، آمار ساختگی یا وعده قطعی نده؛ لحن گرم، صمیمی و فرهنگی باشد.',
  ].join('\n');
}

// Keep the model output safe to publish: trim, cap length, and guarantee the
// section link and hashtags are present even if the model dropped them.
export function finalizeTelegramPost(rawText: string, topic: TelegramDailyTopic): string {
  let text = rawText.trim().replace(/^```[a-z]*\n?/i, '').replace(/```$/, '').trim();
  if (text.length > 900) text = `${text.slice(0, 897).trimEnd()}…`;
  if (!text.includes('studionava.ir')) {
    text = `${text}\n\n👉 ${topic.cta}: ${topicUrl(topic)}`;
  }
  if (!text.includes('#')) {
    text = `${text}\n\n${topic.hashtags.join(' ')}`;
  }
  return text.slice(0, 1000);
}
