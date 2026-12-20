<!--
Drive mirror snapshot: TARTAN-DRIVE-001-DISCOVERY-REPORT.md
Project: TARTAN | Task: TARTAN-DRIVE-001 | Category: 02-REVIEW-REPORTS
Drive file ID: 1L8PVjTIp5w2nUteB9eUMOdOLgFFP74iu | MIME: text/markdown
Source modified: 2026-12-20T19:19:38.274Z | Imported: 2026-12-20 UTC
Source SHA-256: 7b12705b1050ff778c106af8879594a26325763a5c7f8eae4b1e2d9368b73e65
Version: v01 | Status: imported | Redaction: none
The text below is the unmodified Drive document; its findings and timestamps are historical claims.
-->

# TARTAN-DRIVE-001 — DISCOVERY OF CANONICAL PROJECT WORKSPACE

**Agent role:** Independent QA & Documentation Agent (read-only discovery)
**Task ID:** `TARTAN-DRIVE-001`
**Date:** 2026-12-19 (session)
**Scope:** Google Drive only. GitHub inspected only for comparison (not modified).
**GitHub (for comparison):** `eric0crowley/Tartan` @ `arena/000e4f74-tartan`, `docs/agent-sync/` — 8 empty category dirs, status **BLOCKED**, no imported documents.

**Method:** Direct Drive API enumeration (`search_files` / `list_files` / `get_file`). Every folder ID, file ID, parent, and timestamp below was read directly from Drive metadata — not inferred from names.

---

## 1. Drive Folder Hierarchy and IDs

Drive root (`My Drive`, id `0ACmSdQ2tsbUeUk9PVA`) contains (relevant items):

```
My Drive  (0ACmSdQ2tsbUeUk9PVA)
├── My games  (1bNpHqmBKpVMx_M2pgJplLGEVsi9Vn1qP)
│   ├── Sarbaz Sefr — Victor (2026-12-20)  (15Jrxj4F0g0Zge3rpznUzKJW5rIKx0CH1)        [different game]
│   ├── my spider game  (1GbR5anYFHLStEJkplbCfYpXezxpD_8Pd)                            [different game]
│   └── خشم نبرد / Rage of Fight  (1QekVylmPxQIpWdFm_KNeYbBkYG5UtofQ)
│       └── RAGE-OF-FIGHT — Agent-Sync  (11keIhkBnyD4EPb0Tnj468dMPklYJwf_9)  ⛔ EXCLUDED
│           ├── 01-ENGINEERING-REPORTS  (1Iuivx3CkmAqhoc7RVV-KuNxJmiOxKfxL) ⛔ EXCLUDED
│           └── 02-REVIEW-REPORTS  (1rKTzIhhOS4v8TWj5bkVe4IV9R_l6fS-a)      ⛔ EXCLUDED
├── Tartan — Source & Build (Latest 2026-12-19)  (1I1uGmZZEmvIP8YmuRS7gCrBm5LbtyCBN)  [ARTIFACT FOLDER]
│   ├── README.md
│   ├── tartan-source-latest.zip  (1djdKAhV3A4TKjBgKE-WtEdNcFGknxIJu, 78.3 MB)
│   ├── Tartan - Game (offline build).html  (1LRFrltna3ckbODkB2vi8slT6ToYaPlK3, 14.9 MB)
│   └── Tartan - New Dawn (offline).html  (1NmwAaVQpggSBWpoakMB1lJ1t9_9Co68f, 14.9 MB)
├── Tartan-Final-Single-File.html  (1e7vjx65T8EYQ0WwArzLd5iJhg3Wj0JBF, 14.9 MB)        [root, build artifact]
├── Tartan-Final-Web-Build.zip  (1rQAJEGpYqCmaWmSIDFrYWGIOLPX_TYNX, 9.9 MB)            [root, build artifact]
├── AI Agent Skills  (1E9_pycVU0rq0eyQZ8e7QJ8RqZr958GYS)                               [GENERIC toolkit, not TARTAN]
├── FarhangLex-source-parts-private  (1NQ8kFW48zGljqmmU43lBob-7n0figAm0)               [DIFFERENT project]
├── My apps / my vpn / Home.Workout.apks / VPN.apk / درس های مهم این ترم                [UNRELATED personal]
└── (TARTAN-NEW-DAWN-TEAM  (1bonWKR34p22lY1wFVNcGVuQpbLEXWT_m)  → TRASHED, see §3)
```

**Key facts established by search:**
- `name contains 'TARTAN Agent-Sync'` (trashed=false) → **0 results.**
- `SYNC-MANIFEST`, `DECISIONS-HISTORY`, `HANDOVERS`, `QA Reports` (trashed=false) → **0 results.**
- `01-ENGINEERING-REPORTS` → 1 result, parent = RAGE-OF-FIGHT — Agent-Sync (excluded).
- `02-REVIEW-REPORTS` → 1 result, parent = RAGE-OF-FIGHT — Agent-Sync (excluded).
- `Tartan: New Dawn` → only the offline HTML build file, not a workspace.

**Conclusion of hierarchy scan:** The Agent-Sync 8-category taxonomy (`00-PROTOCOL` … `07-EVIDENCE`) exists in this Drive **only** under RAGE-OF-FIGHT. **No TARTAN-owned Agent-Sync workspace exists.**

---

## 2. Candidate Canonical Workspace

| Candidate | ID | Verdict |
|---|---|---|
| **TARTAN-NEW-DAWN-TEAM** | `1bonWKR34p22lY1wFVNcGVuQpbLEXWT_m` | **Strongest (but weak) candidate** — project team folder; now **TRASHED**; held TARTAN-specific QA/assessment/state/source files. Not a verified Agent-Sync workspace. |
| **Tartan — Source & Build (Latest 2026-12-19)** | `1I1uGmZZEmvIP8YmuRS7gCrBm5LbtyCBN` | Artifact/build folder only (source zip + offline HTML builds + README). No collaboration taxonomy. |
| RAGE-OF-FIGHT — Agent-Sync | `11keIhkBnyD4EPb0Tnj468dMPklYJwf_9` | **EXCLUDED** per task instruction (unrelated project). |
| AI Agent Skills | `1E9_pycVU0rq0eyQZ8e7QJ8RqZr958GYS` | Generic agent-skills toolkit (MESSAGES.md, STATE.md, SKILL.md, "Rage of Fight r157 Audit", arena-agent-mode). Not TARTAN-specific. |
| FarhangLex-source-parts-private | `1NQ8kFW48zGljqmmU43lBob-7n0figAm0` | Different project (FarhangLex). Excluded. |

**Assessment of the strongest candidate (TARTAN-NEW-DAWN-TEAM):**
- *Why it is a candidate:* its name is the TARTAN project team folder, and its (trashed) children are TARTAN-specific records (see §4).
- *What supports it:* 40 TARTAN-named files (assessments, QA toolkits, STATE snapshots, source checkpoints) resolve under this folder's ID.
- *What is missing:* it is **in the trash**; its children are **all trashed** (a live listing returns 0 items); it has **no Agent-Sync 8-category structure**; and prior audits already flagged it as "private, empty at inspection, not automatically authoritative."
- *Competing candidates:* None legitimate. The only real Agent-Sync taxonomy belongs to RAGE-OF-FIGHT (excluded). The Source & Build folder is build artifacts only.
- *CEO confirmation required:* **YES.** No folder can be declared canonical from this evidence.

---

## 3. Documentation Inventory

**A. Live artifact folder — `Tartan — Source & Build (Latest 2026-12-19)`** (`1I1uGmZZ…`, created 2026-12-19T18:42:45Z):
- `README.md` — describes contents + QA status (authored 2026-12-19).
- `tartan-source-latest.zip` (`1djdKAhV…`, 78.3 MB, created 2026-12-19T18:43:27Z).
- `Tartan - Game (offline build).html` (`1LRFrltn…`, 14.9 MB).
- `Tartan - New Dawn (offline).html` (`1NmwAaVQ…`, 14.9 MB, created 2026-12-20T12:54:38Z).
- *Classification:* current build/source artifacts; **not** collaboration or Agent-Sync content. Appears **current** (Dec 19–20).

**B. Root-level build artifacts:** `Tartan-Final-Single-File.html` (`1e7vjx65…`, 14.9 MB, 2026-12-20T14:31), `Tartan-Final-Web-Build.zip` (`1rQAJEGp…`, 9.9 MB, 2026-12-20T14:28). Same game build, different packaging. **Current**, but not documentation/collaboration.

**C. Trashed TARTAN materials — `TARTAN-NEW-DAWN-TEAM`** (`1bonWKR34…`, trashed): 40 TARTAN-named files (all trashed), including:
- `TARTAN-ASSESSMENT.md` (`12o3O8Cocf…` / `1xj7bGKJSG…` / `1JMQ_nmwjx…` variants),
- `TARTAN-QA-INPUT-TOOLS.tar.gz` (`1SruerDN…` / `1sirbRwm…` / `1_T5BsdE…`),
- `STATE-tartan-*-share-2026-12-18.md`, `STATE-tartan-checkpoint-2026-12-16-index.md`,
- `Tartan-static-edition-reviewed{,-v2,-v3,-v4}.zip`,
- `tartan-*-source-checkpoint-2026-12-16.tar.gz`, `tartan-focus-source-checkpoint-2026-12-16.tar.gz`, `tartan-r22-source-checkpoint-2026-12-16.tar.gz`,
- `TARTAN-ASSESSMENT-{layout,portrait-touch,left-custom,input-combat}-share-2026-12-18.md`.
- *Classification:* historical QA/assessment/state/source snapshots. **Outdated/duplicate variants**, all **trashed** (not a live workspace).

**D. RAGE-OF-FIGHT — Agent-Sync** (`11keIhkBn…`) — **EXCLUDED.** Contains `01-ENGINEERING-REPORTS` (`1Iuivx3C…`) with files such as `ENG-RPT-20261220-04-infra01-agent-sync-mirror-4b198a0.md`, `ENG-RPT-20261220-03-eng02-pause-and-toggle-emote-373e4d6.md`, `ENG-RPT-20261220-02-eng01-touch-targets-94ae5f6.md`, `ENG-RPT-20261220-01-baseline-audit-c888484.md`, `XP-ENTRY-ENG-LEAD-01-20261220.md`, and `02-REVIEW-REPORTS` (`1rKTzIhh…`). These are RAGE-OF-FIGHT engineering/QA records — **not TARTAN**, do not use.

**E. AI Agent Skills** (`1E9_pycVU…`) — generic toolkit (START-HERE.md, SKILL.md, MESSAGES.md, XP-REPORT.md, "Rage of Fight r157 Audit", "arena-agent-mode", "prompt-engineering-for-vibecoders"). Not TARTAN project documentation.

---

## 4. Historical Engineering and QA Report Inventory

- **TARTAN-specific engineering/QA reports in a live TARTAN workspace:** **NONE.** No TARTAN `ENG-RPT-*`, `QA-RPT-*`, task record, handoff, or decision file exists outside the trashed team folder.
- **Trashed TARTAN records** (under `TARTAN-NEW-DAWN-TEAM`): assessments (`TARTAN-ASSESSMENT*.md`), QA toolkits (`TARTAN-QA-INPUT-TOOLS.tar.gz`), and multiple `STATE-tartan-*.md` snapshots — these are the only TARTAN historical engineering/QA artifacts discoverable, and they are deleted.
- **Agent-sync engineering reports that DO exist** are all under RAGE-OF-FIGHT (excluded): `ENG-RPT-20261220-01..04` and `XP-ENTRY-ENG-LEAD-01`. Notably `ENG-RPT-20261220-04-infra01-agent-sync-mirror` shows agent-sync→GitHub mirroring *is* being practiced in this account — but for RAGE-OF-FIGHT, not TARTAN.

---

## 5. Existing Synchronization Records

- **Drive → GitHub sync for TARTAN: NONE.** No TARTAN document has been imported into the GitHub `docs/agent-sync/` mirror; the mirror remains **BLOCKED** with 8 empty categories and no per-document registry entries.
- **Sync scaffolding present:** GitHub `docs/agent-sync/SYNC-MANIFEST.md` and `SYNC-LOG.md` exist as BLOCKED scaffolds (verified in prior QA-002/003 audits) — these are *mirror-side* records, not Drive-side sync history.
- No `SYNC-MANIFEST` or `SYNC-LOG` file exists in Drive for TARTAN.

---

## 6. Conflicts, Duplicates, and Ambiguous Sources

- **Ambiguous source risk:** The search lead `My Drive / My Games / Tartan` does **not resolve** — `My games` contains no `Tartan` subfolder (only Sarbaz Sefr, my spider game, and Rage of Fight). Anyone following the literal lead would find nothing.
- **Name-collision trap:** `01-ENGINEERING-REPORTS` / `02-REVIEW-REPORTS` folders exist and look like an Agent-Sync taxonomy, but they belong to RAGE-OF-FIGHT. Easy to misattribute; explicitly excluded.
- **Duplicates:** Multiple `TARTAN-ASSESSMENT*.md` and `STATE-tartan-*.md` variants (trashed) — conflicting/duplicate historical snapshots, no clear "current" one.
- **Trash ambiguity:** All TARTAN project material lives in trash; a naive (non-trashed) listing shows almost no TARTAN documentation, which could falsely suggest "no TARTAN docs at all."
- **Outdated builds:** Three near-identical offline builds (`Tartan - Game`, `Tartan - New Dawn`, `Tartan-Final-Single-File`) with slightly different timestamps/sizes — version ambiguity.

---

## 7. Recommended Next Steps

1. **Do not declare any folder canonical yet.** Confirm with the CEO which (if any) Drive location is the operational TARTAN source of truth.
2. If `TARTAN-NEW-DAWN-TEAM` was the intended workspace, the CEO must decide whether to **restore** it from trash (note: its children are also trashed) and promote it to the canonical, structured Agent-Sync workspace.
3. If a **new** canonical workspace is desired, create the 8-category Agent-Sync taxonomy (`00-PROTOCOL` … `07-EVIDENCE`) under a clearly TARTAN-named parent, distinct from RAGE-OF-FIGHT.
4. Treat `Tartan — Source & Build` strictly as a build-artifact folder; do **not** mirror it as collaboration docs.
5. Once a canonical workspace + CEO confirmation exist, re-run the GitHub sync scaffold (currently BLOCKED) with real content, per the existing `docs/agent-sync/00-PROTOCOL` procedure.

---

## 8. Explicit Items Requiring CEO Approval

- **A. Canonical workspace identity:** Is `TARTAN-NEW-DAWN-TEAM` (trashed) the intended source, or should a new TARTAN Agent-Sync workspace be created? **CEO must decide.**
- **B. Restore-from-trash:** Restoring `TARTAN-NEW-DAWN-TEAM` and its children changes Drive state — **out of scope for this read-only task; CEO/authorized action required.**
- **C. Which historical artifact is "current":** Among the trashed `TARTAN-ASSESSMENT*` / `STATE-tartan-*` duplicates, which (if any) should become the baseline? **CEO must designate.**
- **D. RAGE-OF-FIGHT boundary:** Confirm RAGE-OF-FIGHT — Agent-Sync remains excluded and its `ENG-RPT-*` / `02-REVIEW-REPORTS` are never imported as TARTAN.
- **E. Sync authorization:** No Drive→GitHub import may begin until a confirmed canonical workspace exists and the public-safety screening in `00-PROTOCOL` is applied.

---

## Final Section

- **Task ID:** `TARTAN-DRIVE-001`
- **Final status:** **PARTIALLY FOUND**
  - *Rationale:* TARTAN project materials exist (an artifact/build folder + 40 trashed TARTAN files under the trashed `TARTAN-NEW-DAWN-TEAM` team folder), but **no canonical TARTAN Agent-Sync collaboration workspace** with the expected 8-category taxonomy is present. The only Agent-Sync taxonomy in Drive belongs to RAGE-OF-FIGHT (excluded). Therefore the canonical workspace is **not verified**, and CEO confirmation is required before any sync.
- **Candidate workspace:** `TARTAN-NEW-DAWN-TEAM` (`1bonWKR34p22lY1wFVNcGVuQpbLEXWT_m`) — **trashed, weak candidate**; plus artifact folder `Tartan — Source & Build (Latest 2026-12-19)` (`1I1uGmZZEmvIP8YmuRS7gCrBm5LbtyCBN`). Neither is a verified canonical workspace.
- **Evidence summary:**
  - Live Drive scan (root + `My games` + targeted searches) shows zero TARTAN Agent-Sync taxonomy folders.
  - `TARTAN Agent-Sync`, `SYNC-MANIFEST`, `DECISIONS-HISTORY`, `HANDOVERS`, `QA Reports` → 0 live results.
  - `01-ENGINEERING-REPORTS` / `02-REVIEW-REPORTS` → only under RAGE-OF-FIGHT (excluded).
  - 40 trashed TARTAN files under `TARTAN-NEW-DAWN-TEAM`; artifact folder + 2 root builds present and current.
  - GitHub `docs/agent-sync/` mirror = BLOCKED, no imported docs.
- **Blockers:**
  - No live, structured TARTAN collaboration workspace exists in Drive.
  - The only TARTAN project folder is in the trash.
  - CEO has not confirmed any canonical source.
- **Recommended next action:** **Pause.** Present this report to the CEO/Coordinator for a decision on (1) canonical workspace identity, (2) whether to restore `TARTAN-NEW-DAWN-TEAM`, and (3) which historical artifact is baseline. Do **not** begin any Drive→GitHub synchronization until those are resolved. Await CEO/Coordinator review; take no further action.

*Report produced read-only for the discovery phase. The creation action described in the Addendum below was performed later under explicit CEO/Coordinator authorization, after this report was issued.*

---

## Addendum — Canonical TARTAN Agent-Sync Workspace CREATED (CEO-Authorized)

**Date of action:** 2026-12-19 (post-report, under explicit CEO/Coordinator authorization via the "create-new" decision).

**Transition note:** The discovery report above was issued read-only. After issuance, the CEO/Coordinator directed creation of a new canonical TARTAN Agent-Sync workspace (the "create-new" option), explicitly lifting the read-only constraint for this action. The folders below were created by this agent under that authorization. No other state changes (restore, delete, share, import) were performed, and Drive→GitHub sync remains BLOCKED.

**Created structure** (parent at My Drive root, owner `eric0crowley2@gmail.com`):

| Folder | ID | Link |
|---|---|---|
| **TARTAN — Agent-Sync** (parent) | `1RXf_K5SB7qZQG6BUxxExvUVjbff7TItu` | https://drive.google.com/drive/folders/1RXf_K5SB7qZQG6BUxxExvUVjbff7TItu |
| 00-PROTOCOL | `1OxB4ugPfVXr7cBB9GlixNmtSv8EGB8DD` | https://drive.google.com/drive/folders/1OxB4ugPfVXr7cBB9GlixNmtSv8EGB8DD |
| 01-ENGINEERING-REPORTS | `1ktVWkQ-cd9LH4jhH1DS8up_q9Kn72G0E` | https://drive.google.com/drive/folders/1ktVWkQ-cd9LH4jhH1DS8up_q9Kn72G0E |
| 02-REVIEW-REPORTS | `1_4u3cMOsxYRr42yLJ_EKL8jUnsGL3cF6` | https://drive.google.com/drive/folders/1_4u3cMOsxYRr42yLJ_EKL8jUnsGL3cF6 |
| 03-AGENT-DISCUSSION | `1qz8SfC1EjTaVbaOcmO4VWK5qMm4CCVsU` | https://drive.google.com/drive/folders/1qz8SfC1EjTaVbaOcmO4VWK5qMm4CCVsU |
| 04-TASK-BOARD | `1EoikSZ6IsRCFtkx3q_uUQClc-R2ddyIC` | https://drive.google.com/drive/folders/1EoikSZ6IsRCFtkx3q_uUQClc-R2ddyIC |
| 05-DECISIONS-HISTORY | `1mhQc_CyXmiHn3YeDwgeLyATBo4-mCa6T` | https://drive.google.com/drive/folders/1mhQc_CyXmiHn3YeDwgeLyATBo4-mCa6T |
| 06-HANDOVERS | `1lxroQG1hHIn6SwLNGgZ4kq_7k8VBtnx9` | https://drive.google.com/drive/folders/1lxroQG1hHIn6SwLNGgZ4kq_7k8VBtnx9 |
| 07-EVIDENCE | `1FurrH3SkY5rVDOIFW90c6lXFzkqAHEIb` | https://drive.google.com/drive/folders/1FurrH3SkY5rVDOIFW90c6lXFzkqAHEIb |
| README.md (canonical marker) | `1JRNWGRF1UQx-6NCWGszJ--kEenh4chGP` | https://docs.google.com/document/d/1JRNWGRF1UQx-6NCWGszJ--kEenh4chGP/edit?usp=drivesdk |

**Verification:** `list_files` on the parent returned exactly 8 category folders (correct numeric order, all parented to `1RXf_K5SB7qZQG6BUxxExvUVjbff7TItu`); `README.md` created (1436 bytes, `text/markdown`). All categories empty pending authorized sync.

**Updated disposition:** With this creation, the canonical TARTAN Agent-Sync workspace **now exists and is identified**. The earlier "PARTIALLY FOUND" status reflected the discovery phase only. The workspace is created but **empty**; Drive→GitHub sync remains **BLOCKED** until the CEO authorizes import of the QA reports and other records.

**Next step (awaiting CEO authorization):** Populate categories and mirror to GitHub `docs/agent-sync/` per `00-PROTOCOL`. Candidate first imports: TARTAN-QA-002, TARTAN-QA-003, TARTAN-DRIVE-001 into `02-REVIEW-REPORTS`.
