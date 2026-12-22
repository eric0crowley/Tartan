# TARTAN Agent-Sync Mirror — SYNC-MANIFEST

## Current state

- Repository / branch: `eric0crowley/Tartan` / `arena/000e4f74-tartan`.
- Source: TARTAN — Agent-Sync, within My Drive / My games / Tartan. Folder ID `1RXf_K5SB7qZQG6BUxxExvUVjbff7TItu`.
- The user directed the GitHub mirror to use the QA Agent-Sync; the workspace and eight category folders were directly enumerated. The DRIVE-001 addendum reports its creation and coordinator authorization.
- Direction: Drive → GitHub, agent-executed at task completion. Status: **PARTIAL** — review reports and ENG-012 report imported; historical privacy review, Drive root README reconciliation and repeat deduplication dry-run remain outstanding. No background synchronization is configured.
- Source revision prior to this import: `01986ed8ced079c11af89384949140d219edab20`. The commit containing this import is identified by `git log` rather than a self-referential SHA.
- Times below are Drive metadata; session system clock reported 2026-12-20 UTC. Historical reports retain their own dates and claims even where later events supersede them.

## Category inventory

All eight folders were listed in this scan. The seven categories other than review had no direct children at inspection; this is not a claim about future changes. The GitHub-authored ENG-002 record is not a Drive import.

| Category | Direct Drive files found | Imported this run | Status |
|---|---:|---:|---|
| 00-PROTOCOL | 0 | 0 | Empty at inspection |
| 01-ENGINEERING-REPORTS | 1 | 1 | ENG-012 imported; prior inventory was empty |
| 02-REVIEW-REPORTS | 4 | 4 | Imported; repeat dry-run pending |
| 03-AGENT-DISCUSSION | 0 | 0 | Empty at inspection |
| 04-TASK-BOARD | 0 | 0 | Empty at inspection |
| 05-DECISIONS-HISTORY | 0 | 0 | Empty at inspection |
| 06-HANDOVERS | 0 | 0 | Empty at inspection |
| 07-EVIDENCE | 0 | 0 | Empty at inspection |

## Document registry

All source files were downloaded in full and their bytes matched Drive MD5 metadata. SHA-256 below is computed over downloaded source bytes; mirror SHA-256 includes the metadata header. Source text is preserved unchanged. Created dates were not obtained. No credentials were found by a targeted keyword scan; this is not a guarantee of absence of secrets. The user explicitly authorized publication despite other sensitivity concerns.

### TARTAN-QA-002
- Original: `TARTAN-QA-002-INDEPENDENT-REPORT.md`; Drive ID `1Il9q3ZWMVbCsZltONRrvOYq1b-jssU7W`; MIME `text/markdown`; modified `2026-12-20T19:19:38.101Z`.
- Source SHA-256: `78c4636ff81119f9949e50a4e1338c5be42f9de2325afd49431bf5f0cb57a7b8`.
- Mirror: `02-REVIEW-REPORTS/2026-12-20__TARTAN-QA-002__INDEPENDENT-REPORT__v01.md`; SHA-256 `b20d815f6b242a23833ff757b93e00a3d268bfacbffd7fe13df33f057f823d0d`; v01; imported without redaction.

### TARTAN-QA-003
- Original: `TARTAN-QA-003-INDEPENDENT-REPORT.md`; Drive ID `17Sx2CfibZClqyk3YREHf7P10KQ89VpP9`; MIME `text/markdown`; modified `2026-12-20T19:19:38.525Z`.
- Source SHA-256: `44984bc619698836b5ccf7338e94720b31bcb0e42658dc7c995bbef99f8df315`.
- Mirror: `02-REVIEW-REPORTS/2026-12-20__TARTAN-QA-003__INDEPENDENT-REPORT__v01.md`; SHA-256 `0e4b97fbd949033cf97b50fb30b69266c4de43860a271a4e63ec2444bdf6bb8a`; v01; imported without redaction.

### TARTAN-DRIVE-001
- Original: `TARTAN-DRIVE-001-DISCOVERY-REPORT.md`; Drive ID `1L8PVjTIp5w2nUteB9eUMOdOLgFFP74iu`; MIME `text/markdown`; modified `2026-12-20T19:19:38.274Z`.
- Source SHA-256: `7b12705b1050ff778c106af8879594a26325763a5c7f8eae4b1e2d9368b73e65`.
- Mirror: `02-REVIEW-REPORTS/2026-12-20__TARTAN-DRIVE-001__DISCOVERY-REPORT__v01.md`; SHA-256 `bf3068e8de18caf60ab4ed212185535e4c59970b27dc486e51d1f6ef8fd374a2`; v01; imported without redaction.

### TARTAN-QA-005
- Original: `TARTAN-QA-005-CANONICAL-AUDIT-fa.md`; Drive ID `15NEkVQLYeIg5Mu3gKDQcSYXe_q9Q6W53`; MIME `text/markdown`; modified `2026-12-20T20:05:45.410Z`.
- Source SHA-256: `70903eb6dae0060481864fe90531e12ea339db9e8995bf579e1f56292a482323`.
- Mirror: `02-REVIEW-REPORTS/2026-12-20__TARTAN-QA-005__CANONICAL-AUDIT-FA__v01.md`; SHA-256 `4485e8f511ed2b164733a5813169f3256fc4e86d095b633ebfc2a477c4b402c4`; v01; imported without redaction.

## Limitations and history

- The Drive root `README.md` has not been imported; this is not a full workspace mirror.
- Reports are evidence of what QA reported at their stated revisions, not a fresh validation of current HEAD. QA-005 itself notes its browser/gameplay test was not independently repeated and reports conflicting Node 22 verification statements.
- Earlier scaffold provenance: audit baseline `72743c7b954d032269a2c5adeaf46d8c87d865dc`; scaffold `2d50faa419a3fa5ad3fd8c8efa9dc8252ebca29a`; final ENG-002 audited revision `47135a9d201c2a38ac691a989105aa2860bc89d2`. `eda043b` recorded an incorrect scaffold SHA and `47135a9` corrected it; history was not rewritten.
- No unrelated project's workspace is a source. Drive-001 describes historical discovery and later workspace creation; historical statements should not be interpreted as the current folder state.

## TARTAN-ENG-012 — engineering report

- Public copy: `01-ENGINEERING-REPORTS/2026-12-20__TARTAN-ENG-012__AGENT-SYNC-PROTOCOL__v01.md`; version v01.
- Source SHA-256: `c6900c3c6c36b960b315d888b712926144cc99d0d04d9381d1576e19389bc7cc`; public mirror SHA-256: `0420cb0d88c646b0b6b2e44ba6288bd88eb1518c23efe2cf926fcd9c96287fbd`.
- Full source report reviewed; no content redactions necessary. Private Drive identifiers omitted from public metadata. The Drive original remains unchanged.
- Implementation commit `af567782971e9e4cf87e7c3646700ebe407365f8`; the later mirror commit is identified by Git history, not self-reference.
- Prior public snapshots were not re-published by this task. Some contain unrelated workspace details, so privacy remediation requires a separately authorized decision; no historical record was rewritten or deleted.

## Reconciliation — 2026-12-18

- Agent-Sync remains PARTIAL. Fresh listing: root README, four review reports and two engineering reports (including this report); no other direct category items. No pagination token returned.
- Earlier source checksums agree with current Drive metadata, not a fresh download of all sources. Root README is historical and contains private/unrelated details; only its Tartan-specific purpose and stale status are summarized in this report.
- Reconciliation report: `01-ENGINEERING-REPORTS/2026-12-18__TARTAN-SYNC__RECONCILIATION__v01.md`; source SHA-256 `68387a0b62daad972449a6302f305e5e5a2b866631c5f67e2018d7fd3dfc06f7`; mirror SHA-256 `dfb952b05ba2332dcc2c8ef162d921fa1188f40e631789219596ea5051c4b1c6`. Full content reviewed, no redactions needed; no private Drive identifiers added.
- Historical copies still require privacy review and remediation authorization. Source-Sync separately remains PARTIAL.

## TARTAN-ENG-011 / QA-007 — task handoff

- Agent-Sync workspace-wide: PARTIAL; historical privacy review and stale root README remain pending. Source-Sync independently PARTIAL.
- Base and tested revision `09af3371d8df359c81dc1e21a3d60b1a6e0e3876`. Both Drive originals read fully and screened before publication; no redactions required and no private Drive IDs included in the new mirror headers. Engineering and independent QA remain separate.
- `01-ENGINEERING-REPORTS/2026-12-18__TARTAN-ENG-011__GAMEPLAY-ACCEPTANCE-PLAN__v01.md`: source SHA-256 `79d960c21759c298b10a195c30b7a07bdeaa5b71b322904f4b1e56b215a8b523`; mirror SHA-256 `56a91162e4422b4339c902e1954005c218f0c090043badd69d4ee08ba0968084`.
- `02-REVIEW-REPORTS/2026-12-18__TARTAN-QA-007__INDEPENDENT-REVIEW-FA__v01.md`: source SHA-256 `8e6694fd5d6df0968905438f629ba04a600f2efa65b4b77aac2470faadb1a797`; mirror SHA-256 `99516b8b99036dacd3e6b5faffb3897dd887314e218b48663ca7da5c423564a0`.

## Offline HTML build handoff

- Source revision `e399668d02b79166833733dfb39f93d5f037dfd4`; gameplay not verified. Full report privacy-reviewed; no private identifiers added.
- Mirror `01-ENGINEERING-REPORTS/2026-12-18__TARTAN-OFFLINE-BUILD-e399668__v01.md`; source SHA-256 `43abae0c400d51524ee825343e4b6b79bba7ad5948e1edc17c1667864c6a53f5`; mirror SHA-256 `168d36356b42eccfe5fefb562d41148193abe7a793f710fab4f49c50f2dd60f1`. Agent-Sync and Source-Sync remain PARTIAL.

## Chromium setup handoff

- Source revision `804f766b77dfd0907e37630fe6779ddabd384531`; launch and WebGL2 smoke only, gameplay not tested. Full report privacy reviewed; no private identifiers added.
- Mirror `01-ENGINEERING-REPORTS/2026-12-18__TARTAN-CHROMIUM-SETUP-804f766__v01.md`; source SHA-256 `75391282f7541f553563c55556a39a7b72c2ade573210ca43b1ddf97c975353f`; mirror SHA-256 `26241c05c71bd95f8ed6a5f95bfba1b5b0122ce2676977c71852fedfc43dd848`. Agent-Sync and Source-Sync remain PARTIAL.

## Agent-Sync mirror check — b6286cf

- Drive root and all direct categories enumerated: 5 engineering and 5 review reports before this handoff; metadata MD5 matched local downloaded sources, each appeared once in existing mirror. No fresh download of all ten was performed; no new report snapshot needed apart from this handoff.
- Report `01-ENGINEERING-REPORTS/2026-12-18__TARTAN-AGENT-SYNC-CHECK-b6286cf__v01.md`; source SHA-256 `ee8225936621a3a34318f45d232048e12f4a6b60c89dd069ba70aa3f3e017a14`, mirror SHA-256 `78d47e0c7c82ef35dd9973e73565bfd95cec1dee3d442ebfcbee4dd15355c295`. Fully privacy reviewed; no redactions needed.
- Workspace remains PARTIAL: stale root README and historical privacy review/remediation pending; Source-Sync separately PARTIAL and not checked here.

## Reconciliation at b5dc848 — PARTIAL

- Direct Drive categories inspected; eleven prior reports matched Drive metadata MD5 and prior local downloads, and were already mirrored. One newly discovered historical [task board](04-TASK-BOARD/2026-12-18__TARTAN-LIVE-TASK-BOARD__v01.md) was downloaded, reviewed and mirrored after redacting a Drive ID and a local path; its claims and historical SHA are not independently verified. Source SHA-256 `81ba15abb4b029ffcc8b67fc0f9f5f6fd4b2c4acdd7702a6bf0bdd6bc6b25ceb`; mirror SHA-256 `d4f979db11c22dbfa9bc06d26ad9ad18b8a283541fe3363e62baa3ba6733bf76`.
- [Engineering check](01-ENGINEERING-REPORTS/2026-12-18__TARTAN-SYNC-CHECK-b5dc848__v01.md) source SHA-256 `351b8cb9ad98fe7238416589caa5a659baf9981e58b8113cb32071e57b62051f`; mirror SHA-256 `065dc64aa931e9911d3cf7109daebec9c4f838a06eccd9a53e8ac1a6954ec025`. Fully reviewed, no redactions.
- Agent-Sync remains PARTIAL: historical privacy review and stale root README remain unresolved. Source-Sync remains separately PARTIAL; the current `AGENTS.md` differs from the previously compared revision. No gameplay or independent QA performed.

## ENG-013 preflight — INCOMPLETE

- [Engineering preflight](01-ENGINEERING-REPORTS/2026-12-18__TARTAN-ENG-013__PREFLIGHT__v01.md) at base `41c326e771ba48f25135e725d62e28bdd3ccff3b`; privacy reviewed, no redactions. Source SHA-256 `5055388d7b0673bc790dba098a39c2d83830ea6cacbbb7ff1fcb98193747e42b`; mirror SHA-256 `d3cc443c48fc1e29a16c4112993a556eca35bd8c5b777c7e47be0dc56723d05b`.
- No gameplay changes; baseline unit tests passed. Implementation, new tests, build and visual acceptance remain pending. Agent-Sync and Source-Sync remain separately PARTIAL.

## ENG-013 implementation progress — INCOMPLETE

- Implementation revision `4cde31b8fd0bfd5ffa5ec278ee82d5ce72dca19f`; [engineering report](01-ENGINEERING-REPORTS/2026-12-18__TARTAN-ENG-013__PROGRESS__v01.md) was privacy reviewed with no redactions. Source SHA-256 `18cb0ea52bbe71a6e69ca91006b2cf1aaab4447cc5f2e2b6a1f00ec10d2289ad`; mirror SHA-256 `451037385026d0355468c382fa8a1b1aeca9ad675ef988933328e7602653ef8f`.
- Unit/audit and isolated DOM tests passed; full browser suite failed, safe-area and visual acceptance are incomplete. Agent-Sync and Source-Sync remain separately PARTIAL.

## ENG-014 engineering audit — scoped / limitations

- Audited revision `49750c0ed6f87a9ac4fd1de1662c012907bf89dd`; [read-only engineering audit](01-ENGINEERING-REPORTS/2026-12-18__TARTAN-ENG-014__ENGINEERING-AUDIT__v01.md) created in canonical Drive engineering category and verified via MD5. Entire report privacy reviewed; no redactions. Source SHA-256 `978cd9b1945c901d8519bd72511581ef8719a956283b7323a712dfcd3dce19d9`; mirror SHA-256 `5c38b78a9aa0bccdcfeeca7880dd80916851d2b468a48546608f3bf505b5870c`.
- Unit/audit passed; current CI failed with unavailable logs. Browser acceptance, current clean build, physical device and independent QA not established. Agent-Sync and Source-Sync remain separately PARTIAL; historical privacy issues and stale root README remain open.

## ENG-014 / QA-008 synchronization — PARTIAL

- Existing ENG-014 snapshot retained (tested revision `49750c0ed6f87a9ac4fd1de1662c012907bf89dd`). Independent [QA-008 report](02-REVIEW-REPORTS/2026-12-18__TARTAN-QA-008__INDEPENDENT-AUDIT-FA__v01.md): source SHA-256 `5e1b58acc33a3a249247bb072afc1ea954364bdffa3625a30ce71a2a139ed99a`, mirror SHA-256 `dd21b11847de562382e6226ab26080f9053da7581db08facfee9f701e67784d7`. Privacy review: local paths sanitized. A separately labeled note flags disputed interpretations without changing QA conclusions; original remains on Drive.
- Updated [task-board snapshot v02](04-TASK-BOARD/2026-12-18__TARTAN-LIVE-TASK-BOARD__v02.md): source SHA-256 `4e2f9587373be662c386a446f3dd0d4c1446d925b51cc65166b06b8d1e96f0b7`, mirror SHA-256 `0e028a2e4f4dab22b8b0f9bb6a735ff7b160e11170ebaed0b947bc15c8904035`; Drive identifiers redacted. Historical snapshot v01 retained; board claims attributed and may be stale.
- [Sync handoff](01-ENGINEERING-REPORTS/2026-12-18__TARTAN-QA008-ENG014__SYNC-HANDOFF__v01.md): source SHA-256 `4b45a45129059827564003fbc1e5c7d4b872270e87f2a774c0669936503fdaa4`; mirror SHA-256 `e7e60dbd221f4a9378efb05b5398c5718852fe376b2d4f8284a3cd2e7fa12760`. Privacy reviewed; no redactions. QA evidence binaries remain in Drive, not inspected or mirrored.
- Agent-Sync PARTIAL: historic privacy and stale root README unresolved. Source-Sync separately PARTIAL, no source parity or product acceptance verified.
