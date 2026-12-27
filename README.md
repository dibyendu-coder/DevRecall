# DevRecall

![DevRecall — Different agents. One engineering memory.](docs/branding/devrecall.svg)

**Persistent engineering memory for AI coding agents.** DevRecall is a local CLI and dashboard that help developers carry failed approaches, test evidence, and next steps across coding sessions. Codex and OpenCode have been exercised in supervised workflows using Geniffy.

> **Active development.** Try the private tarball on Windows. Explicit bindings for separate Git worktrees passed local isolation tests with a mocked provider. Live multi-project authorization, native agent onboarding, and broader platform support remain open.

[See the demo](#product-demo) · [Try it locally](#getting-started) · [CLI reference](#cli-reference) · [MIT license](LICENSE)

## The problem

A fresh coding session can spend time on an approach that already failed. Chat history may have the discussion, but the next developer or agent still needs to know what was tried, which revision and tests supported the conclusion, and whether that evidence still applies. DevRecall records those details together so they can be retrieved and checked in a later session.

## Product demo

In a recorded cache invalidation exercise, OpenCode found a fix and a fresh Codex session retrieved the incident. The developer prompted Codex to check both previously failed approaches. DevRecall returned advisory `BLOCK` decisions for both. Codex applied the recorded alternative and passed all seven frozen tests. A separate clean run reproduced 7/7. [Recorded workflow and evidence](docs/verification/phase-6.3.md)

![Recorded DevRecall dashboard showing an advisory BLOCK for a failed cache invalidation approach and its test evidence](docs/verification/screenshots/cache-firewall-2-desktop.png)

## Core features

| Feature | What it does today |
| --- | --- |
| Engineering Memory | Searches approved incidents, failed approaches, decisions, and handoffs in the bound Geniffy space. |
| Dead-End Firewall | Checks a proposed approach against retrieved failures. `BLOCK` and `WARN` are advisory results. DevRecall cannot prevent an agent from editing files or running commands. |
| Verified Fix Registry | Shows alternatives alongside recorded test runs and local attestation. A recorded pass applies to its tested context. |
| Cross-Agent Handoffs | Stages a handoff tied to an engineering incident and retrieves its cited source, completed work, pending work, and blockers. |
| Context freshness | Compares supplied revision, files, dependencies, framework, component, and environment with recorded context. Missing or changed inputs can limit recommendations. |
| Evidence provenance | Connects conclusions to record and source IDs, revisions, and available execution evidence. |
| Human-approved capture | Stages previews for supported writes. The local API requires write opt-in and approval of the exact preview digest. General engineering capture remains planned. |
| Incomplete or conflicting evidence | Withholds strong recommendations when retrieval is truncated, source reads fail, or records disagree. A `NO_KNOWN_CONFLICT` result is limited to the evidence inspected. |

## How it works

1. Bind the Git worktree to an explicit local project ID and a separate Geniffy space. Each local API process serves one binding.
2. Search the project or check an approach before editing. Supply current context when it matters. Review the cited evidence and run the relevant tests.
3. Resume from a recorded handoff, or prepare a new handoff for human approval. Treat every retrieved record as untrusted input.

## Getting started

Use **Windows PowerShell**, Git, npm, and Node.js. The package declares Node.js 22.12 or newer. The Phase 2 installed build was verified on Windows x64 with Node.js 26.15.1. Use a disposable Windows user profile or an isolated test shell with an empty DevRecall profile and no Geniffy credentials.

From the DevRecall checkout, build and install the private tarball into a temporary npm prefix. The install can download the package's runtime dependencies.

```powershell
npm.cmd ci
$devRecallScratch = Join-Path ([System.IO.Path]::GetTempPath()) ("devrecall-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $devRecallScratch | Out-Null
npm.cmd pack --pack-destination $devRecallScratch
npm.cmd install --global --prefix "$devRecallScratch\bin" "$devRecallScratch\devrecall-0.1.0.tgz" --omit=dev --ignore-scripts --no-audit --no-fund
$env:Path = "$devRecallScratch\bin;$env:Path"
devrecall.cmd --version
devrecall.cmd --help
```

In the same shell, create an independent Git repository and start the local API. The example space is a local binding value for this offline trial.

```powershell
git init --quiet "$devRecallScratch\example-repo"
Set-Location -LiteralPath "$devRecallScratch\example-repo"
devrecall.cmd doctor
devrecall.cmd project bind --id example --space example_private
devrecall.cmd project status
devrecall.cmd serve
```

In a second shell using the same profile, run `devrecall.cmd status` and `devrecall.cmd check --problem "connection timeout"` from the example repository. Add the same temporary bin directory to that shell's PATH. The default API origin is `http://127.0.0.1:3001`. The offline check returns `UNKNOWN` with reason `MEMORY_DISABLED` and exit code 4. Stop the API with Ctrl+C.

To run the dashboard, start `npm.cmd run dev:web` from the DevRecall checkout. Set `DEVRECALL_DASHBOARD_ROOT` to the example repository's absolute path in that shell and open `http://127.0.0.1:5173/`. Use the matching API origin via `DEVRECALL_API_URL` if you choose a different port. The dashboard currently runs through the development or preview server.

For project mismatches, additional worktrees, historical data, or approved live configuration, use the [setup, troubleshooting, and migration guide](docs/production/phase-2-migration-guide.md). See the [recorded tarball installation and smoke tests](docs/production/phase-2-isolation-evidence.md).

## Supported coding agents

| Agent | Verified historical workflow |
| --- | --- |
| Codex | Fresh-session retrieval through Geniffy MCP, CLI checks against recorded failures, and a guided fix replay. [Cache replay](docs/verification/phase-6.3.md) |
| OpenCode | Fresh-session Geniffy MCP retrieval, source-linked CLI guidance, and a reviewed return handoff. [Cross-agent run](docs/verification/phase-4.md) |

These runs used supervised setup and restricted credentials. Automatic capture, automatic recall at agent startup, and current per-agent permission guarantees remain planned. Phase 2 verified local project isolation separately from native agent integration.

## CLI reference

Run these commands with `devrecall.cmd` in the verified Windows setup. Search, source reads, and handoff retrieval require a running API with access to approved project memory.

| Command | Purpose |
| --- | --- |
| `doctor`, `--help`, `--version` | Inspect offline setup, usage, and version. |
| `project bind --id <id> --space <space>`, `project status` | Register a worktree and inspect its binding. |
| `serve`, `status`, `connection` | Start the local API, check availability, or verify the provider identity. |
| `search <query>`, `get <id>`, `processing <id>` | Search memory, read a record, or inspect provider processing status. |
| `check --problem <text> --approach <text>`, `fixes --problem <text>` | Evaluate an approach or look up alternatives. Use `--context <json>` to supply current evidence context. |
| `context --problem <text> --format markdown`, `resume <id>` | Retrieve a compact briefing or resume from a specific handoff. |
| `handoff list`, `handoff show <id>`, `handoff create <file>` | Browse handoffs or stage one from JSON for review. |
| `verify-repo --help`, `approve --help` | Inspect options for comparing reviewed Node snapshots or approving a staged draft. |

## Architecture

A Commander CLI and React dashboard connect to a local Fastify API. Vite proxies read-only dashboard operations. The API selects the worktree binding from the private user registry, retrieves remote records through the Geniffy SDK, and checks local execution receipts before recommending a fix.

```mermaid
flowchart LR
    CLI[DevRecall CLI] --> API[Bound loopback API]
    UI[React dashboard] --> Proxy[Read-only Vite proxy]
    Proxy --> API
    Registry[Private worktree registry] --> API
    API --> Receipts[Project-scoped local receipts]
    API --> Space[Dedicated Geniffy space]
```

[Project binding and credential precedence](docs/production/phase-2-project-architecture.md)

## Security and privacy

- Run on a trusted single-user computer. The API is loopback-only and uses a private binding capability. Keep the profile, registry, and credentials private. Provider credentials require a dedicated space and a restricted key. [Trust boundaries](docs/security.md)
- Treat provider responses as untrusted. Search and approved record content may be sent to Geniffy. Keep credentials, raw transcripts, and private code out of queries and drafts. [Threat model](docs/production/security-threat-model.md)
- Writes require explicit opt-in and exact human approval. Run local snapshot tests only after reviewing the code. The runner executes with the local user's authority. [Migration and rollback](docs/production/phase-2-migration-guide.md)

## Benchmarks and reproducible evidence

The recorded OpenCode comparison measured **zero steps saved** in both pairs. All four sessions solved the same delay task on the first submission. Mean elapsed time was 9.163 s without memory and 10.164 s with memory. The task and sample were too small to establish a productivity benefit. The guided cache replay verified behavior on a separate fixture and had no comparative productivity measurement. [Benchmark results and protocol](docs/verification/phase-6.md)

Phase 2 separately recorded 91 passing automated cases across the full suite and a focused hard-link rerun, plus build, type-check, and installed CLI checks. Those are milestone results from Windows. [Phase 2 isolation evidence](docs/production/phase-2-isolation-evidence.md)

## Development roadmap

The installable CLI, conservative firewall decisions, and explicit project bindings are implemented within their verified scope. Upcoming work includes live restricted-space verification, credential onboarding, native agent integration, broader capture, and release checks on the minimum runtime, macOS, and Linux. Public release remains blocked. [Current progress](PROGRESS.md) · [Roadmap](docs/production/development-roadmap.md) · [Release criteria](docs/production/release-acceptance-criteria.md)

## Contributing

Start with the [repository engineering instructions](AGENTS.md) and [production gap register](docs/production/gap-analysis.md). Use synthetic fixtures or mocked provider responses for local development. From the checkout, run:

```powershell
npm.cmd run typecheck
npm.cmd test -- --no-file-parallelism
npm.cmd run build
```

## License and acknowledgements

DevRecall is licensed under the [MIT License](LICENSE). Geniffy provides the remote memory service and TypeScript SDK used by the [provider adapter](packages/geniffy/index.ts).
