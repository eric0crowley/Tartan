# Tartan: طلوعی تازه — نسخهٔ ایستا

نسخهٔ بسته‌بندی‌شده برای میزبانی ایستا. برای ساخت: `npm ci` سپس `npm run build` و `npm run test:smoke`؛ پوشهٔ `dist/` را از طریق HTTP(S) میزبانی کنید. بازی به WebGL 2 نیاز دارد. رابط launcher فارسی است؛ بازی شامل ذخیرهٔ محلی و صدا است. رتبه‌بندی آنلاین در این نسخه وجود ندارد.

## منشأ و مجوز

`public/game/` خروجی کامل build کامپایل‌شدهٔ Tartan (شامل فایل صحنهٔ لازم در `public/game/scene/`) از commit `2f82ea3c70264d03533472e2e891418fa7454c63` است. `public/game/LICENSE` همراه خروجی نگهداری شده است. تغییرات لازم برای میزبانی static در `tartan-static.patch` هستند؛ patch روی snapshot حاضر اعمال نشده و به‌تنهایی اعتبارسنجی runtime نشده است. دارایی‌های launcher در ZIP منبع همراه بودند؛ فایل Dawn در این بسته از همان آرشیو آمده است.

## Android APK

پروژهٔ Android با Capacitor در `android/` قرار دارد. برای ساخت APK دیباگ، Node.js 24، Java 21 و Android SDK لازم است:

```sh
npm ci
npm run build
npx cap sync android
cd android
./gradlew assembleDebug
```

فایل خروجی در `android/app/build/outputs/apk/debug/app-debug.apk` ساخته می‌شود. گردش‌کار GitHub Actions با نام **Android APK** همین مراحل را اجرا می‌کند و APK را به‌صورت artifact قابل‌دانلود به اجرای workflow پیوست می‌کند. این APK برای نصب و آزمایش است؛ انتشار عمومی نیازمند امضای نسخهٔ release است.

## ملاحظهٔ امنیتی

Patch انتقال pack را از مسیر worker احرازشده به GET برای scene عمومی تغییر می‌دهد و بازی را با پارامتر launch از iframe خودکار اجرا می‌کند. این فقط برای deployment کاملاً static و صحنه‌ای که عمداً عمومی است مناسب است؛ برای deployment دارای worker یا دادهٔ خصوصی استفاده نکنید. هیچ ادعایی دربارهٔ ارزیابی امنیتی مستقل یا آزمون روی دستگاه موبایل واقعی مطرح نمی‌شود.
