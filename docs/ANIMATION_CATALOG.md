# Tartan: New Dawn — Full 93-Clip FBX Visual Animation Catalog

All **93** Mixamo-rigged FBX 7700 files inside `tartan.zip` (`animations-public/human_000000.fbx .. human_000093.fbx`; index `000083` is absent from the archive) were rendered into 4-frame 3/4-view contact sheets using verified **FBX intrinsic XYZ (`Rz * Ry * Rx`)** forward kinematics (`LeftToeBase y=0.001m` on idle) and inspected visually.

## Active 13-Clip Production Mapping (`src/player/mocapClips.js` — `138.9 KiB`)
| Game State | FBX Clip | Duration | Unwrapped Max Step | Visual Motion Verified on Sheet |
|---|---|---|---|---|
| `idle` | `human_000092.fbx` | `8.00s` (cap from `16.6s`) | `2°` | Calm standing breathing / slight weight shift |
| `walk` | `human_000089.fbx` | `1.03s` | `19°` | Clean upright walking stride (`xz: 1.8`) |
| `run` | `human_000067.fbx` | `1.07s` | `64°` (unwrapped) | Full athletic sprint (`xz: 6.8`) |
| `jump` | `human_000047.fbx` | `0.90s` | `48°` (unwrapped) | Heroic split-arm soaring leap (`y: 0.9..1.4`) |
| `vault` | `human_000038.fbx` | `3.70s` | `85°` (unwrapped) | Massive vertical parkour super-jump (`y: 0.5..2.6m`) |
| `flip` | `human_000002.fbx` | `2.37s` | `108°` (unwrapped) | Big diving forward aerial flip (`y: 0.2..1.8`) |
| `roll` | `human_000042.fbx` | `1.40s` | `93°` (unwrapped) | Parkour front somersault roll (`xz: 5.8`) |
| `land` | `human_000048.fbx` | `1.50s` | `48°` (unwrapped) | Hard landing crouch + roll recovery (`xz: 6.7`) |
| `dive` | `human_000061.fbx` | `4.50s` | `8°` | Silky horizontal aerodynamic glide / freefall |
| `swing` | `human_000080.fbx` | `2.10s` | `14°` | Dynamic mid-air leg-swing / ledge perch dangle |
| `crawl` | `human_000036.fbx` | `2.30s` | `38°` (unwrapped) | 4-limbed creeping spider wall/roof crawl |
| `dodge` | `human_000037.fbx` | `1.03s` | `12°` | Silky evasive sidestep / sway |
| `strike` | `human_000084.fbx` | `1.30s` | `54°` (unwrapped) | Martial-arts high kick (archived for future combat) |

## Complete Visual Classification of All 93 Clips
- **Calm Idle / Breathing / Looking Around:** `000000` (8.9s), `000012` (7.4s, 15°), `000013` (7.0s, gesturing), `000025` (2.9s, 16°), `000030` (1.9s, subtle hop/stretch), `000040` (10.6s, step/shift), `000041` (4.7s, 14°), `000050` (2.8s, 14°, step shift), `000052` (2.8s, 20°, hand-to-head salute/visor touch), **`000090`** (8.3s, 0°), `000091` (2.0s, 2°), **`000092`** (16.6s, 2° — *active `idle`*), `000093` (8.3s, 0°).
- **Walking / Jogging / Sprinting / Sneaking:** `000019` (2.4s, 22°, slow walk), `000024` (0.6s, 22°, quick jog), `000028` (0.6s, 26°, crouched sneak), `000029` (2.6s, 27°, brisk walk `xz:5.1`), `000044` (0.6s, 38°, short run stride), `000045` (2.2s, 67°, walk `xz:4.2`), `000046` (0.6s, 33°, crouched run), `000049` (1.3s, 35°, run `xz:3.8`), `000053` (1.5s, 22°, forward step), **`000067`** (1.1s, *active `run`*), `000069` (1.6s, 22°, walk), `000073` (1.0s, 19°, crouched stealth walk), `000077` (0.7s, 22°, brisk stride), `000078` (1.6s, 32°, fast run/hop), `000082` (2.1s, 31°, walk `xz:3.0`), **`000089`** (1.0s, 19° — *active `walk`*).
- **Jumps / Flips / Parkour / Aerial / Glides:** **`000002`** (2.4s, *active `flip`*), `000017` (1.0s, inverted flip/handstand roll), `000018` (1.5s, high knee jump `y:1.5`), **`000038`** (3.7s, *active `vault` super-jump*), **`000042`** (1.4s, *active `roll`*), **`000047`** (0.9s, *active `jump` split-arm leap*), **`000048`** (1.5s, *active `land` crouch+roll*), **`000061`** (4.5s, 8° — *active `dive` horizontal glide*), `000075` (13.8s, crouch landing stance).
- **Ledge Perch / Seated / Crawling / Wall-Ready:** `000006` (4.0s, low ground crawl), **`000036`** (2.3s, *active `crawl`*), `000056` (1.2s, 2°, seated/perched), `000057` (2.2s, 20°, tucked on floor), `000070` (5.1s, ground crawl), **`000080`** (2.1s, 14° — *active `swing` leg-dangle*), `000085` (9.6s, 1°, seated/perched).
- **Combat Guard / Punches / Kicks / Dodges (Archived for Future Redesign):** `000001` (37.3s, long fighting sequence), `000003` (1.4s, duck/dodge), `000004` (1.7s, punch jab), `000007` (2.0s, 24°, boxer idle), `000008` (1.7s, 27°, crouched guard walk), `000009` (3.2s, heavy combo punch), `000010` (15.2s, long guard sequence), `000016` (8.8s, 23°, combat guard idle), `000020` (3.3s, spinning slap/hook), `000022` (2.8s, melee lunge), `000023` (5.9s, defensive stance), `000026` (1.4s, 26°, crouch duck), `000031` (1.2s, flying jump kick `xz:5.1`), `000032` (2.2s, jump knee/kick), `000033` (1.1s, 19°, boxer stance), `000035` (2.9s, stumble/recoil), **`000037`** (1.0s, 12° — *active `dodge`*), `000039` (4.0s, shoulder dodge/turn), `000043` (1.7s, 26°, guard hop), `000051` (12.0s, long combat loop), `000055` (14.0s, fighting idle), `000059` (1.4s, knee strike), `000062` (24.7s, kicking/martial-arts sequence), `000063` (2.8s, 14°, fighting idle), `000064` (2.2s, torso twist), `000065` (5.6s, bruised walk/limp), `000066` (9.4s, injured stagger), `000071` (4.7s, 7°, calm fighting guard), `000076` (1.5s, front snap kick), `000084` (1.3s — *archived `strike` high kick*), `000086` (4.6s, 17°, knee raise/kick prep), `000088` (1.4s, pivot turn).
- **Gestures / Waves / Celebrations / Emotes:** `000015` (10.4s, wave & walk), `000021` (3.8s, big arm wave / cheer), `000027` (4.5s, T-pose/arm point out), `000058` (15.3s, long expressive gesture/wave), `000079` (4.5s, side arm point), `000087` (2.5s, 24°, bow/bend-down pick-up).
- **Knockdowns / Falls / Get-Up (Not Needed Until Combat Returns):** `000005`, `000011`, `000014`, `000034` (get up from floor), `000054`, `000060`, `000068`, `000072`, `000074`, `000081`.
