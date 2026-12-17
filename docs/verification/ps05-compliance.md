# PS-05 compliance · 16 December 2026

The [official brief](https://www.buildathon.studio1hq.com/problem-statements) distinguishes must-haves, implementation guidance, a demonstration and a stretch goal. The [rulebook](https://www.buildathon.studio1hq.com/rulebook) separately defines eligibility and submission evidence.

| Classification | Requirement | Current evidence and status |
| --- | --- | --- |
| Eligibility | Product relies on Geniffy for the save, return, retrieve and continue workflow | Verified for project records. Restricted SDK writes and independent MCP reads appear in [Phase 2](phase-2.md) and [Phase 4](phase-4.md). |
| Eligibility | Coding agent connected to Geniffy over MCP during development | Execution verified in Phase 4. Submission screenshot or clip remains outstanding. |
| Must-have | One project space and a restricted key per teammate | Verified for the demonstrated solo workflow. Restricted identity and cross-space denial passed in Phase 2. The documented temporary launches use the same participant key. Only the app private profile exists at the three documented locations. Current global client overrides were not inspected. The wording counts people, so one participant can use that credential in both clients. Team registration is unverified. |
| Must-have | Search before fixing and avoid known failures | Demonstrated in both tasks. In Phase 6.3 Codex independently fetched the approved cache incident, checked both controlled failures, stated why it would skip each after BLOCK, and applied a different implementation that combines detachment and request ownership checks. The workflow was guided. |
| Must-have | End-of-session handoff covering completed, pending and broken work | Outbound and return handoffs verified for Phase 4. The owner-approved Codex cache handoff contains completed work, empty pending and broken lists, and a reuse condition. It reached learned state in the restricted project, reconstructed exactly and appeared in the dashboard timeline and detail pane. [Closing read-back](cache-discovery/closing-handoff-readback.json) · [Dashboard check](cache-discovery/closing-handoff-dashboard.json) |
| Must-have | A measured number against memory disabled on the same task | Measured in [Phase 6](phase-6.md). Two counterbalanced pairs, zero steps saved in either pair. No positive savings demonstrated. Cache paired sample is zero. |
| Demo | Originating agent tries two distinct failing changes and produces a passing fix | Partial. OpenCode solved the frozen cache task on its first submission. Phase 6.3 separately executed two controlled alternatives, scoring 3/7 and 4/7, and verified the OpenCode solution at 7/7. Spontaneous agent failures remain unobserved. |
| Demo | Fresh agent in a different coding tool | Verified for the delay handoff and the cache task. Codex independently retrieved the cache incident and OpenCode discovery fix from the learned Geniffy source. |
| Demo | Independently retrieve both failed approaches, skip both, apply the working fix | Verified in the guided Codex replay. Both approaches returned BLOCK in the current context. The candidate preserved the tests and passed 7/7. Both historical failures came from controlled executions. [Replay evidence](cache-discovery/codex-replay.json) |
| Implementation guidance | Start sessions with a task briefing | Demonstrated in Phase 4 and in each Phase 6.3 Codex replay. |
| Implementation guidance / rulebook bonus | Human review of learned material before reuse | **Open.** On 17 December 2026 at 03:04:56 UTC, the restricted key confirmed scope and `GET /v1/review?limit=1` with `X-Geniffy-Space: devrecall_project` returned HTTP 200, `review_first=false`, `waiting=3`, `drafts=0`. The documented per-space switch is in the app. No supported programmatic setter was found. The owner reports the selector is absent on Review. The [team guide](https://docs.geniffy.com/recall/teams) places it on the parent **Skills** page. Project selection, enabling the switch and demonstrating human approval followed by fresh-agent delivery remain open. |
| Implementation guidance / rulebook bonus | Correct obsolete memory | Revision-bound correction and read-back verified in Phase 2. |
| Submission | Share source, README integration pointers, connection evidence, three-minute video and developer feedback | Local source, README and empty credential template exist. Public repository history, registration, video, feedback and submission remain unverified. |
| Stretch | On-call agent recalls comparable historical outages | Outside the implemented demo. |

The [new discovery evidence](phase-6.1.md) and the existing [paired results](phase-6.md) cover different experiments.

## Phase 6.3 native dashboard evidence

The owner reports three native Rules and Lessons entries with recorded session usage. The native Skills and Tried and failed tabs show onboarding screens. The native Codex plugin installed successfully. Authentication, automatic session capture and project scoping for that plugin remain unverified. The earlier explicit Codex and OpenCode MCP operations and restricted project identity were verified independently of that plugin. Learned-skill Review remains open. See the [Phase 6.3 walkthrough](phase-6.3.md).

## Phase 6.2 Review interface audit

- The [Skills REST reference](https://docs.geniffy.com/api/skills) exposes the scoped read and human decisions on individual lessons and findings. Those decisions do not configure the space-wide gate. The [Spaces REST reference](https://docs.geniffy.com/api/spaces) provides no Review setter.
- Installed TypeScript SDK `geniffy@0.8.0` exposes `skills.list`, `match`, `check`, `outcome`, `report`, `retired`, `retire` and `restore`. The last two change individual skill lifecycle state. The documented [MCP tools](https://docs.geniffy.com/mcp/tools) provide no gate-setting operation.
- Documented alternative. Open **Skills** from the Geniffy app sidebar, select **devrecall_project**, open **Review**, and enable **Approve everything first** after owner approval. If the parent Skills page also lacks the selector, ask Geniffy to confirm project access to the documented UI control. Verify with the same restricted GET and require `review_first=true`. The current read verifies the off state only. No settings or skills changed.
