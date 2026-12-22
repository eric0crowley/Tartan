<!-- Incomplete engineering preflight; public-safety reviewed; no redactions; source SHA-256: 5055388d7b0673bc790dba098a39c2d83830ea6cacbbb7ff1fcb98193747e42b -->

# TARTAN-ENG-013 — preflight and architecture audit (incomplete)

Status: INCOMPLETE. No gameplay source has been changed. This is an engineering preflight, not the requested implementation or independent QA approval. Base revision inspected and tested: `41c326e771ba48f25135e725d62e28bdd3ccff3b` on `arena/000e4f74-tartan`. `git diff 3da64b..41c326e -- src test package.json` was empty: those gameplay, test and package paths did not change from the supplied baseline. Outside the mirror, `AGENTS.md` changed. Existing untracked deliverables were left untouched.

## Before: responsibility and root causes

- `controls.js`, `input/overlay.js`, `input/pointers.js` and `input/gamepad.js` map input and present the primary controls. The held `dive` channel produces `focusDown`, while `dive` is returned as false. The guide and touch button still describe this as diving. Q and Ctrl also use that channel; blindly relabeling only the touch button would leave misleading keyboard guidance.
- `summitCombat.js` owns combat state and `focus()`. It consumes `input.focusDown`, and supplies the same focus handler to `actionHud.js` as `onDive`. The combat HUD generates six buttons from a shared shortcut list for both desktop and touch. Removing its duplicate touch Focus must not inadvertently remove the desktop shortcut or Shift+J handling.
- `input/hudLayout.js` owns a fixed registry, layout normalization and profile operations; `main.js` persists orientation profiles under `hudLayout`. The registry does not include the six buttons produced in `actionHud.js`. Its CSS applicator skips missing elements and there is no obvious late-mount replay at that call site. `hudEditor.js` binds only registry entries, constructs phantoms for three other absent combat elements, and forces selected visibility changes when opened; lifecycle and restoration need explicit tests. Its drag clamp uses a fixed viewport margin, not measured safe-area insets; scale changes and orientation changes also need bounds validation.
- `controls.css` styles primary controls, while `actionHud.js` injects separate combat CSS; `hudEditor.js` injects editor and layout rules. Shared tokens, consistent state treatment and conflict-free cascade are not yet implemented.
- `achievements.js` owns unlocks, counters and toasts; `main.js` calls it from progression events and invokes achievement audio. `mainMenu.js` and `recordsPanel.js` render achievement information. `save.js` reads and writes achievement fields alongside unrelated progress. These boundaries must be separated carefully so old saves and mission, photo, race, combo and speed data are preserved.

## Target separation and implementation work still required

1. Keep combat rules in `summitCombat.js`; define a shared HUD visual foundation and stable widget metadata independent of gameplay. Route all Focus inputs into the same action, while keeping Shift+J and unrelated actions intact.
2. Register the five remaining touch combat controls and replay persisted orientation layouts on mount. Restore the exact previous visibility after editor use. Test editor invocation from menu and pause, pointer capture, resizing, opacity, safe areas, small screens and joystick catch-zone behavior.
3. Remove achievement-specific runtime integrations, audio, display, persistence and tests; rewrite the records panels around existing statistics. Explicitly exercise legacy saves without touching unrelated data.
4. Run the requested automated and clean-build checks and inspect actual screenshots for every required viewport and state, including summit combat. Document any failure, not just passes.

## Evidence and limitations

- `npm run test:unit`: PASS, 280/280 on Node 22.22.3 at the unchanged base revision. This is baseline evidence only; it does not verify the requested new behavior.
- No audit, clean build, full `npm test`, browser capture, gameplay or physical-device test was performed in this preflight. No visual screenshots exist. No five-control editability, Focus deduplication, achievement removal or legacy migration is claimed.
- No implementation files or new tests have been changed. Full architecture rework, preservation tests and all specified visual verification remain outstanding. Agent-Sync and Source-Sync remain separately PARTIAL; this report does not change either assessment.
