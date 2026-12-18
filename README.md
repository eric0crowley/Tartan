# تارتن: طلوعی جدید — Tartan: New Dawn

**بازی اکشن، پارکور و تارافکنی جهان‌باز در تهران؛ برای دسکتاپ و موبایل.**

![نمایی از خط آسمان تهران در تارتن: طلوعی جدید](preview/tehran-skyline.png)

## فارسی

«تارتن: طلوعی جدید» یک بازی سه‌بعدی و موبایل‌محور است: در شهری الهام‌گرفته از تهران آزادانه حرکت کنید، از ساختمان‌ها بالا بروید، با تار میان برج‌ها تاب بخورید و در مسیرهای پارکور و مسابقه‌ها مهارتتان را بسنجید. بازی در حالت افقی و عمودی موبایل و نیز روی دسکتاپ اجرا می‌شود.

شهر با Three.js و سایه‌زن‌های سفارشی ساخته شده و نشانه‌هایی از تهران، از جمله برج میلاد، برج آزادی، پل طبیعت و رشته‌کوه البرز را در خود دارد. کنترل‌ها برای صفحه‌کلید و ماوس، لمس و دستهٔ بازی طراحی شده‌اند.

### کنترل‌های سریع

| کنش | صفحه‌کلید | لمس | دستهٔ بازی |
| --- | --- | --- | --- |
| حرکت | `W A S D` | دستهٔ مجازی سمت چپ | دستهٔ چپ |
| دویدن | `Shift` | هل‌دادن بیشتر دستهٔ مجازی | نگه‌داشتن `LT` |
| پرش / جهش با تار | `Space` | دکمهٔ پرش | `A` |
| گرفتن یا تاب‌خوردن با تار | نگه‌داشتن `E` | دکمهٔ تار | نگه‌داشتن `RT` |
| شیرجه | `Q` یا `Ctrl` | دکمهٔ شیرجه | `B` |
| مکث | `Esc` یا `P` | دکمهٔ مکث | دکمهٔ منو |
| بازآغاز | `R` | منوی مکث | `View` |

## English

**Tartan: New Dawn** is an open-world, third-person action and parkour game set in a stylized Tehran. Swing between rooftops, climb and vault through the city, and take on time-trial routes. It supports desktop and mobile play in both portrait and landscape, with keyboard, touch and gamepad controls.

The city is built with Three.js and custom shaders, with Tehran landmarks including Milad Tower, Azadi Tower, Tabiat Bridge and the Alborz range. See the build, test and deployment notes below.

This is an independent project and is not affiliated with or endorsed by Marvel or Sony Pictures. It builds on the MIT-licensed [`earthtojake/swing`](https://github.com/earthtojake/swing); upstream attribution and license terms are preserved in [`LICENSE`](LICENSE).

## How it works

- **City:** Three.js `0.180` and custom GLSL power a procedural city and its Tehran landmarks; city districts can be built on the main thread or in Web Workers ([`src/world/`](src/world)).
- **Player:** A rigged hero, retargeted walk, and the swing, climb, parkour and swim systems live in [`src/player/`](src/player) and [`src/game/`](src/game).
- **Audio:** The score and city sounds are synthesized in JavaScript and encoded as gapless VBR MP3 using Python `soundfile`/`libsndfile` (`scripts/pack-audio.mjs`); FFmpeg is not required for this path.
- **Builds:** The supported web and offline builds use **esbuild** (`npm run build` and `npm run build:offline`). Do not use `vite build`. The paintings and rigged hero are packed into `out/pack.bin`.
- **Worker:** [`worker/`](worker) serves the optional Cloudflare deployment, including anonymous play counts and the race leaderboard. The client-only and offline builds keep those network features disabled.

## Build it yourself / ساخت محلی

### Prerequisites / پیش‌نیازها

Use Node.js `22.5+` (the version declared in `package.json`), npm, Python 3 with `venv` support, and a browser with WebGL 2. Python `numpy` and `soundfile` (with MP3 support in `libsndfile`) are installed into a project-local `.venv`; the audio builder invokes `python3`, so put that environment first on `PATH` for audio/Mocap steps. The repository includes the hero source model, curated animation archive, and FBX parser; the procedural rig generator does not need Blender.

### Build and run / ساخت و اجرا

```sh
npm ci
python3 -m venv .venv
.venv/bin/python3 -m pip install numpy soundfile
node scripts/make-procedural-rig.mjs                         # out/scans/Carla.glb
PATH="$PWD/.venv/bin:$PATH" python3 scripts/export-rodin-mocap.py # out/mocap.bin
npm run pack                                                   # out/pack.bin
PATH="$PWD/.venv/bin:$PATH" npm run sound:mp3                # out/sound/*.mp3
TARTAN_SITE_ORIGIN=https://example.invalid npm run dev         # local preview
```

Open `http://127.0.0.1:4173/` in a WebGL 2-capable browser. For local-only builds, `https://example.invalid` is a placeholder origin required by the metadata builder; never deploy that origin. Use the real HTTPS site origin for a release. The generated files under `out/` are intentionally ignored by Git. A clean checkout needs the rig, curated Mocap bank, scene pack, and MP3 assets regenerated with the commands above before either app build. The GitHub Actions workflow currently runs the unit suite only; it does not provision `out/` or run asset-dependent build/audit checks. After changing game code, prefix build/test commands that build an app with `TARTAN_SITE_ORIGIN=https://example.invalid` for local testing; `npm run preview` only serves an existing build.

To produce the self-contained offline HTML, run `npm run build:offline`. It writes `out/offline/index.html` and, by default, `../tartan-new-dawn.html`; set `TARTAN_OFFLINE_OUT=/path/to/file.html` to choose the second output path.

### Add a painted prop

Use [`Batch`](src/world/batch.js) in a [world builder](src/world.js) before the shadow bake. It accepts a static Three.js mesh in metres:

```js
import { Batch } from './batch.js'

export function addProp(ctx, source) {
  source.updateWorldMatrix(true, false)
  const batch = new Batch()
  batch.mesh(source.geometry, { color: 0xb7513d, kind: 'brick', ao: 0.94 }, source.matrixWorld)
  return batch.build(ctx, { name: 'Chimney' })
}
```

The batch copies positions, normals and UVs and adds vertex color, surface kind, glow and occlusion. Use one batch per `map`, as in the [studio](src/world/studio.js). Set `dynamic: true` on moving batches and register collisions with `ctx.solid` or `ctx.box`.

## Test

```sh
export TARTAN_SITE_ORIGIN=https://example.invalid # local test builds only; use the real origin for release builds
npm run test:unit      # all 276 unit tests on Node 22.5+
npm run verify         # audit plus unit tests; generate out/ first for full asset checks
npm test               # unit tests, test build and browser checks
npm run test:footing   # movement and climbing against the real city geometry
```

`npm run test:unit` runs all 276 source-level unit tests at this revision (including the [play-count tests](test/activity.test.mjs), [race attempt tests](test/attempts.test.mjs) and leaderboard tests) on Node 22.5+ with built-in SQLite. `npm test` then builds `out/test` and drives it in headless Chromium through a temporary local Worker ([`test/browser.mjs`](test/browser.mjs)): delivery, keyboard, mouse, simulated touch in both orientations, the race, audio and the visual toggles. The leaderboard's own tests ([`test/race.test.mjs`](test/race.test.mjs)) run with the play-count tests. Screenshots go to `out/shots/`. Playwright uses an installed Chromium; otherwise set `CHROME` to a Chromium executable. Software WebGL works but is slow, so allow several minutes.

`npm run test:course` flies the race with two scripted pilots, a newcomer holding Swing and a practised one releasing on the upswing, zipping and swinging round corners, and fails if either cannot finish or the times drift out of range ([`test/course.mjs`](test/course.mjs)). Run it after moving a checkpoint or retuning the movement.

`npm run test:race` builds `out/capture` and plays the race in a browser from the start to the leaderboard ([`test/race.mjs`](test/race.mjs)): a missed checkpoint, leaving the course, the run sent at the finish, the record of each attempt, the results card, names, play without a database, touch, gamepad and the count of who is playing.

`npm run test:offload` builds `out/capture` and builds the city three times: with some districts in Web Workers (the default), with every district on the main thread (`?workers=0`), and as a browser without `OffscreenCanvas` would. It fails unless all three send the same vertex, index and light buffers to WebGL and make the same collision shapes and the same scene, and the first two the same atlases ([`test/offload.mjs`](test/offload.mjs)). Run it after changing a district that builds in a worker ([`src/world/offloaded.js`](src/world/offloaded.js)).

`npm run test:footing` builds `out/capture`, which adds a deterministic `?proof` clock, and checks individual physics steps. [`scripts/replay.mjs`](scripts/replay.mjs) uses the same build to render scripted input to PNG frames; run it with `--help`.

## Deploy to Cloudflare

The [Worker config](wrangler.jsonc) serves `out/edge` with `run_worker_first`, so every request goes through [`worker/index.js`](worker/index.js).

```sh
npx wrangler login
npm run deploy    # packs, builds out/edge, then runs wrangler deploy
```

To use your own domain, uncomment `routes` in `wrangler.jsonc` and set `origin` in the `site` configuration near the top of [`scripts/build-app.mjs`](scripts/build-app.mjs): link previews need absolute URLs, so the page title, description, share image ([`share/card.jpg`](share/card.jpg)) and icons ([`share/`](share)) are written into the HTML for that address. Other apps show a large image card for the link; on X it is a player card that plays the game inside the post. The page tells for itself when it is framed: it then shows the share image with a tap-to-play button and loads nothing heavy until the tap, and opened directly it starts the game at once. The page may be framed by itself and by X (`frame-ancestors` in [`worker/index.js`](worker/index.js)), and must stay so, as posts keep framing the link they were made with; every other path refuses framing. Set `player` in `site` to `null` for a large image card on X too. If you turn on Cloudflare Web Analytics for the site, `node test/browser.mjs https://your.domain/ --edge` checks the live deployment, including the analytics beacon.

To move the game to a new address, serve it at both (add the new one to `routes`) and set `HOME` in `vars` to the new origin, e.g. `"vars": {"HOME": "https://new.example.com"}`. Pages and files asked for at any other address then answer `301` to the same path and query at `HOME`, while play counts, load counts and race requests are still answered where they arrive, so games opened before the move finish their sessions. Build with `PLAY_ORIGIN` set to the new origin.

The optional signup form is omitted from the standard esbuild build. In a configured build (`SIGNUP=on` with `SIGNUP_URL`), its interface is Persian and it sends the email address, where in the game it was entered, and an optional anonymous play ID to that endpoint.

### Play counts

The game can report anonymous session totals (active time, swings, jumps, distance and so on) to `/play` on first movement, every 30 seconds of play and when play stops. A random browser ID lasts 90 days, and the Worker hashes both IDs before storage. There are no positions, keystrokes or network addresses, and no endpoint reads them back row by row: the only figures read back are two counts, the race leaderboard's count of browsers that have started a race and the number playing now (below).

Reporting is off unless you set it up:

1. `npx wrangler d1 create swing-play`, then uncomment `d1_databases` in `wrangler.jsonc` and paste the database ID.
2. `npx wrangler d1 execute swing-play --remote --file worker/play.sql`, and the same with `worker/vitals.sql` and `worker/attempts.sql`
3. Deploy with your site's origin: `PLAY_ORIGIN=https://your.domain npm run deploy`

Rows older than 90 days are pruned as new sessions arrive.

The game shows how many are playing now, a count only, from 100 up, asking twice a minute while the tab is on show: `/play/live` answers with the number of browsers whose last report in the past 75 seconds said they were in play, counted at most once every ten seconds per location and read through the `play_recent` index (run `worker/play.sql` again to add it to an existing database).

The same switches cover load counts at `/vitals`: daily tallies of how many pages reached each loading stage (scene downloaded, city built, first frame, first input), load-time buckets, lost graphics contexts and error messages (a hash and the first 80 characters, with addresses cut to a file name). Each tally is keyed only by day, device class (phone, tablet, desktop) and GPU family, and no request leaves a row of its own.

Race starts, finishes and shares are counted with the other totals. A database made before shares were counted keeps working; to start counting them, add the column once:

```sh
npx wrangler d1 execute swing-play --remote --command "ALTER TABLE play_sessions ADD COLUMN shares INTEGER NOT NULL DEFAULT 0"
```

Each race attempt also leaves one record, sent to `/play/attempt` when it ends ([`attempts.js`](worker/attempts.js)). An attempt runs from the moment the clock starts to the finish, a restart (**R**, Restart, Retry), the race calling it off (too far from the next checkpoint, or too long without one), a minute with no input and no checkpoint, or the page being hidden or closed (sent as a beacon). The record holds the time at each checkpoint reached, in hundredths of a second from the start, how the attempt ended, the time on its clock then, how many times it was left and taken up again, how many rings it flew past outside the rim (a course of spheres has none), the course and movement versions, the input type, whether camera assist was on, the graphics tier, the attempt's number in the play session and whether the browser had finished the course before. An attempt left and taken up again keeps its ID, and its later record replaces the first. The IDs are hashed as for the play counts, with the attempt's own random ID, so an attempt joins its session. There are no positions, keystrokes or network addresses, nothing about the player's path between checkpoints, and no read endpoint. Records older than 90 days are pruned as new ones arrive. A database without the `race_attempts` table drops the records until `worker/attempts.sql` is applied.

### Race leaderboard

With a database bound, every finished run goes on today's board and the all-time board from its results card, and the pause menu gains a **Leaderboard**. Without one, the leaderboard is hidden and best times stay in the browser.

1. Bind the same D1 database as the play counts (step 1 above), then `npx wrangler d1 execute swing-play --remote --file worker/race.sql`
2. Optional: uncomment `ratelimits` in `wrangler.jsonc` to limit writes per browser at the edge.
3. Optional: uncomment `triggers` in `wrangler.jsonc`. Every ten minutes the Worker counts the browsers whose play counts hold a race start and stores the number in `race_stats`, and the board shows it ("Top 50 of 17,573"). Counting reads every play session, so it runs on the schedule, never on a board read; a database made before `race_stats` needs `worker/race.sql` applied again (it only adds what is missing).
4. Deploy. Board reads are cached at the edge for ten seconds, so a busy day doesn't reach the database on every view (the Cache API works on a custom domain, not on `workers.dev`).

A database made before rows recorded the movement's version keeps working, and stores runs without it; to start recording it, add the column once, before you deploy (rows from before it read as empty, and were all set on 2.5):

```sh
npx wrangler d1 execute swing-play --remote --command "ALTER TABLE race_times ADD COLUMN physics TEXT"
```

To try it locally, `npm run preview -- --board` keeps a board in memory until the server stops.

**What is stored.** One row per browser, per course version and per board: the player's name (one the game picked, until they change it), the time and its splits, the input type (keyboard, touch or gamepad), the version of the movement the time was set on and a hash of a random browser ID. The name is the only identifying thing stored. There are no accounts, network addresses or paths through the city. Nothing about a run goes on a board until it is finished: the run and the name are sent from the results card. The anonymous record of each attempt is kept apart from the boards and holds no name (see [Play counts](#play-counts)). Daily boards older than five weeks are deleted as players arrive.

**One row per name.** A board shows each name once: names that differ only in case, spaces, `_` or `-` are one name, so one player on two browsers, or two players who chose the same name, share a row. It holds the best visible time set under the name, the earlier one on a tie, spelled as that row is. A rank counts the names ahead, so the rank on the results card is the row's place on the board. Nothing is merged in the database: every browser keeps its own row, and hiding one leaves the name's other rows on the board. The board lists the top 50 and says how many players have started a race ("Top 50 of 17,573"), as does the results card beside the rank ("Out of 17,573"): browsers whose play counts hold a race start, recounted every ten minutes. Until a count is stored, the board says how many names it holds, counted the same way, and the card says nothing.

**Checks.** The Worker trusts nothing the game says: names are 3 to 12 letters, digits, spaces, `_` or `-`, folded to ASCII, with no links and no word from a short list ([`words.js`](src/game/routes/words.js)), read through case, accents, repeated letters, digits and symbols for letters, v for u, separators and camelCase ([`names.js`](src/game/routes/names.js)). Slurs and words no real word or name contains are refused anywhere in a name, with a few real words and names that hold one spared; ordinary swear words are refused only as a word of their own, so Scunthorpe, Dickens and Nazir stay. The game runs the same check as the player types and asks for another name; a name the board refuses keeps the old one, and a run sent under a refused name waits to go under a new one. A run must pass every checkpoint in order, with no split and no total faster than the course allows and under an hour, and is accepted once, on a signed ticket the game asks for at the finish, and not within seconds of the browser's last entry. The run's own clock is what is checked, so a slow phone, a long wait on the summit or a run sent minutes after it ended all count. If the board can't be reached at the finish, the card keeps the run and the name, says so, and sends them when the board is back while the page is open. A new name moments after a run waits a few seconds for the board to take it.

**Moderation.** Hide a name from both boards at once, in every spelling the boards count as the same name (lower case without spaces, `_` or `-`):

```sh
npx wrangler d1 execute swing-play --remote --command "UPDATE race_times SET hidden=1 WHERE lower(replace(replace(replace(name,' ',''),'_',''),'-',''))='somename'"
```

A browser with a hidden row stays hidden under any new name. To refuse a name from now on, add it in lower case without spaces, `_` or `-` (lookalikes with digits for letters are refused too); to refuse a browser, add its hashed ID:

```sh
npx wrangler d1 execute swing-play --remote --command "INSERT OR IGNORE INTO race_bans (entry) VALUES ('somename')"
npx wrangler d1 execute swing-play --remote --command "INSERT OR IGNORE INTO race_bans SELECT DISTINCT player_id FROM race_times WHERE name='Some Name'"
```

Boards show the change within ten seconds. `UPDATE race_times SET hidden=0 ...` and `DELETE FROM race_bans ...` undo it.

**Reserved names.** A few names that would speak for the game (admin, moderator, official, staff and the like, listed in [`names.js`](src/game/routes/names.js)) are refused to everyone except a browser listed for that name in the `race_owners` table. The list lives only in the database, never in the code. The game sends a reserved name like any other and the Worker decides, comparing names as the boards do; without the table no one is listed. The word list still applies to a listed browser. To let a browser use a reserved name, add its hashed ID, as its rows in `race_times` hold it, with the name:

```sh
npx wrangler d1 execute swing-play --remote --command "INSERT OR IGNORE INTO race_owners (player_id,name) SELECT DISTINCT player_id,'admin' FROM race_times WHERE name='Some Name'"
```

`DELETE FROM race_owners ...` takes the name back; the browser's rows keep the name until it sends another.

**Course versions.** The checkpoints live in [`course.js`](src/game/routes/course.js). Its `version` keys the boards and the best times kept in the browser, and changes only when the course itself changes so that old times can no longer be compared and a fresh board is wanted. Retuning the movement never empties a board: bump `PHYSICS_VERSION` in [`motor.js`](src/game/motor.js) and `physics` in `course.js` (a test keeps them in step), and the boards and best times carry over. Each row records the physics its time was set on. The server's floors on a run come from the course alone, so they hold for any movement that stays far below their top speed.

## Layout

| Path | Contents |
| --- | --- |
| `src/` | The game: [`main.js`](src/main.js), `world/` (the city), `player/`, `game/` (movement, camera, input, race), `render/` (shaders), `sound/` |
| `art/` | Sky and mural paintings, packed into the scene |
| `share/` | The share image and icons shown when a link is posted |
| `scripts/` | Pack, rig, audio recorder, local server and replay tool |
| `worker/` | Cloudflare Worker, play counter, race leaderboard and their schemas |
| `test/` | Unit and browser tests |
| `out/` | Everything generated or downloaded (ignored by git) |

## License

Code and the paintings in `art/` are released under the [MIT License](LICENSE). This adaptation builds on the MIT-licensed [`earthtojake/swing`](https://github.com/earthtojake/swing); its upstream attribution and license notice are preserved. The project owner has confirmed that project materials and assets are theirs and authorized public distribution; see [`docs/ASSET-PROVENANCE.md`](docs/ASSET-PROVENANCE.md) for the scope and limits of that attestation. The refused words in [`words.js`](src/game/routes/words.js) are a shortened selection, with additions, from the [List of Dirty, Naughty, Obscene, and Otherwise Bad Words](https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words) by Shutterstock, used under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
