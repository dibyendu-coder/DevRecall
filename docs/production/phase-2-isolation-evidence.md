# Phase 2 isolation evidence

## Verification environment

Executed on Windows x64 10.0.26300, Node.js 26.15.1, npm 11.17.0, Git for Windows 2.50.1 and Vitest 4.1.12. Base commit `e7d358d` plus uncommitted Phase 2 changes. These are new local runs. No production account, live Geniffy transport, key issuance, agent replay or provider write was used.

| Command | Observed outcome |
| --- | --- |
| `npm.cmd test -- tests/isolation.test.ts tests/firewall.test.ts --no-file-parallelism` | Exit 0, 12 isolation and 18 Phase 1B cases passed, 11.10 s. |
| `npm.cmd test -- tests/isolation.test.ts tests/handoff.test.ts --no-file-parallelism --reporter=verbose` | Exit 0, 20 passed after correcting the handoff schema. |
| `npm.cmd test -- --no-file-parallelism --reporter=verbose` | Exit 0, 10 files, 90 passed, one OS-dependent skip, 56.93 s. |
| `npm.cmd test -- tests/phase6.test.ts -t 'rejects hard-linked implementation files' --reporter=verbose` | Exit 0, selected test passed outside the restricted filesystem sandbox. The name filter excluded the other 12 cases in that file, which passed in the full run. |
| `npm.cmd run typecheck` | Exit 0 after correction. |
| `npm.cmd run build` | Exit 0. TypeScript, Vite 7.3.8 and fixture copy completed. Rollup removed two misplaced pure annotations from Zod comments. No build errors. |
| `git diff --check` | Exit 0. |

All 91 distinct automated cases passed across the full and focused runs. Counts from overlapping selections are not added together.

### Investigated outcomes

- The first type-check rejected an inferred optional undefined label in the SDK label map. An explicit string map preserves the missing legacy label and the new required project label.
- An intermediate firewall, handoff and memory run passed 41 cases and failed one. The generic ID validator accepted another valid ID in the legacy handoff schema. Parameterized exact-literal schemas now validate the bound ID, and the original negative assertion passes. Service checks remain in place.
- The full-run skip was the existing hard-link test's explicit EPERM branch during temporary link creation. The separate rerun created the link and exercised the intended rejection.
- In an initial manual npm shim check the temporary path variable was missing. The attempted directory change failed, and a subsequent Git initialization attempted to run in the source checkout. The sandbox denied Git configuration writes. The original HEAD, branch and pre-existing configuration modification time were verified. No shim ran in that attempt. The corrected check stopped on setup errors, verified the prefix, and targeted the temporary Git directory explicitly.

## Scenario coverage

| Requested cases | Test and result |
| --- | --- |
| 1–4, 11 | `tests/isolation.test.ts` initializes two worktrees named `same` with independent IDs. One path contains spaces and Japanese characters. Resolution from a nested directory, then B, then A returns alpha, beta, alpha despite conflicting inherited Git variables. |
| 5, 6, 12 | Missing profile, non-Git directory and unbound nested Git repository select nothing. Repository dotenv and a repository-local registry cannot supply a binding. Invalid JSON, duplicate keys, invalid device names, stale filesystem IDs, extra fields, duplicate roots, capabilities, IDs and space aliases fail closed. |
| 7, 8 | Fastify injection rejects missing or foreign capabilities, forged project headers and body IDs, query selectors, wrong handoff scope and forbidden demo routes. No mock transport call is needed for those refusals. SDK mocks reject foreign index labels, source metadata, canonical bodies and outgoing records. Wrong-project evidence yields incomplete UNKNOWN. |
| 9 | Real controlled execution produces a record for a synthetic receipt test. Another namespace rejects attestation and matching. The flat Node runner executes a failing and passing snapshot. A copied JSON receipt with a correct digest but foreign embedded project triggers PROJECT_MISMATCH. |
| 10 | Process/file mixing, wrong declared space, mismatched receipt service or provider, and a wrong restricted identity are rejected. In the identity test the only provider request is the mocked identity endpoint. Existing memory tests also reject missing or false limited flags. |
| 13 | Legacy canonical v1 records parse only for the original identity. Original memory, handoff, firewall and benchmark assertions exercise historical shapes and absence of project labels. No live historical record was fetched. |
| 14 | Injected transport failure yields sanitized UNKNOWN, incomplete coverage and no fixes. The next successful mock read recovers. Existing timeout, denial, rate-limit and ambiguous-write tests passed. |
| 15 | Four overlapping SDK reads with identical record and source IDs resolve to the correct independent bodies. Parallel search checks label filters. Installed API processes run concurrently on independent loopback ports. |
| 16 | `tests/firewall.test.ts` retains the six-source inspection bound, seventh-source dissent, capped and malformed results, conflicting evidence, failed reads, advisory outcomes, display and CLI exit tests. |
| 17 | Installed package, separate npm shim and three temporary Git worktrees exercised below. |

The SDK tests stub network transport. They establish which headers and labels DevRecall sends, what it accepts and how it degrades. They cannot establish real server separation, production key permissions or that a live provider returns every expected label.

## Actual package and offline installation

Used fresh directories outside the source tree, fresh empty npm configuration files and an existing offline package cache. The global-layout prefix was private to this test. No changes to global package settings or dependencies in the checkout. Variables below stand for those directories.

```powershell
npm.cmd pack --ignore-scripts --json --pack-destination $dir
# From the isolated directory with empty user.npmrc and global.npmrc
npm.cmd install --offline --global --prefix "$dir\consumer" "$dir\devrecall-0.1.0.tgz" --omit=dev --ignore-scripts --no-audit --no-fund --userconfig "$dir\user.npmrc" --globalconfig "$dir\global.npmrc" --cache $cache
# From the DevRecall checkout with TEMP and TMP redirected outside it
node scripts/phase2-smoke.mjs "$dir\consumer\node_modules\devrecall"
```

The build preceded packing. Pack, install and smoke each exited 0. npm added 55 packages. Archive `devrecall-0.1.0.tgz` contained 38 entries, 146,203 bytes compressed and 486,926 bytes unpacked. SHA-256 `0be07a26e9a601b05fe3203f357cbc340c0b34e0fb8be10904964813de2e0fba`.

| Archive location | Observed files |
| --- | --- |
| Root and dist | LICENSE, README.md, package.json, dist/package.json |
| dist/apps/api | config, main, memory, runtime, server (.js) |
| dist/apps/cli | briefing, doctor, main, memory (.js) |
| dist/packages/contracts | guidance, handoff, index, memory, project (.js) |
| dist/packages/geniffy | bindings, client, index, location, safety, service (.js) |
| dist/packages/verification | cache, fixture, guidance, receipts, repository, runner (.js) |
| Other compiled packages | benchmark/reports.js and handoff/service.js |
| dist/web | index.html, assets/index-DZS-8Jwq.js and assets/index-QjthdPVY.css |
| Reviewed runtime fixture inputs | dist/benchmarks/cache/cache.mjs, dist/benchmarks/cache/cases.mjs and dist/docs/verification/cache-discovery/candidate-1.mjs |

The tar listing also counted 38. No profile, registry, credential file, test tree, TypeScript source, development scripts or private evidence reports appeared. No installed tsx was found under the package. A scan of installed dist files found zero matches for the tested live key, private key, canary and Windows user path patterns. This is a limited marker scan. It cannot prove the absence of every possible secret.

### CLI and dashboard observations

The Windows shim resolved to the isolated consumer prefix. With a clean temporary profile in a separate Git repository, `--help` printed usage and project commands, `--version` printed 0.1.0 and doctor reported missing binding, memory settings and credentials with unverified connectivity. All exited 0. Binding sample to sample_one and reading project status both exited 0.

The repeatable smoke script used the manifest's installed JavaScript entry point and checked the shebang. Its child environment excludes existing Geniffy credentials. A synthetic repository dotenv canary was ignored. A fetch guard observed zero external attempts.

| Operation | Exit and output checked |
| --- | --- |
| Help, version, empty doctor | 0 each, no profile directory created by doctor |
| Bind A and B, then status from nested A and B | 0 each, alpha/one and beta/two |
| Doctor in A with synthetic B settings | 1, space mismatch, no canary output |
| Unbound status and API start | 1 each, unbound and startup failed |
| Bound API status on each matching port | 0 each, credentials missing |
| Get with opposite API port in each direction | 1 each, PROJECT_MISMATCH |
| Bound check without credentials | 4, UNKNOWN and MEMORY_DISABLED |
| Unbound search against running A | 1, PROJECT_UNBOUND |

A separate HTTP check started the compiled API and Vite preview with the synthetic sample binding. Simulated same-origin dashboard requests returned 200 for project identity and local receipts, 503 for connection without credentials, and 403 for foreign project reads and legacy benchmarks. A CLI request via the preview proxy returned 404. This exercised the actual proxy. Browser visual testing and native agent integration were outside this check.
