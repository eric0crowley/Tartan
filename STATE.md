# Historical Workspace Checkpoint — Tartan: New Dawn

> **Historical note, superseded for current Git state.** This document was carried forward from an earlier workspace/Drive checkpoint and described R21/R22 and a different Git base. Its artifact paths, commit assumptions, and completion status do not describe the current checkout. See `AUTONOMOUS_DEVELOPMENT_STATE.md` for current verified branch and test results. Historical QA notes below are retained as leads only, not current proof.

## Current verified checkout (2026-12-18 UTC)

- Repository: `eric0crowley/Tartan`, public.
- Active branch: `arena/2c40a94d-tartan`.
- HEAD: `ad134ff1574eceda9b81f5e7bccc788bdec3c53d` (`Publish complete Tartan game snapshot`), based on `72c927ef590088ca6f00a4b46426ca8402c3887b` (`Initial commit`).
- The base tree had only `README.md`; the active snapshot commits the full game source. The `main` branch still points to the base. Do not mistake the old source-only workspace/Drive statements below for the current Git tree.
- `npm run audit`: 27 pass, 1 warning, 0 fail; `npm run test:unit`: 276 pass; standard web build passed. Full `npm test` still fails in the browser stage after a tab crash; the course expert pilot still fails to complete its route. See `AUTONOMOUS_DEVELOPMENT_STATE.md` for exact reproduction commands and current findings.
- The owner has explicitly authorized public distribution of project assets. This is an owner attestation; independent legal review is not represented. Upstream `earthtojake/swing` MIT attribution is retained.

## Historical QA checkpoint (2026-12-16)

The following statements described an older R21/R22 workspace and are preserved as historical context, not current release evidence:

- The earlier checkpoint recorded a difficulty launching full-city rendered tests under constrained SwiftShader memory. Cause was not established.
- A small rendered fixture and sampled aerial poses were verified in that earlier task; those checks did not establish full-city gameplay or release readiness.
- Earlier Drive artifacts and source snapshots were inventoried in `docs/SOURCE-ARCHIVE-INVENTORY-fa.md`. The comparison does not establish that one Drive archive is canonical for the current branch.
- The old HTML deliverable, prior R21 hash, R22 candidate paths, and Drive file identifiers were tied to a different workspace and are intentionally not treated as current artifacts.

## Preserved engineering decisions

- Keep original game architecture and project identity; no engine migration or generic replacement.
- Do not lower test acceptance windows or remove failing assertions to get a pass.
- Treat smoke tests, small fixtures, unit tests, screenshots, and software rendering as limited evidence; do not overclaim full gameplay or device performance.
- Keep generated `out/` and Drive archives ignored. Do not overwrite or delete Drive files.
