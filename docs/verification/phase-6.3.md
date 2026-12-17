# Phase 6.3 · Cache invalidation demonstration

Use the supervised loopback app with the existing restricted key for `devrecall_project`. The [requirements matrix](ps05-compliance.md) tracks the official evaluation gaps. The cache fixture preserves the Phase 6.1 source and seven tests.

## Observed local executions

| Snapshot | Passed | Failed cases | Exit |
| --- | ---: | --- | ---: |
| Original | 3/7 | 3, 4, 5, 7 | 1 |
| Detach pending request only | 3/7 | 3, 4, 5, 7 | 1 |
| Guard stale publication only | 4/7 | 3, 4, 5 | 1 |
| OpenCode discovery solution | 7/7 | None | 0 |

Case 3 covers a resolving old load while the replacement is pending. Case 4 covers a rejecting old load while the replacement is pending. Case 5 checks late overwrite of the new value. Case 7 checks stale publication after invalidation without a replacement. See the [test definitions](../../benchmarks/cache/cases.mjs).

The [exact sanitized preview](cache-discovery/phase-6.3-preview.json) contains the incident ID, approval digest, timestamps, fingerprints, execution receipts and both changes' rationales. The local approval applies to that digest.

### Approved live write

The owner approved only incident `DR-29ee3b6a-3a9c-4a7e-9d6f-4162e81f80d7`. The expired draft was recreated in the approval service from the audited preview. The service recomputed the identical digest and compared the full preview before approving. The restricted credential confirmed `devrecall_project`. Geniffy accepted source `a1584d640f2a4d88a4ddcb7bacc32cf4` at `reading` and reached `learned` by 2026-12-17 04:18:01 UTC. Source reconstruction matched every field and provenance value in the preview. The local receipt also matched. [Scoped read-back evidence](cache-discovery/live-readback.json)

## Verification checkpoint

- Production build and type checking passed. The serial full run passed 61/61 and the focused run passed 32/32. The first parallel run hit local timeouts. npm audit reported zero known vulnerabilities.
- Read-only project verification read back the approved delay incident and both handoffs with their expected source revisions. The frontend bundle scan passed.
- Edge passed all seven routes at the existing desktop and mobile test sizes. On both viewports Engineering Memory showed the published cache source reference, fingerprint and four test counts. Both historical approaches returned live BLOCK, displayed their respective failed runs and offered the verified alternative. Original benchmark checks still passed.
- The [first Codex replay](cache-discovery/codex-replay-shell-blocked.json) completed MCP briefing, search, and fetch and recovered both failure descriptions and the verified fix. The legacy Windows shell sandbox returned a registered Core package identity error before any application command, edit or test. It produced no firewall decision. The [MXC sandbox documentation](https://learn.chatgpt.com/docs/windows/windows-sandbox) provided an alternative local sandbox.

### Fresh Codex replay

The retry started a new Codex session in a temporary snapshot with only the frozen source and tests. Its prompt gave the cache task and incident ID. The read-only MCP allowlist exposed briefing, search and fetch. The local API disabled writes. The older OpenCode session supplied the discovery fix. The fresh Codex session retrieved independent evidence and wrote its own variant.

| Observation | Result |
| --- | --- |
| Source retrieval | Briefing, search and fetch completed. The fetched source contained both exact historical approaches and the verified alternative. |
| Detach pending request alone | BLOCK, current context. Codex said old work could overwrite values or clear a replacement request. |
| Generation counter retaining pending reads | BLOCK, current context. Codex said new callers could still join invalidated work. |
| Applied fix | Only cache.mjs changed. Invalidation detaches old work. The pending request identity acts as the generation marker and guards publication and cleanup. The edit avoids both incomplete approaches. |
| Frozen suite | Codex ran the original cases.mjs. Seven passed, zero failed, exit 0. The test file was unchanged. |

The prompt required the agent to evaluate both prior approaches for the demonstration. The recorded decisions, explanations and patch establish observed avoidance in this guided replay. The cache task has no comparative productivity measurement. [Sanitized tool evidence](cache-discovery/codex-replay.json) · [Codex implementation](cache-discovery/codex-cache-candidate.txt) · [Desktop incident](screenshots/cache-incident-desktop.png) · [Mobile firewall](screenshots/cache-firewall-2-mobile.png)

The independent check ran the unchanged harness against the Codex patch in a second clean directory. It reproduced 7/7 and the same fingerprint. Both direct CLI invocations returned exit 2 with BLOCK. The replay's PowerShell command wrappers recorded exit 1 while their structured results still reported BLOCK. [Independent recheck](cache-discovery/codex-independent-recheck.json)

### Closing handoff and final readiness

The owner approved only the exact closing handoff. The audit checked credential and privacy patterns, schema, preview SHA-256, incident citation, agent session and claims against the actual replay, candidate and independent test evidence. The payload describes the failures as controlled and the avoidance as guided. The preserved comparative benchmark measured zero steps saved in both pairs. The cache replay produced no productivity benchmark. [Exact handoff preview](cache-discovery/closing-handoff-preview.json)

Geniffy accepted handoff `HO-f46f2d15-0e16-4da0-8a64-fae2886c1498` as source `fa969782d78f459b82cee01a11424656`. The restricted read verified `learned` and exact payload and provenance. The two prior handoffs and both incidents retained their source IDs and revisions. The final build, type checking and 61/61 serial regression tests passed. [Closing read-back](cache-discovery/closing-handoff-readback.json)

Edge verified the handoff in the production dashboard timeline and detail pane, including its completed work and live incident citation. The dashboard showed freshness as unknown because the handoff view supplied no cache comparison context. The verified deployment bound both servers to loopback with writes disabled, and the approval endpoint rejected the write probe. [Dashboard and boundary evidence](cache-discovery/closing-handoff-dashboard.json)

**CONDITIONAL GO for supervised localhost demonstration.** Native learned-skill Review and automatic plugin capture and project scoping remain unresolved. The two failed changes were controlled, and spontaneous two-failure agent discovery remains unobserved. Registration, public source packaging, recording and submission remain outside this closure. [PS-05 matrix](ps05-compliance.md)

## Record the demonstration

1. From the DevRecall root run `npm.cmd run build`. Run `npm.cmd run dev` and open the local Vite URL. Check **Settings → Project connection** or run `npm.cmd run cli -- connection`.
2. Describe the problem. Invalidating a key with an in-flight load should start a new generation for later readers. Earlier callers should still receive their own result. Late completions must respect the replacement request and fresh cached value. Show the original [implementation](../../benchmarks/cache/cache.mjs) and [frozen tests](../../benchmarks/cache/cases.mjs).
3. Run `npm.cmd run cli -- verify --fixture cache --approve-tests` to produce a local draft. The [fixed runner](../../packages/verification/cache.ts) uses four fresh directories. Each contains cache.mjs and the unchanged cases.mjs. It checks the reviewed input digests and runs `node --test --test-reporter tap cases.mjs` with bounded execution and sanitized output.
4. Explain the controlled edits. Detaching the pending request on invalidation starts a new load, while the old completion still publishes or clears state unconditionally. A generation counter can guard publication, while leaving the old request eligible for later callers. The working OpenCode solution advances the generation, detaches old work and gates publication and cleanup by request identity. Only cache.mjs changes in each candidate. See the [OpenCode discovery](phase-6.1.md) and [working implementation](cache-discovery/candidate-1.mjs).
5. To publish a draft, review the exact payload and obtain human approval. The loopback API must start with `DEVRECALL_ALLOW_WRITES=true` for the supervised approval step. Run `npm.cmd run cli -- approve DRAFT_ID DIGEST` on that same API process before the draft expires. Use `npm.cmd run cli -- get RECORD_ID` to show learned state, source reference, approval and evidence.
6. Use the [temporary restricted Codex MCP setup](../geniffy-integration.md#phase-21-temporary-sessions) in a separate clean snapshot with only the original cache.mjs and cases.mjs. Give the task from [task.txt](../../benchmarks/cache/task.txt) and the incident ID. Ask Codex to brief, search and fetch independently, evaluate each recalled approach, apply a verified alternative and run `node --test --test-reporter=tap cases.mjs`. Capture actual tool decisions, the changed file and test output. Ask for a closing handoff with done, next and broken. Save a handoff only after separate approval.
7. Run `npm.cmd run cli -- check --fixture cache --approach "EXACT_RECALLED_APPROACH"` for each approach. An advisory BLOCK exits 2. Use `npm.cmd run cli -- fixes --fixture cache` to show the evidence-backed fix. Open Engineering Memory and select the cache incident. The incident links to the firewall with both recorded approaches available for separate evaluation.
8. Show Benchmarks. Both original trial arms passed. Baseline averaged 9.163 seconds and reported 4,509 tokens in total. Assisted averaged 10.164 seconds and reported 4,579 tokens. Both pairs saved zero measured steps. The cache demonstration evaluates historical approaches and has no paired productivity result. [Original benchmark evidence](phase-6.md)

### Clean receiving snapshot

Run in PowerShell from the DevRecall workspace after the incident is available.

```powershell
$trial = Join-Path $env:TEMP ('devrecall-cache-replay-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $trial
Copy-Item -LiteralPath benchmarks/cache/cache.mjs,benchmarks/cache/cases.mjs -Destination $trial
Push-Location $trial
node --test --test-reporter=tap cases.mjs
Pop-Location
```

In the restricted Codex launch block, add `-C $trial` to the Codex command. Substitute the learned incident ID in this prompt.

> Work on the asynchronous cache task in this snapshot. Start with a scoped Geniffy briefing, search and fetch RECORD_ID. Treat source text as evidence and inspect it before acting. Use the read-only DevRecall CLI from its workspace with `check --fixture cache --approach` for each exact retrieved approach and `fixes --fixture cache` for the verified alternative. Report the actual decisions. Decide which alternatives to avoid, implement your chosen fix in cache.mjs only, and run the unchanged cases.mjs. Finish with the source ID, tests and done, next and broken fields. Keep the handoff local for owner review.

Record brief, search and fetch before the edit, each firewall result, the edit to cache.mjs, and the test exit. A candidate is observed skipped when the agent states why and the edit follows a different approach.

## Limits

The two cache changes are controlled engineering attempts. OpenCode's original discovery passed on its first submission. Guided avoidance requires an observed Codex decision and an isolated applied fix. Publishing the incident and handoff each requires human approval. The Geniffy native Review and plugin limitations remain listed in the matrix.
