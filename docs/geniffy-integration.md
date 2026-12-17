# Geniffy integration decision

Reviewed 15 December 2026. [PS-05](https://www.buildathon.studio1hq.com/problem-statements) requires a project space with individual restricted keys, pre-fix lookup, closing handoffs and measured savings. The [rulebook](https://www.buildathon.studio1hq.com/rulebook) requires product memory and MCP-connected development with proof. Choose Path 2.

Use hosted MCP at https://api.geniffy.com/mcp directly in both coding tools. Prefer explicit calls over automatic capture. The standalone API has its own restricted SDK client.

1. Owner provisions a dedicated space and [restricted keys](https://docs.geniffy.com/keys-and-spaces) outside agent sessions. One per teammate, separate solo client keys for revocation. Personal browser login targets personal memory.
2. Use private client settings resolving bearer credentials from GENIFFY_API_KEY at runtime. See rulebook Path 2 OpenCode remote setup with OAuth disabled and [agent setup](https://docs.geniffy.com/connect). Verify Codex authentication and live schemas locally.
3. Enable [Review](https://docs.geniffy.com/recall/review) for the [team space](https://docs.geniffy.com/recall/teams). Do not depend on automatic skill extraction during a demo.

| Feature | Documented support | DevRecall supplies |
| --- | --- | --- |
| Firewall | briefing, search, remember | pre-edit checks, matching and skip reasons |
| Registry | notes and learned skills | Git association and test evidence |
| Handoff | shared recall | structured summary and client proof |
| Decay | check_skill checks file presence for skills | revision drift and retesting |
| Impact | recall inputs | paired runs and counter |
| Approval | learned-skill Review, [correct and forget](https://docs.geniffy.com/correct-and-forget) | manual note preview and outcome checks |

[Free plan](https://docs.geniffy.com/plans-and-usage) includes MCP and unlimited search and briefing. Check learning allowance before trials.

Briefings may omit fields. Search by symptom and inspect the original when needed. Never assume lossless JSON or result ordering. Retry reads with backoff for a local two-minute budget. Look up ambiguous writes by ID before retrying. Stop on auth, quota, scope or unresolved recall errors. Record sanitized status and request ID only. See the [smoke-test log](verification/geniffy-smoke-test.md) for the reported agent results.

## Standalone application

The backend pins `geniffy@0.8.0`, uses the official default India endpoint and binds `client.space('devrecall_project')`. Before accessing content, the adapter requires `me()` to report that exact space and `limited: true`. The SDK forwards the documented flag but its static declaration omits it. A missing flag fails closed. The first approved write creates the space. [TypeScript SDK](https://docs.geniffy.com/sdks/typescript) · [Keys and spaces](https://docs.geniffy.com/keys-and-spaces)

### One-time Windows setup

Run from the project root in a private PowerShell session with Node 22.12+. Review the script and marker first. Once approved, run these commands.

```powershell
npm.cmd ci
powershell.exe -NoProfile -File .\scripts\provision.ps1 -Client app
```

The script previews the synthetic marker. Type `APPROVE app` only if you authorize the marker, key creation, checks and rollback of a failed new key. Enter the account-level key at the masked prompt. Keep it out of chat, shell arguments, environment files and application processes.

The script uses the account identity and bound project client. It reads back the marker, uses `keys.list()` to guard against duplicate names and calls `keys.create()`. With the new key it checks default and explicit project identity, expects `out_of_scope` for a control-space identity query and reads the marker again. Personal content stays outside these checks. The script restricts the Windows directory ACL to the current user and exclusively creates `%USERPROFILE%\.devrecall\app.env`. Treat the plaintext credential file as a secret. A failed validation triggers revocation of the newly issued key when its ID is available. If interrupted, check the project key list and file existence before retrying. The marker can remain.

The file supplies `GENIFFY_SPACE=devrecall_project` and `GENIFFY_API_KEY`. An explicit process key overrides the file and requires the exact space. Use a clean API terminal to avoid inheriting agent credentials. Leave writes disabled for read-only checks. To enable supervised synthetic approvals in this process, run

```powershell
$env:DEVRECALL_ALLOW_WRITES = 'true'
npm.cmd run dev:api
```

In another terminal run the following commands individually. Inspect the preview before using its draft ID and digest. Substitute returned values for angle-bracket fields.

```powershell
npm.cmd run cli -- connection
npm.cmd run cli -- submit-synthetic
npm.cmd run cli -- approve <draftId> <digest>
npm.cmd run cli -- processing <recordId>
npm.cmd run cli -- get <recordId>
npm.cmd run cli -- search <recordId>
```

### API and lifecycle

Use one trusted local API process. The routes require loopback binding, peer, local Host and `x-devrecall-client: cli`. Browser-origin requests are rejected. Any local process can imitate the CLI. Require authenticated operator identity, authorization and audit before remote or multi-user deployment. Phase 3 enables controlled runner evidence alongside synthetic records. Correction and deletion remain limited to synthetic records.

| Route under /memory | Behavior |
| --- | --- |
| GET /connection | Check the scoped identity. Health remains a configuration check. |
| POST /verify | Supply `{"fixture":"delay","approveTests":true}` for a local verification draft. The existing approval endpoint controls persistence. |
| POST /check, /fixes, /advise | Supply projectId, problem, optional context and proposed approach. Use the `approach` field for advisory checks. See [guidance](architecture.md). |
| POST /search or /briefing | Send `{"query":"duration"}`. Search uses labeled facts and returns unique record/source IDs. Briefing returns untrusted project context. |
| POST /drafts | Submit `{action:"create",record}`, `{action:"correct",record,revision}` or `{action:"delete",recordId,revision}` as JSON. Use pending approval on input records. |
| POST /drafts/:id/approve | Send `{"confirmation":"approve","digest":"<preview digest>"}`. Each preview lasts ten minutes in RAM and is consumed on submission. |
| GET /records/:id/status | Source status from `sources.get`. Reading, waiting, learned and failed describe processing. Native review status is unavailable for these direct notes. |
| GET /records/:id | Read exact `sources.text`, validate the full record, retain source ID and return a revision hash. Treat all output as untrusted. |

Corrections use the current revision and replace the complete source via `memories.add` with the same external ID. For a correction, copy the returned record, reset approval to pending and edit the intended fields. Deletion uses `sources.delete`. Check retrieval again after either operation. HTTP 202 indicates a provider acknowledgement. Confirm source read-back and indexed search separately. On ambiguous failure, look up the ID before deciding whether to resubmit. Concurrent external writers can race the revision check. [SDK source operations](https://docs.geniffy.com/sdks/typescript) · [Review](https://docs.geniffy.com/recall/review)

### Coding agents later

#### Phase 2.1 temporary sessions

For the synthetic verification only, reuse the existing restricted app key from its private file. This avoids issuing extra credentials. Launch each agent separately from the repository root with the following PowerShell block. Select `codex` or `opencode` on the first line. The block restores environment variables after the agent exits and requires no edits to existing agent configs.

```powershell
$agent = 'codex'
$file = Join-Path $env:USERPROFILE '.devrecall/app.env'
$values = Get-Content -LiteralPath $file -Raw -ErrorAction Stop | ConvertFrom-StringData
if ($values.GENIFFY_SPACE -ne 'devrecall_project' -or !$values.GENIFFY_API_KEY) {
  throw 'Expected the restricted DevRecall project configuration'
}
$previous = $env:GENIFFY_API_KEY
try {
  $env:GENIFFY_API_KEY = $values.GENIFFY_API_KEY
  if ($agent -eq 'codex') {
    codex -c 'mcp_servers.geniffy_devrecall.url="https://api.geniffy.com/mcp"' -c 'mcp_servers.geniffy_devrecall.bearer_token_env_var="GENIFFY_API_KEY"'
  } else {
    $oldConfig = $env:OPENCODE_CONFIG
    try {
      $env:OPENCODE_CONFIG = (Resolve-Path -LiteralPath './opencode.json').Path
      opencode.cmd
    } finally {
      $env:OPENCODE_CONFIG = $oldConfig
    }
  }
} finally {
  $env:GENIFFY_API_KEY = $previous
  Remove-Variable values,previous
}
```

In Codex, select `geniffy_devrecall` for the test. In OpenCode, select `geniffy` from the existing DevRecall configuration, which uses the environment bearer key with OAuth disabled. Use explicit read-only search and fetch for a present approved synthetic incident ID once processing reaches `learned`. Compare the source ID with the application response. Phase 2.1 verified a temporary Codex CLI session and removed its test incident after retrieval. OpenCode verification can use the provisioning marker or a fresh approved incident. [Geniffy Codex setup](https://docs.geniffy.com/mcp/codex) · [Codex CLI options](https://developers.openai.com/codex/cli/reference) · [OpenCode configuration](https://opencode.ai/docs/config/)

#### Separate keys for ongoing use

After app setup, run the provisioning script once for each additional client with `-Client codex` or `-Client opencode`. Each requires its own approval and masked account input. The agent path reuses the marker and creates a separately revocable key.

In the private Codex config, merge this entry once.

```toml
[mcp_servers.geniffy]
url = "https://api.geniffy.com/mcp"
bearer_token_env_var = "GENIFFY_API_KEY"
```

The existing OpenCode configuration already uses bearer authentication from the environment with OAuth disabled. Start each agent from its own terminal. Set the client name to `codex` or `opencode` and run

```powershell
$client = 'codex'
$file = Join-Path $env:USERPROFILE ".devrecall\$client.env"
$values = Get-Content -LiteralPath $file -Raw -ErrorAction Stop | ConvertFrom-StringData
if ($values.GENIFFY_SPACE -ne 'devrecall_project' -or !$values.GENIFFY_API_KEY) { throw 'Invalid client configuration' }
$env:GENIFFY_API_KEY = $values.GENIFFY_API_KEY
try {
  & $client mcp list
  & $client
} finally {
  Remove-Item Env:GENIFFY_API_KEY
  Remove-Variable values
}
```

Use explicit MCP tools with automatic capture disabled. In a fresh session call briefing, search for the newly approved ID and fetch its source. Compare all fields and source ID. [Codex setup](https://docs.geniffy.com/mcp/codex) · [OpenCode setup](https://www.buildathon.studio1hq.com/rulebook)
