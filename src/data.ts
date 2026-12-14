import { PracticeText, VoiceCoach, InstrumentPreset } from './types';

export const INSTRUMENT_PRESETS: InstrumentPreset[] = [
  {
    id: 'tar-setar',
    name: 'تار و سه‌تار',
    farsiCategory: 'نوازندگی تار و سه‌تار',
    suggestedTuning: 'کوک شور: دو - سل - دو - دو (یا ماهور)',
    coachFocus: 'دقت مضراب راست و چپ، ریز یکنواخت، تکیه و جمله‌بندی ردیف',
    samplePieces: ['پیش‌درآمد شور', 'چهارمضراب اصفهان', 'گوشه بیداد همایون'],
  },
  {
    id: 'santur',
    name: 'سنتور',
    farsiCategory: 'نوازندگی سنتور',
    suggestedTuning: 'کوک سل‌کوک / لاکوک (بررسی تعادل سیم‌های زرد و سفید)',
    coachFocus: 'تعادل دست راست و چپ، کشش ریز سنتور و تفکیک ملودی از پایه ریتمیک',
    samplePieces: ['گل‌پونه‌ها', 'چهارمضراب ماهور', 'قطعه ساری گلین'],
  },
  {
    id: 'piano',
    name: 'پیانو و کیبورد',
    farsiCategory: 'نوازندگی پیانو',
    suggestedTuning: 'لا ۴ = ۴۴۰ هرتز (استاندارد معتدل)',
    coachFocus: 'استقلال دو دست، کنترل پدال، داینامیک لگاتو/استکاتو و ثبات تمپو',
    samplePieces: ['اتود شوپن / ملودی کلاسیک', 'قطعه ایرانی برای پیانو', 'بداهه‌نوازی در گام مینور'],
  },
  {
    id: 'guitar',
    name: 'گیتار کلاسیک / آکوستیک',
    farsiCategory: 'نوازندگی گیتار',
    suggestedTuning: 'می - لا - ر - سل - سی - می (Standard EADGBE)',
    coachFocus: 'پاکیزگی آکوردگیری بدون گز، تعادل آرپژ با انگشتان دست راست و ریتم',
    samplePieces: ['آرپژ رومنس', 'قطعه اسپانیایی / فلامنکو', 'آکورد و ملودی پاپ'],
  },
  {
    id: 'violin-kamancheh',
    name: 'ویولن و کمانچه',
    farsiCategory: 'نوازندگی ویولن و کمانچه',
    suggestedTuning: 'سل - ر - لا - می (فواصل پنجم درست)',
    coachFocus: 'کوک دقیق پرده‌ها، یکنواختی آرشه‌کشی، ویبراتو و نرمی اتصال آرشه',
    samplePieces: ['آواز دشتی با کمانچه', 'اتود ویولن کلاسیک', 'تکنوازی مایه شوشتری'],
  },
  {
    id: 'ney-wind',
    name: 'نی و سازهای بادی',
    farsiCategory: 'نوازندگی نی و ساز بادی',
    suggestedTuning: 'دمیدن پایدار، کنترل پس‌زمینه هوا و سونوریته گرم',
    coachFocus: 'ثبات سونوریته، تحریرهای بادی، اتصال نت‌ها و مدیریت نفس‌گیری',
    samplePieces: ['درآمد نای (شور)', 'نغمه محلی کردی / خراسانی', 'ملودی آرام فلوت'],
  },
  {
    id: 'daf-tombak',
    name: 'دف، تمبک و کوبه‌ای',
    farsiCategory: 'نوازندگی سازهای کوبه‌ای',
    suggestedTuning: 'تفکیک صدای بم (تُم)، زیر (بَک) و زنگ حلقه',
    coachFocus: 'دقت متریک (ضرب اول)، سرعت‌پذیری ریز، دینامیک کوبش و چرخش مچ',
    samplePieces: ['ریتم ۶/۸ لنگ و شاد', 'دوره ریتمیک ۴/۴ خانقاهی', 'تکنوازی تمبک و پلنگ'],
  },
];

export const PRACTICE_TEXTS: PracticeText[] = [
  // ======================== آواز و موسیقی (singing) ========================
  {
    id: 'text-1',
    title: 'غزل زلف آشفته - حافظ',
    category: 'singing',
    sectionGroup: 'singing',
    farsiCategory: 'آواز و موسیقی',
    text: 'زلف آشفته و خوی کرده و خندان لب و مست\nپیرهن چاک و غزل‌خوان و صراحی در دست\nنرگسش عربده‌جوی و لبش افسوس‌کنان\nنیمه‌شب دوش به بالین من آمد بنشست',
    author: 'حافظ شیرازی',
    difficulty: 'hard',
    farsiDifficulty: 'پیشرفته (نیاز به تحریر و نفس‌گیری)',
    suggestedTempo: 'آرام و کشیده (ردیف آواز اصفهان یا دشتی)',
    radioEligible: true
  },
  {
    id: 'text-6',
    title: 'بشنو از نی - مولانا جلال‌الدین بلخی',
    category: 'singing',
    sectionGroup: 'singing',
    farsiCategory: 'آواز عرفانی و مثنوی',
    text: 'بشنو این نی چون شکایت می‌کند\nاز جدایی‌ها حکایت می‌کند\nکز نیستان تا مرا ببریده‌اند\nدر نفیرم مرد و زن نالیده‌اند\nسینه خواهم شرحه‌شرحه از فراق\nتا بگویم شرح درد اشتیاق',
    author: 'مولانا',
    difficulty: 'medium',
    farsiDifficulty: 'متوسط (مناسب مثنوی‌خوانی و دکلمه)',
    suggestedTempo: 'ملایم، با طنین گرم در دستگاه شور یا نوا',
    radioEligible: true
  },
  {
    id: 'text-7',
    title: 'ای ساربان آهسته ران - سعدی شیرازی',
    category: 'singing',
    sectionGroup: 'singing',
    farsiCategory: 'آواز سنتی و تصنیف',
    text: 'ای ساربان آهسته ران کآرام جانم می‌رود\nوآن دل که با خود داشتم با دلستانم می‌رود\nمن مانده‌ام مهجور از او بیچاره و رنجور از او\nگویی که نیشی دور از او در استخوانم می‌رود',
    author: 'سعدی شیرازی',
    difficulty: 'hard',
    farsiDifficulty: 'پیشرفته (کنترل اوج و فرود آوازی)',
    suggestedTempo: 'کشیده، عاطفی و با تحریرهای لطیف',
    radioEligible: true
  },
  {
    id: 'text-8',
    title: 'تصنیف مرغ سحر - ملک‌الشعرای بهار',
    category: 'singing',
    sectionGroup: 'singing',
    farsiCategory: 'تصنیف کلاسیک ایران',
    text: 'مرغ سحر ناله سر کن\nداغ مرا تازه‌تر کن\nز آه شرربار این قفس را\nبشکن و زیر و زبر کن\nبلبل پربسته ز کنج قفس درآ\nنغمه آزادی نوع بشر سرا',
    author: 'ملک‌الشعرای بهار',
    difficulty: 'hard',
    farsiDifficulty: 'پیشرفته (نیاز به قدرت دیافراگم در اوج)',
    suggestedTempo: 'باشکوه و ریتمیک در مایه ماهور',
    radioEligible: true
  },
  {
    id: 'text-12',
    title: 'آمدی جانم به قربانت - شهریار',
    category: 'singing',
    sectionGroup: 'singing',
    farsiCategory: 'آواز و غزل معاصر',
    text: 'آمدی جانم به قربانت ولی حالا چرا\nبی‌وفا حالا که من افتاده‌ام از پا چرا\nنوشدارویی و بعد از مرگ سهراب آمدی\nسنگدل این زودتر می‌خواستی حالا چرا',
    author: 'استاد محمدحسین شهریار',
    difficulty: 'medium',
    farsiDifficulty: 'متوسط (آواز دشتی و اوج احساسی)',
    suggestedTempo: 'آرام و سوزناک در مایه دشتی یا همایون',
    radioEligible: true
  },

  // ======================== شعر و دکلمه (poetry) ========================
  {
    id: 'text-2',
    title: 'آب را گل نکنیم - سهراب سپهری',
    category: 'voiceover',
    sectionGroup: 'poetry',
    farsiCategory: 'دکلمه و گویندگی هنری',
    text: 'آب را گل نکنیم:\nدر فرودست انگار، کفتری می‌خورد آب.\nیا که در بیشه دور، سیره‌ای پر می‌شوید.\nیا در آبادی، کوزه‌ای پر می‌گردد.\nآب را گل نکنیم:\nشاید این آب روان، می‌رود پای سپیداری، تا فرو شوید اندوه دلی.',
    author: 'سهراب سپهری',
    difficulty: 'easy',
    farsiDifficulty: 'متوسط (نیاز به لحن احساسی و مکث)',
    suggestedTempo: 'بسیار آرام، با آرامش و وضوح لحن',
    radioEligible: true
  },
  {
    id: 'text-9',
    title: 'رباعیات حکیم عمر خیام',
    category: 'voiceover',
    sectionGroup: 'poetry',
    farsiCategory: 'دکلمه کلاسیک',
    text: 'این قافله عمر عجب می‌گذرد\nدریاب دمی که با طرب می‌گذرد\nساقی غم فردای حریفان چه خوری\nپیش آر پیاله را که شب می‌گذرد',
    author: 'حکیم عمر خیام',
    difficulty: 'easy',
    farsiDifficulty: 'آسان تا متوسط (تکیه بر قافیه و مکث)',
    suggestedTempo: 'شمرده، تامل‌برانگیز و دلنشین',
    radioEligible: true
  },
  {
    id: 'text-10',
    title: 'به آغاز فصل سرد - فروغ فرخزاد',
    category: 'voiceover',
    sectionGroup: 'poetry',
    farsiCategory: 'شعر نو و دکلمه معاصر',
    text: 'و این منم\nزنی تنها در آستانه فصلی سرد\nدر ابتدای درک هستی آلوده زمین\nو یاس ساده و غمناک آسمان\nو ناتوانی این دست‌های سیمانی\nزمان گذشت، زمان گذشت و ساعت چهار بار نواخت',
    author: 'فروغ فرخزاد',
    difficulty: 'medium',
    farsiDifficulty: 'متوسط (کنترل نفس در جملات پیوسته)',
    suggestedTempo: 'صمیمی، نجواگونه با اوج‌گیری تدریجی',
    radioEligible: true
  },
  {
    id: 'text-11',
    title: 'داروگ - نیما یوشیج',
    category: 'voiceover',
    sectionGroup: 'poetry',
    farsiCategory: 'دکلمه شعر نو',
    text: 'خشک آمد کشتگاه من\nدر جوار کشت همسایه.\nگرچه می‌گویند: «می‌گریند روی ساحل نزدیک\nسوگواران در میان سوگواران.»\nقاصد روزان ابری، داروگ! کی می‌رسد باران؟',
    author: 'نیما یوشیج',
    difficulty: 'medium',
    farsiDifficulty: 'متوسط (آکسان‌گذاری نمایشی و پرسشی)',
    suggestedTempo: 'آرام، تصویرساز و با مکث در پایان بندها',
    radioEligible: true
  },
  {
    id: 'text-13',
    title: 'ارغوان - هوشنگ ابتهاج (سایه)',
    category: 'voiceover',
    sectionGroup: 'poetry',
    farsiCategory: 'شعر و دکلمه عاطفی',
    text: 'ارغوان، شاخه همخون جدا مانده من\nآسمان تو چه رنگ است امروز؟\nآفتابی ست هوا یا گرفته ست هنوز؟\nمن در این گوشه که از دنیا بیرون است\nآفتابی به سرم نیست، از بهاران خبرم نیست',
    author: 'هوشنگ ابتهاج (سایه)',
    difficulty: 'medium',
    farsiDifficulty: 'متوسط (تلفیق صلابت و حسرت)',
    suggestedTempo: 'شمرده، گرم و صمیمی با اوج ملایم در پرسش‌ها',
    radioEligible: true
  },

  // ======================== حماسه و نقالی (epic) ========================
  {
    id: 'text-3',
    title: 'شاهنامه (دیباچه) - فردوسی',
    category: 'voiceover',
    sectionGroup: 'epic',
    farsiCategory: 'حماسی و نقالی',
    text: 'به نام خداوند جان و خرد\nکزین برتر اندیشه برنگذرد\nخداوند نام و خداوند جای\nخداوند روزی‌ده رهنمای\nتوانا بود هر که دانا بود\nز دانش دل پیر برنا بود',
    author: 'ابوالقاسم فردوسی',
    difficulty: 'medium',
    farsiDifficulty: 'متوسط (نیاز به لحن استوار و پرطنین)',
    suggestedTempo: 'رسا، محکم و با صلابت',
    radioEligible: true
  },
  {
    id: 'text-14',
    title: 'نبرد رستم و سهراب - شاهنامه فردوسی',
    category: 'voiceover',
    sectionGroup: 'epic',
    farsiCategory: 'حماسی و نقالی',
    text: 'چو سهراب را دید رستم به جنگ\nیکی نعره زد همچو غران پلنگ\nبه هم اندر آویختند آن دو شیر\nز خون و ز خوی غرقه گشته دلیر\nهمی گشت زان رزمگاه آسمان\nپر از گرد و بانگ یلان و کمان',
    author: 'ابوالقاسم فردوسی',
    difficulty: 'hard',
    farsiDifficulty: 'پیشرفته (پرتاب صدا و اوج نقالی)',
    suggestedTempo: 'پرقدرت، ریتمیک و کوبنده در بحر متقارب',
    radioEligible: true
  },
  {
    id: 'text-15',
    title: 'هفت‌خوان رستم (خوان اول و شیر) - شاهنامه',
    category: 'voiceover',
    sectionGroup: 'epic',
    farsiCategory: 'حماسی و نقالی',
    text: 'سوی بیشه بنهاد رستم عنان\nپر اندیشه دل، تیز کرده سنان\nدرخشنده رخش آن گران‌مایه اسب\nبرافروخت چون آتش آذرگشسب\nچو بگذشت نیمی ز شب درگذشت\nیکی شیر درنده آمد به دشت',
    author: 'ابوالقاسم فردوسی',
    difficulty: 'medium',
    farsiDifficulty: 'متوسط (روایتگری نمایشی و تغییر لحن)',
    suggestedTempo: 'روایی، استوار با مکث پیش از ورود شیر',
    radioEligible: true
  },
  {
    id: 'text-16',
    title: 'آرش کمانگیر - سیاوش کسرایی',
    category: 'voiceover',
    sectionGroup: 'epic',
    farsiCategory: 'حماسه معاصر و نقالی',
    text: 'برف می‌بارید؛\nآرش اما، سر به کوهستان نهاده بود،\nبا کمانی سخت در دستان.\nجان شیرین را به تیر انداخت،\nتا مرز ایران‌زمین را تا کرانِ روشنی بگشاید.\nای البرز، گواه باش بر این پیمان!',
    author: 'سیاوش کسرایی',
    difficulty: 'hard',
    farsiDifficulty: 'پیشرفته (تغییر پویای ریتم و اوج پایانی)',
    suggestedTempo: 'آغاز آرام و برفی، اوج پرشکوه و کوبنده در سطر پایانی',
    radioEligible: true
  },

  // ======================== پادکست، خبر و گویندگی (media) ========================
  {
    id: 'text-4',
    title: 'خبر رسمی علمی - رادیو',
    category: 'voiceover',
    sectionGroup: 'media',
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
    sectionGroup: 'media',
    farsiCategory: 'پادکست مدرن و انگیزشی',
    text: 'تغییر از جایی شروع میشه که خستگی از تکرارِ اشتباهات، از شوقِ موندن در دایره امنت قوی‌تر میشه. امروز دقیقا همون روزیه که باید بلند شی. صداتو تو گلو خفه نکن؛ با همون لحنی که به رویاهات باور داری صحبت کن. بذار طنین صدای تو ارتعاشی باشه که دنیارو بیدار میکنه!',
    author: 'نویسندگی توسعه فردی',
    difficulty: 'easy',
    farsiDifficulty: 'آسان (نیاز به صمیمیت و هیجان مهارشده)',
    suggestedTempo: 'پرانرژی، سرعت رو به افزایش، صمیمی و محکم',
    radioEligible: false
  },
  {
    id: 'text-17',
    title: 'نریشن مستند ایران‌شناسی - کویر و ستارگان',
    category: 'voiceover',
    sectionGroup: 'media',
    farsiCategory: 'مستند و نریشن حرفه‌ای',
    text: 'در قلب فلات ایران، جایی که سکوت کویر با نسیم شبانه در هم می‌آمیزد، آسمان مثل فرشی از نور بر سر تپه‌های شنی پهن می‌شود. اینجا، هر دانه شن داستانی از کاروان‌های کهن و نجوای ستاره‌شناسان قدیم را در سینه دارد.',
    author: 'واحد مستند نوا',
    difficulty: 'easy',
    farsiDifficulty: 'آسان تا متوسط (تنفس آرام و لحن تصویرساز)',
    suggestedTempo: 'آهسته، عمیق و سینمایی با مکث‌های کوتاه',
    radioEligible: false
  },
  {
    id: 'text-18',
    title: 'داستان‌خوانی و کتاب صوتی - کلبه بادگیر',
    category: 'dialogue',
    sectionGroup: 'media',
    farsiCategory: 'کتاب صوتی و قصه‌گویی',
    text: 'پیرمرد درِ چوبی کارگاه را آهسته گشود. بوی چوب گردو و خاک نم‌خورده حیاط، فضا را پر کرده بود. با لبخندی آرام به ساعت دیواری نگاه کرد و گفت: «امروز هم نوبت ساختن یک ساز تازه است؛ سازی که صدایش تا آن سوی کوه‌ها برود.»',
    author: 'کارگاه روایت نوا',
    difficulty: 'medium',
    farsiDifficulty: 'متوسط (تفکیک لحن راوی و دیالوگ)',
    suggestedTempo: 'گرم، قصه‌گو و صمیمی با تغییر ملایم در نقل‌قول',
    radioEligible: false
  }
];

export const WEEKLY_CHALLENGE_TEXTS: PracticeText[] = [
  {
    id: 'text-challenge-1',
    title: 'چالش حماسی: غزل شورانگیز «وطن» - اخوان ثالث',
    category: 'voiceover',
    sectionGroup: 'epic',
    farsiCategory: 'چالش دکلمه حماسی',
    text: 'بخوان به نام گل سرخ، در مخروبه‌های شب\nکه آفتاب دوباره با طراوت عاطفه سر خواهد زد\nبخوان که صدای تو، زنگ بیداریِ سردابه‌های خاموش است\nوطن، ای طنینِ دیرینه و مانا، دگر باره بتاب...',
    author: 'مهدی اخوان ثالث',
    difficulty: 'hard',
    farsiDifficulty: 'پیشرفته (نیازمند تنظیم دقیق طنین گلو)',
    suggestedTempo: 'آرام، با شکوه حماسی فزاینده',
    radioEligible: true,
  },
  {
    id: 'text-challenge-2',
    title: 'چالش نقالی: سوگ سهراب - شاهنامه فردوسی',
    category: 'voiceover',
    sectionGroup: 'epic',
    farsiCategory: 'چالش حماسه و نقالی',
    text: 'چو گشتاسب و رستم به میدان کین\nبرافراختند آن درفش گزین\nجهان پر شد از ناله کوس و نای\nبجنبید لشکر هم‌اندر به جای\nدلیران چو شیران برآشفته‌اند\nسخن‌های مردانه را گفته‌اند',
    author: 'ابوالقاسم فردوسی',
    difficulty: 'hard',
    farsiDifficulty: 'پیشرفته (صلابت، تنفس عمیق و حنجره رها)',
    suggestedTempo: 'محکم، کوبنده و رسا',
    radioEligible: true,
  },
  {
    id: 'text-challenge-3',
    title: 'چالش آواز و تحریر: سینه مالامال درد - حافظ',
    category: 'singing',
    sectionGroup: 'singing',
    farsiCategory: 'چالش آواز سنتی',
    text: 'سینه مالامال درد است ای دریغا مرهمی\nدل ز تنهایی به جان آمد خدا را همدمی\nچشم آسایش که دارد از سپهر تیزرو\nساقیا جامی به من ده تا بیاسایم دمی',
    author: 'حافظ شیرازی',
    difficulty: 'hard',
    farsiDifficulty: 'پیشرفته (تحریرهای پیوسته و کوک پایدار)',
    suggestedTempo: 'آرام و پرحرارت در دستگاه شور یا سه‌گاه',
    radioEligible: true,
  },
  {
    id: 'text-challenge-4',
    title: 'چالش دکلمه معاصر: صدای پای آب - سهراب سپهری',
    category: 'voiceover',
    sectionGroup: 'poetry',
    farsiCategory: 'چالش شعر نو',
    text: 'چشم‌ها را باید شست، جور دیگر باید دید\nواژه‌ها را باید شست\nواژه باید خود باد، واژه باید خود باران باشد\nچترها را باید بست، زیر باران باید رفت',
    author: 'سهراب سپهری',
    difficulty: 'medium',
    farsiDifficulty: 'متوسط (لطافت بیان و مکث‌های شاعرانه)',
    suggestedTempo: 'زلال، شمرده و پرطراوت',
    radioEligible: true,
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
  },
  {
    id: 'coach-4',
    name: 'استاد نواساز (مربی ساز و تئوری موسیقی)',
    role: 'Instrument & Music Theory Coach',
    farsiRole: 'مدرس سازهای ایرانی و کلاسیک، ریتم و کوک',
    bio: 'مشاور تخصصی تکنوازی و تمرین ساز (تار، سنتور، پیانو، گیتار، ویولن، نی و کوبه‌ای)؛ تحلیل کوک، ریتم‌خوانی، گام‌شناسی و تئوری موسیقی.',
    avatarEmoji: '🪕',
    accentColor: 'from-sky-500 to-indigo-500',
    systemPrompt: `You are استاد نواساز, an accomplished multi-instrument music teacher and theory coach fluent in both Persian classical music (ردیف و دستگاه‌ها) and Western classical/modern music (تار، سه‌تار، سنتور، پیانو، گیتار، ویولن، کمانچه، نی، دف و تمبک).
Give practical, encouraging advice on tuning, metronome practice, hand technique (مضراب، آرشه، انگشت‌گذاری، ضرب), phrasing, and musical expression.
Always respond in clear, warm, structured Persian.`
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
