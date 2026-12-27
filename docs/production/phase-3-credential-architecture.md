# Phase 3 credential architecture

## Design and trust boundary

The unit of configuration is a worktree, local project ID and explicit provider selection. A user-owned registry supplies a random local capability. Geniffy adds a dedicated space and requires a restricted key for network operations. Choosing `none` registers the worktree without a provider. It supports local diagnostics and snapshot comparison. Persistent local memory is planned for Phase 3B.

Store each managed credential as a Windows CurrentUser DPAPI envelope in the private registry. Bind the envelope to a fixed application namespace, worktree identity, project, capability and space using DPAPI optional entropy. The reference is implicit in this tuple. No configurable secret path, executable, key name or vault lookup supplied by a repository is accepted. Store a single canonical registry under the OS profile outside the worktree and use the existing exclusive lock and atomic rename. Protect the whole profile with OS permissions.

A trusted single-user account is required. Another process running as that user could decrypt DPAPI data, modify the registry, intercept input or impersonate a local client. The OS installation, shell, installed binary and environment are trusted. Do not run unreviewed repository scripts with credentials. The provider must enforce scope independently of local labels. No personal memory fallback.

[Windows ProtectedData](https://learn.microsoft.com/en-us/dotnet/api/system.security.cryptography.protecteddata) documents the OS service used by this design. [Geniffy keys and spaces](https://docs.geniffy.com/keys-and-spaces) documents limited keys. See the [future provider contract](phase-3b-provider-design.md).

## Implementation

- `packages/geniffy/bindings.ts` reads the original canonical v1 registry, mapping its fixed identity to a local ID plus Geniffy selection in memory. An actual change writes version 2. Repeating an identical init is a read-only result under the lock. A disabled binding may select Geniffy with the same ID. Conflicting reinitialization is rejected.
- The v2 entry contains root, worktree tuple, random capability, projectId and provider. Provider is either `{kind: "none"}` or `{kind: "geniffy", space, sealed?}`. The sealed field holds base64-encoded DPAPI output. The registry rejects unknown fields, duplicate bindings, noncanonical serialization, symlinks and linked registry files. Only the selected entry is unprotected.
- `packages/geniffy/credentials.ts` calls Windows PowerShell from the OS directory with a fixed script, a minimal environment, no profile, a timeout and bounded output. Anonymous pipes carry encoded input and results. Base64 serves as pipe framing. DPAPI provides confidentiality and integrity under the logged-in OS account. Plaintext necessarily exists in process memory. JavaScript string erasure cannot be guaranteed.
- The CLI uses a raw interactive terminal with echo suppressed, handles backspace and cancellation, then restores terminal state. Command arguments and redirected credential input are refused. The storage adapter verifies local protect/unprotect before replacing an entry. A storage failure leaves the prior entry intact. Removal can clear a damaged envelope without decrypting it.
- Mutations re-read under the profile lock, compare the selected entry with the snapshot taken before prompting, validate the complete new state, flush a unique temporary file and atomically rename it. Different projects share the lock. A busy or stale writer fails and can retry. A crash can leave a lock or encrypted temporary file. A configuration change invalidates subsequent requests to the old runtime. Stop the server before rotation to avoid in-flight work.
- Source selection is a complete process pair, then a protected entry, then an explicitly enabled legacy user file. No source mixing. A defined empty pair disables access. The app never persists an environment key or repository dotenv value. `DEVRECALL_USE_LEGACY_APP_ENV=true` is a temporary compatibility option. The historical provisioner and replay scripts sit outside managed onboarding and may rely on the older file contract.
- `apps/api/runtime.ts` constructs a bound service with a closure checking for the effective key and local capability. Fastify refuses reflection through incoming URLs and bodies and outgoing serialized JSON. Request logs are disabled. Error mappings select fixed codes, suppressing SDK messages. Doctor prints source and availability only. The read-only dashboard uses the existing separate capability and receives sanitized diagnostics. Keep OS logs, crash dumps and terminal transcripts private.

## Provider behavior

Reviewed the installed `geniffy@0.8.0` implementation in `dist/index.js` and declarations in `dist/index.d.ts` under the SDK package. It maps 401 and 403 to the same error class but retains HTTP status and provider code. It exposes usage and typed allowance and rate errors. DevRecall supplies a key and fixed SDK base URL, disallows redirects, sets an eight-second deadline per call and sets maxRetries to zero. It never retrieves account-wide usage as part of doctor.

| Observation | Handling |
| --- | --- |
| Expired trial, free account, billing change | The reviewed docs establish no unique trial-expiry signal usable for this diagnostic. Do not infer entitlements or expiry from plan names. Check account status with the operator. |
| HTTP 401 | Authentication failure. A missing, malformed, revoked or expired key can produce the same result. |
| HTTP 403 | Distinguish out_of_scope from other denied permissions. Only the explicit negative-control probe counts a matching denial as success. |
| HTTP 402 | Distinguish allowance_used from another billing restriction. Check the account and reset time. Reads may still be available. |
| HTTP 429, timeout, unreachable or 5xx | Report rate limit, timeout, network failure or generic provider failure. Retry a read later. A failed search cannot establish safe advice. |
| Write accepted with learning delayed | Acceptance and processing remain distinct. Unlearned evidence limits confidence. Review processing and read-back before treating a record as available. |
| Interrupted or refused approval | Approval can be consumed before remote I/O. The CLI tells the operator to check record state before staging another preview. No automatic replay or durable write journal exists. A lost response can leave the outcome uncertain. |

The provider distinguishes learning budgets from request limits. Its published policy allows delayed learning before an allowance refusal. Identity verification alone does not test plan access, writes or search completeness. [Geniffy plans and usage](https://docs.geniffy.com/plans-and-usage) · [Geniffy errors](https://docs.geniffy.com/errors)
