# Development Changelog — Tartan

## 2026-12-18 — Build reliability, CI and course diagnostics

### Changed
- Rewrote the local-build section of `README.md` to use `.venv`, generate the procedural rig and curated Mocap bank, build the pack/audio, and pass an explicit local placeholder origin to the HTTPS-required build.
- Expanded `.github/workflows/verify.yml` to run the same asset regeneration, web/offline build, audit and unit-test stages instead of unit tests alone.
- Added steering/aim detail to scripted course traces and diagnostic recovery/descending behavior in `test/course.mjs`; course thresholds and pass requirements were not changed.
- Added per-tick velocity/input trace detail and diagnostic `--maxTime` (default remains 200 seconds). Earlier zip near high bridge spheres enabled expert 17/17 in 213.6 s at a 225 s diagnostic cap. Increasing general zip eligibility improved expert to 155.4 s (17/17); a less permissive setting was 162 s. Novice finishes 17/17 in 196.6 s. All time-window assertions still fail (expert 40–50 s, novice 60–90 s); no product physics changed.
- Added opt-in per-tick capture states around jump requests and per-checkpoint move/control counts. Expert `run:true` baseline: 17/17 in 151.5 s, with 43 jump requests and 14 zip starts. Full eligibility gating regressed to 205.3 s/8 zips and was reverted. A stateful scheduler keyed to observed zip/point starts plus wall-run jump recovery completed expert in 139.2 s (17/17, still outside 40–50 s) and novice in 183.5 s (17/17, outside 60–90 s). Slowest expert interval remains ~22.6 s for ~180 m near checkpoint index 8; trace shows sustained vertical climbing/wall/vault at nearly fixed XZ. An additional immediate wall kick in that state had no measurable impact and was removed. Free-air zip 206.9 s; dive-on-drop checkpoint 15; touch-style delayed handoff 223.5 s; wall-dive 195.1 s. No gameplay or acceptance changes.
- Changed the expert pilot's look-through eligibility to use 3D segment-to-sphere distance instead of horizontal-only projection. Expert advanced from checkpoint 12 to 15, but remains failing. A high-ring opportunistic zip experiment was removed after regressing to checkpoint 13.
- Added `AUTONOMOUS_DEVELOPMENT_STATE.md` to preserve current source truth, test evidence and next task.

### Validation
- Regenerated rig, Mocap (55 slots), 2.19 MiB pack and two MP3s after `npm ci`; web and 14.21 MiB offline builds succeeded.
- Audit: 27 pass, 1 warning (large files), 0 fail.
- Unit suite: 276/276 pass.
- Full browser suite: failed after approximately 350 seconds under low-memory SwiftShader Chromium. Browser tab crash and 0.17 m pointer-lock displacement assertion (0.05 m threshold); inconclusive, not a pass.
- Course pilot: novice finished in 196.6 s, outside 60–90 s window; expert stopped at checkpoint 12/17 by 200 s. Still failing; no acceptance threshold lowered.

### Provenance
- Current product source remains untracked against a README-only Git base. Three checkpoints and two source ZIPs were compared; canonical source/release status remains unresolved. See `docs/SOURCE-ARCHIVE-INVENTORY-fa.md`.

## 2026-12-18 — Current branch reconciliation and verification

### Verified and corrected
- Verified current branch `arena/2c40a94d-tartan`, HEAD `ad134ff1574eceda9b81f5e7bccc788bdec3c53d`, parent/base `72c927ef590088ca6f00a4b46426ca8402c3887b`. Base tree is README-only; current branch contains the committed 1,305-file game snapshot. `main` remains on the base. Earlier workspace-state text is superseded and annotated in `STATE.md`, `AUTONOMOUS_DEVELOPMENT_STATE.md`, and `docs/MASTER-GAME-REVIEW-fa.md`.
- Repository is public and the active branch has been pushed. Project owner explicitly attested that project assets/materials are theirs and authorized public distribution; this is recorded as owner attestation, not independent legal verification. Added `docs/ASSET-PROVENANCE.md`; updated archive documentation to remove its obsolete “keep private” instruction while preserving the fact that the ZIP has no embedded license file and preserving upstream MIT attribution.
- Corrected npm package identity/description from stale Brooklyn-at-dusk metadata to `tartan-new-dawn` and Tehran-based product description; lockfile updated.
- `npm run audit`: 27 pass, 1 warning, 0 fail. `npm run test:unit`: 276/276 pass. Web app build succeeded.

### Reproduced defects and first correction
- `npm test` reproduced a desktop Chromium tab crash after about 384 seconds, after normal movement, jumping, orbit and zoom; failure occurred around pointer-lock capture. This does not reproduce the older 0.17 m displacement assertion, because Chromium crashes before that sample. The tab crash is not proven to be an app memory defect; SwiftShader and the test harness are in scope.
- Corrected one definite test-harness resource issue: the audio observer previously allocated a new WebAudio analyser on every output connection. It now reuses one analyser per AudioContext. Full `npm test` rerun still crashed after about 367 seconds during the pointer-lock portion; therefore this harness fix is retained as a cleanup but is **not** claimed as the crash fix.
- Rebuilt capture and re-ran expert course. Expert again stops at ring 12/17; trace shows it has reached ring 12 and is descending/swinging toward the next sphere, so the exact remaining failure must be diagnosed from target-relative movement/collision and input fidelity. Course windows/assertions unchanged.

### Follow-up diagnostics
- Full browser retry after the analyser reuse change still failed at pointer-lock with a Chromium tab crash (~367 s); the previous displacement assertion did not run. No app-side memory root cause is claimed.
- With `TARTAN_SKIP_POINTER_LOCK=1`, desktop gameplay and all portrait/landscape touch assertions logged passing. The command hung in browser shutdown past 720 s; Chromium's SwiftShader GPU process measured ~1.2 GiB RSS at timeout. Environment/test-runtime resource pressure is plausible, not proven.
- Ring-12 trace: expert pilot reaches the next elevated sphere horizontally but swings repeatedly below its 30 m center (Y about 0–8 m). An experimental pilot-only timed upswing release reached all 17 rings but took 181.9 s versus the unchanged 40–50 s acceptance range; reverted as a failed tuning. No checkpoint geometry, physics, or thresholds changed.
- Final sequential `npm run verify`: audit 27 pass / 1 warning / 0 fail; unit tests 276/276. Web build and offline HTML build succeeded (14.21 MiB). `git diff --check` passed.
