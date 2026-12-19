# DevRecall · Three-minute submission video

Read the narration verbatim. Use the remaining time in each segment to let the viewer read the screen. The timecodes describe the edited video. For capture commands and fallback clips, see the [recording guide](final-recording-guide.md).

## 00:00–00:15 · The problem

> When I switch coding agents, the next session gets the bug but often loses the investigation. It can repeat a fix that already failed or miss a fix that already passed.

## 00:15–00:35 · Meet DevRecall

> I’m Dibyendu Chatterjee, and this is DevRecall. The Dead-End Firewall checks an approach before you retry it. The Verified Fix Registry shows the tests behind a fix. Agent Handoffs tell the next session what happened and where to start.

## 00:35–01:05 · Engineering Memory

> Here’s a cache invalidation incident. If an older request is still running, later callers can get stale data. We tried two controlled engineering changes against the same frozen suite. They passed three of seven and four of seven tests. The verified fix passed all seven. This approved incident, including the test evidence, is stored in our restricted Geniffy project.

## 01:05–01:35 · Fresh agent retrieval

> OpenCode found the original working fix. I’m opening a fresh Codex session with the task and the incident ID. Watch the Geniffy MCP calls. Codex asks for a briefing, searches the project and fetches the incident. That gives it both failed approaches and the tested alternative before it changes any code.

## 01:35–02:15 · The two firewall checks

> First I check what happens if we only detach the pending request. The firewall returns BLOCK. An old request can still publish stale data or clear the replacement. Next I check the generation guard that leaves old requests pending. That also returns BLOCK. New callers can still join invalidated work. The verified alternative detaches the old request and uses request ownership to decide who can publish or clean up.

## 02:15–02:40 · Fix, tests and handoff

> In this guided replay, Codex avoids both incomplete changes. It applies the fix in a clean copy, and the frozen suite passes seven of seven. Here’s the existing approved handoff. It links to the incident and records the completed work, so a later agent can pick up the context.

Record this segment only when the fresh take actually passes all seven tests and the run supports the avoidance statement. If using the archive for the replay, begin with “In our previously verified guided replay” and keep the archive label visible.

## 02:40–03:00 · What we learned

> DevRecall showed that two different agents can work from the same approved evidence. Our separate benchmark measured zero steps saved. Next I’d test harder tasks and verify native Geniffy Review and automatic capture. Today’s demo runs on supervised localhost.
