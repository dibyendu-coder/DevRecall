# Phase 1A · Installable CLI foundation

**GO for the Windows local-install milestone.** The private npm tarball installs into a disposable prefix and runs from an independent repository with an empty DevRecall profile. Public release remains blocked. Phase 1B requires maintainer review and approval.

## Preservation and scope

Git started on `main` at `d2624adf34ce1c0fd6cac6c8ddc16dd133628470`, matching the local tracking ref for `origin/main`. There were no unresolved conflicts or tags. The uncommitted Phase 0 documents and PROGRESS.md edits carried over when creating local branch `production/phase-1a`. Git records the initial Buildathon release as `417ac39cfa6e25c67634332186406285f381f417` and the submission-finalization commit as `65bd95c79500bbccad04a78d67e2cfc630a5ce91`. The repository does not establish the exact SHA provided to the judging form. Existing refs and commit history were preserved. No commit, tag, push or npm publication was made. [Submission checklist](../submission/checklist.md)

The archive keeps the existing package name and version for local evaluation. npm's private flag remains enabled. A prepack build produces the CLI, API and web bundle. The cache verifier resolves its three digest-checked synthetic inputs relative to its installed module, so approved local fixture verification works without the source checkout. Existing connection and memory commands still use the separately running API. Doctor uses the same environment and private profile settings as the API and reports presence only. Missing settings are a normal offline state. An unreadable profile yields exit 1 and a sanitized message.

## Files changed

| Files | Purpose |
| --- | --- |
| [package.json](../../package.json), [package-lock.json](../../package-lock.json) | Declare the executable and MIT metadata, allowlist package files and rebuild at prepack. Dependency declarations and lock resolution remain the same. |
| [main.ts](../../apps/cli/main.ts), [doctor.ts](../../apps/cli/doctor.ts) | Add the Node shebang and offline doctor command. |
| [location.ts](../../packages/geniffy/location.ts), [runtime.ts](../../apps/api/runtime.ts) | Share profile and environment resolution between doctor and API startup. |
| [cache.ts](../../packages/verification/cache.ts), [copy-runtime-fixtures.mjs](../../scripts/copy-runtime-fixtures.mjs) | Use module-relative fixtures and stage three reviewed files with the compiled output. |
| [PROGRESS.md](../../PROGRESS.md), this report, [package verification](phase-1a-package-verification.md), [test evidence](phase-1a-test-evidence.md) | Record the milestone, actual test results and remaining gates. |

## Security and remaining blockers

- The inspected archive contains 36 entries and no private configuration, saved records, handoffs, benchmark reports, screenshots or test sources. Three reviewed synthetic programs are included in the compiled layout. A targeted archive scan found no credential markers, synthetic canary or Windows user-directory reference. [Package verification](phase-1a-package-verification.md)
- Doctor works offline without reading the subject repository's `.env`. It reports a credential as present and unverified and never prints the value. Existing private credentials were not used. The package tests used an empty profile and then synthetic credentials for presence checks. No Geniffy writes occurred. Live Geniffy briefing, search and shared handoff were unavailable in this session.
- **Phase 1B release blocker:** Firewall advice can retain BLOCK and a recommended fix when a conflicting seventh source falls outside the six inspected sources. Phase 1A changes fixture lookup only. The ranking and decision code still has the Phase 0 behavior. [Reproduction](readiness-audit.md) · [Gap G08](gap-analysis.md#g08--high--matching-contradictions-and-incomplete-search)
- The service lifecycle and local dashboard distribution still require work. The web bundle is included, while the compiled API still has no static dashboard route. The optional demo benchmarks still depend on the checkout's reports, which are intentionally absent from the archive. Project/key onboarding and live scope remain open. Windows x64 with Node 26 was exercised. The minimum Node version, macOS and Linux remain unverified. [Release gates](release-acceptance-criteria.md)

## Rollback

For an installed test copy, run `npm uninstall --global --prefix <isolated-prefix> devrecall` using the same prefix, or remove the disposable prefix. Remove that prefix from the test shell's PATH or close the shell. The real DevRecall profile and system npm prefix were outside the install.

For development rollback, preserve the uncommitted Phase 0 files and PROGRESS.md changes. Review the Phase 1A-only file list above, then revert those changes selectively or set them aside before switching branches. The original Buildathon history can be inspected from its recorded commits in a separate clean worktree. No branch reset or tag change is required.
