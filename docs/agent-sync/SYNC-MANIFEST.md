# TARTAN Agent-Sync Mirror — SYNC-MANIFEST

## Project identity

- Project name: Tartan: New Dawn
- Project ID: TARTAN
- Repository: https://github.com/eric0crowley/Tartan
- Working branch inspected: `arena/000e4f74-tartan`
- Current GitHub Mirror HEAD: `316fe70d03ad11c851d440ad17eab286858f505e`
- Primary operational source: Google Drive Agent-Sync (not verified)
- Secondary mirror: `docs/agent-sync/`
- Synchronization direction: Drive → GitHub only
- Overall synchronization status: **BLOCKED — SOURCE WORKSPACE NOT VERIFIED**
- Last successful synchronization timestamp: **None; no successful source sync has occurred.**
- Last discovery attempt: 2026-12-18 UTC (time unavailable in session context)
- Audit baseline: `72743c7b954d032269a2c5adeaf46d8c87d865dc`
- Initial scaffold commit: `2d50faa419a3fa5ad3fd8c8efa9dc8252ebca29a` (scaffold commit; no Drive documents imported)
- Final audited revision: `47135a9d201c2a38ac691a989105aa2860bc89d2`
- Commit-chain correction: `eda043b` temporarily recorded an incorrect full scaffold SHA; `47135a9` corrected the reference. The original commit remains in history.

## Source workspace

- Canonical Drive folder name: **NOT VERIFIED**
- Drive folder ID / URL: **NOT VERIFIED; intentionally not substituted with another project's folder**
- Workspace verification status: **NOT VERIFIED**
- Categories accessible: **None confirmed for TARTAN Agent-Sync**
- Categories inaccessible: **All eight source categories, because their parent workspace has not been identified**
- Known access restrictions: Drive connector was available. A candidate TARTAN team folder was private and empty at inspection; this does not establish it as the Agent-Sync source. A separate source/build folder was inspected as a build-artifact folder, not as the collaboration workspace. The RAGE-OF-FIGHT Agent-Sync is unrelated and excluded.
- CEO action required: provide the canonical TARTAN Agent-Sync folder URL or ID and confirm that the folder and its category contents are the operational source.

## Category status

Counts of eligible source documents are **UNKNOWN**, not zero: no verified TARTAN source categories were available to enumerate. `Mirrored` is zero because this bootstrap imported no Drive-origin document.

| Category | Source folder identity | Eligible found | Mirrored | Skipped | Blocked | Latest mirrored document | Last sync | Status |
|---|---|---:|---:|---:|---:|---|---|---|
| 00-PROTOCOL | Not verified | UNKNOWN | 0 | UNKNOWN | UNKNOWN | None | None | BLOCKED |
| 01-ENGINEERING-REPORTS | Not verified | UNKNOWN | 0 | UNKNOWN | UNKNOWN | None | None | BLOCKED |
| 02-REVIEW-REPORTS | Not verified | UNKNOWN | 0 | UNKNOWN | UNKNOWN | None | None | BLOCKED |
| 03-AGENT-DISCUSSION | Not verified | UNKNOWN | 0 | UNKNOWN | UNKNOWN | None | None | BLOCKED |
| 04-TASK-BOARD | Not verified | UNKNOWN | 0 | UNKNOWN | UNKNOWN | None | None | BLOCKED |
| 05-DECISIONS-HISTORY | Not verified | UNKNOWN | 0 | UNKNOWN | UNKNOWN | None | None | BLOCKED |
| 06-HANDOVERS | Not verified | UNKNOWN | 0 | UNKNOWN | UNKNOWN | None | None | BLOCKED |
| 07-EVIDENCE | Not verified | UNKNOWN | 0 | UNKNOWN | UNKNOWN | None | None | BLOCKED |

## Per-document registry

No Drive documents have been imported. There are no per-document source records yet. The repository-authored TARTAN-ENG-002 report is **not** a Drive mirror and must not be counted as an imported source document.

For each future imported document, record: original title and filename; category; project ID; original Task ID if assigned; Drive file ID and source URL when safe; creation and modified dates where available; source MIME type; source SHA-256 if obtainable; mirror path and SHA-256; version number; synchronization result; redaction status and limits.

## Exceptions and unresolved items

- Canonical TARTAN Agent-Sync folder: not verified.
- Eight source category folders: not identified under a verified TARTAN workspace; inventory counts unknown.
- Candidate `TARTAN-NEW-DAWN-TEAM`: private folder, empty at inspection; not treated as the Agent-Sync source without owner confirmation.
- Candidate Tartan Source & Build folder: contains README/build artifacts; not treated as Agent-Sync.
- RAGE-OF-FIGHT Agent-Sync: unrelated project; excluded without importing its contents.
- Sensitive-file screening: no Drive source documents were imported, so no documents were screened for transfer. Screening is required before any future import.
- Failed transfers / hash mismatches / source conflicts: none attempted or observed; source inventory is blocked.
- Synchronization automation: none. No credential-dependent action or Drive API script was added.
