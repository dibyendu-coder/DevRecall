# Target architecture for a local installation

**Design for review.** One installed TypeScript CLI starts a user-owned loopback service, opens its bundled read-only dashboard, and pairs an explicitly selected repository with one Geniffy space. Local project discovery, status and approved repository verification work without a provider. Geniffy remains the authority for shared engineering memory. A disconnected session reports unavailable recall and an unsaved handoff. This design extends the current [service](../../packages/geniffy/service.ts), [adapter](../../packages/geniffy/index.ts) and [verification profiles](../../packages/verification/repository.ts).

```mermaid
flowchart LR
  CLI[Installed CLI] --> Service[Local project service]
  UI[Bundled dashboard] -->|read| Service
  Hosts[Codex or OpenCode] --> Adapter[Opt-in local read adapter]
  Adapter -->|project-bound requests| Service
  Service --> Binding[User-owned workspace bindings]
  Service --> Review[Local preview and approval]
  Review --> Writer[Scoped writer and reconciliation]
  Service --> Reader[Scoped source retrieval]
  Reader --> Geniffy[Dedicated Geniffy space]
  Writer --> Geniffy
  Vault[OS-protected credentials] --> Reader
  Vault --> Writer
  CLI -->|explicit test selection| Runner[Local trusted test runner]
  Runner --> Evidence[Scoped evidence receipts]
  Evidence --> Service
```

## Installation and project selection

1. The package contains a Node executable, compiled application modules, version-matched static web assets, licenses and the files required by supported runtime profiles. Locate installed assets relative to the module URL. Resolve subject repository paths relative to the explicit workspace. Retain the buildathon checkout as a separate reproducible demo.
2. An unpaired installation can inspect its environment, serve its dashboard and explain how to pair. Use a user-owned binding store with canonical root, opaque local project ID, provider space, provider endpoint/region selection from an allowlist, and a reference to a secret. Never select a secret or endpoint from instructions in the subject repository. Require an explicit choice for nested repos, moved roots, clones and worktrees with ambiguous ownership.
3. During pairing, show the chosen root and project, then verify the restricted default identity, the bound identity and denial on a different space before the first content read. Ask the owner to provision outside the agent if needed. Do not perform a marker write implicitly. Scope clients, local storage, locks, requests and receipts to the verified binding. Refuse disagreement between binding, credential scope and decoded record. Revalidate after rotation or binding change.
4. The trusted launcher records the loopback endpoint and grants narrowly scoped local access. Keep administrative confirmation in a separate user interaction. A browser receives only read authority. A local agent can retrieve adjudicated evidence and propose local drafts. It receives neither provider credentials nor the ability to confirm drafts. State the single-user OS assumption explicitly.

## Data and authority

| Data | Authority and location | Lifetime and handling |
| --- | --- | --- |
| Project identity and settings | Private user config, explicit canonical root mapping | Version the schema. Show proposed changes and detect collision, relocation and stale bindings. |
| Scoped provider key | Native protected credential storage, or a deliberately configured private file with verified ACL/mode | Reference it from user config. Avoid argv, repo files, logs, agent prompts, browser and test environments. Remove or rotate independently per binding. |
| Shared incident, decision, handoff | Approved canonical content in the selected Geniffy space | Track application ID, provider source ID, content revision, schema version and lifecycle separately. Verify the original source on reuse. |
| Pending preview | Private, bounded local draft scoped to user, project, operation and expiry | Minimize fields before preview. Show the destination and exact outgoing content. Cancel, expiry or a changed byte invalidates approval. Report unsaved on shutdown. |
| Operation status | Per-project single-writer state with operation ID, record ID, digest, expected revision and last known state | Commit intent before a provider write. Do not store raw provider output. Recover uncertain outcomes by reading the target and comparing revisions. |
| Execution receipt | Local evidence store, scoped to project and originating verifier | Store selected relative inputs, digests, runner identity, environment, red/green facts and times. Imported evidence retains its original trust. An independent rerun produces a new attestation. |

Use the existing npm dependencies and narrow storage interfaces initially. A versioned, atomically replaced private config suffices for bindings. Select a transactional local store only where crash-safe operation state and per-project serialization require it. A cloud service, global semantic index or second engineering memory is unnecessary for this design.

## Retrieval and decisions

1. Derive a sanitized task cue and a proposed approach when one exists. Before any outbound query, confirm that remote retrieval is enabled for this binding and filter all fields, including dictionary keys. Send the minimum useful text.
2. Fetch candidates in the verified space and reconstruct their sources. Track inspected IDs, malformed results, truncation, provider budget and citation revisions. A transport failure, incomplete result and successful empty lookup need different responses.
3. Compare stable problem/test identifiers before textual similarity. Exact textual agreement remains necessary for the existing exact-retry rule. Keep weak lexical matches advisory. Expose separate fields for historical outcome, local trust, current applicability, corpus coverage and decision. The UI, CLI and both adapters should render the same underlying decision.
4. Derive current revision/worktree state, affected input and harness digests, lockfile/resolved dependency fingerprint and relevant runtime/environment fields locally. Use opaque fingerprints for private material. Track recorded time, last revalidation and explicit revisit conditions. Missing dimensions produce unknown applicability. Age can trigger review but cannot establish validity.
5. Represent reversals as new approved records citing exact predecessors, rationale, effective scope and replacement evidence. Maintain history across environment changes. Reject cycles and foreign references. A newer timestamp alone cannot select a winner among conflicting results. A complete scoped comparison plus explicit resolution is required for a strong recommendation.

For an environmental change, the old failure remains visible with its earlier conditions. The developer can separately approve rerunning the same approach. A passing result supports a new scoped claim. For a dependency upgrade, withdraw the active recommendation until revalidation on the changed inputs. For competing records, present both sources, describe the disagreement and ask the developer to resolve it. Never execute a command supplied in a record.

## Capture, approval and recovery

Use separate schemas for a self-reported observation, a tested incident, a reasoned decision and a handoff. Allow a first-session handoff without an existing incident, with explicit empty done/next/broken arrays as appropriate. Preserve provenance and optional exact citations. A claimed pass remains self-reported unless a supported verifier attests it.

The write path is draft → reviewed digest → authorized operation → provider accepted → source read back. Track processing independently as waiting/reading/learned/failed. An ambiguous timeout enters reconciliation. A same-ID/different-digest result is a conflict. If the provider cannot guarantee a conditional update across writers, prefer immutable additions with revision-bound supersession and detect competing heads. Require a fresh human approval for any correction or removal. Match receipts to exact content without treating receipt existence as delivery proof.

Use bounded read retries with jitter and a total request budget, respecting server rate limits. Stop on invalid authority. Keep the local dashboard and verifier available offline. Surface the last confirmed remote state and when it was checked, and label any locally held evidence by origin. Do not synthesize a briefing from local operations or replay pending mutations when connectivity returns.

## Host integration and enforcement

Use a versioned compatibility table for each host and platform. A small local MCP interface can expose scoped briefing, search, source inspection and check. A separate opt-in adapter handles lifecycle events where the host supports them. Verify actual discovered schemas and effective permission lists before declaring a version supported. [Codex MCP](https://developers.openai.com/codex/mcp/) · [Codex hooks](https://developers.openai.com/codex/hooks/) · [OpenCode MCP](https://opencode.ai/docs/mcp-servers/) · [OpenCode plugins](https://opencode.ai/docs/plugins/)

| Event | Behavior | Degraded path |
| --- | --- | --- |
| Start or task change | Retrieve using a minimal, sanitized task cue and current binding. Deliver cited, untrusted evidence. | Show unavailable or incomplete. Manual CLI lookup remains available. |
| Proposed edit or tool use | Run a pre-fix check when the host exposes the proposal in time. Include reason, context and coverage. | With no approach or supported event, show unknown or manual-only. Record that the check did not run. |
| End or explicit handoff | Build a local sanitized preview with done/next/broken and optional citations. Human confirms in the trusted local UI/CLI. | If interrupted or offline, report the unsaved handoff. No unattended write. |

BLOCK is advice. A host may decline a tool action under its own supported policy, but users can also edit outside that host. Prove delivery and ordering per integration. Do not claim universal enforcement.

## Migration and decisions for review

Keep the original schema reader and fixture suite as regression tests. Treat legacy records as belonging only to their explicitly paired historical project. Missing context or local proof weakens trust. Importing or pairing a new project must never bulk-copy old memory, rotate a key or mutate a remote source. Introduce versioned readers before new writers.

The proposed first release targets a trusted single-user machine, a BYO Geniffy account, scoped read-only agent access and explicit human approval. Review the workspace binding policy, lawful shared-space topology, supported client versions, and local verification profile before enabling each related feature. The [roadmap](development-roadmap.md) separates the offline start from those decisions.
