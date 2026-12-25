# DevRecall production readiness audit

**CONDITIONAL GO for production development, subject to maintainer review of Phase 0. Public release is blocked.** The code already distinguishes provider acceptance, source retrieval and locally attested test evidence. Preserve those properties. The first development milestone should give a developer with an empty profile a working local executable. Connecting real project memory comes later.

Audited on 2026-12-25 against clean commit `d2624adf34ce1c0fd6cac6c8ddc16dd133628470`. The [gap register](gap-analysis.md) gives the severity, source, prerequisite and test for each finding. The [target architecture](target-architecture.md), [roadmap](development-roadmap.md), [threat model](security-threat-model.md) and [release gates](release-acceptance-criteria.md) describe proposed work. Production phase numbers are independent of the historical buildathon phases.

## What ran

Checks used a Git archive of the audited commit, existing dependencies resolved from the parent checkout, an empty Windows user profile for the product, offline npm and disabled writes. No dependency installation took place. This exercises a clean source snapshot and a credential-free runtime. An npm install on a clean machine remains untested.

| New check on Windows, Node 26.15.1, npm 11.17.0 | Observed result |
| --- | --- |
| `npm.cmd run typecheck` | Exit 0. The project checks apps, packages and tests under strict TypeScript. |
| `npm.cmd run build` | Exit 0. TypeScript emitted the API, CLI and packages. Vite 7.3.8 emitted HTML, JS and CSS under dist/web. Provisioning is outside the compiler's build include. |
| `npm.cmd test -- --no-file-parallelism` | Vitest 4.1.12, eight files, 60 passed, one skipped. The suite includes mocked provider traffic, local HTTP and real fixture subprocesses. |
| Focused rerun of “rejects hard-linked implementation files” outside the Windows sandbox | One selected test passed. The test skips when Windows denies hard-link creation. The other 12 tests in that file were filtered out. Together the two invocations exercised all 61 cases successfully. |
| `npm.cmd pack --dry-run --json --ignore-scripts --offline`, after building | npm used .gitignore. Of 144 entries, zero were under dist, 48 were under docs/verification and 12 under benchmarks. The list included CLI TypeScript, slides and LICENSE. No tarball was published or installed. |
| Compiled CLI by explicit path from the empty profile directory | Help listed the commands below and version printed 0.1.0. This depended on the compiled snapshot and existing dependencies. |
| Fastify injection against the compiled runtime from that directory | Health 200, connection 503 MEMORY_DISABLED, local receipts 200, root 404 NOT_FOUND. Benchmarks returned 502 PROVIDER_FAILURE when their checkout-relative local data was absent. No provider was configured. |
| Controlled delay fixture and in-memory guidance evaluation | With simulated local attestation and learned status, exact retry returned BLOCK. A changed environment or dependency returned WARN and withheld the fix. Empty comparison context returned WARN with fix status verified, freshness unknown and recommended false. |
| Seven-hit guidance probe using an in-memory provider | The first six sources supported one fix. A contrary solution occupied position seven. Bounded advice returned BLOCK, truncated true and a recommended fix. Evaluating all seven returned WARN with conflict true. An independent repeat against checkout source used seven schema-valid records with distinct record and source IDs and reproduced both outcomes. |

To repeat the ranking check offline, generate the reviewed delay fixture with verifyFixture, clone its approved payload seven times with distinct IDs, and change the seventh solution text and its corresponding solution-run approach together. Validate all seven using MemoryRecord. Supply an in-memory search/get adapter in that order, learned processing and a simulated matching receipt for each record. Compare advise against evaluate over the full list with the original problem, context and failed approach. This tests the effect of a bounded candidate set. It makes no claim about how frequently Geniffy would return this ranking. [Evaluation code](../../packages/verification/guidance.ts)

**Historical evidence.** The Phase 6 log records two paired OpenCode trials with zero steps saved in each pair. The assisted harness supplied recall before generation. The Phase 6.3 log records a guided Codex replay, two controlled failed approaches and a passing seven-case suite. The prompt supplied the incident ID, required both checks and requested the verified alternative. An earlier Windows replay retrieved memory but could not run the shell. These records support scoped retrieval and supervised reuse on that setup. They leave spontaneous discovery and general productivity unmeasured. [Paired trials](../verification/phase-6.md) · [Cache replay](../verification/phase-6.3.md) · [Replay launcher](../../scripts/cache-codex-replay.mjs)

**Unverified here.** No Geniffy connector was exposed or found in the plugin directory. Dedicated space, key restrictions and live tool schemas could not be verified in this session. The session briefing and pre-fix searches were unavailable. No personal memory or credential files were used for recall. No hosted calls, provisioning, live benchmark, browser replay, dependency vulnerability scan, actual npm install, macOS/Linux run or agent configuration change formed part of this audit. Current external statements below are documentary evidence.

## Runtime and command surface

Commander sends loopback HTTP to Fastify. Zod validates records, mutations and guidance. The SDK client checks scoped identity and fetches source text by provider ID, verifies the application ID and exact serialized record, then attaches a content revision. The service keeps expiring approvals in process memory. The separate agents can also access hosted MCP directly. Geniffy holds shared incident content. Local files hold receipts and demo benchmark artifacts. Losing the provider removes shared recall. [CLI](../../apps/cli/memory.ts) · [API](../../apps/api/memory.ts) · [Adapter](../../packages/geniffy/index.ts) · [Approval service](../../packages/geniffy/service.ts)

| Actual command | Dependency and usability |
| --- | --- |
| version, --version, --help | Work without an API. The npm script runs source through tsx. There is no installed shell command. |
| status, connection | Status calls /health and reports configuration, always with unverified connectivity. Connection explicitly calls the provider scope check. Status accepts remote HTTP(S) origins, whereas memory calls restrict the origin to local HTTP. |
| search, get, processing | Query scoped facts, reconstruct an original source by application ID, or read its processing state. Provider IDs and DevRecall record IDs have different meanings. |
| check, fixes, advise, context | Accept a problem, proposed approach and manually supplied JSON context or demo fixture. A check needs an approach for a meaningful retry decision. The CLI maps BLOCK/WARN/UNKNOWN to exits 2/3/4, normal results to 0, request errors to 1. Invalid arguments can also produce a non-success exit. Consumers need the structured outcome. |
| verify, verify-repo | The former stages only reviewed delay/cache fixtures via HTTP. The latter executes approved flat Node ESM snapshots locally and can save a local receipt. It has no route to create a shared repository fix. |
| submit-synthetic, approve | Create a fixed example or confirm the exact pending digest. API mutations also support revision-checked correction/deletion of synthetic records. The CLI lacks a general-purpose incident authoring or reversal workflow. |
| handoff create/list/show, resume, context --handoff | Stage a local JSON handoff referencing an existing engineering incident, list bounded results and resume by chosen ID. Every shared write requires approval. The API also exposes briefing, with no standalone CLI briefing command. |

Command definitions and output formatting are in [main.ts](../../apps/cli/main.ts), [memory.ts](../../apps/cli/memory.ts) and [briefing.ts](../../apps/cli/briefing.ts).

## Coverage of the 18 audit areas

| Area | Static inspection and effect | Gaps |
| --- | --- | --- |
| 1. Architecture/debt | Domain contracts and a provider adapter already exist. Guidance imports concrete adapter types. Fixture, web, handoff and benchmark code all carry product assumptions. The architecture document says only delay can stage memory, while the runner also dispatches cache. | G02, G03, G06 |
| 2. CLI | Direct invocation can work elsewhere. Most commands need a separately started API, a known ID or hand-built context. Present help describes delay for some flags that also accept cache. | G01–G03 |
| 3. Distribution | Private ESM package, no bin, shebang, files allowlist or release pipeline. A successful build produces artifacts the default pack omits. | G01, G14 |
| 4. Hardcoding | Fixed project and demo IDs, cwd-relative cache inputs and report directory, default Edge location and APPDATA npm agent paths. The UI initializes some real views with the delay demo. | G02, G03, G06, G13 |
| 5. Project isolation | Schemas require one literal project. Provisioning verifies default and bound scope and a denied control space. Normal reads check the bound identity. Two repositories owned by one developer have no independent binding in this model. | G03 |
| 6. Credentials | Masked Windows owner prompt, exclusive file creation, locked directory ACL, restricted key read-back and best-effort revocation are implemented. Private plaintext files and environment inheritance remain trust boundaries. | G04, G05 |
| 7. Agent integration | OpenCode's committed configuration enables remote bearer MCP in its v1 format. Codex setup is manual TOML or a replay-specific launcher. Neither installs DevRecall's lifecycle into another repo. | G05, G11 |
| 8. Retrieval/capture/handoff | AGENTS.md requests manual briefing, search and closing notes. Drafts expire after ten minutes. Handoffs require an existing engineering incident. No generic session capture or reliable stop handler exists. | G07, G10, G11 |
| 9. Firewall | NFKC, case, whitespace and final-period normalization preserve operators in exact matches. Loose matching requires two shared words of three or more characters and at least half the smaller vocabulary. A BLOCK needs exact problem and approach, complete current context, a learned source and local proof. It is an advisory return value. | G08, G09, G11 |
| 10. Fix registry | Execution records bind test, harness, revisions and runs. An empty local file named for the approved payload digest establishes fixture attestation. Independent two-file receipts have their own validation and dashboard view. | G07, G12 |
| 11. Freshness | Compares revision, file names, component, framework, dependency map and environment. Paths normalize separators and sort. Fixtures derive Node/platform context. Generic callers supply it. Time is recorded but does not expire or revalidate evidence. | G09 |
| 12. Reversals/conflict | Search rejects reported clashes and inconsistent source IDs. Evaluation compares equivalent proven solution text, and matching failed approaches against solutions. Free-text revisit conditions and handoff parent links do not implement general decision supersession. | G08–G10 |
| 13. Dashboard | Vite build works. Fastify serves health and memory routes only. Vite dev/preview supplies the loopback proxy. Dashboard renders read-only views and copies Markdown or JSON. | G06, G15 |
| 14. Platforms | Node libraries handle many paths portably and .gitattributes fixes LF for evidence. Provisioning, browser checks and agent harnesses assume Windows. Declared Node minimum and Unix environments need their own tests. | G13, G14 |
| 15. Security/privacy | Loopback bind, Host/Origin/fetch-site/client checks, no-store responses, limited requests, filtered payloads and inert source rendering narrow exposure. Local callers and agent environments remain privileged. | G04, G05, G12, G15 |
| 16. Provider failure | Eight-second SDK deadline, retries disabled, sanitized errors and UNKNOWN guidance. Pending drafts disappear on restart. Recovery of uncertain writes needs an operator and a fresh preview. | G10, G16 |
| 17. Tests/release | Eight Vitest files cover contracts, fixtures, SDK mocks, CLI failure, UI route permissions and provisioning rollback. No tracked CI workflows or install-from-tarball gate. Benchmark reports depend on a specific model/task. | G13, G14, G17 |
| 18. Geniffy and licensing | Root license and pinned SDK are MIT. Hosted-service permissions, current plan, use of project/team spaces, consent to send queries and rights to buildathon assets are separate release decisions. | G04, G18 |

## Five production scenarios

| Scenario | What a developer gets today | Evidence needed before release |
| --- | --- | --- |
| Old failed approach becomes correct | A supplied environment change weakens BLOCK to WARN. The old failure still exists. A caller reusing old context can still get BLOCK. No first-class way to approve an engineering reversal. | Detect the change, rerun an approved red/green comparison, link its scope to the old record, then show both explanations. G09, G10 |
| Dependency upgrade invalidates a verified fix | Changing the supplied version map marks a proven fix stale and removes its recommendation. An unreported upgrade is invisible. Unknown context can still display “verified.” | Change a real fixture lockfile without passing context manually. Require revalidation before recommending. G09, G12 |
| Two sources disagree | Two current, locally supported solutions can suppress recommendations. The new seven-hit probe shows a contradiction outside the inspection window can leave both BLOCK and a recommendation. Separate decision prose has no conflict model. | Run contradictory records in both orders, including across the fetch boundary. Require review until scoped supersession resolves it. G08, G10 |
| Install on an empty machine | There is no distributable executable. From compiled files with dependencies available, health works and memory is disabled. Starting the API alone gives no dashboard. | Install the candidate tarball in a disposable profile, run one local command from an unrelated repo, then explicitly pair or remain disconnected. G01, G03, G04, G06 |
| Fresh agent proposes a known failed change | The client must invoke retrieval and supply an approach. A client can ignore any exit code. MCP availability and a guided replay do not establish automatic pre-edit delivery. | Give each supported agent only a task, record event order before its first relevant edit, and test unavailable hooks and outages. G05, G08, G11, G17 |

## Provider and host evidence

The installed Geniffy 0.8.0 declarations expose space-bound keys, sources and memories. The declared me() result omits limited. DevRecall checks the runtime field and rejects a missing value. The provider documents one-space keys with read **and write** authority, creation on first write and separate account authority for key management. Verify project-as-space support for the intended ownership arrangement before onboarding others. [Adapter scope check](../../packages/geniffy/client.ts) · [SDK documentation](https://docs.geniffy.com/sdks/typescript) · [Keys and spaces](https://docs.geniffy.com/keys-and-spaces)

Public MCP documentation describes briefing with an optional cue, search with a required query, and fetch using a provider-prefixed source or memory ID. It also documents mutating tools and plan-gated capabilities. Discovery against each actual credential and host version is still required. Learned-material Review and DevRecall note approval have different scopes. [MCP tool schemas](https://docs.geniffy.com/mcp/tools) · [Review](https://docs.geniffy.com/recall/review) · [Pricing and usage](https://geniffy.com/pricing)

Codex documents trusted session and tool lifecycle hooks. Current OpenCode documents a nested mcp.servers configuration and plugin versioning. The repository's OpenCode smoke test explicitly targets v1. Host extensions make opt-in retrieval plausible. Compatibility, timing and effective permissions must be verified per supported version. [Codex hooks](https://developers.openai.com/codex/hooks/) · [Codex MCP](https://developers.openai.com/codex/mcp/) · [OpenCode MCP](https://opencode.ai/docs/mcp-servers/) · [OpenCode plugins](https://opencode.ai/docs/plugins/)

The installed SDK includes an MIT license. DevRecall's LICENSE covers its software subject to notice retention. Geniffy's terms restrict reselling or copying its service. Its privacy policy describes processing of submitted material and model providers. A BYO-account CLI should disclose the destination and data before enabling remote features. Record the distribution review and any needed provider clarification before release. [Repository license](../../LICENSE) · [Geniffy terms](https://www.geniffy.com/terms) · [Privacy](https://www.geniffy.com/privacy) · [Provider licensing statement](https://geniffy.com/about)

**Decision requested.** Approve the offline packaging milestone and the proposed project trust boundary, or return the design for revision. Phase 1 has not started. No Geniffy handoff was saved.
