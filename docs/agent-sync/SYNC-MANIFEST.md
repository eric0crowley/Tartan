# TARTAN Agent-Sync Mirror — SYNC-MANIFEST

## Current state

- Repository / branch: `eric0crowley/Tartan` / `arena/000e4f74-tartan`.
- Source: TARTAN — Agent-Sync, within My Drive / My games / Tartan. Folder ID `1RXf_K5SB7qZQG6BUxxExvUVjbff7TItu`.
- The user directed the GitHub mirror to use the QA Agent-Sync; the workspace and eight category folders were directly enumerated. The DRIVE-001 addendum reports its creation and coordinator authorization.
- Direction: Drive → GitHub, manual. Status: **PARTIAL** — four review reports imported; the Drive root README was not imported, and a repeat deduplication dry-run remains outstanding. No automated synchronization is configured.
- Source revision prior to this import: `01986ed8ced079c11af89384949140d219edab20`. The commit containing this import is identified by `git log` rather than a self-referential SHA.
- Times below are Drive metadata; session system clock reported 2026-12-20 UTC. Historical reports retain their own dates and claims even where later events supersede them.

## Category inventory

All eight folders were listed in this scan. The seven categories other than review had no direct children at inspection; this is not a claim about future changes. The GitHub-authored ENG-002 record is not a Drive import.

| Category | Direct Drive files found | Imported this run | Status |
|---|---:|---:|---|
| 00-PROTOCOL | 0 | 0 | Empty at inspection |
| 01-ENGINEERING-REPORTS | 0 | 0 | Empty at inspection |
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
