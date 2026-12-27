# Phase 2 report

**CONDITIONAL GO for local project isolation review.** The private CLI runs in independent Git repositories, refuses cross-project requests and preserves the tested firewall behavior. Public release and live multi-project authorization remain blocked. Phase 3 requires separate approval.

## Preflight and scope

Reviewed the six production audit documents, all three Phase 1A and three Phase 1B documents and PROGRESS.md. The working tree started clean on `production/phase-1a`, tracking `origin/production/phase-1a` at `e7d358df3e01cd8f9ff82e6a8cf2bc2bb7045415`. The [binding proposal](phase-2-project-architecture.md) was written before implementation. No branch change, commit, push, publication, remote migration or live provider operation was performed. Existing historical fixtures and evidence remain in place.

The product boundary is one trusted OS user, one private registry and one API process per active Git worktree. Users explicitly associate a local ID with a separate authorized Geniffy space. Registration works offline. Unbound worktrees do not inherit another project's configuration. The CLI has no implicit current project outside the selected worktree.

## Assumption inventory and changed surfaces

| Source | Previous assumption and Phase 2 disposition |
| --- | --- |
| `apps/cli/{main,memory,doctor}.ts`, `package.json`, `.env.example` | Fixed project and implicit dotenv loading removed from normal operations. Added project bind, project status and serve. CLI checks a binding fingerprint before sending a query, then includes the capability and project ID. Synthetic incident and fixture commands remain explicitly legacy-only. Package stays private with the same bin, shebang and compiled allowlist. |
| `packages/contracts/{project,memory,handoff}.ts`, `packages/verification/guidance.ts` | Centralized the original name as a compatibility constant. Record, mutation, handoff and guidance schemas now require the selected project. Historical schema exports retain exact legacy checks. No changes to ranking, conflict rules, budgets or recommended-fix thresholds. |
| `packages/geniffy/{bindings,location,client,index,service}.ts` | Replaced a global project and mixed credential sources with explicit registration, paired settings and space-bound identity checks. New indexes include project labels. Project-specific schemas validate outgoing and incoming records. Drafts and replay state belong to one service. The standalone isolation probe remains part of historical provisioning only. |
| `apps/api/{config,runtime,main,server,memory}.ts` | Startup requires a resolved worktree. An unbound library server exposes health only. Normal memory routes check binding, local client, method, project assertions and strict inputs. Client-supplied data cannot construct or switch providers. Existing localhost, rate, write and preview controls remain. |
| `packages/handoff/service.ts`, `packages/verification/{receipts,repository}.ts` | Handoffs carry the service project. The fixture digest directory and local Node receipts are selected by project. Reads validate membership and digest. The original flat digest path is available only for explicit legacy use. No imported receipt qualifies an arbitrary repository fix for recommendation. |
| `apps/web/data.ts`, `apps/web/{main,pages}.tsx`, `apps/web/vite.config.ts` | Replaced static scope with API bootstrap and a pinned read-only proxy. Nonlegacy views skip automatic queries for the hardcoded duration incident, cache examples and demo context. Handoff comparisons default to empty context. The benchmark page and its original source link are legacy-only. No layout redesign. |
| `packages/benchmark/reports.ts`, `scripts/{benchmark,check-local,dashboard-browser,cache-codex-replay}.mjs` | Historical source IDs, demo records, fixed model and paths remain evidence-specific. Added explicit legacy guards. Benchmark data resolves from the bound root. Historical agent workflows that change into unbound scratch directories cannot reuse the original project's API implicitly. No historical replay was run or recertified. |
| `packages/verification/{runner,cache,fixture}.ts`, `apps/web/benchmarks.tsx`, `scripts/copy-runtime-fixtures.mjs` | The two frozen test profiles, known record links, relative fixture files and pinned digests remain historical inputs. The bound service gates controlled verification and demo-only endpoints. These files were preserved. |
| `apps/provision/*`, `scripts/provision.ps1`, `opencode.json`, `packages/benchmark/agent.ts`, `scripts/cache-discovery.mjs` | Existing owner-key workflow, project-specific control space, native MCP environment references, Windows binary locations and approved demo paths remain outside the packaged CLI's binding system. No key or agent configuration changes. They are not general onboarding tools. |
| `tests/binding.ts`, `tests/isolation.test.ts`, existing cache, dashboard, firewall, guidance, handoff, memory and phase6 tests, `scripts/phase2-smoke.mjs` | Explicit test bindings replace ambient assumptions. New tests use disposable Git repositories, synthetic credentials, mock transport, real local fixture execution and installed CLI/API processes. |
| `README.md`, `docs/security.md`, `docs/production/phase-2-*.md`, `PROGRESS.md` | Updated startup, threat boundaries, compatibility, evidence and approval status. The original submission narrative, images and historical verification artifacts remain historical. |

## Verification and limits

[Executed evidence](phase-2-isolation-evidence.md) records 30 focused passes and all 91 distinct tests passing across the suite and one isolated hard-link rerun. Type checking, production build, private pack, offline install, shim checks and the local dashboard proxy check passed. The first handoff schema regression and type errors were corrected. An initial manual shell check lost its scratch path. Git configuration writes were blocked, the checkout state was checked and the corrected test passed.

[Geniffy keys and spaces](https://docs.geniffy.com/keys-and-spaces) documents limited keys for dedicated individual spaces. That supports this narrow design. Provider space isolation is the external authorization boundary. Local labels, schemas, capability checks and mock results are additional application safeguards. This phase did not establish real provider authorization, account identity, cross-account ownership or team sharing. Real key and label interoperability, live wrong-space denial and authorized read-back remain unverified. The project-scoped Geniffy briefing and search tools were unavailable in this session. No shared handoff was saved.

## Remaining gates

| Priority | Required evidence before expanding scope |
| --- | --- |
| Release blocker | Under a separate approved test plan, verify dedicated restricted identities, actual negative cross-space authorization, provider label behavior and canonical read-back. Confirm account ownership and permitted distribution. Do not enable remote access where this cannot be established. |
| Release blocker | Establish credential onboarding and rotation, safe local process boundaries, and independent Codex and OpenCode scope checks. A process controlling the same OS account can read local files or impersonate dashboard requests. Direct MCP use bypasses this API. |
| Release blocker | Repeat installation, worktree discovery, filesystem permission and concurrency checks on the minimum Node runtime, macOS and Linux. Test linked worktrees, path aliases and interrupted registry writes on supported filesystems. Only Node.js 26.15.1 on Windows was measured. |
| Operational limitation | Git is required for registration. There is no automatic relocation or unbind, cross-device receipt transfer, credential selection by repository, hosted dashboard or new general capture runner. The API stays pinned until stopped. Snapshot inputs must be reviewed. |

Follow the [migration guide](phase-2-migration-guide.md) for explicit legacy registration, running separate servers, private backup and rollback. Review this phase before authorizing any further development.
