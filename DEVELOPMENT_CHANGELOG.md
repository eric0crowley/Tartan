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
