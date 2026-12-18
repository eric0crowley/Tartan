# Autonomous Development State — Tartan

Updated: 2026-12-18 UTC

## Scope truth

The checked-out repository is **Tartan / Tartan: New Dawn**, a Persian-first Three.js browser/mobile city traversal, web-swing, parkour and combat game. It is not an FPS called “Rage of Fight”; no FPS architecture or fictional FPS systems are present. Preserve this project's existing identity and do not replace it with an unrelated demo. Continue autonomous quality improvements against the actual source tree.

## Branch and source-of-truth status

- Active branch: `arena/2c40a94d-tartan`, based on `72c927ef590088ca6f00a4b46426ca8402c3887b`.
- `HEAD`, `main`, and `origin/main` currently point to that same commit; the Git tree at the base contains only `README.md`.
- Product source is present in the workspace but is still untracked. Do not call it a verified GitHub canonical release until the remaining provenance review is complete.
- Google Drive source archive inventory: `docs/SOURCE-ARCHIVE-INVENTORY-fa.md`. Three checkpoints and two ZIP source archives have been downloaded, hash-checked and compared. Latest observed checkpoint (`tartan-orientation-checkpoint`, 2026-12-17) is a close successor to the city diagnostic checkpoint, but workspace contains later/different product and QA edits. Canonical lineage remains unresolved.
- Do not delete or overwrite any Drive files. `google_drive/` is ignored. Do not stage downloaded archives, QA logs, external image-search material, or generated `out/` artifacts.

## Architecture at a glance

- Three.js 0.180 renderer and custom shaders: `src/render/`.
- Procedural 29-district city, batching, collision/world builders and worker path: `src/world/`, `worker/`.
- Player/motor, swing, parkour, camera, inputs and combat: `src/player/`, `src/game/`.
- Persian RTL menus/HUD and touch/gamepad input: `src/game/input/`.
- Offline/web packaging: `scripts/`, `src/delivery.js`, `index.html`.
- Local quality/build instructions: `AGENTS.md`, `README.md`.

## Completed in this session

1. Created a prioritized, acceptance-based engineering backlog: `docs/MASTER-GAME-REVIEW-fa.md`.
2. Recorded Drive archive metadata and local manifest comparisons: `docs/SOURCE-ARCHIVE-INVENTORY-fa.md`.
3. Compared workspace with orientation checkpoint and two source ZIPs; no archive was promoted as canonical.
4. Fixed build instructions in `README.md`: project-local Python venv, explicit generation of `out/mocap.bin`, local-only HTTPS placeholder origin and generated build dependencies.
5. Expanded `.github/workflows/verify.yml` from unit-only CI to regenerate rig/Mocap/pack/audio, build web and offline outputs, run audit and unit tests.
6. Added trace detail and experimental recovery/descending controls to scripted course pilots in `test/course.mjs`; pass/time criteria remain unchanged. This is diagnostic pilot work, not a validated product gameplay fix.
7. Added opt-in per-tick capture-state tracing around jump requests (`mode`, move, moveAge, anchor) and per-checkpoint control/move counts. Expert `run:true` baseline completed 17/17 in 151.5 s; novice was 196.6 s. Expert baseline sent 43 jump requests and started 14 zips; some requests occurred during active zip/cooldown. Temporary `zip.ready()` instrumentation was removed after measurement. Full eligibility gating regressed to 205.3 s/8 zips. A stateful pilot now updates its zip cooldown only from observed zip/point starts, waits 0.85 s, and avoids requesting while anchored; pilot-only recovery uses jump to exit a stalled wall-run. Latest joint run: novice 17/17 in 183.5 s (required 60–90); expert 17/17 in 139.2 s (required 40–50). Both still fail timing acceptance. Expert's slowest current checkpoint segment remains index 8 at 22.6 s for ~180 horizontal metres; trace shows vertical climbing/wall/vault behavior near fixed XZ before releasing, indicating pilot input/path fidelity is the next root-cause focus. Failed experiments: free-air zip 206.9 s; dive-on-drop checkpoint 15/159.8 s; touch-style delayed handoff 223.5 s; wall dive 195.1 s. No gameplay or acceptance changes.
8. Added this state and `DEVELOPMENT_CHANGELOG.md`.

## Actual verification results

- Clean-ish regeneration after `npm ci`: procedural rig generated; Mocap exporter wrote 55 slots / 348.5 KiB; packed scene `out/pack.bin` 2.19 MiB; synthesized rooftops/crossings MP3; web build and offline build succeeded (offline 14.21 MiB).
- `npm run audit`: 27 pass, 1 maintainability warning, 0 fail. Warning names long source files; do not mechanically split without a focused refactor/test.
- `npm run test:unit`: 276/276 pass on Node 22.22.3.
- `git diff --check`: pass.
- Full `npm test` reached browser stage after unit/build pass, then failed in low-memory SwiftShader Chromium after ~350 seconds: a tab crashed and pointer-lock displacement assert reported 0.17 m against 0.05 m. This is not a full browser pass and the crash makes the displacement result inconclusive.
- Latest `test/course.mjs --pilot novice,expert --maxTime 225` with packaged Chromium: novice completed 17/17 in 183.5 s (required 60–90); expert completed 17/17 in 139.2 s (required 40–50). Both timing assertions fail. `--maxTime` changes only diagnostic simulation cap, not acceptance. No thresholds were reduced.
- Workflow has not yet run on GitHub Actions.

## Current task / exact next action

**Highest priority: investigate slow segment near checkpoint index 8.** Expert still spends 22.6 s on ~180 m horizontal distance; trace shows near-zero XZ movement while Y climbs through swing/wall/vault and the pilot can kick off wall. An immediate wall-kick under low horizontal speed made no measurable difference from the 139.2 s run. Next inspect view-to-motion steering and wall/vault state transitions around the fixed-XZ climb; test controlled input changes only in the pilot. Re-run both pilots after a meaningful change. Preserve windows and all pass checks; no product edits until geometry/motor fault is distinguished from controller behavior. `states` capture remains opt-in; `--maxTime` default remains 200.

Relevant files:
- `test/course.mjs` — current deterministic browser pilot; trace includes motor heading, view aim and steering error.
- `src/game/routes/course.js` — course checkpoints and timing windows.
- `src/game/motor.js` — traversal physics.
- Previous traces: `qa/course-expert-trace-current.log`, `/tmp/course-expert-ring12.log`, `/tmp/course-novice-diagnostic.log` (temporary paths may expire).

## Next prioritized tasks

1. Diagnose/fix course pilot or actual traversal route; exact acceptance unchanged.
2. Isolate browser crash/pointer-lock on a small browser reproduction; don't weaken pointer-lock or touch assertions.
3. Verify GitHub workflow YAML and run equivalent steps from a clean checkout when provenance is resolved.
4. Continue provenance review of remaining Drive archives; compare source SHA-256 manifests and asset provenance before naming canonical.
5. Full-city browser acceptance in landscape and portrait; distinguish actual device from SwiftShader.
6. Enemy/combat gate: confirm disabled/available modes, hit registration and real full-city targets; no claim based only on unit tests.
7. Establish stable frame-time/memory baselines on actual Android hardware when available; sandbox software rendering cannot substantiate FPS targets.

## Commands

```sh
# Generate app assets (Python packages should be in .venv and PATH):
python3 -m venv .venv
.venv/bin/python -m pip install numpy soundfile
node scripts/make-procedural-rig.mjs
PATH="$PWD/.venv/bin:$PATH" python3 scripts/export-rodin-mocap.py
npm run pack
PATH="$PWD/.venv/bin:$PATH" npm run sound:mp3

# Local verification; placeholder origin is only for local builds:
TARTAN_SITE_ORIGIN=https://example.invalid npm run build
TARTAN_SITE_ORIGIN=https://example.invalid TARTAN_OFFLINE_OUT=/tmp/tartan.html npm run build:offline
npm run audit
npm run test:unit
LD_LIBRARY_PATH=/tmp/al2023/lib CHROME=/tmp/chromium TARTAN_SITE_ORIGIN=https://example.invalid npm run test:course
```

## Important constraints

- Never promote a small fixture, a no-render motor diagnostic, one screenshot, or software rendering into proof of complete gameplay/performance.
- Never lower course thresholds or remove a failing assertion solely to make CI green.
- Do not globally enable frustum culling; some meshes intentionally opt out.
- Do not claim AAA quality, release readiness, full browser success, Android/device validation, or measured 60 FPS without direct evidence.
- Work only on the active branch; no branch switching, force-push or destructive Git actions.
