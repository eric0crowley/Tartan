# 00-PROTOCOL — Protocol mirror

Maps to Drive category `00-PROTOCOL`. The TARTAN workspace and category were enumerated during the 2026-12-20 import; the source protocol category had no direct children at inspection. This index is GitHub-side operating guidance for the mirror, not a replacement for the Drive protocol.

## One-way, manual procedure

1. Confirm the canonical TARTAN Agent-Sync folder with the CEO/coordinator; verify its name, parent, owner/context, and category folders. Never use the RAGE-OF-FIGHT workspace or a game-artifact folder as a substitute.
2. Read the current manifest and append-only log. Record the exact branch and source revision. List each category in Drive; do not infer its contents from folder names.
3. For each candidate, obtain metadata and actual contents. Check project/task relevance, MIME type, modified time, source identity, and whether the complete content is available. A search result alone is not proof of document contents.
4. Review the full content for credentials, personal contact/account identifiers, private conversation, user data, business-confidential details, and sensitive screenshots. Exclude uncertain content. If a safe redaction is approved and feasible, label it conspicuously and describe the redaction; never silently edit the source.
5. Prefer text/Markdown snapshots. For a Google Doc, export/read its full text; note conversion limits. Do not import large binary evidence by default. Reference its ID/hash only if safe and approved. Do not commit raw API responses.
6. Hash source bytes/content and mirror bytes with SHA-256 where possible. Preserve exact source content when feasible. Name each immutable snapshot `YYYY-MM-DD__TASK-ID__DOCUMENT-SLUG__vNN.md`; use `GENERAL` only when the source has no assigned task ID. Preserve original filename/title in metadata.
7. If the source hash is already represented by a prior snapshot, skip it and record that result. If content changed, add the next version; never overwrite. Keep conflicts as separate source entries and flag them.
8. Update the manifest’s current state and append a log event. If source access or category inspection failed, mark `BLOCKED` or `PARTIAL`, retain unknown counts as `UNKNOWN`, and never report `SUCCESS`.
9. Review `git diff -- docs/agent-sync/`, hashes, and public safety. Commit only authorized mirror paths on the assigned branch. Do not merge, deploy, change repository visibility, or add credentials/automation without authorization.
10. At every official task handoff, include the required GitHub Agent-Sync Mirror Status section and state its commit SHA.

## Metadata block for imported snapshots

Each imported snapshot starts with a metadata block containing: original title; original Drive filename; category; project ID `TARTAN`; original Task ID (or none); original created/modified dates when available; mirror import date; source file ID and link when safe; source MIME type; source SHA-256 when obtainable; mirror SHA-256; version; sync result; and redaction status. Include a clear note if a conversion or extraction is incomplete.

## Repeatability and security

This is intentionally a manual process. No Drive API credentials, secrets, or credential-dependent GitHub workflow are configured. Before declaring the process operational, a second dry-run must show that unchanged hashes create no duplicate snapshots. If the Drive connection is unavailable, record `BLOCKED`; never claim currentness.
