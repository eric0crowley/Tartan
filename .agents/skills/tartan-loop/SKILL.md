---
name: tartan-loop
description: Disciplined 6-stage analysis, research, critique, proposal, execution, and deterministic verification loop for Tartan: New Dawn.
---

# Tartan Loop Skill

Follow this loop for any non-trivial change in `/home/user/tartan`:

1. **Analyze:** Run `npm run audit -- --json` and inspect only the relevant files (just-in-time retrieval).
2. **Research:** Check official docs/source for the installed `three@0.180.0` version or current GitHub tools before guessing APIs.
3. **Critique:** Identify the highest-impact defect backed by objective evidence (exit code, byte count, or screenshot).
4. **Propose:** State one minimal scoped fix, its exact verification command, and stopping condition (max 3 retries).
5. **Execute:** Apply the edit surgically. Update `AGENTS.md` if a new repeatable pitfall is discovered.
6. **Verify:** Run `npm run test:unit && npm run audit` (plus Playwright screenshot verification for visual/UI edits). Never claim completion on an unverified change.
