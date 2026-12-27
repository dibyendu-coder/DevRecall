# Phase 1A · Package verification

## Artifact and archive manifest

`devrecall-0.1.0.tgz` was created by `npm.cmd pack --json --pack-destination <artifact> --foreground-scripts`. Its prepack hook ran the full build successfully. npm reported **116,565 bytes compressed**, **383,444 bytes unpacked**, **36 entries** and zero bundled dependencies. Archive SHA-256 is `bc0f1be5bb589fbdcfcafdef2b77827423fd360d9596e3daa91ac6982aebfc4a`.

The list below groups every entry from `tar -tf` under the common `package/` prefix.

| Directory | Exact filenames |
| --- | --- |
| Archive root | LICENSE, README.md, package.json |
| dist | package.json |
| dist/apps/api | config.js, main.js, memory.js, runtime.js, server.js |
| dist/apps/cli | briefing.js, doctor.js, main.js, memory.js |
| dist/packages/benchmark | reports.js |
| dist/packages/contracts | guidance.js, handoff.js, index.js, memory.js |
| dist/packages/geniffy | client.js, index.js, location.js, safety.js, service.js |
| dist/packages/handoff | service.js |
| dist/packages/verification | cache.js, fixture.js, guidance.js, receipts.js, repository.js, runner.js |
| dist/benchmarks/cache | cache.mjs, cases.mjs |
| dist/docs/verification/cache-discovery | candidate-1.mjs |
| dist/web | index.html |
| dist/web/assets | index-BDzUsPxz.js, index-QjthdPVY.css |

The root manifest points `devrecall` to `dist/apps/cli/main.js`. The archived entry begins with `#!/usr/bin/env node`. TypeScript emits the manifest the CLI imports for its version and Node requirement. npm creates the executable shim during installation. The inspected archive contains no developer config, environment files, tsx, raw logs, screenshots, benchmark JSON or provider read-backs. The three cache files are synthetic executable fixtures checked by pinned digests. An `rg -l` scan for credential markers, private-key headers, a synthetic credential canary and Windows user-directory strings returned exit 1 with zero matches. This is a targeted scan of this archive.

## Installation

Windows x64, OS build 26300, Node 26.15.1 and npm 11.17.0. A first offline attempt stopped with ENOTCACHED for Commander. A registry retry using empty npm configuration files and a new cache installed 55 packages into a disposable prefix. A second install from that cache, in a separate workspace outside the DevRecall checkout, also installed 55 packages and exited 0.

```powershell
npm.cmd pack --json --pack-destination <artifact-dir> --foreground-scripts
npm.cmd install --global --prefix <isolated-prefix> <artifact-dir>/devrecall-0.1.0.tgz --omit=dev --ignore-scripts --no-audit --no-fund --userconfig <empty-user-npmrc> --globalconfig <empty-global-npmrc> --registry https://registry.npmjs.org/
# Add --offline for the second install from the populated scratch cache.
```

The prefix uses npm's global shim layout inside a disposable directory. The developer's actual global npm installation was untouched. The consumer used production dependencies from the isolated prefix, with no installed tsx. In a freshly initialized Git repository outside the DevRecall checkout, PowerShell resolved `devrecall.cmd` to the separate prefix. The smoke test set USERPROFILE to a new directory, cleared DEVRECALL and Geniffy environment overrides used by the CLI, cleared NODE_PATH, and installed a fetch guard for the local checks. The subject repository contained a synthetic `.env` to detect accidental working-directory config loading.

| Invocation | Result |
| --- | --- |
| `devrecall.cmd --help` | Exit 0. Printed `Usage: devrecall [options] [command]`, doctor and all previous commands. |
| `devrecall.cmd --version` | Exit 0. Printed `0.1.0`. |
| `devrecall.cmd doctor` with empty profile and synthetic repository `.env` | Exit 0. Reported missing configuration and credentials. No `.devrecall` directory was created. |
| Doctor with synthetic process or profile credential | Both exit 0. Reported presence and unverified connectivity. Neither printed the canary value. |
| Doctor with a directory in place of the profile file | Exit 1. Reported configuration unreadable, credential availability unknown and an access-check hint. |
| Compiled cache verifier imported from the installed module | Exit 0. Counts in pass/fail/exit order were `[3,4,1]`, `[3,4,1]`, `[4,3,1]`, `[7,0,0]`. No approval service or provider was invoked. |

Observed empty-profile output:

```text
Node.js: 26.15.1 (compatible, requires >=22.12)
DevRecall memory configuration: missing
Geniffy credentials: missing
For shared memory, set GENIFFY_SPACE=devrecall_project and supply a restricted key through a private environment or user app.env file.
Geniffy connectivity: unverified (offline check)
```

The test proves Windows npm shim startup and the offline Phase 1A commands. The archive retains compiled server and web assets for development of the installed service. Package publication and Unix execution remain unverified.
