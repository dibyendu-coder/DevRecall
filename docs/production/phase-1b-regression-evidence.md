# Phase 1B · Regression and installation evidence

Executed on Windows x64, Node 26.15.1, npm 11.17.0, Vitest 4.1.12 and Vite 7.3.8. The project uses Geniffy SDK 0.8.0. The runs used a temporary user profile, synthetic credentials only where needed and stubbed provider transport. No Geniffy write or live verification occurred.

## Seven-source regression

Before application edits, an offline probe created the controlled delay fixture, assigned seven unique record/source pairs, changed the seventh solution and matching run approach, and validated all seven through MemoryRecord. It simulated learned processing and matching receipts. The same request and ranking were used after the change.

| Observation | Original | Corrected |
| --- | --- | --- |
| Ranked hits / inspected / truncated | 7 / 6 / true | 7 / 6 / true |
| Bounded outcome | BLOCK | WARN |
| Recommended fixes | 6 | 0 |
| First finding's alternative | “Use nullish fallback before clamping negative delays” | Absent |
| Control evaluation of all seven | WARN, conflict true | WARN, conflict true |
| Probe exit for expected WARN and no endorsements | 1 | 0 |

The separate Vitest regression exercises the SDK with mocked responses, including the configured application label, scope, metadata and original text. It checks every finding and fix. Against an isolated archive of the original firewall at `d2624ad`, the selected test failed with expected WARN and received BLOCK, exit 1. The corrected focused suite passed that same case. The original Phase 1A worktree was preserved.

```powershell
npm.cmd test -- tests/firewall.test.ts -t "withholds every strong decision" --reporter=verbose
npm.cmd test -- tests/firewall.test.ts tests/guidance.test.ts tests/memory.test.ts tests/dashboard.test.ts tests/handoff.test.ts --no-file-parallelism
npm.cmd test -- --no-file-parallelism
npm.cmd test -- tests/phase6.test.ts -t "rejects hard-linked implementation files" --reporter=verbose
npm.cmd run typecheck
npm.cmd run build
```

| Check | Exit | Actual result |
| --- | --- | --- |
| Focused firewall, guidance, memory, dashboard and handoff tests | 0 | 5 files passed, 56 tests passed in 16.79 s. |
| Full serial regression | 0 | 9 files passed, 78 tests passed, 1 skipped in 44.91 s. |
| Hard-link rerun with Windows permission to create the temporary link | 0 | 1 selected test passed. 12 other cases filtered by name. The sandbox skips this test on EPERM. All 79 distinct cases passed across runs. |
| TypeScript | 0 | Final tsc --noEmit emitted no diagnostics. The first pass caught TS2339 for failures on the unavailable response. That response now supplies an empty failures array and its sanitized reason. |
| Production build | 0 | tsc, Vite and fixture staging completed. Vite transformed 32 modules and emitted HTML, CSS and JS. |
| API, CLI and dashboard contract tests | 0 | HTTP 200 with WARN for check/advise and UNKNOWN for incomplete fixes/context without a proposal. CLI check JSON exited 3 and fixes Markdown exited 4. Static React rendering showed incomplete coverage and historical fixes, with no verified alternative. |

The [18 new cases](../../tests/firewall.test.ts) cover the hidden seventh contradiction, overflow without a match, contradictions at positions 1, 3 and 6, equivalent successes, cross-record success/failure overlap, related retries, stale revision/dependencies/environment, missing receipts, duplicate hits, provider saturation, malformed and conflicting mappings, nonterminal processing, mismatched/partial source reads, timeout, empty search and client outputs. Existing tests cover disabled providers, real deadline handling on a stalled test transport, scope rejection and fixture execution. A provider-flagged clash at position seven retains its citation in Markdown and rendered dashboard output.

## Cost

The original and final decision pipelines ran in the same process with the installed SDK, synthetic Response objects, canonical source parsing, matching simulated receipts and seven ranked hits. Alternating order, 20 warm-ups and 100 timed samples per version. The clock was performance.now(). Values are local observations, rounded to three decimals. No live latency estimate can be inferred.

| Measurement per seven-hit request | Original | Corrected |
| --- | ---: | ---: |
| SDK transport calls | 20 | 20 |
| Source reconstructions | 6 | 6 |
| Median elapsed ms | 6.458 | 6.667 |
| 95th percentile ms | 9.038 | 10.360 |

Each normal request uses one scoped identity check plus search, then up to six concurrent source reads with identity, metadata and text. An empty search measured two transport calls. Two duplicate hits or twenty copies of one source measured five calls. The text guard checks a cloned response before the SDK can follow a continuation. Waiting for all bounded reads retains valid evidence but may take longer than aborting the decision on the first error. There are no new retries or search pages. Network duration and ranking under real provider load remain unverified.

## Phase 1A package smoke

The prepack build ran successfully. An initial attempt to parse combined npm and build output as JSON failed on build progress text. The archive listing was inspected directly. After the final explicit production build, the following separate pack step produced clean metadata. Placeholder paths refer to disposable locations, including a new external prefix outside the source checkout.

```powershell
npm.cmd pack --json --ignore-scripts --pack-destination <scratch>
npm.cmd install --offline --global --prefix <external-prefix> <scratch>/devrecall-0.1.0.tgz --omit=dev --ignore-scripts --no-audit --no-fund --userconfig <empty-user-config> --globalconfig <empty-global-config>
```

Both commands exited 0. The private archive contained 36 entries, 118,201 compressed bytes and 389,435 unpacked bytes. SHA-256 was `25674a59414c3d0e86cd0fc46cdcb4995e6e703b888a19c9b16b1053de004405`. npm installed 55 packages from the populated scratch cache. The shim resolved to the fresh prefix. Tests ran in an unrelated Git repository with a space in its path, an empty DevRecall profile, cleared provider environment variables, a fetch guard and a synthetic repository .env canary.

```text
--help exit 0
Usage: devrecall [options] [command]
--version exit 0
0.1.0
doctor exit 0
Node.js: 26.15.1 (compatible, requires >=22.12)
DevRecall memory configuration: missing
Geniffy credentials: missing
For shared memory, set GENIFFY_SPACE=devrecall_project and supply a restricted key through a private environment or user app.env file.
Geniffy connectivity: unverified (offline check)
```

Doctor left the profile empty. A synthetic process credential was detected and withheld from output. The installed cache verifier exited 0 with pass/fail/exit triples [3,4,1], [3,4,1], [4,3,1] and [7,0,0]. The actual user npm prefix and private credentials were outside the tested installation.
