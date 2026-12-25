// Daily Telegram post topics for Studio Nava, shared by the Cloudflare
// Worker (cron + manual admin run) and the Node server (manual run only).

export interface TelegramDailyTopic {
  id: string;
  title: string;
  path: string;
  angle: string;
  fallbackBody: string;
  hashtags: string[];
}

export const TELEGRAM_DAILY_TOPICS: TelegramDailyTopic[] = [
  {
    id: 'radio',
    title: 'رادیو نوا',
    path: '/radio',
    angle: 'پخش ۲۴ ساعته شعر، آواز و ساز؛ همراهی صوتی در طول روز و شب',
    fallbackBody:
      'هر ساعت از شبانه‌روز، نوایی در رادیو نوا جاری است؛ شعر و آواز و ساز، بی‌وقفه و رایگان. امروز چند دقیقه را به شنیدن بسپار و بگذار صدا، حال‌وهوای روزت را عوض کند.',
    hashtags: ['#رادیو_نوا', '#شعر_و_آواز', '#موسیقی'],
  },
  {
    id: 'hafez',
    title: 'فال حافظ',
    path: '/hafez',
    angle: 'تفأل به دیوان حافظ و خواندن غزل با تفسیر، برای شروع روز با یک بیت راهگشا',
    fallbackBody:
      'گاهی یک بیت، مسیر یک روز را روشن می‌کند. در فال حافظ نوا نیت کن، غزلی از دیوان بخوان و معنایش را با دلت بسنج؛ شاید پاسخ امروزت همین‌جا باشد.',
    hashtags: ['#فال_حافظ', '#حافظ', '#شعر_فارسی'],
  },
  {
    id: 'voice-card',
    title: 'کارت شخصیت صدا',
    path: '/voice-card',
    angle: 'شناخت رنگ و شخصیت صدای خود با تحلیل هوشمند و ساخت کارت اشتراک‌گذاری',
    fallbackBody:
      'صدای تو چه شخصیتی دارد؟ گرم و مخملی است یا روشن و پرطنین؟ با کارت شخصیت صدا، رنگ صدایت را بشناس و نتیجه را با دوستانت به اشتراک بگذار.',
    hashtags: ['#شخصیت_صدا', '#آواز', '#استودیو_نوا'],
  },
  {
    id: 'challenge',
    title: 'چالش هفتگی',
    path: '/challenge',
    angle: 'چالش هفتگی آواز و دکلمه برای تمرین منظم و دیده‌شدن اجرا',
    fallbackBody:
      'پیشرفت در آواز از تمرین‌های کوچک و پیوسته می‌آید. چالش این هفته را ببین، یک اجرای کوتاه ضبط کن و قدم‌به‌قدم صدایت را قوی‌تر کن.',
    hashtags: ['#چالش_آواز', '#تمرین_صدا', '#خوانندگی'],
  },
  {
    id: 'studio',
    title: 'استودیو ضبط',
    path: '/studio',
    angle: 'ضبط اجرای آواز و دکلمه در مرورگر، بدون نصب برنامه و بدون تجهیزات گران',
    fallbackBody:
      'برای ضبط یک اجرای خوب لازم نیست استودیوی گران داشته باشی؛ یک گوشی و یک فضای آرام کافی است. در استودیو نوا صدایت را ضبط کن و همان‌جا بازخورد بگیر.',
    hashtags: ['#ضبط_صدا', '#استودیو_خانگی', '#آواز'],
  },
  {
    id: 'coaches',
    title: 'مربیان نوا',
    path: '/coaches',
    angle: 'آشنایی با مربیان آواز و ساز و مسیر یادگیری اصولی',
    fallbackBody:
      'یادگیری آواز و ساز، با راهنمای درست کوتاه‌تر و لذت‌بخش‌تر می‌شود. با مربیان نوا آشنا شو و مسیری را پیدا کن که با صدا و سلیقه‌ات جور است.',
    hashtags: ['#مربی_آواز', '#آموزش_موسیقی', '#ساز'],
  },
  {
    id: 'karaoke',
    title: 'کارائوکه',
    path: '/karaoke',
    angle: 'هم‌خوانی با ترانه‌ها و تمرین ریتم و کوک در قالب بازی و سرگرمی',
    fallbackBody:
      'امروز نوبت هم‌خوانی است! یک ترانه از کارائوکه نوا انتخاب کن، با ریتم همراه شو و بی‌آنکه سخت بگیری، کوک و زمان‌بندی صدایت را تمرین کن.',
    hashtags: ['#کارائوکه', '#همخوانی', '#ترانه'],
  },
  {
    id: 'community',
    title: 'جامعه نوا',
    path: '/community',
    angle: 'جامعه هنرمندان و شنوندگان؛ انتشار اجرا، بازخورد و همراهی',
    fallbackBody:
      'هنر وقتی شنیده شود، جان می‌گیرد. در جامعه نوا اجراهای دیگران را بشنو، نظر بده و اجرای خودت را منتشر کن؛ اینجا خانه‌ی صداهای تازه است.',
    hashtags: ['#جامعه_نوا', '#هنرمندان', '#اجرای_زنده'],
  },
  {
    id: 'discover',
    title: 'کشف اجراها',
    path: '/discover',
    angle: 'کشف اجراهای تازه آواز، دکلمه و ساز از هنرمندان جامعه',
    fallbackBody:
      'هر روز صداهای تازه‌ای در نوا متولد می‌شوند. سری به بخش کشف بزن و اجرایی را پیدا کن که امروز حال دلت را خوب می‌کند؛ شاید هنرمند محبوب بعدی‌ات همین‌جا باشد.',
    hashtags: ['#کشف_موسیقی', '#اجرای_تازه', '#نوا'],
  },
  {
    id: 'poetry',
    title: 'گنجینه شعر',
    path: '',
    angle: 'گنجینه شعر فارسی برای خواندن، دکلمه و انتخاب متن تمرین',
    fallbackBody:
      'برای دکلمه‌ای اثرگذار، اول باید شعری را پیدا کنی که با دلت حرف بزند. در گنجینه شعر نوا بگرد، بیتی را برگزین و با صدای خودت به آن جان بده.',
    hashtags: ['#شعر_فارسی', '#دکلمه', '#گنجینه_شعر'],
  },
  {
    id: 'instruments',
    title: 'سازشناسی',
    path: '',
    angle: 'شناخت سازهای ایرانی و جهانی، صدا و کاربرد هر ساز',
    fallbackBody:
      'هر ساز، دنیایی از رنگ و خاطره است؛ از تار و سه‌تار تا پیانو و گیتار. در سازشناسی نوا با سازها آشنا شو و سازی را پیدا کن که صدایش با تو حرف می‌زند.',
    hashtags: ['#سازشناسی', '#ساز_ایرانی', '#موسیقی'],
  },
  {
    id: 'voice-training',
    title: 'تمرین و ارزیابی صدا',
    path: '',
    angle: 'تمرین گام و ریتم و ارزیابی هوشمند صدا با بازخورد دقیق',
    fallbackBody:
      'صدای خوب، ساخته می‌شود؛ با تمرین درست و بازخورد دقیق. امروز چند دقیقه گام و ریتم تمرین کن و با ارزیابی هوشمند نوا ببین کجای مسیر ایستاده‌ای.',
    hashtags: ['#تمرین_صدا', '#ارزیابی_صدا', '#مربی_هوشمند'],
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
  const start = Date.UTC(y, 0, 0);
  const dayOfYear = Math.floor((Date.UTC(y, m - 1, d) - start) / 86400000);
  return TELEGRAM_DAILY_TOPICS[dayOfYear % TELEGRAM_DAILY_TOPICS.length];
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
    `👉 همین حالا ببین: ${topicUrl(topic)}`,
    '',
    topic.hashtags.join(' '),
  ].join('\n');
}

export function buildTelegramDailyPrompt(topic: TelegramDailyTopic, dateKey: string): string {
  return [
    'تو نویسنده کانال تلگرام «استودیو نوا» هستی؛ خانه رایگان شعر، آواز و ساز با مربی هوشمند صدا.',
    `برای امروز (${dateKey}) یک پست فارسی برای بخش «${topic.title}» بنویس. زاویه محتوا: ${topic.angle}.`,
    'قالب دقیق:',
    '- خط اول: تیتر کوتاه و جذاب با یک ایموجی مناسب',
    '- سپس ۲ تا ۳ جمله ارزشمند آموزشی یا احساسی مرتبط با همین بخش (نه تبلیغ خشک)',
    `- سپس دعوت به اقدام همراه این لینک دقیق: ${topicUrl(topic)}`,
    `- خط آخر دقیقاً این سه هشتگ: ${topic.hashtags.join(' ')}`,
    'محدودیت‌ها: کل متن حداکثر حدود ۷۰۰ نویسه؛ فقط متن نهایی پست را برگردان، بدون توضیح اضافه؛ شعر بلندِ تحت کپی‌رایت نیاور (حداکثر یک مصرع کوتاه از شاعران کلاسیک)؛ ادعای دروغ، آمار ساختگی یا وعده قطعی نده؛ لحن گرم، صمیمی و فرهنگی باشد.',
  ].join('\n');
}

// Keep the model output safe to publish: trim, cap length, and guarantee the
// section link and hashtags are present even if the model dropped them.
export function finalizeTelegramPost(rawText: string, topic: TelegramDailyTopic): string {
  let text = rawText.trim().replace(/^```[a-z]*\n?/i, '').replace(/```$/, '').trim();
  if (text.length > 900) text = `${text.slice(0, 897).trimEnd()}…`;
  if (!text.includes('studionava.ir')) {
    text = `${text}\n\n👉 ${topicUrl(topic)}`;
  }
  if (!text.includes('#')) {
    text = `${text}\n\n${topic.hashtags.join(' ')}`;
  }
  return text.slice(0, 1000);
}
