# Tartan rendered-city diagnostic

These scripts test a temporary extracted Tartan source checkpoint, not the empty root checkout. They expose the game object in a **QA-only** offline build; never ship that build. Prepare its dependencies and `out/pack.bin` / MP3 bank as recorded in `TARTAN-ASSESSMENT.md`. From the extracted source directory run `node /path/to/qa/prepare-rendered-city.mjs`; it writes only under the extracted source's `out/`. From this repository root set `TARTAN_QA_SOURCE` to that directory, `CHROME` to Chromium and, if needed, `LD_LIBRARY_PATH` for its libraries, then run `node qa/rendered-ground-attack.mjs` and `node qa/rendered-movement.mjs` separately. They print observed motor/animation/combat state; ground-attack probe asserts one registered hit. Slow software rendering requires generous timeouts. The preexisting full-city motor test uses no rendering, unlike these probes.

## Portrait touch and candidate fixes

`rendered-touch-portrait.mjs` needs the diagnostic build and Chromium environment above. It uses emulated touch at 390x844. In the unmodified source (65,700) lands in an empty part of the combat grid and the walk assertion fails. To test the candidate fix, apply `patch -p1 < /path/to/qa/combat-overlay-pointer-events.patch` from the extracted source root, rebuild the diagnostic HTML, and run the test from this repository. The patch only frees grid gaps, not the buttons' occupied area; a trusted strike pointerdown is not proof of a hit. `browser-title.patch` separately updates stale title assertions only, not share-metadata expectations. These are candidate changes against the archived source, not applied to the release.

## Two-orientation layout and share audit

`combat-layout-candidate.patch` supersedes `combat-overlay-pointer-events.patch`; apply exactly one to the original archived source, not both. Rebuild the QA-only HTML and run `touch-layout-audit.mjs`. It checks default-zone geometry at 390x844 and 844x390, center hit-tests, walk, and simultaneous trusted strike pointerdown while the joystick stays active. It does not prove a strike hit or validate other viewport sizes, HUD presets, safe areas, or physical hardware. It tests one page rotated in place.

`node qa/share-metadata-audit.mjs` inspects the existing `out/test` build; it intentionally exits nonzero while canonical/required share metadata is absent. It does not prescribe a domain. `browser-title.patch` updates localized expectations and makes the missing URL error explicit; it does not remove acceptance checks.

## Left-hand/custom and configured social cards

The updated `combat-layout-candidate.patch` includes the entire grid change, a side-selection rule matching `getStickZone`, an adjusted **new** left-hand preset, and a unit test. It supersedes the earlier gap-only patch. Run `touch-layout-audit.mjs --left` for the actual new preset or `--custom` for one custom orientation-specific configuration. Previously saved layouts are deliberately not rewritten; arbitrary layouts, safe insets and hardware remain unverified.

`share-metadata-candidate.patch` is independent and changes **web** builds to require `TARTAN_SITE_ORIGIN` (an explicit HTTPS origin) to prevent publishing the inherited upstream URL. Optional `TARTAN_TWITTER_HANDLE` enables a player card; otherwise it uses a large-image card without claiming an account. For a test only, build with `TARTAN_SITE_ORIGIN=https://example.invalid TARTAN_TWITTER_HANDLE=@test node scripts/build-app.mjs --test`; never publish this test origin. The localized `browser-title.patch` is independent. Full browser acceptance is not passing: the test got through static checks but timed out in the framed game on SwiftShader.
