# Phase 3B provider architecture

## Pre-implementation decision and acceptance gates

Preserve the private package, Node >=22.12, explicit worktree registry, loopback capability, write opt-in, digest approval and six-source advice budget. Use a shared scoped TypeScript port with optional capabilities. Select exactly one backend before resolving any credentials. Disabled mode constructs neither backend. Local uses a separate identity without a cloud space, one profile SQLite file per validated ID and a worktree-bound owner check. Never copy data on selection. Keep verification and trust policy above the adapter.

Use the built-in SQLite module lazily. [Node 22.12](https://nodejs.org/download/release/v22.12.0/docs/api/sqlite.html) provides DatabaseSync with --experimental-sqlite. [Node history](https://nodejs.org/api/sqlite.html) records flag removal at 22.13 and 23.4 and subsequent stability changes. On flag-gated releases enable NODE_OPTIONS=--experimental-sqlite for local commands. Keep the CLI and other modes loadable without SQLite. Reject unsupported builds explicitly. No engine change. Probe FTS5 at runtime. Prefer transactions with bounded lock waits on local disks. Synchronous I/O is a latency risk to measure.

Native npm bindings add platform binaries, ABI churn, lifecycle scripts or toolchain requirements. WASM needs separate filesystem durability and multi-process locking work. An external sqlite3 executable adds a machine prerequisite. Built-in SQLite avoids those dependencies on standard Windows, macOS and Linux builds. Only tested OS/runtime combinations count as evidence. This session's Windows Node 26.15.1 in-memory FTS5 table creation passed with SQLite 3.54.1.

Acceptance requires an installed offline two-worktree run, approved incident and handoff surviving restart, real controlled red/retry/green evidence, exact advisory BLOCK and current recommendation, no trust transfer on import, no confident decision on incomplete or conflicting retrieval, lock and corruption recovery checks, transactional rollback, isolated regression and measured 100/1000/10000-record retrieval. Public release and Phase 4 remain separate decisions.

## Implemented boundaries

[ProjectMemory](../../packages/memory/provider.ts) names the health, search, read, listing, approval, optional removal, briefing, archive and close operations. A source carries provider and source identifiers, project provenance, processing state, record revision and untrusted content. Error codes travel through the existing safe HTTP boundary. [Runtime](../../apps/api/runtime.ts) constructs the selected provider once. The old SDK module re-exports the shared types for compatibility. Some shared files and SDK error conversion still live under packages/geniffy. The SDK remains a package dependency. Local mode does not create a remote client or resolve an API key.

| Contract | Local | Geniffy | None |
| --- | --- | --- | --- |
| Identity | Worktree, local ID, provider local | Worktree, ID, dedicated space | Worktree and ID |
| Diagnostics | SQLite check, FTS capability, no key | Existing restricted identity and control denial | No memory server |
| Retrieval | Deterministic terms, exact hits and bounded lists | Scoped SDK ranked hits and source reconstruction | Unavailable |
| Processing | stored on commit | Existing provider states including learned | Unavailable |
| Optional features | JSON export and reviewed import | Hosted briefing | Neither |
| Changes | Approved observations, controlled fixture results, linked handoffs, synthetic correction and deletion | Existing synthetic and linked handoff policy, controlled fixtures only on legacy project | No provider writes |

Use `devrecall init --provider local` inside a Git worktree. It uses the existing ID or generates one independent of the folder name. Use `--id <id>` for a chosen identity. Disabled and Geniffy registration still require explicit IDs. The registry remains v2 with a new strict local variant. Repeat initialization is idempotent. Selecting a different active backend requires `--switch-provider` and the same ID. Remove a managed Geniffy key explicitly first. A change away from an active provider rotates the capability. Stop old API and dashboard processes before changing modes. No data transfer, automatic fallback, credential removal or direct space reassignment occurs. Returning to the same local project reopens its records.

The CLI checks the active project's server fingerprint before sending a payload. The server checks registration and local capability. The original dashboard proxy derives a read-only capability. The dashboard parses the active identity, labels local storage and keeps legacy examples off. To use the existing source dashboard, set DEVRECALL_DASHBOARD_ROOT to the registered worktree and run `npm.cmd run dev:web` from DevRecall. The package includes the production assets. Static serving is still outside the API.

## Trust model

[MemoryService](../../packages/geniffy/service.ts) owns expiring in-process drafts, exact preview digests and approval. Local observations require matching context and provenance revisions. They cannot submit execution verification, embedded runs, verifiedFix or a handoff. The CLI-only snapshot comparator remains separate. Only the two reviewed runners can stage verified fixture claims. For local mode the service binds the validated runner result to the active project before preview. Verification describes that fixture only. It does not certify the caller's repository.

[Guidance](../../packages/verification/guidance.ts) treats stored as finished local processing. An approved record with genuine verification still needs the matching backend-specific local receipt, current complete context and adequate non-conflicting search coverage. Imported claims are ineligible. Handoff resume checks the incident citation and always suppresses fix recommendations from that single reference. Database errors cannot count as negative search evidence. Provider search metadata distinguishes the SDK's possible saturation from confirmed local overflow. See [database design](phase-3b-database-design.md).
