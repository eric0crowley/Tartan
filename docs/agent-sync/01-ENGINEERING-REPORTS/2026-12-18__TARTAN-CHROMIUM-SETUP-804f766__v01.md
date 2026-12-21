<!-- Drive engineering report, fully privacy reviewed, no redactions required; source SHA-256: 75391282f7541f553563c55556a39a7b72c2ade573210ca43b1ddf97c975353f -->

# Tartan Chromium setup handoff

Status: headless browser installed and launch smoke verified in the current sandbox; no game test performed. No task ID was assigned.

Base and tested repository revision: `804f766b77dfd0907e37630fe6779ddabd384531`. Playwright's own browser installer failed because its download host was unreachable. As a local-only alternative, `@sparticuz/chromium@158.0.1` was installed under ignored `out/browser-runtime`, then its executable, shared libraries and SwiftShader files were placed there. No package declaration, lockfile, game source or CI was changed. Browser version is Chromium 158.0.8127.0; a Playwright launch opened a data URL and successfully obtained a WebGL2 context using software rendering. This is a launch smoke test, not proof that the game or full test suite works. This alternate binary is not Playwright's pinned browser; compatibility remains to be tested. The runtime is in an ignored generated directory and may disappear when the sandbox is recreated.

For use in this sandbox from the repository root:

```sh
export CHROME="$PWD/out/browser-runtime/chromium"
export LD_LIBRARY_PATH="$PWD/out/browser-runtime/lib:$PWD/out/browser-runtime${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
```

The binary and its libraries are local test dependencies, not Git deliverables. Agent-Sync and Source-Sync remain separately PARTIAL. The report mirror commit is recorded by Git history and the handoff.
