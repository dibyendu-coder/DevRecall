# Phase 3 report

**CONDITIONAL GO for review of Windows onboarding and credential management.** Public release remains blocked. Live provider authorization requires separate verification. Phase 3B has a design document only.

## Preflight

Work began on clean `production/phase-1a` at `7c60775009c56d89c9b15993fbca5df60a8e480f`. The remote production branch matched. Remote main was `9cf95f485b274448e1cc894e480d37e035c18e2a` with the same tracked tree. Comparing HEAD to Phase 2 commit `6a9fafb` showed only the redesigned README and SVG. Reviewed PROGRESS.md and prior production reports. The existing main review worktree stayed separate. No merge, commit, push, package publication or live memory operation occurred.

## Implementation

| Files | Change |
| --- | --- |
| `packages/geniffy/bindings.ts` | Strict v2 registration, compatible v1 reads, local identity separated from provider settings, idempotent initialization, stale-update checks and runtime invalidation. |
| `packages/geniffy/credentials.ts` | Windows CurrentUser DPAPI via fixed PowerShell invocation, binding-specific protection context, explicit credential precedence, replacement and local removal. |
| `apps/cli/{main,doctor,memory,onboarding}.ts` | Init and provider selection, hidden input, local key management, offline diagnostics, optional read-only scope probe and approval failure guidance. |
| `apps/api/{config,runtime,main,server}.ts` | Resolve credentials at startup, reject stale configuration and guard request and response data against active secret reflection. |
| `packages/geniffy/client.ts`, `apps/web/data.ts` | Distinguish provider authentication, scope, quota, billing and rate errors. Show actionable sanitized messages. |
| `tests/{onboarding,provider-security,isolation}.test.ts`, `scripts/phase2-smoke.mjs` | Add security and onboarding cases, make old user-file access explicit and extend the installed smoke workflow. |
| `docs/production/phase-3*.md`, `PROGRESS.md` | Record operating instructions, evidence, blockers and future interface. |

The existing README, branding, application decision logic and historic evidence are preserved. Use the [Phase 3 onboarding guide](phase-3-onboarding-guide.md) for current credential setup. Earlier guidance about automatic app.env loading is superseded. New registrations can use disabled memory indefinitely. Geniffy access remains optional. The packaged API still requires a Geniffy selection. The new `none` mode offers project tools and local snapshot commands without durable memory.

## Verification and remaining risk

[Security evidence](phase-3-security-evidence.md) records 49 focused cases, all 110 distinct tests passing across the full and hard-link runs, type checking, production build, clean offline package installation, real Windows protection and interactive key lifecycle. Geniffy transport cases were mocked. No verified scope was available for live briefing or search. No shared handoff was saved.

- **Release blocker** — Execute and independently review the [live A/B authorization plan](phase-3-live-verification-plan.md). Real account ownership, label behavior, plan restrictions, production access and live cross-space denials remain unverified. Never infer these from a subscription name.
- **Release blocker** — Validate supported OS profiles, permissions, minimum Node runtime, credential rotation, recovery and native agent boundaries. Only Windows DPAPI is implemented. On other platforms use a secure process environment or disabled mode. Direct agent plugins and historical scripts operate outside the managed CLI boundary.
- **Operational limit** — A trusted OS user can access both the application and protected credentials. Rotation does not stop in-flight calls. Stop old processes and check effective sources before testing new credentials. An ambiguous write still requires manual reconciliation. [Credential architecture and provider failure policy](phase-3-credential-architecture.md)
- **Future work** — [Phase 3B provider design](phase-3b-provider-design.md) proposes credential-free persistence. There is no SQLite implementation, automatic capture or new native agent integration.

## Rollback

1. Stop API and dashboard processes and preserve private backups of pre-change configuration and receipt directories. Keep encrypted data and the registry outside Git. Preserve recovery access to existing keys separately.
2. If retiring managed entries, remove them with this version's credentials command in each affected worktree before switching versions. This does not revoke remote keys or erase backups. Arrange provider-side revocation separately when required.
3. Restore the prior private CLI installation from the Phase 2 production baseline and restore a known-good v1 registry from the same machine. A v2 registry cannot be consumed by the earlier binary. Without a backup, keep v2 private and re-register trusted worktrees explicitly in an isolated previous-version profile. Never downgrade by editing the version field.
4. The older runtime can load app.env automatically. Check the profile and environment before any server start. Verify project status, then offline doctor, before authorizing any live operation. No remote records require migration or cleanup from this phase.
5. To set aside the code changes, preserve the full working diff and untracked files first. Use a separate clean checkout at the starting commit for rollback. No history rewrite is needed.
