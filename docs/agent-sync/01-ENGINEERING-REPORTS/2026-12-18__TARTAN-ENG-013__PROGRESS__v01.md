<!-- Engineering progress report, incomplete; privacy reviewed, no redactions; source SHA-256: 18cb0ea52bbe71a6e69ca91006b2cf1aaab4447cc5f2e2b6a1f00ec10d2289ad -->

# TARTAN-ENG-013 — implementation progress, NOT ACCEPTED

Status: INCOMPLETE. Implementation revision `4cde31b8fd0bfd5ffa5ec278ee82d5ce72dca19f`, based on `f2aefd8c08556631db70b8b98f3f1c576c0e7a9c`. This is engineering work, not independent QA approval. The base gameplay paths were unchanged from `3da64b396fa075bf8030135c9e9a5e2690a55dbb`.

## Architecture and root cause

Before: the input overlay creates the right touch controls, `controls.js` maps its dive hold to `focusDown`, and `summitCombat.js` invokes `focus()`. `actionHud.js` separately generated a Focus touch shortcut and had independent injected styles. `hudLayout.js` registered neither the five unique combat actions nor their lifecycle; `hudEditor.js` could not select them. Achievements crossed gameplay events, sound, toast CSS, main menu, records and save snapshots. See the earlier ENG-013 preflight for the detailed baseline map.

After this iteration: combat gameplay remains in `summitCombat.js`; its HUD remains in `actionHud.js`, with five touch combat widgets registered in `hudLayout.js`. The right touch Focus is labeled in overlay and guide, the duplicate left touch control is omitted, and the desktop Focus shortcut and Shift+J path are retained in code. The layout editor reveals the combat group, captures editing input before combat handlers, preserves visibility, supports absent combat nodes with stand-ins, and preserves drafts when switching orientation. Saved layout is replayed on combat HUD mount. `controls.css` now contains shared HUD color, typography, border and interaction tokens, though the whole visual system has not been proven coherent. No claim of full architectural separation or viewport/safe-area correctness is made.

The achievement module, achievement-only sound and toast, integrations in `main.js`, snapshot field handling, menu counts and cards, and records-panel achievement tab were removed. Existing legacy save achievement fields are not rewritten in historical slots; load ignores them. Mission and record data are retained in the code paths, and targeted tests cover a representative legacy save and night-gold medal. Full preservation of all possible legacy saves is not proven.

## Changed files

`src/game/achievements.js` (removed), `src/game/actionHud.js`, `src/game/input/controls.css`, `src/game/input/hudEditor.js`, `src/game/input/hudLayout.js`, `src/game/input/overlay.js`, `src/game/mainMenu.js`, `src/game/recordsPanel.js`, `src/game/save.js`, `src/game/summitCombat.js`, `src/main.js`, `src/screen.css`, `src/sound/tartanAudio.js`; `test/achievements.test.mjs` (removed achievement-specific tests), `test/hudEditor.test.mjs`, `test/menu.test.mjs`, `test/hud-editor-browser.mjs`, `test/legacy-save.test.mjs`. Mission night-gold regression coverage was retained in the new legacy-save test.

## Evidence

- At the implementation tree subsequently committed as `4cde31b8fd0bfd5ffa5ec278ee82d5ce72dca19f`: `npm run verify` passed; audit 0.98 (27 pass, 1 warning), unit tests 278/278. Browser harness `node test/hud-editor-browser.mjs` passed in emulated portrait, landscape and small viewports: five buttons could be selected and dragged, editing did not dispatch combat, visibility was restored, and combat dispatch resumed. This is an isolated DOM harness, not an actual full-game gameplay test. Screenshots are local ignored outputs in `out/eng013/`.
- Web and offline builds passed using existing local dependencies and generated assets; offline HTML 14.21 MiB. These were not clean-room builds. Test origin `https://example.invalid` is a non-deployment placeholder.
- `npm test` without the required origin failed at build configuration. A second run with the placeholder origin, on an earlier working tree before the last editor orientation/CSS edits, built successfully and passed several desktop gameplay checks, but failed after a browser-tab crash and a camera pointer-capture assertion (0.18 m). Cause not established; the full test did not pass. The actual game desktop screenshot was inspected; mobile/full gameplay, pause and summit-combat visual matrix remain incomplete. No physical-device testing occurred.

## Remaining work / blockers

Safe-area and off-screen behavior after all scale, resize, orientation and saved-layout transitions still need implementation and verification; editor stand-in behavior and input lifecycle need full-game testing in menu and pause contexts. Validate Shift+J and all Focus paths in live gameplay, record persistence across full save/load, scale/opacity controls, no overlap, and actual appearance on all requested viewports. Finish a clean asset-regenerated build and full browser suite, investigate the camera assertion/browser crash, and seek independent QA at the exact final revision. Do not treat this as a completed ENG-013 or fully synced source. Agent-Sync and Source-Sync remain separately PARTIAL.
