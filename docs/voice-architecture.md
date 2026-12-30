# معماری صدای فارسی استودیو نوا

> وضعیت: فاز ۰ (طراحی، طرح‌واره‌ها، اسکلت ماژول‌ها، آزمون‌ها، سخت‌سازی امنیتی). هیچ صدایی در این فاز ساخته نمی‌شود.
> تصمیم‌گیرندهٔ نهایی دربارهٔ صدا: **کاوه**. هیچ چیزی بدون تأیید کاوه منتشر نمی‌شود.

## ۰. اصول

1. **متن اصلی مقدس است.** زیرنویس، کپشن، متن رادیو و شعرها همان متنی است که نویسنده نوشته. هر تغییری برای تلفظ فقط در «متن گوینده» (speaker text) انجام می‌شود که فقط به موتور صدا می‌رود.
2. **انتخاب با گوش، نه با عدد.** موتور نهایی بیش از هر چیز با کیفیت شنیداری و لهجهٔ طبیعی ایرانی (تهرانی معیار، لحن گرم) انتخاب می‌شود. Whisper، LUFS و بقیهٔ عددها فقط نشانگرند.
3. **موتورها قابل‌تعویض‌اند.** اولویت: موتورهای متن‌باز و رایگان ← ElevenLabs (پولی، فقط با تأیید کاوه و سقف اعتبار) ← edge-tts (فقط پیش‌نمایش؛ برای روایت رد شده است، ۱۴۰۵/۱۰/۹ = 2026-12-30).
4. **حافظهٔ تلفظ ماندگار است.** هر خوانشی که کاوه تأیید کند با معنی، مثال و نمونهٔ صوتی ثبت می‌شود و دیگر گم نمی‌شود.
5. **هر تغییر صدای رسمی (voice of record) تأیید کاوه می‌خواهد** و CI آن را اجبار می‌کند.
6. **انتشار همیشه انسانی است.** تا پایان آزمایش یک‌هفته‌ای هیچ زمان‌بندی روزانه، انتشار خودکار یا پست عمومی فعال نمی‌شود.

## ۱. ماژول‌ها و جریان داده

```
 بستهٔ محتوا (content/youtube|radio/*.json)
        │  متن اصلی (subtitle/original) ───────────────────────────────┐
        ▼                                                              │
 [1] normalize  ──►  متن گوینده + changes + flags                      │
   scripts/voice/normalize                                             │
        │  (lexicon تأییدشده: scripts/voice/lexicon)                    │
        ▼                                                              │
 [2] engines  (registry + policy + سقف هزینه)  ──► audio.wav/mp3       │
   scripts/voice/engines       │                                        │
        │                      └──► [6] usage ledger (usage-log.jsonl)  │
        ▼                                                              │
 [3] QC  ── loudness / silence / clipped edges / whisper indicator     │
   scripts/voice/qc                                                    │
        ▼                                                              │
 [4] gate ── fix-text | regenerate (≤۲) | human-review                  │
        ▼                                                              │
 [5] برگهٔ بازبینی انسانی (پیش‌نمایش + واژه‌های مشکوک با زمان)          │
        ▼                                                              │
 [7] زیرنویس از زمان‌بندی واقعی صدا  ◄────────────────────────────────┘
        ▼
 تأیید کاوه ──► (فقط بعد از فاز ۵) انتشار دستی با Environment محافظت‌شده
```

| ماژول | مسیر | فاز ۰ |
|---|---|---|
| نرمال‌سازی | `scripts/voice/normalize/` | پیاده‌سازی و آزمون: عدد، تاریخ خورشیدی/میلادی، ساعت، درصد، ممیز، ترتیبی، کد رقم‌به‌رقم، نویسه‌ها، پرچم واژه‌های دوخوانشی، ناوردایی متن اصلی و شعر |
| واژه‌نامهٔ تلفظ | `scripts/voice/lexicon/` + `content/voice/lexicon/` | طرح‌واره، اعتبارسنج، اعمال کلمهٔ کامل، مهاجرت نقشه‌های قدیمی |
| موتورها | `scripts/voice/engines/` | رابط، رجیستری، سیاست، stub برای edge / ElevenLabs / متن‌باز |
| کنترل کیفیت | `scripts/voice/qc/` | بررسی‌های ffmpeg پیاده شده؛ قلاب Whisper با مقایسهٔ واژه‌به‌واژه؛ دروازه؛ برگهٔ بازبینی |
| دفتر مصرف | `scripts/voice/usage/` + `content/voice/usage-log.jsonl` | پیاده‌سازی و آزمون |
| نگهبان صدا | `scripts/voice/guard/` + `.github/CODEOWNERS` | پیاده‌سازی و آزمون |
| اسکن کلید | `scripts/voice/security/scan-keys.mjs` | پیاده‌سازی، در CI |

اجرای آزمون‌ها: `npm run test:voice` (بدون نیاز به `npm install`؛ Node ≥ 20 و در صورت وجود ffmpeg).

## ۲. نرمال‌سازی متن (Text normalization)

ورودی: یک بخش متن `{ text, kind: 'prose' | 'poem' | 'quote' }`. خروجی (فریزشده):
`{ original, speaker, kind, changes[], flags[] }`.

- `original` **همیشه** همان ورودی است؛ ورودی هیچ‌وقت تغییر نمی‌کند (آزمون: `INVARIANT` در `normalize.test.mjs`).
- ترتیب قواعد: نویسه‌ها (ي/ك عربی، کشیده، «...»، فاصلهٔ اضافه) ← تاریخ ← ساعت ← درصد ← ترتیبی ← عدد ← lexicon تأییدشده ← پرچم واژهٔ دوخوانشی.
- **عدد:** ارقام فارسی، عربی و لاتین؛ جداکنندهٔ هزارگان `٬` یا `,`؛ ممیز `٫` یا `.`؛ «هزار» بدون «یک». صفر پیشین (کد، تلفن) رقم‌به‌رقم.
  مثال: `۲٬۵۰۰ تومان` → «دو هزار و پانصد تومان».
- **تاریخ خورشیدی:** `YYYY/MM/DD` با سال ۱۳xx–۱۴xx → «نهم دی‌ماه هزار و چهارصد و پنج». تاریخ نامعتبر پرچم می‌خورد و دست نمی‌خورد. سال ۱۹xx–۲۰xx میلادی خوانده می‌شود.
- **ساعت:** `۲۱:۳۰` → «بیست و یک و سی دقیقه»؛ `۸:۰۰` → «هشت».
- **علائم:** فقط برای گوینده یکدست می‌شوند؛ مکث‌ها از نقطه‌گذاری و مرز مصراع (خط جدید) می‌آیند.
- **واژه‌های دوخوانشی (homographs):** هرگز حدس زده نمی‌شوند و هرگز به‌صورت سراسری جایگزین نمی‌شوند. نویسنده خوانش را در جمله علامت می‌گذارد (رَو، بِه، نِی، کِرم…)؛ نمونهٔ بی‌علامت پرچم `homograph-unmarked` می‌گیرد و متن به نویسنده برمی‌گردد. فهرست: `scripts/voice/normalize/homographs.mjs` (رو، به، نی، شل، کرم، گل، مرد، مهر، شکر، دم، سر، کشتی، ملک، خرد، بم).
- **اصطلاحات موسیقی و نام‌ها:** از راه lexicon (تأییدشده) اعمال می‌شوند، نه با قاعدهٔ کد.
- **شعر (`kind: 'poem'`):** فقط خوانش‌هایی که *تنها اعراب اضافه می‌کنند* اعمال می‌شوند؛ هر خوانشی که حرف را عوض کند (مثل «کآرام» ← «که آرام») در شعر اعمال نمی‌شود و پرچم می‌خورد. ناوردایی: حروفِ متن گوینده = حروفِ متن اصلی (آزمون روی هر ۱۷ شعر مجموعهٔ آزمون).

## ۳. حافظهٔ تلفظ (Pronunciation lexicon)

مسیر: `content/voice/lexicon/` — طرح‌واره: `lexicon.schema.json`.

| فایل | وضعیت | اعمال می‌شود؟ | محافظت |
|---|---|---|---|
| `approved.json` | `approved-by-kave` | بله (پیش‌فرض) | برچسب `voice-change-approved` + CODEOWNERS |
| `suspected.json` | `suspected` | خیر (فقط با انتخاب صریح در آزمایش) | آزاد، با PR |
| `rejected.json` | `rejected` | هرگز | برچسب `voice-change-approved` |

هر مدخل: `slug`، `word`، `reading` (با اعراب)، `ipa` و `romanization` (اختیاری)، `meaning` (توضیح/معنی)، `context.example` (جملهٔ نمونه)، `status`، `approvedAt`، `audioSample` = `content/voice/lexicon/audio/<slug>.mp3` (تا ضبط نشده `null`).

- **seed فقط با موارد تأییدشدهٔ کاوه:** «شُل» (ضمه، shol)، «گَلو» (فتحه، galu)، «بیت» = beyt (همهٔ نسخه‌های قبلی آن را bit خواندند). خوانش‌های ردشده (شَل، گولو، bit) در `rejected.json`.
- **مهاجرت:** همهٔ ۱۱۹ واژهٔ `content/youtube/pronunciations.json` و `content/radio/pronunciations.json` با وضعیت `suspected` به `suspected.json` منتقل شد (`scripts/voice/lexicon/migrate-legacy.mjs`). فایل‌های قدیمی هنوز حذف نشده‌اند و خط لولهٔ فعلی از آن‌ها می‌خواند.
- **ارتقا:** کاوه واژه را در پیش‌نمایش می‌شنود ← مدخل با `approvedAt`، مثال و نمونهٔ صوتی به `approved.json` می‌رود ← PR با برچسب `voice-change-approved`.
- واژهٔ دوخوانشی فقط به‌عنوان تاریخچه در suspected می‌ماند و جایگزین سراسری نمی‌شود (مثلاً «نی»).

## ۴. رابط موتور صدا (Voice engine interface)

`scripts/voice/engines/interface.mjs`:

```js
Engine = {
  id, tier: 'open-source' | 'paid' | 'preview',
  purposes: ['preview' | 'trial' | 'qc' | 'render'],
  unit: 'chars' | 'credits' | 'seconds',
  requiresEnv: [],          // کلیدها فقط از env
  estimate({ text }),       // مصرف پیش‌بینی‌شده، پیش از تماس با سقف مقایسه می‌شود
  synthesize({ text, voice, outPath, purpose }) → { path, durationMs, usage }
}
```

- همهٔ تماس‌ها از `synthesizeWithPolicy()` می‌گذرند: سیاست ← سقف هزینه ← ساخت ← ثبت در دفتر مصرف (خطاها هم ثبت می‌شوند، بی‌متن و بی‌کلید).
- `edge`: فقط `preview`. برای `trial/qc/render` خطای `EnginePolicyError`.
- `elevenlabs`: کلید فقط از `process.env.ELEVENLABS_API_KEY`؛ سقف فعلی در `usage-caps.json` صفر است یعنی **مسدود**. در فاز ۰ هیچ تماس شبکه‌ای ندارد. یادداشت: پرداخت از ایران ممکن است شدنی نباشد؛ تا کاوه راه پرداخت و سقف را تأیید نکند، ElevenLabs گزینهٔ عملی نیست.
- `open-source:<name>`: اولویت اول؛ مدل مشخص و نسخهٔ پین‌شده (checkpoint hash) در فاز ۱–۲ با شنیدن انتخاب می‌شود.
- **هیچ موتوری منتشر نمی‌کند.** انتشار گامی جداست.

## ۵. voices.json — صدای رسمی هر شخصیت

مسیر: `content/voice/voices.json` (طرح‌واره: `voices.schema.json`). برای هر شخصیت (نوا، سیمین آوا، دکتر صداساز، استاد پرواز، استاد نواساز):
`engine`، `model`، `modelVersion`، `voiceId`، `rate`، `pitch`، `tone`، `referenceSample` (`content/voice/references/<id>.mp3`)، `status` (`pending-trial` | `approved` | `retired`)، `approvedBy`، `approvedAt`، و `legacy` (صدای edge قبلی، با وضعیت rejected).

در فاز ۰ همه `pending-trial` و خالی‌اند. شخصیت `approved` باید موتور غیر edge، نسخهٔ پین‌شده و نمونهٔ مرجع داشته باشد.

**اجبار تأیید:** کار `voices-guard` در `.github/workflows/voice-tests.yml` اگر یکی از این فایل‌ها (که روی main وجود دارد) تغییر کند، حذف شود یا تغییر نام دهد و PR برچسب `voice-change-approved` نداشته باشد، شکست می‌خورد:
`voices.json`، `voices.schema.json`، `references/*`، `lexicon/approved.json`، `lexicon/rejected.json`، `lexicon/audio/*`، `usage-caps.json`، `.github/CODEOWNERS`.
ایجاد نخستینِ این فایل‌ها (همین PR) مجاز است و گزارش می‌شود. `.github/CODEOWNERS` همین مسیرها را به `@kavenasri44-tech` می‌سپارد.

## ۶. کنترل کیفیت صدا (Audio QC)

`scripts/voice/qc/audio.mjs` (ffmpeg):

| بررسی | روش | آستانهٔ پیش‌فرض | شدت |
|---|---|---|---|
| بلندی | `loudnorm` (EBU R128) | −16 LUFS ± 1.5 | post-process (با loudnorm درست می‌شود) |
| پیک واقعی | `loudnorm` input_tp | ≤ −1 dBTP؛ ≥ 0 یعنی کلیپ | post-process / confirmed |
| سکوت غیرطبیعی | `silencedetect` (−45dB) | مکث درونی > 1.2s | confirmed |
| قطع آغاز واژه | سکوت پیش از اولین صدا | < 0.04s | confirmed |
| قطع پایان واژه | سکوت پس از آخرین صدا | < 0.08s | confirmed |
| وضوح | فقط شنیدن انسانی + نشانگر Whisper | — | human |
| تطبیق متن و صدا | Whisper round-trip، هم‌ترازی واژه‌به‌واژه (LCS) | — | **indicator** |

- **Whisper فقط نشانگر است** (`qc/whisper.mjs`): اختلاف هرگز به‌تنهایی رد یا تأیید نمی‌کند؛ فقط زمانِ واژهٔ مشکوک را به بازبین نشان می‌دهد. مقایسه پس از حذف اعراب و یکسان‌سازی ی/ک. اتصال واقعی faster-whisper در فاز ۱ (هم‌راستا با دروازهٔ tts-check در PR #51).
- قطع پایان واژه دقیقاً مشکل نسخه‌های edge بود؛ این بررسی برای همین اضافه شده است.

## ۷. دروازهٔ نهایی (Final gate)

`scripts/voice/qc/gate.mjs` → `decide()` فقط سه خروجی دارد و هرگز «انتشار»:

- `fix-text`: مشکل متن (واژهٔ دوخوانشی بی‌علامت، تغییر حروف شعر، تاریخ/ساعت نامعتبر) → به نویسنده برمی‌گردد؛ ساخت دوباره بی‌فایده است.
- `regenerate`: خطای **تأییدشدهٔ** صوتی (قطع آغاز/پایان، سکوت غیرطبیعی، کلیپ) و تعداد تلاش < ۲. حداکثر **۲** بار ساخت دوبارهٔ خودکار.
- `human-review`: همهٔ حالت‌های دیگر، از جمله خروجی تمیز. نشانگر Whisper هرگز ساخت دوباره را خودکار راه نمی‌اندازد.
- **واژه‌های حساس همیشه انسانی‌اند:** همهٔ واژه‌های lexicon تأییدشده، همهٔ واژه‌های دوخوانشی، و فهرست اضافی؛ با زمان دقیق در برگهٔ بازبینی.
- خروجی همیشه `requiresHumanApproval: true` و `publishAllowed: false`.

## ۸. جریان بازبینی انسانی

`scripts/voice/qc/review.mjs` یک برگهٔ Markdown می‌سازد: مسیر پیش‌نمایش شنیداری + جدول همهٔ موارد مشکوک (خط، زمان mm:ss.ss، منبع: normalize / audio / whisper-indicator / sensitive-word، واژه، شنیده‌شده، خوانش‌های ممکن). کاوه گوش می‌دهد و برای هر خط «تأیید / ساخت دوباره / اصلاح متن» می‌گوید. در فاز ۴ این برگه و فایل صوتی به‌صورت artifact در یک PR یا اجرای dry-run تحویل می‌شود.

## ۹. زیرنویس از زمان‌بندی واقعی صدا

- زمان‌بندی از **صدای نهایی** گرفته می‌شود، نه از تخمین طول متن: forced alignment یا word timestamps (faster-whisper با `word_timestamps=True`، یا هم‌ترازی اجباری روی متن گوینده).
- واژه‌های **متن گوینده** هم‌تراز می‌شوند، اما زیرنویس با **متن اصلی** ساخته می‌شود: نگاشت واژه‌به‌واژه بین original و speaker از `changes` نرمال‌ساز به دست می‌آید (مثلاً «۲۱:۳۰» در زیرنویس می‌ماند ولی بازهٔ زمانی «بیست و یک و سی دقیقه» را می‌گیرد).
- شعر عیناً همان متن گنجور در زیرنویس است؛ مرز مصراع = مرز خط زیرنویس.
- پیاده‌سازی: فاز ۳.

## ۱۰. دفتر هزینه، مصرف و سهمیه

- `content/voice/usage-log.jsonl` (جدا از بقیه، append-only): هر تماس یک خط `{ ts, engine, model, voiceId, character, purpose, chars, seconds, credits, ok, error, file, runId }`. متن، کلید و توکن در دفتر **ممنوع** است (اعتبارسنج رد می‌کند).
- `content/voice/usage-caps.json`: سقف ماهانه و سقف هر اجرا برای هر موتور. `0` = مسدود، `null` = بی‌سقف (رایگان). ElevenLabs اکنون `0`. افزایش سقف نیاز به برچسب `voice-change-approved` دارد.
- سقف **پیش از** تماس بررسی می‌شود (`assertWithinCap`)؛ ماه = ماه تقویمی UTC مطابق صورتحساب سرویس‌دهنده.
- در پایان هر فاز، خلاصهٔ مصرف هر موتور در گزارش PR می‌آید.

## ۱۱. مدل امنیتی

- **هیچ کلیدی در کد یا فایل.** کلیدها فقط در GitHub Secrets (و پس از فاز ۵ فقط در Environment محافظت‌شده) و فقط از env خوانده می‌شوند. `scan-keys.mjs` در هر PR همهٔ فایل‌های tracked را اسکن می‌کند (Google/OAuth، AWS، GitHub، OpenAI، ElevenLabs، Slack، Telegram، Facebook، کلید خصوصی، رمزهای hard-coded). اسکن فاز ۰: ۰ مورد.
- **Workflows:** `permissions: contents: read` در سطح بالا برای همه؛ `contents: write` فقط برای کاری که لاگ commit می‌کند یا شاخهٔ preview/media را push می‌کند (youtube-daily، instagram-daily، radio-daily). هیچ `pull_request_target` وجود ندارد. تنها workflow روی `pull_request` (voice-tests) هیچ secret ندارد و `persist-credentials: false` است. همهٔ actionها حداقل روی نسخهٔ اصلی (`@v4`) پین شده‌اند؛ آزمون `scan.test.mjs` این‌ها را برای هر workflow اجبار می‌کند.
- workflowهای روزانه (youtube/instagram/radio) عمداً **غیرفعال** می‌مانند؛ این PR فقط فایل‌ها را ویرایش کرده و چیزی را فعال نکرده است.
- **ریسک‌های باقی‌مانده (برای فازهای بعد):**
  - `youtube-daily.yml` برای `YOUTUBE_CLIENT_SECRET` و `YOUTUBE_REFRESH_TOKEN` به `vars.*` هم fallback دارد؛ Variables رمز نیستند و در لاگ ماسک نمی‌شوند. اگر چیزی در Variables است، به Secrets/Environment منتقل و fallback حذف شود.
  - توکن `github.token` درون URL دستور `git push` نوشته شده (ماسک می‌شود، ولی بهتر است از `persist-credentials` checkout استفاده شود).
  - شاخهٔ `test/elevenlabs-persian` (کار عامل دیگر) یک `elevenlabs-test.yml` دارد که روی main نیست؛ پیش از ادغام باید با همین قواعد بازبینی شود.
- **پیشنهاد Environment:** secretهای انتشار به Environment به نام `publish` با Required reviewer = کاوه منتقل شوند (گام‌ها در بخش ۱۴). افزودن `environment: publish` به کارهای انتشار در PR فاز ۵ انجام می‌شود، نه اکنون، تا چیزی ناخواسته فعال نشود.

## ۱۲. فازها (هر فاز = شاخهٔ جدا + PR جدا، بدون ادغام بدون تأیید کاوه)

| فاز | محتوا | تحویل شنیداری |
|---|---|---|
| **۰** (این PR) | معماری، طرح‌واره‌ها، lexicon seed، مجموعهٔ آزمون، اسکلت ماژول‌ها، آزمون‌ها، CI، سخت‌سازی workflowها | ندارد (فاز ۰ صدا تولید نمی‌کند) |
| **۱** | تکمیل نرمال‌ساز (اصطلاحات، نقل‌قول، علامت‌گذاری دوخوانشی‌ها در ابزار نویسنده)، ابزار پیش‌نمایش، اتصال faster-whisper، CLI کنترل کیفیت روی فایل، نصب موتورهای متن‌باز نامزد با نسخهٔ پین‌شده | پیش‌نمایش چند جمله از مجموعهٔ آزمون |
| **۲** | آزمایش موتورها: همهٔ ۸۰ مورد مجموعهٔ آزمون با هر نامزد؛ برگهٔ مقایسهٔ کور A/B؛ انتخاب کاوه برای هر شخصیت با گوش؛ نمونهٔ مرجع هر شخصیت؛ ثبت در voices.json با برچسب | فایل‌های A/B و نمونهٔ مرجع |
| **۳** | زیرنویس از زمان‌بندی واقعی؛ اتصال به خط لولهٔ youtube/radio فقط در dry-run؛ نمونهٔ صوتی واژه‌های تأییدشده | یک ویدیو و یک قسمت رادیو dry-run |
| **۴** | آزمایش یک‌هفته‌ای: ساخت dry-run روزانه به‌صورت دستی (نه cron)، برگهٔ بازبینی، تأیید روزانهٔ کاوه، مرور دفتر مصرف | ۷ پیش‌نمایش روزانه |
| **۵** | راه‌اندازی: Environment محافظت‌شده، افزودن `environment: publish`، فعال‌سازی workflowها یکی‌یکی و فقط با تأیید کاوه | گزارش نهایی |

## ۱۳. ده نیاز کاوه و جای هر کدام

1. **حافظهٔ تلفظ ماندگار** با خوانش، توضیح و نمونهٔ صوتی ← بخش ۳، `content/voice/lexicon/`.
2. **مجموعهٔ آزمون استاندارد** ← `content/voice/testsuite/items.json` (۸۰ مورد: نثر رسمی ۱۰، گفتاری ۷، شعر کلاسیک ۱۷ از گنجور، اصطلاحات موسیقی ۱۰، نام‌های خاص ۸، عدد/تاریخ/ساعت ۱۵، دوخوانشی ۱۳). شعر معاصرِ دارای حق نشر ندارد.
3. **انتخاب موتور با کیفیت شنیداری و لهجهٔ طبیعی ایرانی**، نه امتیاز فنی ← اصل ۲، فاز ۲.
4. **نمونهٔ مرجع برای هر شخصیت در voices.json و تأیید برای هر تغییر** ← بخش ۵، `voices-guard`، CODEOWNERS.
5. **QC شامل بلندی، سکوت غیرطبیعی، قطع آغاز/پایان، وضوح و تطبیق متن و صدا** ← بخش ۶.
6. **زیرنویس از زمان‌بندی واقعی صدا؛ متن اصلی و شعر بی‌تغییر** ← بخش ۲ و ۹.
7. **دفتر جداگانهٔ هزینه، مصرف API و سهمیه** ← بخش ۱۰.
8. **هر فاز در شاخه و PR جدا** ← بخش ۱۲.
9. **هیچ زمان‌بندی روزانه، انتشار خودکار یا پست عمومی تا پایان آزمایش یک‌هفته‌ای** ← workflowهای روزانه غیرفعال می‌مانند؛ فاز ۴ دستی است؛ فعال‌سازی فقط در فاز ۵ با تأیید.
10. **در پایان هر فاز: گزارش آزمون، مشکلات باقی‌مانده، پیش‌نمایش شنیداری** ← بخش «تحویل فاز» در توضیح هر PR.

## ۱۴. گام‌هایی که کاوه باید در تنظیمات GitHub انجام دهد

مخزن: `kavenasri44-tech/nava-voice-coach`.

1. **برچسب تأیید صدا:** Issues (یا Pull requests) ← Labels ← New label ← نام: `voice-change-approved` ← رنگ دلخواه ← Create label.
2. **محدودیت مجوز Actions:** Settings ← Actions ← General ←
   - Workflow permissions: «Read repository contents and packages permissions» را انتخاب کنید.
   - تیک «Allow GitHub Actions to create and approve pull requests» را بردارید.
   - Fork pull request workflows from outside collaborators: «Require approval for all external contributors».
   - Save.
3. **Environment انتشار:** Settings ← Environments ← New environment ← نام `publish` ←
   - Required reviewers: `kavenasri44-tech` (Prevent self-review خاموش بماند، چون تنها بازبین خودتان هستید).
   - Deployment branches and tags: Selected branches ← `main`.
   - Environment secrets ← Add: `YOUTUBE_CLIENT_ID`، `YOUTUBE_CLIENT_SECRET`، `YOUTUBE_REFRESH_TOKEN`، `IG_USER_ID`، `IG_ACCESS_TOKEN`، `RADIO_ADMIN_PASSWORD` (مقدارها همان secretهای فعلی).
   - پس از ادغام PR فاز ۵ (که `environment: publish` را به کارها اضافه می‌کند): Settings ← Secrets and variables ← Actions ← همین secretها را از سطح Repository حذف کنید، و اگر در تب Variables چیزی از YouTube هست، پاکش کنید.
4. **Environment آزمایش صدا (فقط اگر ElevenLabs را تأیید کردید):** New environment ← `voice-trial` ← Required reviewers: `kavenasri44-tech` ← secret: `ELEVENLABS_API_KEY`. هرگز در Repository secrets نگذارید.
5. **قاعدهٔ شاخهٔ main:** Settings ← Rules ← Rulesets ← New ruleset ← New branch ruleset ←
   - Name: `main-protection`، Enforcement: Active، Target branches: Include default branch.
   - Require a pull request before merging (Required approvals: 0 — GitHub اجازه نمی‌دهد نویسندهٔ PR خودش را تأیید کند و PRهای عامل با حساب شما ساخته می‌شوند؛ تأیید شما = برچسب + ادغام دستی).
   - Require status checks to pass ← Add checks: `tests` و `voices-guard` (پس از نخستین اجرای voice-tests در فهرست ظاهر می‌شوند).
   - Block force pushes. ← Create.
6. **حفاظت از راز:** Settings ← Code security ← Secret Protection و Push protection را Enable کنید (برای مخزن عمومی رایگان است).
7. **workflowهای روزانه را دست نزنید:** youtube-daily، instagram-daily و radio-daily در تب Actions غیرفعال بمانند تا پایان آزمایش یک‌هفته‌ای (فاز ۴).
