# AGENTS.md — تارتن: طلوعی جدید

High-signal repository rules for coding agents working on **Tartan: New Dawn** (`تارتن: طلوعی جدید`).

## Agent-Sync completion rule (TARTAN-ENG-012)
- For each completed Tartan task, consult `docs/agent-sync/00-PROTOCOL/README.md`, inspect relevant current Drive Agent-Sync records, and carry out the documented Drive-report and sanitized GitHub-mirror handoff when authorized and available.
- Preserve task-specific restrictions, including read-only or no-commit instructions; never bypass them to synchronize. If access, authorization, privacy, or task constraints prevent a step, report it as pending or blocked rather than claim success.
- This is an agent-executed handoff, not a background service: no sync occurs without an agent session. Keep Agent-Sync and Source-Sync status separate.

## Stack & Commands
- **3D Engine:** Three.js `0.180.0`, custom procedural city (29 districts) + GLB rigged hero (`TartanHero`).
- **Bundler:** **esbuild** only (`vite build` hangs in this `1.9Gi` RAM sandbox — never run `vite build`).
- **Unit tests:** `npm run test:unit` (Node `v20.20.2` auto-skips 6 `node:sqlite` tests via `scripts/run-tests.mjs`; Node `22+` runs all 236 tests).
- **Quality gate:** `npm run audit` (or `npm run audit -- --json` for structured loop output).
- **Combined gate:** `npm run verify` (`npm run audit && npm run test:unit`).
- **Build web app:** `npm run build` (`out/build/`).
- **Build offline single-file HTML:** `npm run build:offline` (writes `out/offline/index.html` and `TARTAN_OFFLINE_OUT`, default `../tartan-new-dawn.html`; budget `<= 15 MiB`).
- **Audio synth:** `npm run sound:mp3` (48 kHz VBR MP3 via Python `soundfile`; no `ffmpeg` installed).

## Non-Negotiable Constraints
1. **Persian-first RTL UI:** All visible strings, digits, hints, and signage use **Persian (`Vazirmatn` `.woff2` only)**. Never re-introduce `@fontsource/barlow*` or legacy `.woff` assets.
2. **Low-RAM headless browser discipline:** Sandbox has `1.9Gi` RAM / `0B` swap.
   - Run Playwright with SwiftShader flags using `/opt/playwright/browsers/chromium-1243/chrome-linux64/chrome`.
   - Test **landscape** and **portrait** in separate browser launches.
   - Never run `new AudioContext().decodeAudioData()` inside the WebGL scene page under SwiftShader — test MP3 decoding in a separate blank tab.
   - If building a slim diagnostic `/tmp/*.html`, **always restore `src/world.js` and rebuild `/home/user/tartan-new-dawn.html` afterward** so the production file keeps all 29 districts.
3. **Never silence checks or edit tests to hide real regressions.** Fix the underlying bug, then re-run `npm run test:unit` and `npm run audit`.
4. **Keep `out/build/` and `/home/user/tartan-new-dawn.html` coherent:** Only commit after `audit`, `test:unit`, and builds are green.
5. **No destructive git commands** (`reset --hard`, force-push) without explicit user approval.

## Known Pitfalls (Reflexion Memory)
- `controls()` returns `{ menu: ui, ... }`, **not** `ui.pad`. Use `document.querySelector('.ink-controls .pad')`.
- `#tartan-main-menu .dl-drawer.dl-missions` has higher CSS specificity than `.dl-drawer`; keep its `max-height: 54vh` override inside `@media (max-height: 460px) and (orientation: landscape)`.
- Pause menu keyboard badges (`kbd`) must remain hidden on `@media (pointer: coarse)`.
- In Canvas2D/RTL labels combining digits, Persian words, and arrows (`↓`), prefix `\u200f` to avoid bidi inversion (`↓ متر ۲۴۰`).
- In `hudEditor.js`, keep `pauseUnderMap` (landscape) and `gripUnderJump` (portrait) chip-placement guards so editor tags never collide with adjacent rings.
- Records & achievements panel lives in `src/game/recordsPanel.js` (also fixes the old light-theme inline colors to obsidian dark-glass contrast).
- `src/game/routes/board.js` and `src/game/live.js` check `(typeof __EDGE__ !== 'undefined' && !__EDGE__) || ...` so bundled offline/client-only builds stay offline while raw Node unit tests can still mock `globalThis.fetch`.
- `assets/hero/texture_{diffuse,normal,pbr}.jpg` are already lossy JPEG sources; re-encoding WebP normal/ORM maps to lossless WebP cannot recover lost source detail.
- `out/pack.bin` is base64-inlined (`+33%`) into the offline HTML, so the effective raw pack budget is `<= 2.80 MiB` (not `3.00 MiB`).
- Check `docs/AGENT_LOOP.md` for the 6-stage operating loop and tool stack.
