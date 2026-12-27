# Phase 3B provider design proposal

**Design only.** Phase 3 implements disabled memory and the existing Geniffy adapter. There is no embedded store or local provider registration.

## Existing boundaries

`packages/geniffy/bindings.ts` keeps the local project ID, worktree and capability separate from a strict provider selection. `none` has no credential requirement. Geniffy needs a dedicated space and restricted key for cloud calls. `credentialFor` selects configuration, `runtime` assembles the Geniffy service, and `geniffyBinding` adapts the selection for the existing space-aware HTTP API. Existing provider methods and HTTP health still reflect Geniffy. The CLI can register, inspect and compare snapshots without constructing a remote client.

## Proposed interface

A future factory should accept the trusted local project context plus a discriminated provider configuration. Resolve secrets only for providers declaring a credential requirement. Construct one instance per project. Consumers should receive a scoped interface with no operation accepting a project override. Proposed operations follow the existing adapter.

| Operation | Required contract |
| --- | --- |
| capabilities and health | Distinguish disabled, available, unavailable and partially supported operations. Report backend, credential requirement and verified access separately. Omit secrets and private paths. |
| get, find, status | Validate canonical provenance, project and approval. Preserve stable source IDs and revisions. Distinguish confirmed absence from an unavailable read. |
| search | Return candidates plus complete coverage information, including invalid rows, truncation, processing, ordering and conflicts. Preserve conservative Phase 1B semantics. |
| recentIncidents, listHandoffs | Bound pagination, source references and branch conflicts to the selected project. |
| saveApproved, remove | Only the local approval service can submit an exact reviewed operation. Require revision checks, idempotency and an explicit uncertain outcome after interrupted writes. |
| close | Release resources without discarding an unresolved operation or silently selecting another provider. |

Use a provider-neutral service interface in place of the current inferred Geniffy return type. Keep receipt verification, preview policy, freshness, conflict detection and agent-facing advice above the provider. Retain source IDs with their provider namespace. A future local provider would require zero cloud credentials and zero remote traffic. Protect files with OS permissions and design project-scoped storage, crash recovery and explicit migration before selecting a persistence technology.

## Acceptance gates for a future implementation

Run the same contract tests against isolated worktrees and each provider. Exercise identical IDs, cross-project reads, stale revisions, interrupted transactions, simultaneous writers, onboarding with networking disabled and the complete firewall regression suite. Provider switching must require developer intent. Never copy historical cloud records or upload local memory automatically. Any future synchronization or import needs a separate design and authorization.
