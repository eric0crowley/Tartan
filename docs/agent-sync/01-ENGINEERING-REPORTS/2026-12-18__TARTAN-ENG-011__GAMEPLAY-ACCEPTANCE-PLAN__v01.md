<!-- Engineering report; canonical Drive source; version v01. Full content reviewed: Tartan-only; no redactions required. Source SHA-256: 79d960c21759c298b10a195c30b7a07bdeaa5b71b322904f4b1e56b215a8b523 -->

# TARTAN-ENG-011 — Gameplay test environment and acceptance plan

**Status:** preparation and feasibility complete; gameplay acceptance NOT RUN; implementation of the plan awaits CEO approval. Engineering report, not independent QA.

## 1. Revision, scope and prior QA

- Reviewed branch head and selected future test revision: `09af3371d8df359c81dc1e21a3d60b1a6e0e3876`. The exact clean-archive build and unit tests below were run on this revision. Between audited `3da64b396fa075bf8030135c9e9a5e2690a55dbb` and this head, `git diff --name-status` lists only `AGENTS.md` and `docs/agent-sync/**`; no game source, build scripts, dependencies, tests, assets or CI files changed. Game-source content is therefore identical to the earlier revision; the full tested Git revision remains 09af337.
- Canonical QA-007 was read in full. It independently reports a generated-asset clean pipeline at 3da64b and 212 passing tests under unsupported Node 20, with the reduced suite and generated mocap caveats. QA-007 reports earlier SwiftShader/camera instability from historical documentation, not a reproduced current failure here. Our Node 22 results below are a separate run and do not prove gameplay. QA-006 previously could not launch Chromium.
- No gameplay feature, test harness, dependency declaration, or CI workflow was changed by this task. The subsequent documentation-only report commit is distinct from the tested revision.

## 2. Architecture and testability

`index.html` loads `src/main.js` and `src/screen.css`; the browser game uses Three.js/WebGL2, application modules under `src/game`, `src/player` and `src/world`, and a dedicated workshop worker. `scripts/build-app.mjs` uses esbuild and sharp to create `out/build/`; `scripts/serve.mjs` serves it through the same Worker handler used by the application. A plain static server is not equivalent. `scripts/build-offline.mjs` produces a separate self-contained HTML product. `TARTAN_SITE_ORIGIN` is required; `https://example.invalid` is a non-production metadata value.

Git ignores `out/`, so a fresh checkout lacks runtime build inputs. The reproducible asset order is procedural rig `out/scans/Carla.glb`; 55-slot animation bank `out/mocap.bin` from tracked `assets/source/animations/tartan.zip` and the Python FBX parser; `npm run pack` creates `out/pack.bin` from game assets and animation; `npm run sound:mp3` synthesizes `out/sound/rooftops.mp3` and `crossings.mp3` using Python numpy, soundfile/libsndfile with MP3 encoding. Build scripts use these outputs; no copying old generated outputs is required. Asset licensing/provenance beyond their tracked location and generator scripts was not independently audited.

Existing `test:unit` is Node's unit suite; `test/browser.mjs` uses `playwright-core` against real browser contexts, desktop keyboard/mouse and emulated touch, screenshots and page/console/request/HTTP/crash listeners. It already exercises loading, some navigation, camera/movement, jump, grip and pause; coverage of end-to-end mission completion and combat interactions is not established by an executed test. `test/course.mjs`, `test/race.mjs` and other capture/replay scripts offer extra diagnostic coverage but are not a substitute for an unmodified user-facing full gameplay run. Do not rely on internal hooks as the sole acceptance oracle.

CI `.github/workflows/verify.yml` currently installs Node 22/Python 3.11, regenerates assets, builds web/offline, audits and runs units; it does not run the browser gate. Latest observed GitHub Actions run for 09af337 (50676461500) has conclusion failure; jobs detail unavailable from the attempted API query, so cause is unknown. Do not change CI during this task.

## 3. Observed clean-build experiment

From a fresh `git archive` extraction of 09af337 in a new temporary directory (no previous out/, assets, node_modules or Python venv copied): Node 22.22.3, npm 10.9.8, Python 3.11.2; `npm ci --no-audit --no-fund` installed 44 packages. A direct `TARTAN_SITE_ORIGIN=https://example.invalid npm run build` failed immediately because `out/pack.bin` was missing, as expected. After a new venv and asset pipeline, procedural rig, mocap, pack, MP3, web build and offline build succeeded; offline output 14.22 MiB. Audit: 27 pass, 1 maintainability warning, 0 fail. Unit: 280 pass, 0 fail, 0 skipped. Installed Python versions numpy 2.4.6, soundfile 0.14.0, libsndfile 1.2.2. These Python packages are unpinned in CI: successful clean build is demonstrated for this environment, not proof of bit-for-bit reproducibility or future package availability.

Browser test build succeeded with `node scripts/build-app.mjs --test`; `node test/browser.mjs --local --minimal` exited 1 before launching because Playwright's Chromium headless-shell executable was absent. No interaction, screenshots, touch emulation or gameplay ran. `playwright-core` lock resolved 1.66.0; no system Chromium was found on PATH. Install a compatible browser and OS libraries in an approved environment; sandbox outbound host restrictions may prevent Playwright's browser download. A Playwright browser is distinct from its npm library. WebGL2 support, permissions for pointer lock, audio context and sufficient memory must be verified on the target machine. SwiftShader is used by the existing harness and is not proof of native-GPU behavior; compare with a real GPU separately after approval.

## 4. Reproducible commands (current functionality, not a new test suite)

Run in a fresh checkout of the selected SHA with Node >=22.5 (22.22.3 used), npm, Python 3.11/venv and access to npm/PyPI. Check asset licenses and resource capacity before use. The test origin below is not for deployment.

```sh
git rev-parse HEAD                         # must equal 09af3371d8df359c81dc1e21a3d60b1a6e0e3876
node --version; npm --version; python3 --version
npm ci --no-audit --no-fund
python3 -m venv .venv
.venv/bin/python -m pip install numpy==2.4.6 soundfile==0.14.0
export PATH="$PWD/.venv/bin:$PATH"
export TARTAN_SITE_ORIGIN=https://example.invalid
export TARTAN_OFFLINE_OUT="$PWD/out/eng011-offline.html"
node scripts/make-procedural-rig.mjs
python3 scripts/export-rodin-mocap.py
npm run pack
npm run sound:mp3
npm run build
npm run build:offline
npm run audit
npm run test:unit
node scripts/build-app.mjs --test
node test/browser.mjs --local --minimal   # desktop smoke; requires compatible Chromium
node test/browser.mjs --local --touch     # emulated touch; requires compatible Chromium
```

Install the matching browser on an unrestricted approved workstation, e.g. `npx playwright-core install chromium`; install platform libraries per that tool's diagnostic. If using an existing compatible Chromium, set `CHROME=/absolute/path/to/chromium`; browser compatibility still needs verification. For manual desktop testing run `npm run preview -- --port 4173` in a second terminal and browse `http://127.0.0.1:4173/` on that same machine; this serves out/build with the Worker handler. For remote devices, use an approved reachable origin and appropriate secure-context hosting, not the device's localhost. Browser commands above are existing smoke checks, not the unimplemented full acceptance gate. `npm test` also builds a test target and runs the existing browser suite; it requires generated assets and browser first.

## 5. Proposed acceptance architecture — approval required

Use the locked existing Playwright Core library and existing Worker-backed local server, running against an unmodified production-like web build. Separate isolated desktop (e.g. 1280×720) and mobile emulated touch contexts (portrait and landscape, declared viewport/device scale and touch capability). Fresh storage per scenario, fixed viewport/browser version, asset manifest and input sequence; do not suppress console errors, crashes or failed requests. Screen labels and DOM state are primary oracles, plus screenshots/video and observable movement/camera changes; use bounded waits for UI states, no blind success on timeout. Mark blocked or inconclusive when an oracle or route is unavailable, never mark pass by skipping. Instrumentation must not alter shipped gameplay; any capture-only hooks belong in a separately labelled diagnostic run. Existing harness installs observation hooks for WebGL/audio, so document their effects and compare an uninstrumented manual run.

Plan layers: (A) deterministic asset and unit gate, (B) existing browser smoke desktop/touch with complete diagnostics, (C) full user-path mission and combat acceptance in real browser, (D) manual visual/audio/game-feel review and physical device checks. On failure capture first failing step, preserve evidence and distinguish app failure, environment failure and unknown. Only propose CI integration after the plan and implementation receive separate approval.

## 6. Acceptance scenarios and objective oracles

Desktop, fresh profile: (1) load app and wait for completed loading/menu, WebGL canvas nonblank and no page crash/errors; (2) start through visible menu and verify city/canvas/HUD; (3) WASD move in clear area and verify sustained position/view displacement, release and verify stop; (4) Space jump shows ascent then landing; (5) hold/release E near suitable anchor, verify visible tether and changed traversal, record unavailable anchor as inconclusive; (6) mouse look/pointer lock rotates view and stays stable at rest; (7) X/J/K and available combat UI at summit: confirm intended animations/input response and any enabled sparring interaction; do not assert disabled enemy drones exist; (8) P/Escape pause opens dialog and simulation freezes, resume and verify it advances; (9) from mission menu start `first_drop` (five checkpoints), record initial objective and each visible progress increment; (10) traverse all five checkpoints and require the actual completion/result screen with mission identity and success, not merely starting a mission. If physically unreachable or time-boxed, classify BLOCKED/FAIL with last checkpoint and evidence, never completed. If game exposes failure terminal state, capture it separately as a failure-state observation, not a successful completion. (11) Record all console errors, unhandled exceptions, failed requests, unexpected HTTP >=400 and browser crashes; investigate each, including deliberate test-generated negative requests separately rather than hiding them.

Emulated touch, separate fresh profile: repeat load/start/city and mission from UI; use touch stick for move/release, jump button, grip hold/drag/release and camera touch gesture; verify movement and visual outcomes rather than only pressed CSS; use visible combat controls where present, otherwise record unavailable without inventing controls; pause/resume with HUD; attempt same five-checkpoint completion with progress/result oracle. Repeat key control layout and navigation in portrait and landscape, verify no overlapping or inaccessible controls. Emulation does not establish physical multi-touch, latency, thermal behavior or native mobile-browser compatibility. A separate human-run physical Android/iOS browser matrix must record device/OS/browser/GPU and actual touch results; no physical device was tested here.

## 7. Evidence and reporting

For each run store Git SHA and clean/dirty status, lockfile and generated-input hashes, OS/CPU/GPU, Node/Python/browser versions, viewport, emulation versus physical hardware, commands/exit codes and build logs. Preserve timestamped screenshots at menu/city/jump/web/pause/each objective/result and video or Playwright trace if enabled by the future approved harness; save console/page errors, failed requests, response status/URLs with sensitive values redacted, browser crash and WebGL context loss. Store large artifacts outside Git under controlled access; publish only reviewed Tartan-only summaries. Every failure: preconditions, numbered input steps, expected versus actual, exact step and timestamp, reproducibility count, evidence references and limitations. Report separately unit, build, automated-browser, human gameplay, touch emulation and physical-device outcomes. This task collected no gameplay evidence.

## 8. Estimate, risks and next decision

Rough estimate after approval: environment/browser provisioning 0.5–1 day; reliable desktop/touch observability and scenario automation 2–4 days; mission/combat acceptance and stabilization 2–4 days; manual/physical device pass 1–2 days plus device availability. Total 5.5–11 engineer-days, not including defect fixes, procurement or CI changes. Validate estimates after first browser run.

Risks: unavailable browser download or Linux libraries; software rendering instability and pointer lock differences; nondeterministic physics/timing; silent coverage differences under Node 20; unpinned Python transitive dependencies; missing audio/animation inputs without regeneration; weakly observable mission progress; previously reported SwiftShader/camera instability; external asset provenance; current CI failure cause unknown. QA-007 reports old guide issues that require separate reconciliation; do not assume a gameplay defect from an old report alone. Human visual/audio feel and physical hardware cannot be inferred from unit/build results.

**Decision requested:** approve or revise this plan before building any new test infrastructure. Agent-Sync and Source-Sync workspace-wide remain separately PARTIAL; this report's mirror commit is identified in the handoff and Git history.
