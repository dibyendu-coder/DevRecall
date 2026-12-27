# Phase 3B review report

**GO for Phase 3B review on the tested Windows runtimes. Public release remains blocked.** The final installed package passed the credential-free, network-guarded two-project workflow on Node 26.15.1 and 24.24.0. Type checking, production build and all 125 distinct automated cases passed across the full and isolated runs. The [verification log](phase-3b-offline-evidence.md) includes initial failures, repeat results and unverified platforms. Await explicit review and approval before Phase 4.

## Scope and preservation

Started on `production/phase-1a` at `7c60775009c56d89c9b15993fbca5df60a8e480f`. Reviewed PROGRESS.md, the production readiness audit, Phase 1A, 1B, 2 and 3 reports, the Phase 3B proposal and the implementation behind bindings, credentials, memory, guidance, handoffs and execution receipts. The working tree already contained the uncommitted Phase 3 changes and new documents. They remain in place. No unresolved conflicts. No branch changes, Git commits, pushes, tags, merges, npm publication or README or branding edits. No production credentials or live Geniffy records were used. No Phase 4 work.

[Architecture and preflight gates](phase-3b-provider-architecture.md) · [Database](phase-3b-database-design.md) · [Installed offline evidence](phase-3b-offline-evidence.md) · [Isolation](phase-3b-isolation-evidence.md) · [Performance](phase-3b-performance-report.md) · [Recovery](phase-3b-backup-and-recovery.md)

## What changed

| Source | Phase 3B responsibility |
| --- | --- |
| packages/memory/provider.ts, database.ts, local.ts | Typed provider port, classified errors, SQLite connections, schema, lookup, indexing, atomic mutations and scoped archives |
| packages/contracts/project.ts, packages/geniffy/bindings.ts and credentials.ts | Separate local identity, worktree resolution, explicit switches, stale API invalidation and credential bypass for offline modes |
| packages/geniffy/index.ts, client.ts, safety.ts and service.ts | Shared contracts and error type, capability declaration, provider-neutral approval, local observations and fixture scoping |
| packages/verification/guidance.ts and receipts.ts | Local completion, import exclusion, overflow signals, empty-match limitation and separate markers |
| apps/api/runtime.ts, server.ts, memory.ts and main.ts | Select one provider, close resources, preserve authorization and expose coverage and safe empty local fix results |
| apps/cli/main.ts, onboarding.ts, doctor.ts, memory.ts and archive.ts | Local onboarding, diagnostics, incident staging, approved writes and portable backups |
| apps/web/data.ts, main.tsx, pages.tsx and ui.tsx | Active identity, source and connection labels, imported evidence warnings and limited-result notice in existing views |
| package.json | Include compiled provider modules in the private package. No new dependencies, lockfile edits or engine increase |
| tests/local.test.ts, scripts/phase2-smoke.mjs, scripts/phase3b-offline.mjs and scripts/phase3b-performance.mjs | Local contract and failure tests, updated unsupported-provider check, installed offline harness and synthetic benchmark |
| docs/production/phase-3b-*.md and PROGRESS.md | Seven new reports and progress entry. Original design proposal retained as history |

## Operator path

Use a trusted single-user environment with Git and Node >=22.12. On flag-gated Node use the SQLite flag described in the architecture. From the intended worktree run `devrecall init --provider local` followed by `devrecall doctor --check`. Registration itself only sets up the binding. The check opens, initializes or migrates storage. Local mode needs no account or internet. For read-only use start `devrecall serve`. For approvals start a supervised server with DEVRECALL_ALLOW_WRITES=true, review each exact preview and use `devrecall approve <draftId> <digest>` in the same worktree. Stop that server after use. Discard pending previews after ten minutes or any restart.

Stage a manual incident with `devrecall incident <file>`. The input is a pending version 1 engineering record with project provenance, description, failedApproaches, decisions, empty evidence and context.revision equal to provenance.baseRevision. The [executable example](../../scripts/phase3b-offline.mjs) includes both incident and handoff JSON. Review and redact before staging. Keep private inputs out of Git. Manual incidents cannot become verified by assertion. Use `devrecall verify --fixture delay --approve-tests` or the cache fixture for controlled test evidence. General repository red/green snapshots remain a separate local receipt workflow. Context freshness depends on accurate caller input.

## Verification and decision limits

The final private package contained 44 entries and measured 160,748 bytes. A controlled failing implementation, failed attempt and passing solution produced 2/4, 3/4 and 4/4 passing assertions respectively. After restart the exact retry returned advisory BLOCK with a verified alternative. A second repository could retrieve neither record nor handoff. The 10,000-record synthetic run measured median times of 0.754 ms for get, 3.847 ms for a unique term and 12.891 ms for a common term.

The tests cover known-scope conflicts, stale environment and dependency changes, cross-project reads, approval, imports, concurrent transactions and recovery. Search is lexical and deterministic. Findings are advisory. Real account authorization, continuous agent interception, browser interaction, macOS, Linux, minimum Node and the no-FTS build remain unverified. Local storage has no application encryption. The same OS user can modify stored records or receipts. Treat recalled content as untrusted and keep private backups.

## Rollback

Stop processes and follow [backup and recovery](phase-3b-backup-and-recovery.md) before changing builds. Preserve the full current diff and all new files first. Keep the Phase 3 registry, credential implementation, tests, documentation and progress changes. Separate the Phase 3B hunks using the file map above, including overlapping onboarding, binding, runtime and dashboard files. HEAD predates the uncommitted Phase 3 work. A blanket checkout would lose it. Use an isolated pre-3B build and matching private registry backup, rebuild and recheck diagnostics. Do not rewrite history, reuse a local-enabled registry with an older binary or delete provider data.
