# Phase 3 security and onboarding evidence

## New local runs

Windows x64, Node.js 26.15.1, npm 11.17.0, Vitest 4.1.12, installed Geniffy SDK 0.8.0. The starting production commit was `7c60775`. Only synthetic keys and disposable profiles were used. Temporary directories for package checks were created under an explicitly checked external writable root. The smoke harness validates the physical temporary parent and scratch root before initialization and cleanup.

| Command or check | Observed result |
| --- | --- |
| `npm.cmd test -- tests/onboarding.test.ts tests/provider-security.test.ts tests/firewall.test.ts tests/isolation.test.ts --no-file-parallelism --exclude "tmp/**"` | Exit 0. 49 passed in 39.29 s, including 9 onboarding, 10 provider, 18 firewall and 12 isolation cases. |
| `npm.cmd test -- --no-file-parallelism --exclude "tmp/**"` | Exit 0. Final run took 78.21 s. All 12 test files passed, 109 cases passed and one hard-link case skipped. |
| `npm.cmd test -- tests/phase6.test.ts -t 'rejects hard-linked implementation files' --exclude "tmp/**" --reporter=verbose` | Exit 0. Outside the filesystem sandbox the selected test passed. Its other 12 file cases were excluded by name and passed in the full run. |
| `npm.cmd run typecheck` | Exit 0. |
| `npm.cmd run build` | Exit 0. TypeScript, Vite and fixture copy completed. Rollup removed two unsupported pure annotations in Zod comments. |
| `git diff --check` | Passed. |

**110 distinct tests passed across the full and isolated runs.** The full run hit the existing EPERM skip while creating a test hard link. An early selection also discovered duplicate test files under the earlier README review worktree in ignored tmp. The reported runs exclude that directory and cover the production checkout's entire tests directory. No production test file was excluded.

## What the checks exercised

- `tests/onboarding.test.ts` covers disabled initialization, repeat initialization, enabling Geniffy, v1 compatibility, rejected rebinding, copied protected data and injected references, environment precedence, malicious repository configuration, replacement and removal, protection failures, stale changes, lock contention, real parallel registration subprocesses, cancellation, masked input and refusal of stale API settings.
- A test-only in-memory protection simulator supplies deterministic failures and independent project entries. A separate real Windows DPAPI check protected and recovered a synthetic value and rejected the wrong scope. No platform-specific persistence was verified elsewhere.
- `tests/provider-security.test.ts` exercises the installed SDK with replaced fetch. Cases include invalid and expired key responses, allowance and other billing restrictions, wrong space, denied permissions, rate limits, outage, negative-control identity requests, and reflection into dashboard and CLI API responses. Each simulated provider failure yielded incomplete UNKNOWN and zero fixes. A separate logger-enabled Fastify injection with a mocked 401 checked captured stdout, stderr and response for a synthetic key marker. Only the sanitized authentication code was returned.
- Existing Phase 1B and 2 regressions cover incomplete and contradictory evidence, stale or copied receipts, identical project names, wrong API ports and recovery after provider failure. Historical live replay results were not rerun.

## Final package

Built before packing. Used a fresh external prefix, empty npm configuration files and the existing offline dependency cache. Paths below stand for the verified scratch directory, cache and checkout.

```powershell
npm.cmd pack --ignore-scripts --json --pack-destination $trial --cache $cachePath
# From the checked scratch directory
npm.cmd install --offline --global --prefix "$trial\consumer" "$trial\devrecall-0.1.0.tgz" --omit=dev --ignore-scripts --no-audit --no-fund --userconfig "$trial\user.npmrc" --globalconfig "$trial\global.npmrc" --cache $cachePath
& "$trial\consumer\devrecall.cmd" --version
node "$repo\scripts\phase2-smoke.mjs" "$trial\consumer\node_modules\devrecall"
```

Pack, install, shim version and smoke exited 0. npm installed 55 packages. Final private archive `devrecall-0.1.0.tgz` contained 40 files, 153,216 compressed and 511,104 unpacked bytes. SHA-256 was `e6ad6f5df28df748c624dd564865a2ae95eb58ac035af3273553c2e4ddd13b8b`. The package includes the new CLI onboarding and credential modules. Checked tar paths for profiles, registry, keys, dotenv, npm settings, TypeScript, tests and development scripts. Scanned corresponding installed package files for live-key patterns, private key markers, synthetic canaries, Windows user paths and persisted envelope values. Zero matches. This is a bounded marker scan.

| Isolated installed executable | Result |
| --- | --- |
| Help, version, empty doctor | Exit 0. Version 0.1.0. No profile created by the empty check. |
| Existing A/B bindings and two servers | Status 0 on matching ports, foreign gets 1 in both directions, missing-key check 4 and UNKNOWN. |
| Unbound commands and mismatched process settings | Exit 1. No project inheritance. |
| Repeated init with none, status and doctor | Exit 0. Memory disabled. Search exited 1. |
| Local provider selection, key argument, piped input | Exit 1. Unsupported provider or unsafe input refused. |
| Interrupted init with Geniffy | Noninteractive configure exited 1, project status retained the binding. Doctor with --check exited 1 for missing credentials. |
| Windows interactive npm shim | Hidden synthetic set and replace each completed after one Enter. Offline doctor selected Windows DPAPI both times. Removal succeeded, then doctor reported missing. Escape cancelled a subsequent entry with exit 1 and no saved key. No synthetic input appeared in captured terminal output. |

The first interactive build required another Enter after saving. Pausing the terminal read synchronously and releasing the stdin handle fixed this in the repacked executable. One intermediate test launcher exited before the CLI because a shell guard read an unset exit code for an existing folder. The corrected check validates the actual Git marker before launching. The automated smoke guard recorded zero attempted external fetches.

## Live evidence

No authorized pair of independent disposable Geniffy credentials was available. Scope probes, subscription errors and provider outages were simulated. The [read-only verification plan](phase-3-live-verification-plan.md) remains a release prerequisite.
