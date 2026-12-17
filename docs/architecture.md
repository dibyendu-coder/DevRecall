# DevRecall MVP

The Commander CLI calls a local Fastify API. The API binds the official Geniffy SDK to the restricted project space. Agents can also query Geniffy via MCP. The Dead-End Firewall provides advisory guidance. Clients choose whether to enforce its decisions.

The project space supplies all persisted incident content. The read-only dashboard uses the local API. Separate on-disk artifacts include approval digests, sanitized repository receipts and measured benchmark reports. No local artifact substitutes for a missing Geniffy source.

## Proposed v1 records

Validate locally and render compact labeled text. These are application fields, not Geniffy parameters.

| Kind | Required fields |
| --- | --- |
| All | version, random record ID, kind, opaque project ID, task ID, symptom fingerprint, UTC time, client, session ID, base Git SHA, related IDs |
| Failure | approach, expected behavior, observed failure code, test ID, exit status, diff digest |
| Fix | rationale, relative file, failed record IDs, fix commit and tree SHA, test ID, runner version, red and green run IDs, exit codes, pass count, evidence digest |
| Decision | choice, reason, alternatives rejected, revisit condition |
| Handoff | done, next, broken, active IDs, target revision |

Fingerprint normalized synthetic error class, test ID and module. Filter by project then match fingerprint and terms. Keep returned provider IDs distinct from record IDs for correction. Reject incomplete or conflicting advice.

## Phase 3 verification and freshness

The reviewed delay fixture uses three isolated TypeScript snapshots and the same harness. Each SHA-256 fingerprint covers the implementation and harness. The runner requires a failing zero assertion on the base and attempted change, followed by four passes on the solution. It records UTC execution times, command, test result, environment and digests in `verification.runs`. Snapshot fingerprints serve as revisions in this workspace. The public draft API rejects submitted engineering claims. Only the controlled runner can stage them.

### Matching rules

1. Search Geniffy for the problem with the DevRecall label and load up to six distinct sources from the ranked results. Validate project, record and source IDs and the reconstructed schema. An incomplete candidate set cannot establish a clean result. Provider failure, inconsistent content or missing proposed approach yields UNKNOWN for a check.
2. Normalize Unicode, letter case, whitespace and a final period. Keep operators, numbers and negations. A related phrase shares at least two distinct words of three or more characters and half of the smaller vocabulary. Loose lexical matching can miss synonyms or overmatch common terminology.
3. Compare base fingerprint, path set, component, framework, dependency versions and environment. Equal, complete context is current. Changed paths, component or dependencies are stale. A revision, framework or environment change is potentially stale. Missing information with no known mismatch yields unknown freshness.
4. BLOCK requires exact normalized problem and approach, matching complete context, learned provider state, and a local receipt for the full approved record. Related or weaker failure evidence yields WARN. Conflicting supported solutions suppress recommendations and downgrade blocks. NO_KNOWN_CONFLICT covers only the retrieved set.
5. A candidate starts proposed. Recorded failures are marked failed. A claimed solution without locally attested, learned execution is reported. A verified solution is recommended only for the equivalent original context. A stale solution retains historical evidence. Recheck after changes.

Agents on another machine can retrieve the record, but an installation without a matching receipt treats it as reported. Only the delay profile stages engineering memory. The Phase 6 CLI can independently verify two-file Node repositories and optionally keep scoped local receipts. These cannot authorize Geniffy writes or firewall decisions.

## Phase 4 handoffs

A handoff is a distinct approved Geniffy record. It stores a self-reported objective, progress, constraints, blockers, risks, suggested action and agent identity. The service derives the problem, affected files, context and cited incident revision from the scoped engineering source. A return handoff can cite a parent. The existing draft approval route binds approval to the full payload.

Resume reconstructs the cited incident only when its record ID, source ID and revision match. It derives failed approaches and fix evidence from that incident and uses the same local receipt and freshness checks as the registry. Missing or changed citations, stale context, conflicting active handoffs or a truncated listing produce UNKNOWN for the selected handoff. The ten-record source listing uses project labels. A valid successor supersedes its cited parent in the active list. JSON is suitable for tools and Markdown is escaped for reading. Clients still decide whether to follow the advisory output.
