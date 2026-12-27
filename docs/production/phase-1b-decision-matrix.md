# Phase 1B · Advisory decision matrix

“Inspected” counts reconstructed, validated sources. “Complete” below means the returned candidate set fits the inspection budget, its reads and processing succeeded, and no detectable search gap exists. Every result is limited to the ranked search. A silent omission remains possible.

| Evidence available to the check | Advisory outcome | Alternative and explanation |
| --- | --- | --- |
| Complete, exact normalized problem and failed approach, current six-field context, learned and locally attested execution, no disagreement | BLOCK | An equivalent verified solution can be recommended. A finding carries its own source-backed alternative only if that source qualifies. |
| Several compatible sources satisfying those conditions | BLOCK | Compatible verified solutions may be recommended. Ranking decides inspection order only. |
| Related failure with a different proposed approach | WARN | Explain the difference. A current, independently qualifying solution to the exact problem may still be shown on complete evidence. |
| Changed revision, dependency, framework, component, files or environment | WARN for a related retry | Withhold the changed source's solution. Known changes produce stale or potentially stale freshness. |
| Missing comparison dimensions or missing local execution receipt | WARN for a related retry | Unknown applicability or reported execution. No recommendation from that source. |
| Complete search with an approach and no matching failure, including zero hits | NO_KNOWN_CONFLICT | Scoped absence of matches gives no safety guarantee. A separately verified relevant solution may exist. |
| Complete lookup without an approach | UNKNOWN for check/advise | Context with fixes and the fixes endpoint may use RETRIEVED for successful retrieval. No proposed retry was evaluated. |
| More than six distinct candidates, even if all inspected sources agree | WARN with a matching failure, otherwise UNKNOWN | No BLOCK, recommended fix or attached alternative. State the local inspection budget and candidate count. |
| Twenty raw provider hits, even if they collapse to one source | WARN with a matching failure, otherwise UNKNOWN | Provider limit reached. Local inspection may still cover all distinct returned records. Withhold all recommendations. |
| Invalid search metadata, missing or mismatched source, partial text page, failed read, or unfinished processing | WARN with a validated matching failure, otherwise UNKNOWN | Retain available evidence. Explain the gap and withhold all recommendations. |
| Conflicting current solutions, recorded failure matching a solution, provider clash or inconsistent source mapping | WARN with a matching failure, otherwise UNKNOWN | Explicit conflict and citations. Preserve alternatives as historical evidence. No selected winner. |
| Provider disabled, timed out, denied or returned an unusable search envelope | UNKNOWN | Return a sanitized reason. No evidence-based clearance or recommendation. |
| Handoff resume from a single citation | Existing handoff status rules | The cited fix is historical. A separate firewall check is required for a current recommendation. |

## Reading a response

- `search.returned` counts raw provider hits. `search.limitReached` describes saturation before deduplication. `search.invalid` counts unusable hits. `search.conflicts` preserves provider and mapping disagreements.
- `candidates` counts distinct indexed record IDs. `inspected` counts successful source reconstructions. `truncated` identifies candidates beyond the local budget. `failures` lists sanitized read failures. An unavailable search may provide only a reason and no counts.
- `incomplete` summarizes detectable coverage gaps. `conflict` describes observed disagreement. Both may be true. The original seventh-source case has incomplete true and conflict false because the conflicting content was outside the budget. `conflictSources` identifies the sources to review when disagreement is visible.
- `coverage` explains the limits. `recommended` conveys applicability separately from historical `status`. Incomplete and disputed results suppress both recommendations and nested alternatives.
- CLI guidance exits are 2 for BLOCK, 3 for WARN and 4 for UNKNOWN. A successful scoped no-match or retrieval exits 0. Transport/HTTP errors can exit 1. Consult the structured response for the actual decision. The dashboard and CLI provide advice only.

The [regression evidence](phase-1b-regression-evidence.md) records the executable checks for these rules.
