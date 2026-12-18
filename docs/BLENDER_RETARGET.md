# راهنمای ریتارگت انیمیشن‌های FBX اصلی روی `TartanHero` (Blender)

> وضعیت فعلی (دور ۹): **۹۳ کلیپ FBX اصلی در مخزن/فضای کاری وجود ندارند** و در `src/player/mocapClips.js` فقط ۴ کلیپ دلتا (`idle`, `run`, `jump`, `swing`) روی اسکلت `CarlaSkin` موجود است. به‌محض آپلود فایل‌های FBX، مراحل زیر مسیر دقیق ریتارگت بدون تغییر چهره‌/خشکی مفاصل است.

## ۱) چرا ریتارگت مستقیم لازم است؟
- فعلاً `src/player/mocapOverlay.js` اختلاف چرخش (`delta-quat`) استخوان‌های `CarlaSkin` را روی `TartanHero` (`assets/hero/raw_model.glb`) می‌نشاند.
- تفاوت طول اندام و Rest-Pose باعث خشکی یا انحراف مفاصل می‌شود.

## ۲) نگاشت استخوان‌های کلیدی (Bone Map)
| `CarlaSkin` / Mixamo | `TartanHero` (`raw_model.glb`) |
|---|---|
| `Hips` | `hips` / ریشه لگن |
| `Spine`, `Spine1`, `Spine2` | `spine`, `chest` |
| `Neck`, `Head` | `neck`, `head` |
| `LeftUpLeg`, `LeftLeg`, `LeftFoot` | `thigh_l`, `shin_l`, `foot_l` |
| `RightUpLeg`, `RightLeg`, `RightFoot` | `thigh_r`, `shin_r`, `foot_r` |
| `LeftArm`, `LeftForeArm`, `LeftHand` | `upperarm_l`, `forearm_l`, `hand_l` |
| `RightArm`, `RightForeArm`, `RightHand` | `upperarm_r`, `forearm_r`, `hand_r` |

## ۳) مراحل اجرا پس از دریافت ۹۳ فایل FBX
1. دسته‌بندی کلیپ‌های ضروری (پیشنهاد: حداکثر ۱۵–۲۰ کلیپ به‌جای ۹۳ تا بودجه‌ی HTML زیر `15 MiB` بماند):
   - حرکت پایه: `idle`, `walk`, `run`, `sprint`
   - پارکور و هوا: `jump_start`, `fall_loop`, `land_roll`, `vault`, `wall_run_l`, `wall_run_r`
   - تارافکنی: `swing_a`, `swing_b`, `web_zip`
   - مبارزه (`src/game/combat.js`): `air_strike`, `hit_react`, `emp_stagger`
2. بازکردن `assets/hero/raw_model.glb` در Blender 4.x و ایمپورت اسکلت/کلیپ FBX.
3. هم‌ترازی Rest-Pose (T-Pose/A-Pose) با **Rokoko Studio Live** یا **Auto-Rig Pro / Constraint Retarget**.
4. Bake Action روی اسکلت `TartanHero` (فقط چرخش محلی، نرخ ۲۰–۲۴fps برای کاهش حجم) و پاک‌کردن Root Drift غیرضروری.
5. استخراج کلیپ‌ها به فرمت فشرده‌ی دلتا/GLB با `scripts/export-mocap.py` (نسخه‌ی به‌روزشده برای `TartanHero`) و بررسی خودکار بودجه (`npm run audit`).
