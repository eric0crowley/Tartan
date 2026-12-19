# Autonomous Development State — Tartan

Updated: 2026-12-18 UTC

## Verified repository truth

- Product: **Tartan: New Dawn / تارتن: طلوعی جدید**, a Persian-first Three.js 0.180 browser game built around a procedural Tehran, traversal, swinging, parkour, races, missions, combat, touch and gamepad controls.
- Active branch: `arena/2c40a94d-tartan`.
- Current HEAD: `ad134ff1574eceda9b81f5e7bccc788bdec3c53d` (`Publish complete Tartan game snapshot`). Parent/base: `72c927ef590088ca6f00a4b46426ca8402c3887b` (`Initial commit`).
- The base commit's Git tree contains only `README.md`. The active branch's HEAD contains the game source snapshot (1,305 files); the source is committed, not untracked. `main` still points to the base commit. The current branch is pushed to origin.
- Git history proves the snapshot was committed from this workspace; it does **not** prove that this is identical to any one of the Drive archives. Archive-to-workspace lineage remains a historical comparison task, not a reason to treat the checked-out source as absent.
- Repository URL: https://github.com/eric0crowley/Tartan . Visibility is public. No claim that `main` has been updated.
- The project owner has explicitly stated that project assets and materials are theirs and may be made public. Record this as owner attestation, not as independent legal verification. `earthtojake/swing` remains an acknowledged upstream MIT code foundation; attribution/license are in `LICENSE` and `README.md`.

## Architecture to preserve

- `src/world.js`, `src/world/`: 29 procedural districts, custom architecture, Tehran landmarks/signage, collision/world data, staged worker construction.
- `src/render/`, `src/graphics.js`, `src/quality.js`: Three.js renderer, custom shaders, quality governor and recovery handling.
- `src/player/`, `src/game/`: custom rig/retargeting, traversal motor, swing, climb, parkour, wall-run, zip, combat, missions, races and progression.
- `src/game/input/`: Persian RTL interface, keyboard/mouse, touch and gamepad.
- `src/sound.js`, `src/sound/`, `scripts/sound/`: synthesized audio and gameplay mix.
- `worker/`, `scripts/`, `test/`: optional Cloudflare services, esbuild packaging, audit/unit/browser/course tests.

## Verification run in this session

- Environment: Node `v22.22.3`, npm `10.9.8`; dependencies already installed.
- `npm run audit`: **27 pass, 1 maintainability warning, 0 fail**. Warning is about long source modules, not a failed quality check.
- `npm run test:unit`: **276/276 pass**.
- `TARTAN_SITE_ORIGIN=https://example.invalid npm run build`: succeeded (multi-file web build).
- `npm test`: unit suite and test build passed, browser run failed after ~367 s. Desktop interaction reached jump/dive/orbit/zoom; Chromium then crashed during the pointer-lock portion (`test/browser.mjs:602`). This is a failure, not a pass; the old 0.17 m pointer-lock displacement finding was not reproduced because the tab crashed first. Test-harness cleanup now reuses one WebAudio analyser per AudioContext instead of allocating one on every output connection; the crash persisted, so this was not its root cause.
- Follow-up `TARTAN_SKIP_POINTER_LOCK=1 node test/browser.mjs --local`: desktop plus portrait/landscape touch checks all logged passed, but the command did not exit by the 720 s timeout. At timeout Chromium's SwiftShader GPU process was about 1.2 GiB RSS; this supports resource pressure in the constrained test environment but does not prove app OOM. The pointer-lock test remains unverified, and a bounded/isolated reproduction is needed.
- `TARTAN_SITE_ORIGIN=https://example.invalid node scripts/build-app.mjs --capture`: succeeded.
- `LD_LIBRARY_PATH=/tmp/al2023/lib CHROME=/tmp/chromium node test/course.mjs --pilot expert --maxTime 225`: failed reproducibly. Baseline expert stopped at ring 12/17 around 112.5 s; course assertion failed. Ring-12 trace shows the pilot cycles in a low swing around the target, with Y near 0–8 m against a 30 m checkpoint center, while heading/view values accumulate large unwrapped rotations. A pilot-only experiment releasing on an upswing reached 17/17 but took 181.9 s, far outside the unchanged 40–50 s expert window; that experiment was reverted. This identifies the controller's undershoot/circling behavior, not yet a verified traversal-physics defect. Existing novice/expert acceptance windows remain unchanged.
- `npm run audit` reports combat module exists and its units pass; runtime integration is **not** established. `src/main.js` retains a comment that general sentry-drone combat is temporarily disabled. Sparring and summit combat code/tests do exist. Do not describe general roaming drone combat as enabled without runtime evidence.
- No real Android/iOS hardware is available in this run. Software Chromium results are not mobile performance/device compatibility evidence.

## Current highest-value work

1. Re-run the full browser acceptance after the shared-analyser harness correction. Keep every existing assertion. If it still crashes, separate the phases into reproducible browser launches and collect process/GPU/memory evidence; do not attribute to app OOM without evidence.
2. Diagnose expert pilot stop at checkpoint/ring 12: preserve route, motor state, control trace, camera aim, and collision evidence. Determine pilot limitation versus traversal/collision bug before changing product physics. Do not change course acceptance windows.
3. Investigate why Node's `npm test` build path and audit pass, while full rendered browser test is unstable. Validate landscape and portrait separately under the limited SwiftShader environment.
4. Inspect the disabled sentry integration before enabling or redesigning it. Keep the current opt-in sparring/summit systems distinct from roaming drones.
5. Improve character animation, Tehran landmarks, and mobile frame-time only against measured runtime evidence.

## Build and test commands

```sh
npm run audit
npm run test:unit
TARTAN_SITE_ORIGIN=https://example.invalid npm run build
TARTAN_SITE_ORIGIN=https://example.invalid npm run build:offline
TARTAN_SITE_ORIGIN=https://example.invalid npm test
TARTAN_SITE_ORIGIN=https://example.invalid node scripts/build-app.mjs --capture
LD_LIBRARY_PATH=/tmp/al2023/lib CHROME=/tmp/chromium node test/course.mjs --pilot expert --maxTime 225
```

`out/`, `.venv/`, `node_modules/`, and `google_drive/` remain ignored local/generated/input areas. Do not alter acceptance assertions to create green results. Do not force-push, switch branches, or claim device/release quality without evidence.
