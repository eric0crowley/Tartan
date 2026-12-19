# کالبدشکافی گستردهٔ چهار بازی مرورگریِ تاب‌خوردن

**برای:** تارتن: طلوعی جدید  
**تاریخ:** ۲۰۲۶-۱۲-۱۸ UTC  
**نسخهٔ بررسی:** همان چهار commit ثبت‌شده در گزارش [WEBGL-SPIDER-GAME-ENGINEERING-REVIEW-fa.md](WEBGL-SPIDER-GAME-ENGINEERING-REVIEW-fa.md).

> این گزارش، نقشهٔ سامانه‌ها و ایده‌ها را از کد/مستندات موجود بازسازی می‌کند؛ به معنای اجرای کامل بازی‌ها یا مهندسی معکوس باینری/سرور نیست. به جز README و مسیرهایی که نام برده شده، ادعاهای گیم‌پلی اینجا فرضیه‌های استاتیک‌اند و باید با اجرای قابل‌تکرار بررسی شوند. IP، مدل، انیمیشن یا صدای هیچ‌کدام وارد تارتن نشده است.

## ۱. Swing City — پروتوتایپ traversal با شهر دست‌ساز رویه‌ای

### هستهٔ حرکت

ساختار `src/traversal.js` دو مسئولیت مشخص دارد: `anchorCost` کیفیت نقطهٔ اتصال را در نسبت با مبدا، forward، سمت انتخابی و کف محاسبه می‌کند؛ `swingStep` گام حرکت tether را اعمال می‌کند. مسیر فیزیک توصیف‌شده و بخش کد بررسی‌شده، rope یک‌طرفه/شل، گرانش، velocity مماسی، pump، کنترل و انتقال بخشی از سرعت در catch/release را از «کشیدن مستقیم به نقطه» جدا می‌کند. README از دو وب چپ/راست مستقل، elastic tension، reattach، dive و swing-hop می‌گوید؛ `main.js` هم attach/detach و به‌روزرسانی خط وب را جدا دارد. Anchor search از collider grid محلی استفاده می‌کند؛ برخورد دیوار swept و city collision جدا از rendering است.

حرکت زمین/هوا به جلو/عقب، steering، پرش و wall-jump/coyote/buffer، dive برای build speed، landing، wall run، wall jump، zip به لبهٔ پشت‌بام و پرش launch از آن، flip در پرواز و reset/start location دارد. طراحی کلیدها دو دست را به دو وب مستقل می‌دهد؛ بازیکن می‌تواند با hold/release ریتم حرکت را کنترل کند. پروفایل سرعت‌محور و timing مهم‌تر از auto-pull است.

### بدن و انیمیشن

`hero-motion.js` اسکلت procedural/قطعه‌ای دارد؛ README مفاصل شانه/آرنج/لگن/زانو/مچ/ستون/گردن را ذکر می‌کند. بازو با `aimArm` به anchor نشانه می‌رود و حالت‌های دویدن، پرش، swing و هوا از پارامتر حرکت ساخته می‌شوند، نه نیاز قطعی به mocap clip. Web به مچ متصل است، هنگام attach موج می‌زند و در slack افتادگی دارد. برخورد/landing هم بازخورد pose و صدا دارد. مزیت: بارگذاری asset کم و animation state تابع فیزیک؛ ضعف محتمل: تماس پا/دست و کیفیت silhouette محدود به procedural rig.

### دوربین، شهر، حیات و rendering

`ChaseCamera` دوربین سوم‌شخص خودکار و keyboard-only را هدف می‌گیرد؛ README به ultrawide close-follow، speed-driven FOV، streaks و ثبات در سرعت اشاره می‌کند. HUD شامل reticle، minimap، tutorial، telemetry/FPS، انتخاب start و toggleهاست؛ drag دوربین اختیاری است و pointer lock لازم نیست.

شبکهٔ شهری README: ۲۷×۲۷ بلوک، Manhattan-inspired، دو پل، ساحل شمالی و دو نقطهٔ شروع پل؛ source از grid city/buildings، grid collider محلی، ساختمان‌های procedural، facade/windows، roof equipment، cornice، detail sector و instanced parts خبر می‌دهد. `TRAFFIC_COUNT=1200` و `PEDESTRIAN_COUNT=3200` در source دیده می‌شود؛ این شمارش تعریف/منبع‌کد است، نه benchmark تعداد هم‌زمان renderشده. ترافیک/پیاده‌ها مسیرهای شهری دارند. جزئیات خیابان (درخت، canopy، آب‌سردکن بام، fire escape، storefront و curb furniture)، رودخانه/ساحل، نورپردازی غروب/شب، haze و ambient city وجود دارد. گرافیک preset Ultra/Quality/Performance/Low با رزولوشن داخلی و detail/shadow/bloom/blur متفاوت، حالت day/night و نشان FPS دارد.

### صدا و loop

`Web Audio API` تن‌ها و burstهای noise برای web shot/release، jump، impact و landing می‌سازد؛ ambience رودخانه، wind، شهر، traffic rumble و آب کنار رودخانه جداست. speed و swing بر mix اثر می‌گذارند؛ sound toggle دارد. این نمونه combat/story ندارد و ارزش اصلی‌اش «آیا صرفاً traversal خودش سرگرم‌کننده است؟» است.

### آنچه برای تارتن قابل‌تطبیق است

- کنترل مستقل دو tether و affordance روشن برای fire/hold/release؛ فقط اگر کنترل فعلی تارتن این امکان را می‌دهد.
- city collision grid نزدیک بازیکن و instancing/visibility sectors برای جزئیات تکراری.
- procedural pose و wrist-aim به عنوان fallback سبک، نه جایگزین انیمیشن قهرمان تارتن.
- camera auto-follow بدون pointer lock، FPS/رزولوشن قابل‌دید و presetهای واقعی.
- تست‌های unit کوچک `traversal`, `hero-motion`, `chase-camera`, `cinema`, `city-details`.

## ۲. SpiderVerse — سیستم traversal و شهرسازی بزرگ/ماژولار با comic look

### حلقهٔ حرکت و حالت‌ها

`src/game/motor.js` هماهنگ‌کنندهٔ موتور است و فیزیک collision/body در `motion/body.js`، آماده‌سازی grid/geometry در `motion/geometry.js` و قابلیت‌ها در ماژول‌های مجزا پخش شده‌اند. نام و پیاده‌سازی ماژول‌ها این مجموعه را نشان می‌دهد: `strand`/`tether` برای وب، `zip` برای zipline/point zip، `wallrun` و `bank` برای wall ride، `parkour` برای vault/climb، `awning` برای واکنش به سطح/سایبان، `water` برای ورود/شنا/skim، `wind` برای gust، `hooks` برای event. بدن capsule با sweep و trace روی grid سطوح کار می‌کند؛ camera hit جداست. دادهٔ geometry انواع سطح، slope، dynamic و دسته‌های collision دارد.

README صریحاً rope-constraint، wall run/kick، vault، dive و point zip را اعلام می‌کند. trickها (flip/twist/barrel roll) بسته به speed/height انتخاب می‌شوند. combo از chain کردن swing/wallrun/vault/dive/trick/flight ساخته می‌شود؛ هر دو حرکت multiplier بالا می‌برد، سقف ×10، نیم‌ثانیه زمین آن را bank می‌کند، بهترین chain در هر شهر نگهداری می‌شود. حرکت‌های بازی‌پذیر/کورس اینجا با امتیاز و رکورد پیوند دارند.

کنترل: WASD و mouse look، E swing، Shift sprint، Space jump/wall-kick/air zip، Q/Ctrl dive، face next checkpoint، zoom، pause/restart، gamepad و touch/camera assist. DualSense/Xbox analog curve و rumble. Comfort می‌تواند FOV speed-driven و speed lines/bursts/sound words را آرام کند.

### بدن/انیمیشن و ارائهٔ comic

قهرمانان و costume palette انتخاب می‌شوند؛ comic rendering با ink outlines، halftone/screentone، crosshatch، misprint offset، speed line، impact panel و حرکت hero روی twos (تغییر pose با cadence کم‌فریم‌تر) ارائه می‌شود. `src/player/` آناتومی/لباس/دریپ/مو/کفش/سایه/فازها/حرکت را تفکیک می‌کند؛ `src/game/motion/` حرکت فیزیکی را نگه می‌دارد. این تفکیک مهم است: state مکانیکی مرجع انیمیشن/افکت است؛ فریم‌ریت stylization نباید فیزیک را کند کند.

### شهر و آب‌وهوا

۱۳ city preset (Manhattan, Sunset City, Istanbul, Tokyo, Paris, Rotterdam, Amsterdam, Frankfurt, Berlin, Chicago, Hong Kong, Dubai, London) هرکدام landmark start و race دارند. بعضی شهرها از منابع دادهٔ شهری (Overture/OSM، NYC Open Data، GBA، PLATEAU، IGN، 3DBAG و جز آن) و بعضی hand-built هستند. تعریف منبع داده به معنی اجازهٔ مستقل برای هر asset/attribution نیست.

شهر در tileهای ۲۵۶ متری، worker build، tileهای نزدیک اول، ادامهٔ شهر و far skyline ring stream می‌شود. facade kits coarse/mid/fine؛ city theme برای tree color، facade district، fire escape density، roofs؛ landmarks، ساختمان/پارک/آبراه/ترافیک/پیاده‌ها؛ horizon/far city؛ day/night ۲۴ دقیقه‌ای، آب‌وهوای شهری (rain/storm/lightning/fog) و wet surfaces/hero. ساعت و آب‌وهوا قابل‌قفل‌اند تا capture تکرارپذیر باشد. view distance Standard/Far/Max. انتقال شهر با red/cyan rift.

### UI، اهداف و audio

هر شهر race، leaderboard، course-maker برای ساخت/اشتراک مسیر، checkpoint، sketch-page collectible (۲۰ عدد در شهر)، رکورد، hero/costume selection، photo mode با comic border/date/name و hide HUD. صداهای گفتاری onomatopoeia محدودشده به حداکثر یک‌بار در ثانیه (THWIP/THUD/WHAM/WHOOSH)، موسیقی synth با layer ارتفاع/سرعت و drums بر اساس flow، city identity sound (مانند ferry/gull، crossing chime، bell/accordion) با Web Audio synthesised. همهٔ این‌ها باید با volume/comfort و تکرارپذیری سنجیده شوند.

### تطبیق برای تارتن

- ارزش بالا در جداسازی مسئولیت‌ها: motor → geometry/collision → traversal modules → animation → effects → UI.
- دورهٔ آزمون دارای حالت ثابت weather/time/city و replay; race/course authoring و ghost فقط پس از course قابل‌اتمام.
- هدف‌های اکتشاف با world persistence per-location، اما اول UX اصلی و load budget.
- rendering style را به عنوان post-process قابل خاموش‌کردن و per-scene profile طراحی کن؛ نه لایهٔ اجباری.
- سناریوهای dynamic collision، شیب، آب، canopy و corner در آزمون traversal.
- اعداد performance در README (دستگاه/نسخهٔ خاص نویسنده) برای معیار تارتن پذیرفتنی نیستند تا خودمان بازتولید کنیم.

## ۳. v1shay/SpiderMan — مجموعهٔ traversal عمیق، انیمیشن زیاد و بازی‌سازیِ سیستماتیک

### فیزیک/کمک حرکت

`traversal-physics.ts` یک state/config-driven engine بزرگ دارد: anchor selection و trajectory scoring، line-of-sight، attach/release، rope constraint، swing, zip, wall contact/traversal, mantle, landing roll، ground/air movement، collision resolution و velocity clamp. `traversal-flow.ts` توابع pure برای tangent، pivot، catch/release velocity، wall velocity و steering دارد. `traversal-advanced.ts` امکانات اختیاری نظیر turn، glide، charged jump، slingshot/point launch، loop phase و wind را مدل می‌کند.

`swing-assistance.ts` prediction/probe-based assist را در state جدا می‌سازد؛ `swing-profile.ts` presetهای friendly/physics-style و پارامترهای قابل‌تنظیم/ذخیره‌شده و sanitize/version key فراهم می‌کند. race destination و style/profile، wall crawl/run، vault/mantle، zip، jump/roll، camera/wall camera، trick system و combat/mission/race به شکل modules مجزا آمده‌اند. این کدها از نظر معماری قابل‌مطالعه‌اند؛ license ریشه پیدا نشده، بنابراین صرفاً ایده‌ها را مستقل پیاده کنید.

### انیمیشن و character roster

لیست `public/assets` و docs نشان می‌دهند کلیپ/مدل‌های متنوع وجود دارد: idle/fall/jump/double jump، aerial evade/trick/flip/twist/barrel roll، swing poses، landing/roll، wall-run/crawl و climb، واکنش به برخورد و combat combo. فایل inventory انیمیشن‌ها نام کلیپ، duration/fps/loop/humanoid، semantic family، candidate context، confidence و validation لازم را ثبت می‌کند. این نکته قوی‌تر از تعداد کلیپ‌هاست: برای هر clip هدف حرکتی، phase تماس، clearance، rotation-complete و safe blend window تعریف شده باشد. `contextual-animation.ts`, `avatar-animation.ts` و animation-per-character modules نشان می‌دهند state contextual clips را بر اساس نوع بدن/لباس/قهرمان route می‌کند.

برخی شخصیت‌ها/لباس‌ها، Iron Man flight/repulsor، symbiote، Spider roster و boss visuals گنجانده شده‌اند. این محتوا به IP ثالث وابسته است؛ برای تارتن قابل انتقال نیست. حتی attribution file برای بعضی مدل‌ها/CC-BY تنها بخشی از assetهای این مخزن را پوشش می‌دهد، نه تمام محتوای مخزن.

### محیط، فعالیت‌ها و سرویس

ساخت world mesh/repeating mesh، city atmosphere/horizon/weather/render quality، city scenes متعدد، procedural/repeated geometry، landmarks، race-world، mission system، boss/combat، progression، profile/suit showroom، controller settings، telemetry/analytics و multiplayer (Supabase-related) وجود دارد. فعالیت‌ها: destination races و gates، ghost/record، missions از جنس courier/rescue/style، combat و boss. این اندازهٔ feature set به معنای تکمیل یا سالم بودن آنلاین نیست؛ سرویس و env لازم‌اند و ما آن‌ها را اجرا/اعتبارسنجی نکردیم.

### verification و پژوهش

`package.json` تعداد زیادی `verify-*` دارد: pure math traversal/feel، physics/camera، wall surface/pose, city scenes, animation, profile, race, missions/combat, performance, controller, continuity. اسناد research map رفتارها به مراحل واقعی animation/trajectory و confidence. ارزش قابل‌اقتباس: validation matrix و source-of-truth data; anti-pattern: feature proliferation و asset bloat قبل از تثبیت traversal/camera.

اندازهٔ public assets حدود 604 MB در checkout، source-assets 20 MB؛ بعضی GLBها ~95–100 MB و city assets بزرگ‌اند. بارگذاری، texture memory، parse time و mobile limitations شدیداً باید مدیریت شود. چون ریشه LICENSE نیست، هیچ کد/asset یا متن مستندات نباید به تارتن کپی شود؛ صرفاً اصل معماری با پیاده‌سازی مستقل.

## ۴. web-swing — نمونهٔ مینیمال، procedural و قابل‌تست

`main.js` یک game loop بزرگ vanilla Three.js دارد. صفحهٔ آغاز controls صریح، best score، HUD score/distance/hearts/speed، pause/game over/toast/flash و reticle دارد. Hold click/Space تار می‌زند؛ release جدا؛ mouse/A-D steer؛ mouse vertical/W-S pump؛ wheel طول rope را trim می‌کند؛ R قطع، P pause، M mute. Rooftop landing امتیاز می‌دهد، glowing orbs combo، خیابان خطر/شکست و best score در local storage. مسیر شهر در laneها ساخته شده تا corridorهای threadable تضمین شوند؛ این tradeoff بازی‌پذیری در برابر simulation آزاد است.

rope constraint با speed clamp، pump و air steering طبق README. هر چیز از جمله hero/city/textures/audio در کد procedural؛ بدون build/dependency محلی جز Three.js CDN. تمام Web Audio synthesized. `window.__ws`/`__wsDebug` state + aim/hold/release API دارد، که برای automated playtest مفید است، ولی global debug surface باید فقط dev/test باشد و در production کنترل شود. Repo بدون LICENSE، پس کپی نکن.

## ماتریس «چی را برای تارتن ببریم؟»

| سامانه | الگوی مفید | اولویت برای تارتن | تصمیم/شرط |
|---|---|---:|---|
| Rope/swing | tether unilateral + tangent velocity + bounded assist + release timing | P0 | در مدل فعلی تارتن با trace حلقه/سرعت مقایسه و آزمون regression؛ عدد/کد کپی نشود |
| Targeting | anchor score با forward/clearance/LOS و context | P0 | test قابل‌تکرار برای anchor واقعی؛ fairness در شهر متراکم |
| traversal breadth | wall-run/crawl, vault, mantle, zip, water/wind | P1/P2 | فقط حرکت‌هایی که هویت بازی و collision تارتن می‌طلبد؛ هر کدام vertical slice |
| Camera | auto-follow، collision boom، comfort FOV و aim assist | P0 | pointer lock workaround نباید معیار نهایی شود؛ browser QA واقعی |
| Hero animation | pose keyed by movement, semantic clip inventory, blend-safe phases | P1 | character/animationهای اصلی تارتن؛ license و rig خودمان |
| City | repeat geometry + local collider grid + LOD/tile + far skyline | P1 | تارتن قبلاً worker/instancing دارد؛ benchmark واقعی، نه rewrite معماری |
| Style/audio | speed cues، event layers، generated ambient، user comfort | P2 | A/B test، volume settings، reduced motion؛ از محتوای fan تقلید نشود |
| Activities | short race + checkpoint + result/retry + ghost/record | P0/P1 | course فعلی واقعاً کامل شود، هیچ acceptance threshold شل نشود |
| Tooling | fixed seed/time/weather, deterministic harness, replay, debug API | P0 | API debug فقط dev/test؛ نتیجهٔ واقعی و log حفظ شود |
| Persistence | collectibles/records per map, local save | P2 | privacy، offline، migrate/version و پاک‌کردن save را پوشش بدهیم |
| Online | leaderboard/multiplayer | P3 | فقط بعد از anti-cheat/privacy/backend/security review؛ این بررسی تأییدش نکرده |

## شکاف‌های دانسته و برنامهٔ ادامهٔ تحقیق

- **اجرا/حس کنترل:** هیچ‌یک از چهار بازی در این مرحله اجرا نشده؛ latency، رفتار واقعی keyboard/touch/gamepad، لذت swing، bugها و accessibility روی دستگاه دیده نشده.
- **انیمیشن:** کد procedural و فهرست asset را خواندم ولی تک‌تک pose/transitionها را در renderer frame-by-frame ندیدم. برای v1shay فایل‌های تصویری verification را مرور کامل نکردم.
- **محیط:** هندسهٔ همهٔ شهرها/مدل‌ها را باز نکردم؛ فقط ساختار code/data/README؛ مجوز تک‌تک tileها و منبع datasetها بررسی حقوقی نشده.
- **performance:** هیچ build/benchmark از نمونه‌ها اجرا نشده؛ عددهای repository self-reported هستند.
- **تاریخچه:** shallow clone است؛ commit history/branches/submodules و به‌روزرسانی‌های بعد از commitهای ثبت‌شده بررسی نشده‌اند.
- **مجوز:** نبودن LICENSE ریشه مانع هر نوع reuse فرضی است؛ حتی مخزن MIT هم third-party assetها و upstream را جداگانه الزاماً پوشش نمی‌دهد.

اگر مرحلهٔ بعد با محیط اجازه دهد، ترتیب درست: (۱) pin commit/dependency و license audit، (۲) اجرای محلی در sandbox آفلاین، (۳) recording مسیر ثابت برای هر بازی، (۴) جداسازی input/physics/camera/animation/audio/environment با telemetry، (۵) frame-by-frame capture و profiler، (۶) مقایسهٔ رفتار با تارتن و تبدیل فقط ایده‌ها به test/spec مستقل. هیچ asset یا کد تا عبور از license/provenance gate منتقل نشود.
