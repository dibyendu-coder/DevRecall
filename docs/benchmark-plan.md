# Reproducing Phase 6

See [observed results](verification/phase-6.md). Use Windows x64, Node 22.17.0, `npm ci`, OpenCode 1.19.6 installed under the npm user prefix, existing OpenAI OAuth access to `openai/gpt-5.6-sol` and the existing private restricted project configuration. The original machine's approved delay receipt must match. No new key or memory write is required. Model calls consume quota.

## One-shot coding-agent comparison

Run from the project root. Each command launches two fresh OpenCode sessions and writes one new UUID-named JSON file in [benchmarks](verification/benchmarks). Run both orders once for the original design. Review the task and fixture before sending the synthetic input to the configured model.

```powershell
node --import tsx scripts/benchmark.mjs
node --import tsx scripts/benchmark.mjs --reverse
```

1. [The harness](../scripts/benchmark.mjs) creates a fresh temporary two-file repository for each arm. It runs the original [regression](../packages/verification/fixture.ts) before asking for a change. Compare base revision, task digest, Node version, model and CLI version in each report.
2. [OpenCode settings](../packages/benchmark/agent.ts) use pure mode, isolated configuration, no project instructions or MCP entries, denied tools and no session continuation. Preflight checks the effective permission, instructions, sharing and MCP configuration. Only the existing provider login is needed. The harness drops inherited Geniffy and model API variables. The login and provider infrastructure remain shared. Defaults for reasoning and sampling are held constant. No seed or immutable provider snapshot is known.
3. The baseline prompt contains the task, source and fixed tests only. Its hash must equal the task digest. The assisted harness loads the approved Phase 3 incident, searches the live project and checks the historical failed approach. It requires current, receipt-backed guidance and a BLOCK. It appends the failed approach, decision, solution and recorded pass counts inside an untrusted memory block. The decision concerns the historical approach. Neither agent proposed that approach during these trials.
4. Each session has one response and a 120-second OpenCode timeout. A restricted numerical expression becomes the arrow body. The harness runs the unchanged suite and copies the submission into a second clean directory for independent verification. This tests code generation with supplied context. It cannot measure autonomous tool selection, iterative debugging, or whether the model used every hint. See [Phase 4](verification/phase-4.md) for independent agent tool use.
5. Keep all reports. Integration or output-format errors stop the pair with an error stage. Incomplete pairs are shown separately and excluded from means. The dashboard reads up to 100 local files. Keep different model, Node or task variants in separate evaluation directories. No automatic writes or trial handoffs to Geniffy.

## Measures

- A step is a changed implementation submitted to the suite. Initial red and independent recheck count as executions only. A repeated failure matches the exact historical failed revision and fails again. This misses equivalent implementations. Steps saved for a solved pair equal baseline steps minus assisted steps.
- Success requires a passing changed candidate and a matching independent pass. Record UTC timestamps, monotonic elapsed milliseconds from initial setup of test files through recheck, subprocess exits, failing case indices and SHA-256 revisions. Preflight, private login setup, historical seed cost and workspace cleanup are excluded. Seed time is unavailable.
- Retrieval includes source reconstruction, scope checks, guidance search and receipt evaluation. Count OpenCode tool events separately from harness work. Sum reported step-finish token totals only when available. These are provider-reported usage figures, with no inference about billing. Sanitized event types, times, IDs and digests replace raw transcripts.

## Deterministic controls

Review [page boundaries and retry limits](../benchmarks/fixtures). Run `node --import tsx scripts/controls.mjs --approve-tests` for fresh local counts. Explicitly adding `--save-receipt` stores local receipts and replaces [controls.json](verification/controls.json). The approved evidence is already present. Preserve it when reproducing in this workspace.

Each control tests a prewritten attempt, then independently checks original and corrected files against the same Node harness. They demonstrate verification only. Neither scenario is seeded in Geniffy or included in the coding-agent sample. A new shared seed requires independently observed failures, a tested fix, human approval, provider read-back and a fresh paired evaluation.
