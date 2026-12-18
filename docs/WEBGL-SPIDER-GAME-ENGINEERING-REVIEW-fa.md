# بررسی فنی نمونه‌های بازی تاب‌خوردن WebGL برای تارتن

تاریخ بررسی: ۲۰۲۶-۱۲-۱۸ UTC  
هدف: یافتن ایده‌های فنی/طراحیِ قابل‌اقتباس برای **تارتن: طلوعی جدید**، نه واردکردن IP یا محتوای Spider-Man.

## روش و حدود بررسی

چهار مخزن عمومی را به‌صورت shallow clone در مسیر موقت `/tmp/reverse-study/` گرفتم و فقط به‌صورت ایستا README، مجوزها، ساختار، چند ماژول traversal/physics/camera، تست‌ها و اسناد معماری را خواندم. هیچ کدی را از آن‌ها اجرا نکردم، dependency نصب نکردم، مدل‌ها/صداها را بازتوزیع نکردم و بازی زنده‌شان را در این بررسی بازی/benchmark نکردم. اندازهٔ cloneها در مجموع حدود ۱٫۱ گیگابایت شد؛ بخش عمدهٔ حجم مربوط به فایل‌های GLB و شهر در مخزن v1shay است. محتوا داخل پروژه یا Git این branch کپی نشده است.

نتیجه‌ها دربارهٔ **ساختار و کدِ بررسی‌شده** هستند. عددهای FPS/حافظه و ادعاهای READMEهایشان، مگر آنجا که صریحاً گفته شده، مستقلاً روی این محیط بازتولید نشده‌اند.

## نمونه‌ها

| پروژه | commit بررسی‌شده | فناوری اعلام‌شده/مشاهده‌شده | مجوز | نزدیکی به تارتن |
|---|---|---|---|---|
| [Swing City](https://github.com/gubs1888/Swing-city) | `45924273bafe7b5b8917953e30e94323a22e2426` | Three.js 0.179، Vite، WebGL، شهر رویه‌ای | MIT در مخزن | نزدیک از نظر traversal و شهر؛ دامنه بیشتر prototype حرکتی است |
| [SpiderVerse](https://github.com/kutluhangil/SpiderVerse) | `c223eade5dd27824609e49744be36c10c66edd57` | Three.js 0.180، WebGL 2، Workers، شهرهای tile-streamed | MIT؛ همچنین upstream و داده‌ها/دارایی‌ها attribution و مجوزهای جدا دارند | نزدیک‌ترین مقایسه از نظر شهر، حرکت، مسابقه و دامنهٔ سیستم‌ها |
| [v1shay/SpiderMan](https://github.com/v1shay/SpiderMan) | `5c196158661ac546edfffec599e9ea9314688011` | Three.js 0.185، TypeScript/React/Vinext، WebGL | **فایل مجوز پیدا نشد** | ایده‌های traversal، تنظیم swing profile، مبارزه/مأموریت و multiplayer |
| [web-swing](https://github.com/vesanieminen/web-swing) | `221c38936c766e5b08262c02d35d562333151fa3` | Three.js با import map، JS ساده، WebGL | **فایل مجوز پیدا نشد** | نمونهٔ کوچک و روشن برای تار، pump، scoring و playtest hook |

## یافته‌های فنی که می‌توانند به تارتن کمک کنند

### ۱) حس swing: سرعت و جهت باید باقی بمانند، نه اینکه تار بازیکن را مثل آهن‌ربا بکشد

- **Swing City** ماژول‌های جدا برای `swingStep` و `anchorCost` دارد. در منطق دیده‌شده، کشش تار با طول rope محدود می‌شود، بردار سرعت مماسی جداگانه محاسبه می‌شود و بخشی از انرژی سرعت هنگام گرفتن تار حفظ می‌شود؛ انتخاب anchor هم از فاصلهٔ خام فراتر می‌رود و جلو/کنار مسیر، ارتفاع و امکان‌پذیری را جریمه/امتیازدهی می‌کند. تست‌هایش سناریوهای «گرفتن تار انرژی نسازد»، «rope slack ناگهان بدن را هل ندهد» و «anchor سمت نامطلوب انتخاب نشود» را مستقل می‌سنجند.
- **web-swing** به‌جای شهرِ کامل از laneهای قابل‌عبور استفاده می‌کند و debug API (`window.__wsDebug`) برای هدایت/hold/release دارد. این ایده برای تست قطعی traversal مفید است: ابتدا یک corridor کوچک با geometry ثابت، بعد شهر کامل.
- **v1shay** جداسازی policy کمکی از collision را مستند می‌کند: predictive ray/capsule fan فقط velocity را نرم تغییر می‌دهد؛ collision همچنان مرجع است؛ dive دستی از کمک خودکار خارج می‌شود. ایدهٔ قابل‌استفاده: assist اختیاری، bounded و قابل‌اندازه‌گیری باشد—نه teleport یا نجات نامرئی.

**کاربرد تارتن:** اول برای مسیر قهرمان/مسابقه، تست‌های property-level بنویسیم: انرژی مصنوعی نسازد؛ release جهت/شتاب قابل‌پیش‌بینی دهد؛ attach امن باشد؛ assist نتواند بازیکن را به دیوار/زمین هل دهد. تنها بعد از آن tuning با بازیکن انجام شود.

### ۲) گردش گوشه و وب‌زیپ باید به فضای واقعی شهر وابسته باشد

در Swing City جست‌وجوی corner به grid همسایه محدود است، هندسهٔ گوشه را می‌خواند، اتاق کافی برای کپسول بازیکن و occlusion خط تار را بررسی می‌کند و orbit چند نمونه‌ای را پیش از شروع turn چک می‌کند. این طراحی نسبت به «هر جا چرخید، force اضافه کن» قابل‌پیش‌بینی‌تر است.

در تارتن هرگونه leap/zip/traversal assist جدید باید از colliderهای واقعی شهر و مسیر خط دید استفاده کند و آزمون ساختمان/گوشه/پل داشته باشد. این یک **ایدهٔ طراحی** است؛ پیشنهاد نمی‌کنم منطق آن مخزن کپی شود.

### ۳) دوربین و راحتی، جزو مکانیک حرکت‌اند

- Swing City روی auto-chase camera، تصحیح فاصله و دید پایدار هنگام سرعت بالا تأکید می‌کند؛ pointer-lock لازم ندارد.
- SpiderVerse تنظیم‌های Comfort/FOV و کاهش خطوط سرعت/افکت‌ها دارد.
- v1shay دوربین را با boom چند-ray می‌بندد تا near-plane از دیوار عبور نکند.

**کاربرد تارتن:** blocker pointer-lock باید مستقل از قابلیت بازی حل شود؛ free-look/auto-follow باید همچنان بازی‌پذیر بماند. Motion comfort (FOV، blur، camera shake) و occlusion دوربین را به آزمون‌های مستقل تبدیل کنیم. تارتن از قبل touch، gamepad/haptics و graphics quality دارد؛ ابتدا coverage و قابل‌فهم‌بودنشان را کامل کنیم، نه سیستم مشابه را دوباره بسازیم.

### ۴) City streaming و performance budget

SpiderVerse معماری ۲۵۶ متری tile، worker، سه سطح LOD و benchmark/build audit مستند دارد. این‌ها برای شهرهای بسیار بزرگ مفیدند، اما حجم/پیچیدگی‌شان با خود سیستم traversal همراه است. گزارش performance همان مخزن اعداد خوداظهاریِ آزمایش‌شده توسط نویسنده را ثبت می‌کند؛ اعداد را روی این دستگاه یا روی تارتن تعمیم نمی‌دهیم.

**تطبیق با تارتن:** تارتن همین حالا worker district builders، OffscreenCanvas، batching/instancing، pack pipeline و آزمون offload دارد. بنابراین کپی‌کردن tile engine یا افزودن ۱۳ شهر اولویت نیست. ارزش واقعی این مرجع، الگوی بودجه‌گذاری روشن برای startup، frame time، heap و streaming و الزام آزمون در کیفیت‌های مختلف است. blocker برابری main/worker تارتن هنوز باید حل شود.

### ۵) حلقهٔ بازی: حرکت آزاد به هدف‌های روشن وصل شود

SpiderVerse نمونه‌های races، ghost/records، photo mode، collectibles و style combo را کنار traversal قرار می‌دهد؛ Swing City/web-swing از combo/score و هدف کوتاه‌مدت استفاده می‌کنند. از سمت دیگر، ریزه‌کاری‌ها بدون variety یا reward می‌توانند به «کار تکراری» تبدیل شوند.

**کاربرد تارتن:** قبل از افزودن collectible بیشتر، یک vertical slice کامل بسازیم: شروع قابل‌فهم → traversal روان → یک هدف/مسابقهٔ کوتاه → بازخورد بصری/صوتی واضح → نتیجه و retry. تارتن از قبل missions، races، achievements، records و photo challenges دارد؛ باید کیفیت/خوانایی همان‌ها و تداوم اتمام course را ثابت کنیم.

### ۶) Feedback دیداری/شنیداری و perf effects

Swing City از speed-responsive FOV، streaks و audio mix که با سرعت/swing تغییر می‌کند استفاده می‌کند؛ SpiderVerse افکت‌های متناسب با chain و گزینه‌های Comfort دارد. ایدهٔ خوب: سرعت را با چند نشانهٔ هماهنگ بازتاب بدهیم، اما همهٔ آن‌ها قابل خاموش‌کردن باشند.

**کاربرد تارتن:** پروفایل‌های speed cue را به‌صورت A/B و با reduced-motion و دستگاه ضعیف آزمایش کنیم؛ نه اینکه صرفاً افکت بیشتری به صحنه اضافه شود.

### ۷) ابزار تست و اطمینان از قابلیت بازی

web-swing یک harness کوچک state/debug برای hold/aim/release دارد؛ Swing City تست‌های کوچک برای movement/camera/city detail دارد؛ SpiderVerse تست‌های browser، course، offload و budget را تفکیک کرده؛ v1shay تعداد زیادی verification script برای traversal، camera، wall contact و race دارد. خود script زیاد دلیل کیفیت نیست، ولی تست‌هایی که یک failure واقعی را بازتولید می‌کنند ارزش دارند.

**کاربرد تارتن:** اصلاح تازهٔ `test/course.mjs` که steering را به `rec.mark` واقعی وصل می‌کند جهت درستی بود؛ اما چون مسیر هنوز کامل نمی‌شود، باید از همین داده به کنترل/trajectory برسیم و failure را قایم نکنیم. برای هر کنترل: scenario کوتاه، log استاندارد، expected state، regression test.

## مجوز و استفادهٔ مجاز

- **Swing City** و **SpiderVerse** فایل MIT دارند. اگر بعداً کدی از آن‌ها واقعاً کپی/اقتباس شود، حفظ copyright/license notice و بررسی مجوز جداگانهٔ assets/upstream الزامی است. فعلاً هیچ کدی کپی نشده.
- برای **v1shay/SpiderMan** و **web-swing** در snapshot بررسی‌شده فایل LICENSE پیدا نشد. public بودن GitHub مجوز استفاده/کپی/توزیع نمی‌دهد؛ از کد، مدل، بافت، انیمیشن، صدا، برند و طراحی UI آن‌ها چیزی وارد تارتن نکنیم مگر مجوز کتبی/معتبر جداگانه روشن شود.
- Spider-Man/Miles و لوگوها/دارایی‌های رسمی IP متعلق به صاحبانشان هستند. پروژهٔ تارتن باید هویت و قهرمان مستقل خود را حفظ کند. مجوز MIT مخزن، مجوز استفاده از IP مارول یا assetهای ثالث را ایجاد نمی‌کند.
- cloneهای موقت در `/tmp/reverse-study/` هستند و نباید به build یا Git تارتن اضافه شوند. فایل 3D حجیم در repo v1shay خصوصاً نباید به پروژه منتقل شود.

## اولویت اجرایی پیشنهادی برای تارتن

1. **P0 — traversal acceptance:** رفع واقعی failure pilot/course با سناریوی deterministic و actual checkpoint، سپس اجرای همان مسیر در مرورگر با تصویر/لاگ؛ هیچ امتیاز یا شرط قبولی را برای سبزشدن تغییر ندهیم.
2. **P0 — camera & onboarding:** بدون pointer lock هم شروع/کنترل ممکن باشد؛ tutorial یک حرکت پایه و timing رهایی را در ۳۰–۶۰ ثانیه قابل‌فهم کند؛ run-through تازه‌کار را بسنجد.
3. **P1 — verified city performance:** ثبت startup، frame-time p50/p95/p99، memory و تعداد draw calls در محفظهٔ benchmark مشخص برای چند quality tier؛ سنجش روی سخت‌افزار واقعی بعداً.
4. **P1 — visual/audio feedback:** فقط یک speed cue pass محدود (FOV/blur/audio mix) با گزینهٔ comfort و آزمون کاهش حرکت.
5. **P2 — content quality:** یک مسیر عمودی کوتاه و repeatable با هدف/نتیجه/retry؛ playtest خارجی و task-success/time-to-understand قبل از گسترش محتوا.
6. **P2 — source/license gate:** منبع canonical و مجوز دارایی‌های تارتن را جدا از این مطالعه تعیین کنیم؛ هیچ assetی از پروژه‌های fan به تارتن منتقل نشود.

## منابع اولیهٔ بررسی‌شده

- https://github.com/gubs1888/Swing-city/tree/45924273bafe7b5b8917953e30e94323a22e2426
- https://github.com/kutluhangil/SpiderVerse/tree/c223eade5dd27824609e49744be36c10c66edd57
- https://github.com/v1shay/SpiderMan/tree/5c196158661ac546edfffec599e9ea9314688011
- https://github.com/vesanieminen/web-swing/tree/221c38936c766e5b08262c02d35d562333151fa3
- https://github.com/earthtojake/swingverse (منبع upstream که SpiderVerse در توسعه‌نامه‌اش اعلام کرده)
