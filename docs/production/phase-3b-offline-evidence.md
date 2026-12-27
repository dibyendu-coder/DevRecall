# Phase 3B offline evidence

## Environment and installation

New runs on Windows x64 10.0.26300 with Node 26.15.1, npm 11.17.0, SQLite 3.54.1 and FTS5. The approved temporary parent, canonical scratch path, parent relationship and link status were checked before installation. The installed package lived outside the checkout and system prefix. A local npm cache supplied existing dependencies. No registry download or publication. These commands use shortened path variables for the verified directories and empty npm configuration files.

```powershell
npm.cmd run typecheck
npm.cmd run build
npm.cmd pack --ignore-scripts --json --pack-destination $trial --cache $cachePath
npm.cmd install --offline --global --prefix "$trial\consumer" "$trial\devrecall-0.1.0.tgz" --omit=dev --ignore-scripts --no-audit --no-fund --userconfig "$trial\user.npmrc" --globalconfig "$trial\global.npmrc" --cache $cachePath
tar.exe -tf "$trial\devrecall-0.1.0.tgz"
& "$trial\consumer\devrecall.cmd" --version
node "$repo\scripts\phase3b-offline.mjs" "$trial\consumer\node_modules\devrecall"
```

All exited 0. TypeScript and Vite built 128 transformed modules. Rollup removed two misplaced pure annotations from Zod comments. The private 0.1.0 tarball measured **160,748 bytes**, 541,135 unpacked and 44 entries. SHA-256 `7142E5B6A8908A8EA05C34D467960ADF042A01EC76469BB3296448B7B7B0EC08`. Installed 55 packages. The shim printed 0.1.0. No new package dependency.

The archive contained package and runtime manifests, README, LICENSE, compiled CLI including archive.js, API, contracts, Geniffy adapter, memory/{database,local,provider}.js, verification, handoff and benchmark modules, three controlled cache fixture files and web HTML, CSS and JS. Ten installed CLI, memory and web JavaScript files matched the build by SHA-256. The entry name and marker checks found no private configuration, credential markers, synthetic key canaries, private keys, sealed credential payloads or developer profile paths. The scan is targeted. It cannot establish that every possible secret format is absent.

## Mandatory demonstration

[Executable harness and input JSON](../../scripts/phase3b-offline.mjs). Two disposable Git repositories under different parents both named same. Each CLI command launched a new Node process using the installed manifest's bin target, with no tsx or source imports. HOME and USERPROFILE pointed to one empty temporary profile. The allowlisted environment excluded Geniffy credentials. Node preload guards rejected non-loopback fetch and TCP connections in CLI and API processes and recorded any attempt. The guard marker remained absent. The controlled fixture subprocess ran the existing fixed local code with a minimal environment. This is application-level network denial, not a machine firewall or network namespace. Package installation used npm offline mode.

Selected actual output below. All commands have the `devrecall` prefix. The harness substituted the returned draft IDs and exact preview digests to exercise approval on disposable synthetic inputs. This simulates the human confirmation step in a test. No live memory operation was approved. Servers used dynamically allocated loopback ports, with DEVRECALL_API_URL pointed at the selected server.

| Step | Command | Exit | Observed result |
| --- | --- | ---: | --- |
| A | `init --provider local`, `project status` | 0 | p-9e91636c3378ac694cdd, local |
| A | `doctor --check` | 0 | Credentials not required, unencrypted storage, SQLite integrity check passed, FTS5 enabled |
| A | `serve` with DEVRECALL_ALLOW_WRITES=true, then `connection` | 0 for connection | Server became available. No credential requirement. Servers were explicitly stopped between stages. |
| A | `incident incident.json`, then `get queue-001` | 0, 1 | Pending observation could not be retrieved before approval. SOURCE_NOT_FOUND |
| A | `approve <draftId> <digest>` | 0 | queue-001 stored |
| A | `verify --fixture delay --approve-tests` | 0 | Actual base, attempted change and solution runs, detailed below |
| A | `approve <draftId> <digest>` | 0 | DR-80e69400-0783-47c6-9332-4393c9d531fb stored as an engineering incident |
| A after API restart | `get queue-001`, `get <DR-id>`, `search "zero delay"`, same search with `--coverage` | 0 | Both records persisted. First hit matched the controlled incident. No overflow. |
| A | `check --fixture delay --approach "Clamp negative delays after logical OR fallback"` | 2 | Advisory BLOCK |
| A | `fixes --fixture delay` | 0 | verified, recommended true, “Use nullish fallback before clamping negative delays”, source local-cd4cbdd3db1a1de933559c37 |
| A | `handoff create handoff.json`, `approve <draftId> <digest>` | 0 | HO-26935b61-89de-4555-9a06-98c857525340 stored |
| A after read-only restart | `handoff show <HO-id>`, `resume <HO-id> --fixture delay` | 0 | Matched incident citation and actionable true |
| A | `local export`, `local import <archive>` | 0 | Private profile archive, preview contained three records. No import commit in this demonstration. |
| B | `init --provider local`, `project status` | 0 | p-9fc601362b01db629ef8 |
| B targeting A | `get <DR-id>` | 1 | PROJECT_MISMATCH |
| B on its own server | `search "zero delay"`, `handoff list` | 0 | Empty results |
| B | `get <DR-id>`, `handoff show <HO-id>` | 1 | Both SOURCE_NOT_FOUND |
| B | `fixes --fixture delay` | 4 | UNKNOWN, no fixes |

| Controlled snapshot | Exit | Passed | Failed |
| --- | ---: | ---: | ---: |
| Base | 1 | 2 | 2 |
| Failed alternative | 1 | 3 | 1 |
| Solution | 0 | 4 | 0 |

The manual queue observation tested unverified capture. The separate verified incident contains both the genuine failed approach and the tested alternative for the same controlled delay problem. Its three snapshots are the scope of the evidence. Nothing here validates a solution for an arbitrary unrelated codebase.

## Automated checks, retries and omissions

Vitest 4.1.12, Node 26.15.1. The tmp exclusion prevents discovery of a second checkout in the main README review worktree. All 13 current test files were included in the full run.

```powershell
npm.cmd test -- tests/local.test.ts tests/firewall.test.ts tests/isolation.test.ts tests/onboarding.test.ts tests/provider-security.test.ts tests/memory.test.ts --no-file-parallelism --exclude "tmp/**"
npm.cmd test -- --no-file-parallelism --exclude "tmp/**"
npm.cmd test -- tests/phase6.test.ts -t "rejects hard-linked implementation files" --exclude "tmp/**" --reporter=verbose
node scripts/phase2-smoke.mjs $pkg
& $node24.Source scripts/phase3b-offline.mjs $pkg
```

- Focused run passed 80/80 across six files including 15 local cases. Final full run passed 124 with one skip, 13 files, 193.92 seconds. The only conditional skip is Windows EPERM creating a hard link. The isolated rerun outside the sandbox passed that case. Twelve others in that invocation were filtered by name and passed in the full suite. Together 125 distinct tests passed. No known failing test remains.
- The first new test run passed 13 of 14. The malformed FTS input contained the literal indexed word OR from the fixture. The test now checks equivalence to a literal lookup separately from unmatched punctuation. An initial type error in a test assumed every import returned the commit result. The corrected assertion handles the preview/commit union. The new revision and deletion test brought the local suite to 15.
- During overlapping package runs on an earlier build, one Node 24 B-project fixes process and one Node 26 Phase 2 disabled-memory check returned null process status. The original harness did not preserve the signal or spawn error. The cause is unconfirmed. Added sanitized spawn diagnostics, retained the expected exit codes and timeouts and ran the two harnesses sequentially against the final installed tarball. Both exited 0. Phase 2 smoke confirmed disabled, unbound, scoped Geniffy missing-key, cross-API and noninteractive credential behavior with no external fetch.
- Windows Node 24.24.0 repeated the full packaged offline sequence with SQLite 3.54.1 and FTS5. Same controlled counts, BLOCK, verified recommendation, resumed handoff and second-project UNKNOWN. No outbound guard marker. This test ran the installed bin with the second Node executable. No second npm install was needed.
- No live Geniffy authorization, browser replay, macOS, Linux, minimum Node 22.12 or FTS-disabled runtime was tested. Current official runtime references and the flag requirement are in the [architecture](phase-3b-provider-architecture.md).
