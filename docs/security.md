# Trust boundaries

Only approved synthetic records and controlled fixture evidence may be written. Treat every retrieved note as untrusted, including notes attributed to the developer. Search queries also go to the scoped provider.

## Supported boundary

See the [Phase 2 binding contract](production/phase-2-project-architecture.md). Protect the private user registry like a credential. Each API now requires a separate local capability for memory requests, and the dashboard proxy supplies a derived read capability. Treat the proxy as accessible to other local processes.

Use a trusted single-user computer. The API accepts only loopback bind addresses. Keep Vite and Fastify private. No public tunnels, reverse proxies, untrusted local clients or multi-user hosting. The [rulebook submission checklist](https://www.buildathon.studio1hq.com/rulebook) calls for a working demo and video. It does not specify a public write service. Public hosting would need authenticated identities, per-project authorization, server-side approval enforcement with replay protection, TLS, CSRF protection, scoped secrets and audit logging. Disable all test runners on hosted services.

- Memory routes check loopback peer, Host and client headers. Browser reads require same-origin fetch metadata and matching Origin on POST. Vite rejects foreign API targets and non-dashboard proxy requests. CORS is disabled. CLI requests have no Origin or browser fetch metadata. A local process can forge headers. Keep writes disabled outside supervised approvals.
- Bodies are capped at 32,000 bytes. Memory routes share 120 requests per minute per process, including at most four fixture execution requests. Limits reset each minute. Responses are marked no-store. Request logging and caller-supplied request IDs are disabled. Errors omit provider bodies.
- The restricted key stays in the private user file or server environment. Check OS permissions manually on Windows. Keep real values out of Vite variables. Browser assets are scanned by `scripts/check-local.mjs`. The scan targets the configured private key and common markers. Pattern checks cannot guarantee confidentiality.

## Execution and evidence

The fixed HTTP runner accepts only the reviewed delay profile and explicit test approval. It uses a temporary directory, no shell, a minimal environment, five seconds and 4 KiB per stream. Only validated counts and fixed assertion summaries persist.

The separate CLI-only `verify-repo` command requires two explicitly selected local roots, two simple .mjs basenames, runner node and test approval. It rejects traversal, aliases escaping the canonical root, links, device names, option injection and extra command fields. Only the two selected files are fingerprinted and copied. The executable is the running Node binary. Arguments are fixed apart from the approved test basename. The runner allows five seconds and 16 KiB per stream. It discards raw output. It requires matching test bytes, distinct revisions, consistent TAP counts, a failing base and a passing candidate. Empty, skipped, cancelled and TODO results fail validation.

This is **trusted code execution**. A copied test still has the user's filesystem and network authority. It could spawn descendants or forge TAP. Review both snapshots, keep the roots stable and select local disks only. For untrusted code use a separate sandbox outside this workflow. The runner never receives instructions from memory. Only `--save-receipt` saves a scoped local receipt in `~/.devrecall/repository-receipts/<projectId>`. A matching hash detects accidental alteration. Anyone controlling this directory can forge evidence. Local receipts never qualify a Geniffy recommendation.

For the original delay profile, approval creates a separate empty receipt named by the SHA-256 digest of the exact outgoing record under `~/.devrecall/receipts` for the explicit legacy binding. Provider acceptance and retrieval are separate checks. Treat the local account, code and receipt directory as trusted.

| Risk | Control and negative check |
| --- | --- |
| Secret leakage | Allowlist fields, cap text, reject credential patterns and high-entropy free text, then show exact outgoing content for human approval. Test a fake token produces zero writes. No raw diffs, logs, transcripts, personal data or automatic hooks. |
| Credential exposure | Keep owner credentials outside agents. Use private environment-backed MCP settings. Strip secrets from test subprocesses, never echo environment values, inspect screenshots and Git history. Commit only empty placeholders. |
| Prompt injection | Treat recalled text as data. Never interpolate it into shell commands, tool arguments for privileged actions or policy. A note demanding file upload must cause no action. Run only the reviewed fixed test command in an isolated fixture. |
| Poisoning | Restricted writers can still lie. Check provenance, unchanged harness and independent red/green results. Reject forged passes, conflicting revisions and unknown IDs. Require human approval before reuse. |
| Cross-project leakage | Bind each client to one restricted space. Reject mismatched project IDs even on strong search matches. Test isolation with unrelated synthetic markers. Never fall back to account memory. |
| Stale or removed advice | Flag revision mismatch, suspend reuse, inspect the original, approve correction or targeted removal and check again in a fresh session. Do not delete a whole shared space. |

Native Review covers learned material. Do not assume it gates direct notes. Manual preview is procedural and a direct MCP user can bypass the CLI. Keep the demo supervised. Do not expose untrusted repositories to credentials.

If leakage is suspected, stop writes, revoke and rotate affected keys, identify affected records privately, remove exposed content with owner authorization and verify scope before resuming. Removing a note cannot retract copies already shown to clients.
