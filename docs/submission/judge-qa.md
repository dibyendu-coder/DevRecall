# Judge Q&A

| Question | Answer |
| --- | --- |
| Why is Geniffy essential? | It is the durable project store and the shared retrieval path for independent agents. Without it, the CLI has local test machinery but cannot retrieve the approved failure, fix or handoff records. |
| How does this differ from ordinary agent memory? | Each engineering record ties an approach to test outcomes, an execution context and a source revision. The firewall evaluates a proposed fix against that evidence, and the registry shows the basis for a recommendation. |
| How does the firewall detect a repeated failure? | It reconstructs scoped candidates, compares the symptom and approach, and checks the repository context and receipt. Exact matching evidence can yield BLOCK. Related cases can yield WARN. Unavailable or contradictory evidence can yield UNKNOWN. All decisions are advisory. |
| How is the test evidence verified? | The cache runner uses reviewed files and an unchanged test harness. It captures counts, exit status, source fingerprints and receipts. Human approval covers the exact sanitized record. A separate run reproduced Codex's 7/7 result. |
| How do Codex and OpenCode share memory? | Each uses Geniffy MCP against the same restricted project space. Fresh Codex called briefing, search and fetch and recovered the incident originating with the OpenCode fix. An approved closing handoff was saved as a separate source. |
| How are keys isolated? | A restricted project key stays in private server or agent configuration. The browser uses same-origin loopback reads, and Fastify fails closed when project identity is wrong. Writes default to disabled and go through a local approval gate when enabled. |
| What happens when a fix becomes stale? | Guidance compares the recorded and current fingerprints and execution context. Missing context shows unknown freshness. A known mismatch prevents a current recommendation under the recorded conditions. Review and rerun the target suite before reuse. |
| How was the benchmark run? | Two counterbalanced pairs used the same OpenCode model and frozen zero-delay task across fresh sessions. Only the memory-assisted prompt received current Geniffy evidence. The harness executed the suites and recorded test results, time and token counts. |
| What was measured? | Both arms solved both pairs in one step per session. Steps saved were zero. Mean assisted time was 10.164 s versus 9.163 s baseline, with 70 additional reported tokens across the two assisted runs. The cache demonstration has no paired productivity result. |
| Were the two cache failures spontaneous? | They were plausible controlled attempts, tested independently with the same harness. OpenCode's original discovery passed immediately. Codex's subsequent replay was guided and it explicitly avoided both recalled changes before applying its own patch. |
| Is native Geniffy Review enabled? | The restricted query reported it off. The documented team dashboard control remains inaccessible or unverified for this project. DevRecall's human approval gate governs its own memory writes. Native automatic plugin capture and scoping remain unverified. |
| Can this run as a public multi-tenant service? | The verified setup is supervised localhost. Broader deployment needs authenticated users, per-project authorization, secret management, quotas and execution isolation before exposure. |
| What would you improve next? | Evaluate several harder tasks with preregistered success criteria and greater sample size, then verify native Review and automatic capture separately. |

[Engineering evidence](../verification/phase-6.3.md) · [Benchmark method and results](../verification/phase-6.md) · [Security boundary](../security.md)
