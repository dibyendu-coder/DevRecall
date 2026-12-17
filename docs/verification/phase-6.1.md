# Phase 6.1 · Manual Review checkpoint

**CONDITIONAL GO for local evaluation. The full PS-05 demonstration remains open.** [Official compliance matrix](ps05-compliance.md).

## Discovery

The coordinator received a 2,124-character scoped briefing. Targeted search returned the delay incident and both existing handoffs. The cache task, base, seven tests and evaluation criteria were frozen before the investigator ran. The SHA-256 hashes, UTC times, exit codes and individual test results are in [discovery.json](cache-discovery/discovery.json). See the [protocol](../../benchmarks/cache/protocol.md), [fixture](../../benchmarks/cache/cache.mjs) and [tests](../../benchmarks/cache/cases.mjs).

A fresh isolated OpenCode session investigated the synthetic asynchronous cache from the supplied source and tests. It used OpenCode 1.19.6 with the existing OAuth model openai/gpt-5.6-sol. The agent proposed the code in its response. The coordinator reviewed it, changed only cache.mjs in a clean directory, and ran Node v22.17.0 with `node --test --test-reporter=tap cases.mjs`. The agent reported 3,499 tokens for the proposal.

| Execution | Passed | Failed | Exit | Duration |
| --- | ---: | ---: | ---: | ---: |
| Original source | 3 | 4 | 1 | 334 ms |
| First OpenCode submission | 7 | 0 | 0 | 324 ms |

The original could rejoin an invalidated request, and stale completion could affect publication or cleanup. The [submitted fix](cache-discovery/candidate-1.mjs) tracks per-key generations and checks request identity before publishing or clearing. A detached caller still receives its original result. The tests cover successful and rejected old loads, generation overlap, cacheable undefined, retry and independent keys. They do not measure long-lived generation metadata for unbounded distinct keys.

**Observed failed approaches: zero.** Four failed base cases reflect one initial state. No seed contains two genuine failed submissions for this task. Persisting the passing evidence requires a human-approved representation that supports zero failed attempts. The current strict verified engineering record expects one failed candidate between the base and solution. Directly creating a note outside that schema would bypass the registry's evidence checks.

## Checkpoint

Build and type checking passed. The focused suite passed 31/31 and the full suite passed 60/60. Edge passed all seven routes on desktop and mobile. A final run matched both rendered cache pass counts and exit codes to the discovery file and rechecked both original benchmark pairs.

The [sanitized incident preview](cache-discovery/incident-preview.json) is a proposed content record. It has a fresh identifier, an empty failed-approaches list, both observed revisions, test evidence, provenance and handoff. It has not been approved or submitted. A compatible DevRecall wire representation and exact final write preview are still required.

- Live cache persistence, learned state, independent Codex retrieval and receiving-agent fix execution are pending. No new Geniffy write was made. The cache had zero historical dead ends available to skip.
- Cache comparison has zero paired trials so far. Tokens and execution times above belong to discovery only. The dashboard shows the cache investigation alongside the original paired benchmark. The original measured result remains zero steps saved.
- The supervised agent configurations share the existing restricted application credential. Private profile presence was checked without reading credentials into output. No additional key is required for one participant.
- The restricted project Review read returned HTTP 200 with `review_first=false`, `waiting=3`, `drafts=0`. Waiting items can predate enabling Review. This response does not identify an eligible pending skill.
- Human checkpoint: open [Skills → Review](https://geniffy.com/app/skills/review), select the memory for **devrecall_project** and turn on **Approve everything first**. If the dashboard shows only personal memory, stop and report that the team space cannot be selected. Report the selected space and switch state only. Re-read the scoped API afterward. For the end-to-end gate, identify a new project skill held as a draft, confirm it is absent from the receiving agent's live skills, inspect its evidence, choose recipients, approve it in the UI, then check the next fresh session. [Review documentation](https://docs.geniffy.com/recall/review).
- Session handoff (local only): discovery complete. Next is human Review configuration and a truthful approved cache record. Broken or blocked: requested two-failure history unavailable on the frozen task. No closing shared handoff saved.
