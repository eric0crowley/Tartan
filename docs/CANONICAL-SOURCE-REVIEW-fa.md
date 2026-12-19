# بررسی منشأ و نسخهٔ مرجع — تارتن: طلوعی جدید

تاریخ بررسی: ۲۰۲۶-۱۲-۱۸ UTC

## نتیجهٔ فعلی

نسخهٔ یگانهٔ نهایی هنوز با قطعیت تعیین نشده است. این checkout اکنون شامل پروژهٔ کامل و قابل‌ساخت است، اما branch فعال `arena/2c40a94d-tartan` از commit `72c927ef` شروع شده که در Git فقط `README.md` دارد؛ فایل‌های پروژه در این branch هنوز commit نشده‌اند. بنابراین وجود کد در workspace به‌تنهایی provenance گیت‌هابی را ثابت نمی‌کند.

## شواهد ثبت‌شده

- Branch فعال: `arena/2c40a94d-tartan`; شاخهٔ `main` و `origin/main` هر دو روی `72c927ef` هستند. مخزن خصوصی `eric0crowley/Tartan` است.
- دریافت فقط‌خواندنی Drive از آرشیو تاریخی `tartan-orientation-checkpoint.tar.gz` (شناسهٔ `1y7Eyv0sNr5WbRRwGsPEJWVimf4zsun3C`) با حجم 26,417,816 بایت انجام شد. MD5 دریافت‌شده با مقدار ثبت‌شده در ارزیابی Drive یکسان است: `7279989508420a8f61184eda4e22c834`; SHA-256 محلی: `82f608f70550a0e6cd3facf7a6aeb26c14119fe3795474c9f7595c67dd4c05e0`.
- آرشیو سالم فهرست شد و در `/tmp/tartan-verify/tartan` به‌شکل موقت استخراج شد (خارج از checkout). ساختارش شامل سورس کامل `src/`, `scripts/`, `test/`, `worker/` و دارایی‌هاست.
- یک checkpoint قبلی مرتبط نیز فقط‌خواندنی دریافت و ایزوله استخراج شد: `tartan-focus-clock-source-checkpoint.tar.gz`، شناسهٔ `1nKFik8-TMk9_VnMepszJlE867iSA9E2a`، 26,413,226 بایت، MD5 تأییدشده `897e967bd2ac8da3cdc9c19bb043c3d8`. اختلافش با orientation checkpoint محدود به پنج مورد گزارش‌شده توسط `diff -qr`: دو سند وضعیت/QA، بهبود QA در city-motor diagnostic، و دو فایل QA جدید در orientation checkpoint (fixture air و آزمون مرورگر focus/orientation). محتوای اسناد نشان می‌دهد orientation checkpoint بعدتر است و اطلاعات/دارایی‌های بیشتری دارد؛ بنابراین فعلاً از نظر تاریخی نامزد جدیدتر و کامل‌تری است، نه اثبات canonical.
- مقایسهٔ درختی با workspace نشان داد این دو صرفاً کپی یکسان نیستند: workspace فایل‌های افزودهٔ QA/برنامه دارد؛ در مقابل، بعضی فایل‌ها در آرشیو בלבד موجودند، و فایل‌های `scripts/build-app.mjs`, `scripts/export-rodin-mocap.py`, `src/delivery.js`, `test/browser.mjs`, `test/city-motor-diagnostic.mjs`, `test/course.mjs`, `STATE.md`, `docs/R22_RESEARCH_QA.md` متفاوت‌اند. نمونهٔ مهم: تغییرات متأخر QA و متادیتای اشتراک در checkout وجود دارند که در این آرشیو دیده نمی‌شوند.
- Drive حاوی ۱۶ آرشیو با نام `tartan-source-*` است؛ علاوه بر آن، checkpointهای tar.gz و HTMLهای متعدد وجود دارد. جست‌وجوی `name contains 'checkpoint'` تعداد ۵۶ مورد را برگرداند که بین چند پروژه/پوشه پخش‌اند؛ در نتیجه این عدد فهرست اختصاصی تارتن نیست. جدیدترین checkpoint مرتبطی که در پوشهٔ Tartan دیده شد `tartan-orientation-checkpoint.tar.gz` با زمان ۲۰۲۶-۱۲-۱۷ است؛ فایل‌های checkpoint جدیدترِ نتیجه متعلق به Harbor/impact/slide/stance و پوشه‌های دیگر بودند. فهرست مستقیم پوشهٔ تارتن ۷۷ مورد دارد اما خروجی آن truncate شده بود. پس فایل «آخرین تاریخ» یا نام hash به‌تنهایی برای انتخاب مرجع کافی نیست و تمام فهرست هنوز صفحه‌بندی/ثبت نشده است.
- `npm run verify` روی checkout فعلی موفق شد: audit با ۲۵ pass، ۲ warn و ۰ fail؛ ۲۷۲/۲۷۲ تست واحد پاس. دو هشدار: خروجی HTML آفلاین تولید نشده و چند فایل بزرگ‌اند. این صرفاً تأیید همین workspace است، نه آزمون مرورگر یا اثبات مرجع بودن.

## تصمیم ایمنی

هیچ‌یک از snapshotهای Drive حذف/تغییر داده نشده و هیچ محتوای آرشیوی روی سورس checkout نوشته نشده است. آرشیوهای جایگزین هنوز با hash و محتوای تک‌تک تطبیق نشده‌اند؛ ازاین‌رو مرجع canonical **نامشخص** می‌ماند. پاک‌سازی Drive، انتشار، merge کردن snapshot، یا ادعای انتقال کامل ممنوع تا این مراحل انجام شود:

1. صفحه‌بندی کامل فهرست پوشه و فهرست دقیق همهٔ source ZIP/tar و خروجی‌های HTML؛ ثبت ID، نام، اندازه، زمان و MD5.
2. دریافت هر آرشیو نامزد به مسیر جداگانه، بررسی امن فهرست، استخراج ایزوله و ساخت manifest هش SHA-256 برای فایل‌های عادی (با حذف فایل‌های تولیدی مشخص و مستند).
3. مقایسهٔ manifestها با یکدیگر، با checkpoint دریافت‌شده و workspace فعلی؛ بازبینی diffهای منبع و گزارش‌های checkpoint. تعیین lineage و تفاوت‌های ارزشمند، نه صرفاً انتخاب تازه‌ترین فایل.
4. تثبیت یک نسخهٔ مرجع در branch جاری با تاریخچه/commit قابل‌ردیابی؛ حفظ تفاوت‌های تأییدشده و عدم از دست‌دادن کار موجود.
5. اجرای build پاک از checkout قابل‌بازتولید و آزمون‌های پروژه، سپس آزمون مرورگر/تعامل و ثبت شواهد. فقط پس از آن، بازنگری جداگانه و صریح دربارهٔ Drive.

## وضعیت عملی این نوبت

- اصلاح `.gitignore` برای نادیده‌گرفتن `.venv/` انجام شد تا محیط مجازی ناخواسته وارد Git نشود.
- فایل دریافتی موقت در `google_drive/tartan-orientation-checkpoint.tar.gz` است و به‌علت قواعد موجودی در Git stage نشده. آن را نگه دارید تا بررسی نامزدها تمام شود.
- پیش‌نمایش پورت 4173 در این محیط از build پیشین سرو می‌شود؛ build فعلی در این نوبت از نو ساخته نشده است.
- مانع بعدی: دریافت/تطبیق سایر snapshotهای نامزد، سپس تعیین lineage و حل اختلاف‌های QA؛ تا آن زمان نسخهٔ یگانه و آمادگی انتشار تأییدشده نیست.

## پیوست پیشرفت — بازبینی ترتیبی ۲۰۲۶-۱۲-۱۸

- وضعیت GitHub دوباره بررسی شد: branch جاری و `main` روی همان commit پایه‌اند؛ commit پایه فقط README دارد، و tag/release/PR قابل‌مشاهده‌ای وجود نداشت. سورس کامل در workspace هنوز untracked است.
- پوشهٔ Drive با ۷۷ مورد گزارش شد؛ جست‌وجوی محدودِ نام آرشیوها ۱۶ مورد داد. manifest metadata در `docs/SOURCE-ARCHIVE-INVENTORY-fa.md` ثبت شده است.
- سه checkpoint (focus-clock، city-diagnostic، orientation) و دو ZIP منبع (ea20ae1، 64e0d98) در مسیرهای موقت استخراج و مقایسه شدند؛ hash Drive برای هر مورد دریافت‌شده با محلی تطبیق داشت. orientation checkpoint از city-diagnostic دو تست QA جلوتر است، اما نسبت به workspace نسخهٔ canonical قطعی نیست.
- build/test فعلی workspace با روند بازتولید کامل موفق شد: `npm ci`; venv Python؛ تولید rig، mocap، pack، MP3؛ build وب و offline؛ audit ۲۷ pass/۱ هشدار/۰ fail و unit 276/276. هشدار maintainability مربوط به فایل‌های طولانی باقی است.
- اجرای `npm test` با مرورگر کامل موفق نشد: پس از ۲۷۶ unit و چند مرحلهٔ دسکتاپ، Chromium/SwiftShader crash کرد و آزمون pointer-lock drift برابر ۰٫۱۷ متر (حد ۰٫۰۵) گزارش شد. علت هنوز جداگانه تعیین نشده.
- آزمون course با pilot فعلی: novice به پایان رسید اما ۱۹۶٫۶ ثانیه در برابر پنجرهٔ ۶۰–۹۰؛ expert در checkpoint ۱۲ از ۱۷ تا timeout ۲۰۰ ثانیه ماند. معیارها حفظ شده‌اند و این مسیر پاس نیست.
- Workflow CI اکنون برای بازتولید assetها، build وب/offline، audit و unit test تنظیم شده؛ هنوز اجرای آن روی GitHub Actions مشاهده نشده است.
- **تصمیم canonical تغییری نکرده:** هیچ‌یک از archiveها حذف/بازنویسی یا به‌عنوان محصول رسمی انتخاب نشده، و سورس stage/commit نشده. این appendix وضعیت جدیدتر را بر bulletهای قدیمی‌تر همین گزارش مقدم می‌داند.
