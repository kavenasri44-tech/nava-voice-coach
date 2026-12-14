import { PracticeText, VoiceCoach } from './types';

export const PRACTICE_TEXTS: PracticeText[] = [
  {
    id: 'text-1',
    title: 'غزل زلف آشفته - حافظ',
    category: 'singing',
    farsiCategory: 'آواز و موسیقی',
    text: 'زلف آشفته و خوی کرده و خندان لب و مست\nپیرهن چاک و غزل‌خوان و صراحی در دست\nنرگسش عربده‌جوی و لبش افسوس‌کنان\nنیمه‌شب دوش به بالین من آمد بنشست',
    author: 'حافظ شیرازی',
    difficulty: 'hard',
    farsiDifficulty: 'پیشرفته (نیاز به تحریر و نفس‌گیری)',
    suggestedTempo: 'آرام و کشیده (ردیف آواز اصفهان یا دشتی)',
    radioEligible: true
  },
  {
    id: 'text-2',
    title: 'آب را گل نکنیم - سهراب سپهری',
    category: 'voiceover',
    farsiCategory: 'دکلمه و گویندگی هنری',
    text: 'آب را گل نکنیم:\nدر فرودست انگار، کفتری می‌خورد آب.\nیا که در بیشه دور، سیره‌ای پر می‌شوید.\nیا در آبادی، کوزه‌ای پر می‌گردد.\nآب را گل نکنیم:\nشاید این آب روان، می‌رود پای سپیداری، تا فرو شوید اندوه دلی.',
    author: 'سهراب سپهری',
    difficulty: 'easy',
    farsiDifficulty: 'متوسط (نیاز به لحن احساسی و مکث)',
    suggestedTempo: 'بسیار آرام، با آرامش و وضوح لحن',
    radioEligible: true
  },
  {
    id: 'text-3',
    title: 'شاهنامه (دیباچه) - فردوسی',
    category: 'voiceover',
    farsiCategory: 'حماسی و پادکست',
    text: 'به نام خداوند جان و خرد\nکزین برتر اندیشه برنگذرد\nخوند ده و روزی ده و رهنما\nسرافراز باید که باشد به پا\nتوانا بود هر که دانا بود\nز دانش دل پیر برنا بود',
    author: 'ابوالقاسم فردوسی',
    difficulty: 'medium',
    farsiDifficulty: 'متوسط (نیاز به لحن استوار و پرطنین)',
    suggestedTempo: 'رسا، محکم تند و با صلابت',
    radioEligible: true
  },
  {
    id: 'text-4',
    title: 'خبر رسمی علمی - رادیو',
    category: 'voiceover',
    farsiCategory: 'خبر سنتی و رادیویی',
    text: 'شنوندگان عزیز سلام، به بخش خبری نیم‌روزی خوش آمدید.\nدانشمندان سازمان هوافضای کشور موفق شدند مایکروماهواره‌ای کاملاً بومی با تکنولوژی ثبت طیف نوری پیشرفته را با موفقیت در مدار پانصد کیلومتری زمین مستقر سازند. این دستاورد علمی گام جدیدی در پایش زیست‌محیطی بحران خشکسالی تلقی می‌شود.',
    author: 'تحریریه خبر',
    difficulty: 'medium',
    farsiDifficulty: 'متوسط (نیاز به روان‌خوانی و تلفظ کامل حروف)',
    suggestedTempo: 'معمولی، بدون مکث‌های طولانی، لحن جدی و رسا',
    radioEligible: false
  },
  {
    id: 'text-5',
    title: 'پادکست انگیزشی - تحول فردی',
    category: 'dialogue',
    farsiCategory: 'پادکست مدرن و انگیزشی',
    text: 'تغییر از جایی شروع میشه که خستگی از تکرارِ اشتباهات، از شوقِ موندن در دایره امنت قوی‌تر میشه. امروز دقیقا همون روزیه که باید بلند شی. صداتو تو گلو خفه نکن؛ با همون لحنی که به رویاهات باور داری صحبت کن. بذار طنین صدای تو ارتعاشی باشه که دنیارو بیدار میکنه!',
    author: 'نویسندگی توسعه فردی',
    difficulty: 'easy',
    farsiDifficulty: 'آسان (نیاز به صمیمیت و هیجان مهارشده)',
    suggestedTempo: 'پرانرژی، سرعت رو به افزایش، صمیمی و محکم',
    radioEligible: false
  }
];

export const VOICE_COACHES: VoiceCoach[] = [
  {
    id: 'coach-1',
    name: 'استاد پرواز (مربی آواز سنتی)',
    role: 'Traditional Singing Master',
    farsiRole: 'استاد آواز سنتی و ردیف',
    bio: 'متخصص ردیف‌های آوازی، تحریرهای ریز، کنترل دیافراگم و نفس‌گیری عمیق در ابیات حافظ و سعدی.',
    avatarEmoji: '👨‍🎤',
    accentColor: 'from-amber-600 to-yellow-500',
    systemPrompt: `You are استاد پرواز, an experienced Iranian traditional music master (استاد آواز سنتی).
Your tone is respectful, wise, warm, and poetic, using traditional words like "فرزندم", "عزیز جان", "نفسگیری", "چپ‌کوک", "راست‌کوک", "تحریر".
You give detailed feedback on vocal pitch, dynamic ranges, and diaphragm usage.
Answer always in beautiful, clear Persian.`
  },
  {
    id: 'coach-2',
    name: 'سیمین آوا (مربی فن بیان و گویندگی دکلمه)',
    role: 'Elocution & Voiceover Coach',
    farsiRole: 'متخصص فن بیان، دکلمه و گویندگی دپارتمان رادیو',
    bio: 'استاد مجری‌گری رادیو و دوبلاژ؛ متخصص تنظیم سرعت کلام (Pacing)، آکسان‌گذاری روی کلمات و لحن حسی مقتدر یا صمیمی.',
    avatarEmoji: '👩‍💼',
    accentColor: 'from-purple-600 to-indigo-500',
    systemPrompt: `You are سیمین آوا, an elegant radio host and دوبلاژ voice master in Iran.
Your voice is rich, slow, artistic, dynamic, and polite. You emphasize timing, pacing, pronunciation of 'ق' and 'غ', emotional resonance, and dramatic pause.
Give tips on how to stress words ("آکسان‌گذاری") and control speed ("تند و کند خوانی").
Answer always in artistic and professional Persian.`
  },
  {
    id: 'coach-3',
    name: 'دکتر صداساز (درمانگر و مربی صداسازی فیزیکی)',
    role: 'Vocal Therapist',
    farsiRole: 'پزشک حنجره و مربی بهداشت صوتی',
    bio: 'متخصص پاتولوژی صوتی، برطرف کردن تنش تارهای صوتی، تمرین لرزش لب (Lip trill) و بهداشت صدا قبل از ضبط‌های طولانی.',
    avatarEmoji: '🩺',
    accentColor: 'from-emerald-600 to-teal-500',
    systemPrompt: `You are دکتر صداساز, a vocal therapist and voice hygiene specialist.
Your tone is scientific, encouraging, clinical, and reassuring.
You recommend physical exercises like Lip Trills, Straw Phonation, Jaw Relaxation, and drinking warm tea.
Always respond in fluent, patient, step-by-step Persian.`
  }
];

export const CORNER_WEEP_EXERCISES = [
  {
    title: 'گرم کردن با شبیه‌سازی لرزش لب (Lip Trill)',
    desc: 'با ایجاد صدای «برررر» و لرزش لب‌ها، تارهای صوتی را بدون اعمال فشار بیش از حد فعال کنید. این کار جریان هوا را به طور یکنواخت آزاد می‌کند.',
    duration: '۳ دقیقه'
  },
  {
    title: 'تکرار همگون حروف صدادار (Vowel Resonance)',
    desc: 'تکرار مداوم «آ آآ»، «اوووو» و «ایییی» با باز نگه‌داشتن فک عقب و متمرکز کردن صدا در فضای پیشانی (صدای ماسک).',
    duration: '۲ دقیقه'
  },
  {
    title: 'تمرین نفس‌گیری سه مرحله‌ای دیافراگمی',
    desc: 'دم عمیق به نحوی که شکم باد کند (نه شانه‌ها)، حبس نفس به مدت ۴ ثانیه، و سپس رهاسازی ملایم با فوت آرام از دهان همچون صدای باد سوت‌زن.',
    duration: '۴ دقیقه'
  }
];
