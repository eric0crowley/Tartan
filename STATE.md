# STATE — Tartan New Dawn
Updated: 2026-12-16 (session checkpoint; system date)

## Status
R21 is the delivered version. R22 plus focus/original-air follow-up is unfinished and uncommitted on main (base 59eef28); do not promote its candidate until full-city offline rendered startup and portrait/landscape gameplay are verified. Current constrained SwiftShader browser runs stalled at up to 99% under memory pressure; cause not proven. The latest player optimization preserves tested walk/swing/air bone poses but its effect on full-city startup remains unverified. Full detail and test history: docs/R22_RESEARCH_QA.md, AGENTS.md, docs/AGENT_LOOP.md.

## Artifacts
| Item | Workspace | Drive ID | Notes |
|---|---|---|---|
| Delivered R21 | /home/user/tartan-new-dawn.html | Not verified for this version | SHA256 b2e479bfdf187596a10457b2992189d050aefe33a049d1f4fe9b7fc00c786a82 |
| Existing Drive game file | — | 1xTcJK4Br6e4Cx5gS3e48DEOzwpJnMPMV | Version content not verified against R21 |
| R22 candidate | /home/user/tartan/out/r22-candidate.html | none | Ignored out/; not a release, snapshot-excluded |
| Latest source | /home/user/tartan | 1u9KhQ_6f5ousFTfr9tt5zh9RZEyiCINg | Focus follow-up; excludes .git, out, node_modules; MD5 9d8c5e91e02d9ad02b1dcfd498e02d14 |
| Previous source | — | 11hC17WVpuRfogGmlsnrVM_I-PEo3ngmD | Earlier dirty tree archive before focus changes |
| Earlier checkpoint index | /home/user/tartan/STATE.md | 17TZ-W7CX8x5mW3K-gEU1w_jeQYQrUBEx | Prior copy does not list the source archive ID |
| Research/QA | /home/user/tartan/docs/R22_RESEARCH_QA.md | none | Detailed evidence and remaining risks |
| Project Drive folder | — | 1bonWKR34p22lY1wFVNcGVuQpbLEXWT_m | TARTAN-NEW-DAWN-TEAM |

## Decisions
- Preserve the delivered R21 until R22 passes the full rendered-city acceptance checks.
- Do not treat the tiny fixture, worker parcel parity, or the non-rendering full-city motor diagnostic as proof of complete gameplay.
- Respond in Persian. Continue autonomous improvement on a user '.' without changing this release gate.

## Focus update
- Q/Ctrl, the former dive touch control and Shift+J toggle focus at 0.43x for 3 real seconds, in free roam. Original procedural swing/jump/air poses resume except the curated airborne kick on attack. Ground combat stays mocap. Small-fixture browser test passed, not full-city release QA.
- Restored the exact R21 HTML after an accidental fixture-build overwrite; verified SHA-256 matches the artifact table. Always explicitly set TARTAN_OFFLINE_OUT.
- test/city-motor-diagnostic.mjs needs its prior mocap-air and jump-clip assertions replaced by independently checked original-air references.

## Latest follow-up
- Fixed focus timer using real elapsed time rather than capped frame delta; touch activation/expiry, restored speed and actual motor-launch air kick passed in small rendered fixture: test/focus-flight-browser.mjs.
- Original full Rook driver versus optimized driver: sampled swing, air and jump, 147 bone world values, max difference 0; test/aerial-legacy-browser.mjs. Reproducible guarded fixture builder: scripts/build-qa-fixture.mjs, see docs/R22_RESEARCH_QA.md.
- After fix: audit + 202 supported unit tests and 270/270 Node 22 tests pass; app and offline candidate built. Full-city rendered QA remains open.

## Evidence and open threads
- Node 22: 270/270 tests passed previously; Node 20: 202/202 supported tests. Full-city diagnostic passed with rendering disabled. Six worker/main parcel comparisons passed. Details in docs/R22_RESEARCH_QA.md.
- Investigate full-city rendered startup under constrained memory; obtain READY and real gameplay screenshots in both orientations, including Persian signs and animation. Do not claim OOM or a root cause without evidence.
- Full applied-scene worker parity remains unverified: test/offload.mjs browser target crashed.
- Complete durable source and final artifact backup to Drive; generated out/ and installed dependencies are excluded from snapshots. Do not delete files until backup is independently verified.
- Shared XP-REPORT.md: connector offers full-content replacement but no atomic append; existing entries could be lost on concurrent edits. Do not replace it under the user's append-only constraint.

## Environment
Node 22 needed for SQLite-backed test suites: npx --yes node@22 scripts/run-tests.mjs. Reinstall dependencies from package-lock.json as necessary. /tmp and out/ cannot be relied on across snapshots. No secrets recorded.
