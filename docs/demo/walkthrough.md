# DevRecall recording and judge walkthrough

Allow three minutes for the recording. Use the live dashboard and the five approved learned sources. Stage any new save for owner approval. The existing cache incident and handoff provide the save evidence for this run.

## 1. Start the supervised local app

From the DevRecall root on Windows, use Node 22.17 and the existing restricted project key. See [Geniffy setup](../geniffy-integration.md). Open two PowerShell terminals.

```powershell
npm.cmd ci
$env:DEVRECALL_ALLOW_WRITES = 'false'
npm.cmd run dev
```

In the second terminal:

```powershell
npm.cmd run cli -- connection
npm.cmd run --silent cli -- get DR-29ee3b6a-3a9c-4a7e-9d6f-4162e81f80d7
```

Confirm the connection reports restricted `devrecall_project`. The incident should report `learned` and source `a1584d640f2a4d88a4ddcb7bacc32cf4`. If either check fails, show the actual failure and resolve it before recording.

## 2. Show the bug and the four actual executions

The cache should deduplicate concurrent reads within one generation. Invalidation should detach old pending work, and late completion must leave replacement work and values intact. Open [Engineering Memory for the cache incident](http://127.0.0.1:5173/#memory/DR-29ee3b6a-3a9c-4a7e-9d6f-4162e81f80d7) and show the evidence and source reference.

```powershell
npm.cmd run --silent cli -- verify --fixture cache --approve-tests
```

This command runs reviewed copies with `node --test --test-reporter tap cases.mjs` and stages a local preview. It works with writes disabled. Do not approve a new draft during this walkthrough.

| Execution | Why it matters | Result |
| --- | --- | --- |
| Original | Later readers can join invalidated work | 3/7, exit 1 |
| Controlled attempt 1 | Detaching alone still allows stale publication and cleanup | 3/7, exit 1 |
| Controlled attempt 2 | A generation guard alone leaves later readers eligible to join old work | 4/7, exit 1 |
| OpenCode discovery fix | Detach pending work and guard write and cleanup by request ownership | 7/7, exit 0 |

Show the exact human-approved preview and learned read-back to establish the actual save. These two unsuccessful approaches were controlled engineering attempts. OpenCode passed on its first spontaneous submission. [Approved preview](../verification/cache-discovery/phase-6.3-preview.json) · [Live read-back](../verification/cache-discovery/live-readback.json)

## 3. Return in a fresh Codex session

The following launcher opens an ephemeral independent Codex session with only the frozen source and tests in its working directory. It requires Codex CLI, an authenticated Codex account, and the working Windows MXC sandbox. It uses a temporary read-only loopback API and a Geniffy MCP allowlist for briefing, search and fetch. Use a disposable copy of the DevRecall workspace with dependencies installed and the existing private project credential available. The launcher saves its local replay report and patch in that copy. Keep the verified evidence in the original workspace.

```powershell
npm.cmd run build
node scripts/cache-codex-replay.mjs
```

Show the fresh session's MCP tool results and execution report. The prompt supplies the task and incident ID. The agent retrieves both failures and the verified alternative, explains each avoidance decision and changes only `cache.mjs`. Expect the frozen test file to stay unchanged. Report the live result you observe. The recorded verified run passed 7/7, exit 0, and a second clean run reproduced it. The first replay hit a Windows shell startup failure. Use the recorded evidence and label it as such if the live agent shell is unavailable. [Replay](../verification/cache-discovery/codex-replay.json) · [Clean recheck](../verification/cache-discovery/codex-independent-recheck.json)

## 4. Show both live firewall decisions and the fix

Open the [cache firewall](http://127.0.0.1:5173/#firewall/DR-29ee3b6a-3a9c-4a7e-9d6f-4162e81f80d7). Select each recorded approach, click **Evaluate approach**, and pause on **BLOCK**, the relevant case IDs and the verified alternative. Both decisions apply to the current frozen context. The mechanism is advisory. Codex's explicit reasoning and its applied edit are the avoidance evidence.

```powershell
npm.cmd run --silent cli -- check --fixture cache --approach "Detach the pending request on invalidation alone"
npm.cmd run --silent cli -- check --fixture cache --approach "Guard completion with a generation counter while retaining pending reads"
npm.cmd run --silent cli -- fixes --fixture cache
```

The direct CLI uses exit 2 for BLOCK. The captured Codex PowerShell wrapper surfaced exit 1 with BLOCK in its response. The independent direct invocations confirmed exit 2. In **Verified Fixes**, search for `Cache invalidation during a pending load can return stale data` to show the four test results, including 7/7. [Firewall screenshot](screenshots/cache-firewall-block-2.png) · [Registry screenshot](screenshots/cache-verified-fix-7-of-7.png)

## 5. Show the remote handoff and close

Open the [closing handoff in Agent Handoffs](http://127.0.0.1:5173/#handoffs/HO-f46f2d15-0e16-4da0-8a64-fae2886c1498).

```powershell
npm.cmd run --silent cli -- handoff show HO-f46f2d15-0e16-4da0-8a64-fae2886c1498
```

Show the approved `learned` record, cited incident and completed work. The dashboard reports unknown freshness when the view lacks a cache comparison context. Close by showing the separate delay benchmark's zero steps saved and stating the supervised localhost boundary. Native learned-skill Review and automatic plugin capture remain unverified. [Handoff read-back](../verification/cache-discovery/closing-handoff-readback.json) · [Benchmark results](../verification/phase-6.md)
