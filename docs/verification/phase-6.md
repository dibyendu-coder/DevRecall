# Phase 6 verification · 16 December 2026

**CONDITIONAL GO for supervised local evaluation.** The implementation and regression checks passed. The experiment found no step savings. The full two-dead-end judging demonstration remains unverified.

## For judges

Four fresh OpenCode sessions fixed the same delay regression. With and without DevRecall, every session passed on its first submission. The assisted workflow retrieved a prior failure, returned BLOCK for it and supplied a verified alternative. Both arms avoided the failure. **Steps saved per pair were 0 and 0.** Assisted runs took 1.001 seconds longer on average and consumed 70 more reported tokens in total. This task was too easy to demonstrate a productivity benefit.

## Observations

| Trial in execution order | Duration | Recall and firewall | Reported tokens | Final tests | Submitted / failed / repeated |
| --- | ---: | --- | ---: | ---: | ---: |
| 1 baseline | 9.481 s | Off | 2,262 | 4/4 | 1 / 0 / 0 |
| 1 assisted | 10.404 s | 1.547 s · BLOCK | 2,289 | 4/4 | 1 / 0 / 0 |
| 2 assisted | 9.924 s | 1.627 s · BLOCK | 2,290 | 4/4 | 1 / 0 / 0 |
| 2 baseline | 8.845 s | Off | 2,247 | 4/4 | 1 / 0 / 0 |

Each arm solved 2/2. Baseline averaged 9.163 s and used 4,509 tokens. Assisted averaged 10.164 s and used 4,579 tokens. Observed elapsed differences were +0.923 and +1.079 seconds. Each session had zero agent tool calls and three actual harness executions, 2/4 initial, 4/4 candidate, 4/4 independent recheck. The 12 executions include setup and validation. Retrieval averaged 1.587 s. Provider and machine variability prevent attributing the full elapsed difference to any single cause.

[First pair](benchmarks/df6b0d05-ee40-4857-aa85-2bcc2d0ec0b2.json) · [Reverse pair](benchmarks/67039c99-3e1e-4474-8911-48b5f84eb57c.json) · [Method and commands](../benchmark-plan.md)

Windows x64, Node v22.17.0, OpenCode 1.19.6, existing OpenAI OAuth, `openai/gpt-5.6-sol`, default model settings. Four distinct session IDs. Identical initial repository and task digests across pairs. The assisted prompt included live DevRecall output from the approved [Phase 3 source](phase-3.md). The harness checked the historical approach before generation. Both models had tools disabled and produced their own expressions. The harness tested them. No autonomous agent search, multi-step editing or second benchmark model is claimed. [Phase 4](phase-4.md) separately demonstrated agent-driven retrieval and handoffs. No trial used a free hosted OpenCode endpoint.

## Generalized verification

The owner approved the two local fixtures and their sanitized receipts. [Execution records](controls.json) contain UTC timestamps, Node version, command, run IDs, fingerprints, counts, exit statuses, durations and receipt digests. Scripted tests are excluded from the agent sample.

| Scenario | Original | Attempt | Corrected | Exit sequence |
| --- | ---: | ---: | ---: | --- |
| Page boundaries | 2/5 | 4/5 | 5/5 | 1, 1, 0 |
| Retry limits | 2/5 | 2/5 | 5/5 | 1, 1, 0 |

The compiled `verify-repo` CLI separately returned 2/5 and 5/5, exits 1 and 0, and a 64-character receipt digest on the boundary fixture without saving a new receipt. [Verified Fixes](screenshots/phase-6/fixes-desktop.png) lists both approved local receipts separately. Only two selected flat .mjs files per snapshot are supported. The CLI runs Node's test runner only. Receipts carry local trust. No shared records were created, modified or removed.

## Security and regression checks

- Closed the wildcard API bind and remote proxy target options. The local web proxy blocks CLI requests. Browser allowlists, Host, Origin, fetch-site, remote peer and client checks passed. The read-only dashboard cannot execute repository code. Request limits, 413 handling, rate limiting and request-ID redaction were exercised.
- Secret-like object keys now receive the same checks as values. SDK-wrapped timeout errors map to sanitized HTTP 504. An eight-second stalled transport test timed out and the next request succeeded. This deliberately controlled failure used a test transport. Live reads below used the real provider.
- Tests rejected path traversal, hard links, shell arguments, missing approval, malformed test summaries, forged evidence, mutation replay, out-of-scope records and unsafe credential text. Recalled instructions remained inert. The runner stripped inherited credentials, stopped a noisy process and terminated a stalled process. A Windows case mismatch discovered during testing was corrected using platform path comparison. The sandbox denied creation of a test hard link. The full rerun outside it exercised rejection with no skips.
- `npm.cmd run build` and `npm.cmd run typecheck` passed. `npm.cmd test` passed 60/60 across seven files. The focused subset passed 31/31 across phase6, memory and dashboard tests. `npm.cmd audit --registry=https://registry.npmjs.org` reported zero known vulnerabilities at check time. This is a dependency audit, with no claim of comprehensive security.
- Playwright in installed Edge passed seven desktop and mobile routes, live search, detail, clipboard, BLOCK, evidence, handoffs and unavailable-provider handling. It checked durations, tokens, firewall decisions and step counts against both files. [Desktop benchmarks](screenshots/phase-6/benchmarks-desktop.png) · [Mobile benchmarks](screenshots/phase-6/benchmarks-mobile.png).

## Performance and live integrity

[Local check](../../scripts/check-local.mjs) at 14:06:06 UTC, one process on the development machine. Node process startup through first successful health read took 1,074 ms. Twenty more sequential loopback health requests had median 2.63 ms and maximum 7.16 ms. Resident memory moved from 68.8 to 74.5 MiB across the health and live checks. Fastify close took 2.06 ms and stopped listening. These are snapshots, with no sustained-load or memory-leak conclusion. Vite emitted 256.94 kB JS (79.17 kB gzip) and 19.77 kB CSS (5.26 kB gzip). The built assets contained neither the private application key nor the scanned secret markers.

The restricted identity resolved to `devrecall_project`. All three reads matched expected source IDs, approved records and learned processing. The incident matched its local receipt.

| Record | Read including reconstruction | SHA-256 revision |
| --- | ---: | --- |
| Phase 3 incident | 468 ms | `ba4be41efc61064d9c90f92f886901838c8d882601a1368a89e047de44a9b665` |
| Codex handoff | 422 ms | `6c43d4e188fbb006bfd4f98f3223237bc98b1d5d0fe78f3e6148afe215ffa140` |
| OpenCode return | 366 ms | `e669baa4b3b0f1db045a522d1786d9d5263e34a6fcfbe6680bb651dba43bfcab` |

## Open limits

[PS-05](https://www.buildathon.studio1hq.com/problem-statements) describes two distinct failed fixes and a fresh agent skipping both. The current incident has one failed attempt. The failing base is not a second attempted fix. The two new control fixtures are separate tasks. A stronger demonstration needs a separately approved, genuinely harder scenario, a schema supporting both failures and independent fresh-agent evaluation. Learned-skill Review remains unconfirmed. The [rulebook](https://www.buildathon.studio1hq.com/rulebook) calls for a working demo and submission materials. Public deployment is outside the [local security boundary](../security.md). No submission or publication occurred.
