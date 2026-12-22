<!-- TARTAN-only handoff; privacy reviewed, no redactions. Source SHA-256 4b45a45129059827564003fbc1e5c7d4b872270e87f2a774c0669936503fdaa4. -->

# TARTAN Agent-Sync — ENG-014 and QA-008 handoff

Scope: mirror the independent engineering and QA reports, separately, at tested game revision `49750c0ed6f87a9ac4fd1de1662c012907bf89dd`. No source, test, asset or build changes; no new product tests performed in this sync.

- ENG-014 engineering report is already mirrored in `docs/agent-sync/01-ENGINEERING-REPORTS/2026-12-18__TARTAN-ENG-014__ENGINEERING-AUDIT__v01.md`, source SHA-256 `978cd9b1945c901d8519bd72511581ef8719a956283b7323a712dfcd3dce19d9`; existing mirror commit `804066716907e2b4bbd0c83ceda09b6b5bf7c348`.
- QA-008 original was retrieved from `02-REVIEW-REPORTS` and its bytes matched Drive MD5 `6f9c6c018dccd44c85463b10ba8dc781`; source SHA-256 `5e1b58acc33a3a249247bb072afc1ea954364bdffa3625a30ce71a2a139ed99a`. It is an independent report, not a claim of QA approval. Mirror copy replaces local filesystem paths; original is unchanged. QA describes a startup stall in a memory-constrained sandbox; cause and behavior on physical hardware are not confirmed.
- Some QA claims merit separate clarification: drone combat is intentionally disabled but summit sparring is implemented; the test runner prints skipped file names on older Node; removal of achievements was explicitly requested for ENG-013; Vite config is not necessarily the supported esbuild product. These are separate engineering notes, not edits of QA findings.
- The latest task board was retrieved and checked against Drive MD5 `3a2668187e4250628bf535c563043f4b`; a separate historical snapshot may be mirrored with Drive identifiers removed. Claims are attributed to its author, not verified. Evidence screenshot and log remain on Drive; they were listed but not inspected or mirrored in this sync.
- GitHub mirror paths and final commit are established by the mirror commit and Git history, which cannot embed its own SHA. Verify the remote commit and content before announcing completion.

**Agent-Sync: PARTIAL**: historical privacy remediation and stale Drive root README remain unresolved; evidence binaries not reviewed here. **Source-Sync: PARTIAL**: source parity/current independent acceptance not verified in this synchronization. This sync is not a gameplay acceptance or implementation task.
