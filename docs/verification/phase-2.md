# Phase 2 verification · 16 December 2026

**GO for the supervised local synthetic workflow.**

## Phase 2.1 live read-only results

| Check | Result and observed evidence |
| --- | --- |
| Restricted application credential | PASS. The documented private file loader reported credential and project configured. The key value was suppressed. |
| Standalone connection | PASS. Fastify `/memory/connection` returned HTTP 200 with `connectivity=verified`, `space=devrecall_project` and `restricted=true`. The initial sandboxed request returned `PROVIDER_UNREACHABLE`. The approved network retry passed. |
| Provisioning marker | PASS. Source `2dcc7949a8c54ad9898f7d82b0d28206` returned `learned`. Source text matched the approved marker verbatim. |
| Project isolation | PASS. Default and explicit identities both resolved to the restricted project. The control-space identity call returned HTTP 403 `out_of_scope`. Checks touched identity and the project marker only. |
| Incident preview | PASS. The owner approved the [exact payload](phase-2.1-preview.md). |
| Live application write | PASS. HTTP 202, state `accepted`, processing `reading`. Record `DR-07e2042b-e8a8-4365-a84f-cf5a463ee5f6`, source `f28092cef24a4e34a159948cead0df81`. |
| Processing and search | PASS. Source moved from `reading` to `learned` before correction. The application search returned one result with the exact record and source IDs. |
| Retrieval and source reconstruction | PASS. The application read back the saved source and matched every field against the approved payload. |
| Application-to-agent retrieval | PASS. A fresh Codex CLI session with a temporary project-only MCP configuration completed briefing, search and fetch. Fetch returned the application source ID and corrected handoff. The first CLI launch timed out without a tool result. The retry closed standard input and passed. |
| Synthetic correction | PASS. The approved handoff change returned HTTP 202. The same source ID yielded the expected full record with a new revision and processing `reading`. |
| Synthetic deletion | PASS. After agent retrieval, the owner approved deletion of this single incident. The application returned HTTP 200 and `deleted`. Record and processing status then returned 404. Search returned HTTP 200 with no matching record or source. |
| Build, type checks and regression | PASS. All three commands exited 0. Vitest reported 25 passing tests across three files. |

The standalone SDK and temporary Codex MCP checks used the live restricted application credential. OpenCode retrieval in this dedicated space remains unverified. No extra key was issued. The project marker was kept.

## Local results

| Check | Observed result |
| --- | --- |
| SDK | Installed official geniffy 0.8.0. Checked the distributed declarations and request/response handling against the [SDK guide](https://docs.geniffy.com/sdks/typescript) and [space documentation](https://docs.geniffy.com/keys-and-spaces). |
| npm run build | Exit 0. Vite emitted the dashboard and Rollup removed two misplaced Zod comment annotations. |
| npm run typecheck | Exit 0. |
| npm test | Exit 0. Three files and 25 passing tests, including seven foundation tests, sixteen memory tests and two provisioning tests. SDK HTTP traffic in tests used an offline transport. |
| Provisioning cancellation | PowerShell parsed the wrapper with zero errors. CANCEL exited 1 before the secret prompt. The approved branch and its Windows ACL changes await a live run. |
| Negative control | Started compiled Fastify on loopback with the provider disabled and called the compiled CLI. Status showed available, missing credentials and unverified connectivity. Connection, search, get and processing each exited 1 with MEMORY_DISABLED. A local synthetic draft was pending. Approval exited 1 with WRITES_DISABLED. |

Offline tests covered restricted identity, cross-space denial and rollback, exact source reconstruction, asynchronous processing, duplicate and stale records, corrections, deletion, local approval, untrusted text, malformed input, secret rejection, upstream failures and ambiguous writes. The test suite supplies synthetic evidence only. The API blocks verified-fix submissions pending a trusted execution path. The dedicated connection command checks identity. A successful source read is a separate requirement.

## Live verification checklist

Use the [setup and commands](../geniffy-integration.md). Record only sanitized IDs, state and outcomes.

- [x] Confirm owner-reported provisioning and independently verify restricted identity, control-space denial and marker read-back.
- [x] Confirm standalone connection, write one approved synthetic incident and verify processing, full field comparison and search.
- [x] Independently retrieve the same source via a restricted Codex MCP session. Earlier agent-to-agent evidence is recorded in the [Phase 0.5 log](geniffy-smoke-test.md).
- [x] Approve one synthetic correction and verify the new revision.
- [x] Approve targeted removal and verify absence by ID and search.
- [ ] Check learned-skill Review separately. The direct note schema exposes source processing state only.

The parent session has no connected MCP tool for a persistent closing handoff. Done includes standalone and Codex retrieval, project isolation and lifecycle verification. Next, if requested, is the dedicated-space OpenCode check or a separately approved handoff. Broken is empty for the verified workflow.
