<!-- TARTAN engineering report | Source: canonical Drive Agent-Sync | version: v01
Public privacy review: full report reviewed; no redactions required; private Drive identifiers excluded from metadata.
Source SHA-256: c6900c3c6c36b960b315d888b712926144cc99d0d04d9381d1576e19389bc7cc
-->

# TARTAN-ENG-012 — Standing Agent-Sync Mirror Protocol

## Status and scope

Engineering documentation change: completed locally; GitHub mirror publication and full workspace synchronization remain pending at time of writing. This is an engineering report, not independent QA. No game source was changed.

## Revisions

- Base and reviewed revision: `3da64b396fa075bf8030135c9e9a5e2690a55dbb` on `arena/000e4f74-tartan`.
- Protocol implementation commit: `af567782971e9e4cf87e7c3646700ebe407365f8`.
- The later mirror commit is not known when this report is authored; use the Git history and final handoff to identify it.

## Changed files

- `AGENTS.md`: points future agents to the required task-completion procedure, honoring narrower task restrictions.
- `docs/agent-sync/00-PROTOCOL/README.md`: establishes task-end Drive reports, full-content privacy review, sanitized Tartan-only mirror, verification, separate source/mirror SHAs, explicit blocked/pending states, and separation of engineering versus independent QA.
- Mirror handoff adds a separate engineering report and updates the Agent-Sync manifest and log; no historic report is removed or overwritten.

## Verification and limits

- `git diff --check` and staged diff checks passed for the implementation change. Documentation-only; no game build or unit tests were run for this task.
- Relevant Drive workspace, root README and category listing were inspected; the root README is historical and its no-import statement is outdated. Prior QA-005 was read during the earlier audit and refers to older revisions.
- Prior Agent-Sync mirror was partial. Some previously mirrored historical material includes non-Tartan workspace details. It was not modified or deleted under the preservation constraint; review and an authorized remediation decision are still required. This report intentionally omits such details and private identifiers.
- Agent-Sync and Source-Sync have separate statuses. The procedure is executed by an agent during a task session; it is not a background service. Explicit read-only/no-commit/no-Drive-write task restrictions take precedence and are reported as pending.

## Remaining work

Verify the Drive report and public mirror after publication, then provide the exact mirror commit in the handoff. Workspace-wide synchronization remains partial pending privacy review of historical mirror records, root README reconciliation and verification of current eligible documents. Independent QA of game source is separate and is not claimed here.
