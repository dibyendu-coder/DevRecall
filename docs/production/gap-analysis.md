# Production gap register

Baseline and executed checks are in the [audit](readiness-audit.md). **Critical** means a feature could cross a project, credential or approval boundary. **High** means a core workflow is unavailable or could materially mislead a developer. **Medium** limits support, diagnosis or the claims a release can make. Dependencies below are implementation prerequisites. Design and documentation can proceed independently after Phase 0 approval. All acceptance criteria are proposed tests.

### G01 · High · npm distribution

Private package, no bin mapping, interpreter line or files allowlist. The CLI npm script loads TypeScript through a development dependency. The dry run excluded all compiled files and included judging materials. [Manifest](../../package.json) · [CLI entry](../../apps/cli/main.ts) · [Build include](../../tsconfig.build.json) · [Ignore rules](../../.gitignore)

**Change.** Add a compiled executable, explicit runtime files, engine/license/repository metadata and a build-before-pack check. Keep publishing disabled until release approval. **Depends on** maintainer selection of package name and distribution scope. **Accept when** a locally packed tarball installs into an empty prefix with production dependencies alone. From another directory its shim prints version/help on each supported OS. Its manifest includes the executable and license and excludes private config, submissions, screenshots, tests and fixtures outside an explicit demo profile.

### G02 · High · CLI startup and diagnostics

The operator starts services separately. Status can probe an arbitrary HTTP(S) host and cannot establish provider identity. The source command loads .env from its working context. Invalid arguments, service unavailability and guidance outcomes need distinct machine-readable handling. [CLI entry](../../apps/cli/main.ts) · [Memory client](../../apps/cli/memory.ts) · [Scripts](../../package.json)

**Change.** Provide local start/stop/status and doctor, enforce a common local-origin policy, and document exit and JSON contracts, including argument errors. Resolve product settings from a trusted user location. **Depends on** G01. **Accept when** an empty-profile subprocess can start, inspect and stop one service from another repository, report missing credentials without connecting, diagnose an occupied port, reject a remote status URL and return documented statuses for unavailable/unknown/block/warn.

### G03 · Critical · Project identity and isolation

A constant binds record validation, SDK, handoff, receipt path and UI to devrecall_project. A repository path or user-supplied project string cannot establish ownership. The control-space probe runs during provisioning. The runtime checks the bound identity. [Record schema](../../packages/contracts/memory.ts) · [Client](../../packages/geniffy/client.ts) · [Runtime](../../apps/api/runtime.ts) · [Receipt scope](../../packages/verification/repository.ts) · [Web constants](../../apps/web/data.ts)

**Change.** Bind a canonical workspace to an opaque project in trusted user config, require explicit pairing, and scope all service state and source lookups to that binding. Keep legacy v1 records readable through explicit legacy mapping. **Depends on** a reviewed binding and trust model. **Accept when** two roots with identical record IDs, names and queries can run concurrently with separate test credentials. Unknown roots, swapped keys, missing limited flag, aliases to another project and mismatched stored records produce zero foreign content calls. Check drafts, receipts and handoffs as well as HTTP.

### G04 · Critical · Key custody and onboarding

The PowerShell wrapper prompts for an owner key and changes a directory ACL. App provisioning may write a marker, creates the restricted key and revokes a known new key on validation failure. Interruption can leave an orphan or partial file. The loader reads a plaintext app.env, without checking owner/mode at read time. No portable pairing or rotation command exists. [Provisioner](../../apps/provision/provision.ts) · [Wrapper](../../scripts/provision.ps1) · [Credential location](../../packages/geniffy/location.ts) · [Loader](../../apps/api/runtime.ts)

**Change.** Prefer pairing a user-supplied restricted key through a protected prompt. Separate owner-only operations, check secret-store permissions, support revocation/rotation and interruption recovery. **Depends on** G03 and the service-use decision in G18 for live validation. **Accept when** a credential-free start performs zero remote calls, isolation checks precede content, malformed/owner/revoked keys fail closed, insecure secret paths are refused, rotation invalidates the previous binding, and simulated interruption gives a recoverable status without exposing a key. Inspect argv, logs, child environments, config and browser assets using synthetic canaries.

### G05 · Critical · Effective agent permissions

OpenCode enables hosted MCP through an environment bearer. Codex examples merge private configuration. The guided launcher reads the app credential and gives it to the Codex process with a read-tool allowlist and shell exclusion. A one-space bearer can still mutate that space through other clients. Direct MCP writes bypass local preview. [OpenCode config](../../opencode.json) · [Replay](../../scripts/cache-codex-replay.mjs) · [Setup](../geniffy-integration.md) · [Provider key capabilities](https://docs.geniffy.com/keys-and-spaces)

**Change.** Offer a narrow, local read interface to agents. Keep provider credentials with the broker, scope the local client to one binding, and install version-specific settings with preview and undo. **Depends on** G02–G04. **Accept when** each supported client can retrieve only its selected project's data with no provider key in its config or tool subprocesses. Effective tool discovery exposes only approved operations. Config installation preserves existing entries, handles conflicts and reverses its own edits.

### G06 · High · Dashboard distribution and fixture coupling

Vite emits assets and proxies to the API. Fastify has no static route. Overview/registry/benchmark links refer to a fixed incident. The fix panel's demo-source error can mask other search results. Handoff comparison defaults depend on the demo ID. Local reports and cache verification read checkout-relative files, including under docs/verification. [Vite](../../apps/web/vite.config.ts) · [Server](../../apps/api/server.ts) · [Pages](../../apps/web/pages.tsx) · [Reports](../../packages/benchmark/reports.ts) · [Cache verifier](../../packages/verification/cache.ts)

**Change.** Serve packaged assets on one loopback origin. Use selected project data and distinguish empty/unavailable/local-artifact errors. Isolate optional demonstration assets with package-relative paths. **Depends on** G01–G03. **Accept when** every advertised view loads from the installed package without Vite or the checkout. A fresh project never requests the demo ID. Local benchmark absence yields a local empty/absent state, an outage has a distinct state, and a failed demo request cannot hide project results.

### G07 · High · Everyday engineering capture

General draft input accepts synthetic content. Only reviewed fixtures stage engineering evidence. Handoff creation requires a retrievable engineering incident with a revision. A real project's first useful decision, failed attempt or session may have no such incident. [Draft gate](../../packages/geniffy/service.ts) · [Fixture dispatch](../../packages/verification/runner.ts) · [Handoff creation](../../packages/handoff/service.ts)

**Change.** Add bounded schemas for self-reported observations, rationale, failed attempts and standalone handoffs. Give execution attestation its own path. Stage sanitized content locally for exact review. **Depends on** G03, G15 and the approval workflow in G16. **Accept when** an empty project can stage a decision and handoff with explicit done/next/broken, cancel both with zero provider writes, or approve the exact preview. Supplied evidence fields cannot promote a self-report into a verified fix.

### G08 · High · Matching, contradictions and incomplete search

Search requests up to 20 hits, drops unusable labels, deduplicates IDs and loads six sources. The six-source truncation check only changes NO_KNOWN_CONFLICT. It leaves positive recommendations intact. Distinct IDs can disappear behind the provider hit limit. Equivalent solutions are compared by normalized text. Paraphrases and shared generic tokens can miss or exaggerate agreement. The seven-hit probe reproduced an overconfident BLOCK. [Search](../../packages/geniffy/index.ts) · [Evaluation and advise](../../packages/verification/guidance.ts) · [Existing tests](../../tests/guidance.test.ts)

**Change.** Track retrieval completeness and reasons, surface source disagreement independently of a proposed approach, and use stable incident/test references to support exact claims. Bound costs and withhold strong results when relevant competing evidence is unresolved. **Depends on** G03. **Accept when** moving a contradiction across positions 1, 6, 7 and the provider cap cannot yield a definitive BLOCK or recommended fix on an incomplete set. Test invalid metadata, duplicate/clashing IDs, synonyms, negation, changed operators, unrelated problems and request errors. A true empty scoped response must remain distinguishable from incomplete lookup.

### G09 · High · Applicability after change

Freshness compares six supplied values. Generic requests default to an empty context. Matching path names do not prove matching file contents. The product does not derive repository state, track changes to transitive dependencies or use elapsed time as a reason for review. Unknown freshness may still be displayed with fix status verified. [Comparison](../../packages/verification/guidance.ts) · [Context schema](../../packages/contracts/guidance.ts) · [CLI inputs](../../apps/cli/memory.ts) · [Fix display](../../apps/web/ui.tsx)

**Change.** Derive a minimal, versioned local context at use time. Distinguish historical execution from current applicability, and encode explicit revisit conditions and retest time. **Depends on** G03. **Accept when** changing a lockfile, runtime, dirty tracked input, test harness or declared environment dimension invalidates the matching recommendation without manual JSON. Missing context, unsupported capture and elapsed review dates display a reason. A changed context permits reconsideration of a previously failed approach.

### G10 · High · Decision reversal and handoff lineage

Decisions contain choice/reason/revisitWhen. Mutation guards allow correction/removal only of synthetic sources. Resume checks an exact incident citation, then infers supersession from parent labels in a ten-item list. It evaluates only the cited incident and does not independently require a learned handoff or prove this is the active branch from source content. Two agreeing references cannot resolve a contradictory decision in another record. [Schemas](../../packages/contracts/memory.ts) · [Approval](../../packages/geniffy/service.ts) · [Resume](../../packages/handoff/service.ts) · [Provider listing](../../packages/geniffy/index.ts)

**Change.** Support approved, scoped supersession with stable record/revision links. Preserve old records and explain which circumstances changed. Validate lineage from sources, handle forks and pagination, and distinguish pending processing from usable guidance. **Depends on** G07–G09. **Accept when** A→B reversal preserves A for its original scope, two competing children require review, and a pending, changed, cyclic, dangling, cross-project or truncated branch cannot become actionable. Selecting an old handoff must show its successor and explain its status.

### G11 · High · Automatic retrieval and handoff

AGENTS.md tells the model to call tools. The replay prompt supplies the ID and exact procedure. Neither establishes execution before the first relevant edit or after an interrupted session. Historical evidence records an earlier shell failure. [Agent instructions](../../AGENTS.md) · [Replay launcher](../../scripts/cache-codex-replay.mjs) · [Replay results](../verification/phase-6.3.md)

**Change.** Implement opt-in, capability-tested adapters per host version. Use a sanitized task cue on start, a proposed approach when available before an action, and a draft-only closing event. Expose manual fallback and missed events. **Depends on** G05, G07–G09. **Accept when** a fresh Codex session and a fresh OpenCode session, given only the task, retrieve the seeded failure before an applicable edit with no incident ID in prompts/config. Repeat offline, with hooks disabled, and with interruption. Record ordering, observed agent choice and unsaved handoffs. Label all outcomes advisory.

### G12 · High · Evidence portability and execution trust

Fixture trust depends on a local digest marker. A different machine classifies the same learned source as reported. verify-repo requires two trusted flat .mjs snapshots, unchanged test bytes, matching counts and a red-to-green change. A digest can detect alteration but cannot identify a trusted issuer. Child processes inherit user filesystem/network authority. [Fixture receipts](../../packages/verification/receipts.ts) · [Repository runner](../../packages/verification/repository.ts) · [Threat boundary](../security.md)

**Change.** Define a portable evidence envelope with runner/version, scope, historical environment and precise input/test digests. Support independent, explicit local re-verification of a supported repository profile. Keep user-selected test execution local. **Depends on** G03, G09. **Accept when** machine B imports A's receipt as historical evidence, independently reproduces red and green with matching bytes, and records its own trust decision. Changed harness, mismatched totals, unsupported runner and tampered payload cannot qualify. No HTTP, memory or agent tool can choose an arbitrary executable.

### G13 · High · Supported platforms

The provisioner uses Windows ACLs, the browser harness defaults to Edge at a fixed path and the benchmark/replay harnesses assume a particular npm layout. Tests include real path and hard-link semantics. Only Windows ran in this audit. [Provision wrapper](../../scripts/provision.ps1) · [Browser harness](../../scripts/dashboard-browser.mjs) · [Agent harness](../../packages/benchmark/agent.ts) · [Path tests](../../tests/phase6.test.ts)

**Change.** Discover capabilities, use platform-appropriate secret storage and executable resolution, and explicitly mark optional demo harnesses. **Depends on** G01, G02, G04. **Accept when** installed CLI startup, secure pairing, path/permission rejection and teardown work on Windows, macOS and Linux with paths containing spaces. Test the declared minimum Node and a supported LTS version. A skipped platform control is an open gate until equivalent coverage is recorded.

### G14 · High · CI and release controls

Build/test/typecheck scripts and a lockfile exist. The tracked tree has no CI release workflow, tarball consumer test, release checklist with per-version results or package provenance. Historical npm audit results age with the dependency set. [Manifest](../../package.json) · [Lockfile](../../package-lock.json) · [Historical release checks](../verification/phase-6.md)

**Change.** Run isolated CI from the lockfile, inspect the exact release archive, inventory bundled licenses and dependencies, and introduce a reviewed release and rollback procedure. **Depends on** G01. **Accept when** an unprivileged PR build completes offline product tests without provider secrets, and a release candidate passes the OS matrix, package scan and consumer install. A maintainer must authorize publishing that exact artifact. Rehearse withdrawal/deprecation and upgrade from the preceding test release.

### G15 · Critical · Local authorization, privacy and output

CLI authority rests on loopback and caller headers. Any same-user process can imitate that client. The write flag and digest bind a payload, without identifying a human. Queries as well as saves send text to Geniffy. Filtering catches patterns, not every sensitive string. CLI Markdown escapes content. Dashboard handoff export concatenates unescaped fields and always labels the proposed next action as current in the copied text. [HTTP gate](../../apps/api/memory.ts) · [Filtering](../../packages/geniffy/safety.ts) · [CLI renderer](../../apps/cli/briefing.ts) · [Dashboard export](../../apps/web/data.ts)

**Change.** Give reads, execution and human approval distinct local capabilities. Minimize outbound fields, require deliberate enablement of remote search and writes, and centralize inert text rendering including clipboard output. **Depends on** reviewed single-user boundary in the [threat model](security-threat-model.md). **Accept when** local callers holding only read authority cannot approve or run tests, browser requests cannot mutate, canned secret/PII markers are rejected before transport, and hostile multiline formatting survives every view/export only as quoted data. A stale suggested action is labeled historical in every format. Document residual same-user compromise.

### G16 · High · Provider outage and mutation recovery

SDK retries are disabled. Safe error codes distinguish timeout/rate/auth/404. Advice catches failures as UNKNOWN. Draft and per-record locks live in one process. Approval consumes a draft before remote I/O and may create its receipt before remote acceptance. Revision check then mutation is not a cross-process compare-and-swap. A local file error can be labeled PROVIDER_FAILURE. The integration guide's read-backoff advice is not an implemented policy. [Client](../../packages/geniffy/client.ts) · [Approve](../../packages/geniffy/service.ts) · [Error mapping](../../apps/api/memory.ts) · [Guide](../geniffy-integration.md)

**Change.** Make status/reconciliation explicit, use bounded cancellable read retries only for transient faults, and record minimal local operation metadata. Serialize a project's writer and verify provider concurrency semantics before promising safe distributed edits. **Depends on** G03, G15. **Accept when** mocked revocation, quota, timeout, unavailable source, dropped response after acceptance, crash and double approval each yield an explicit state. Reconnect and reconcile by stable ID/digest. No silent fallback, duplicate write, blind mutation retry or unapproved resubmission.

### G17 · Medium · Benchmark claims

Two pairs on one controlled problem yielded zero saved steps. The baseline/assisted harness supplies the historical approach. Cache replay is guided and has no comparative productivity result. [Report validator](../../packages/benchmark/reports.ts) · [Paired run](../verification/phase-6.md) · [Guided replay](../verification/phase-6.3.md)

**Change.** Separate repeatable correctness tests, unscripted discovery trials and optional productivity studies. Preserve neutral outcomes. **Depends on** G11 for agent trials. **Accept when** a fresh-task protocol hides IDs and answers, freezes task/test/model/host metadata, reports all attempts including failures, and distinguishes retrieval, actual avoidance and measured savings. Ship no performance claim without a matching baseline and reported sample size.

### G18 · High · Licensing, provider terms and onboarding

Root and pinned SDK licenses are MIT. Default package contents include third-party-branded buildathon materials. Public terms govern hosted access and restrict service resale. Public documentation describes spaces around users and separately describes teams. The exact account arrangement, supported region, limits, and approvals for everyday shared project use were not verified live. [License](../../LICENSE) · [Pinned dependency](../../package.json) · [Submission assets](../buildathon-readme-template.md) · [Geniffy terms](https://www.geniffy.com/terms) · [Keys and spaces](https://docs.geniffy.com/keys-and-spaces)

**Change.** Define the BYO-account integration, review every shipped asset and notice, document data flow, plan limits, retention and account/key setup. Seek provider clarification for uncertain shared-space rights or behavior. Keep unrelated materials out of the artifact. **Depends on** maintainer choice of distribution and account model. **Accept when** the exact tarball has a license/notice inventory, unresolved assets are excluded, a dated release review identifies the applicable terms and supported topology, and a new developer can follow the provider-optional onboarding plus disconnect/rotation guide. Record provider confirmation for unresolved points before enabling those modes.
