# Pending XP entry (not appended)

- **Agent/session:** Arena — Tartan browser QA
- **Category:** env
- **Finding:** Chromium can run in an environment missing NSS/NSPR libraries using the Linux libraries bundled with the npm package @sparticuz/chromium and an isolated LD_LIBRARY_PATH.
- **Evidence:** Chromium 158 launched; full-city screenshot `city-gameplay-probe.png`; small-fixture orientation checks passed at 768x432 and 390x844.
- **Status:** new

No XP number assigned: the shared log may change concurrently. The connector exposes full-content replacement, not atomic append, and its version check is not atomic. This draft has not been appended to XP-REPORT.md.
