<!-- Drive engineering report, full privacy review complete; no redactions required. Source SHA-256: 43abae0c400d51524ee825343e4b6b79bba7ad5948e1edc17c1667864c6a53f5 -->

# Tartan offline HTML build handoff

Status: build completed; gameplay not verified. No task ID was assigned.

Source revision: `e399668d02b79166833733dfb39f93d5f037dfd4`, local and remote branch head at build start. A clean Git archive was used with freshly installed Node dependencies and a new Python virtual environment; generated rig, animation, scene pack and MP3 audio were built before `npm run build:offline`. Node 22.22.3, Python 3.11, numpy 2.4.6 and soundfile 0.14.0 were used. Offline build succeeded at 14.22 MiB.

Deliverable: `deliverables/tartan-offline-e399668.html` (local download artifact, not committed); SHA-256 `bd9d5ab22fee5409c8290cf19fbfcd4b31d8175b25e33b10ba039e00a6f59ba5`. Existing deliverables were not modified. No game source was changed. The artifact is intended for user testing, not a release.

No browser, gameplay, physical-device, unit or audit test was performed for this build. Earlier ENG-011 browser test was blocked by missing Chromium; use a modern WebGL2-capable browser and report any load or interaction failures. Agent-Sync and Source-Sync remain separately PARTIAL; the documentation-only mirror commit is recorded in Git history and the handoff.
