# DevRecall project description

## Tagline

Different agents. One engineering memory.

## Short description

DevRecall gives Codex and OpenCode a shared project memory for failed fixes, verified alternatives and handoffs. A fresh agent can check what already failed, inspect test evidence and continue from an approved source.

## Detailed description

### Problem

Switching coding agents often means starting the investigation again. The next agent may recognize the symptom while missing the previous attempt, the test that ruled it out or the circumstances that made the eventual fix work.

### Solution

DevRecall stores structured engineering evidence in one restricted Geniffy project space. Its CLI asks for a problem, approach and current execution context. The Dead-End Firewall returns advisory guidance with the relevant evidence. The read-only dashboard lets developers examine failed runs, successful alternatives, freshness and provenance. A developer approves an exact preview when an incident or handoff should be saved.

### Geniffy integration

Codex and OpenCode brief, search and fetch through Geniffy MCP. Fastify uses a project-bound SDK client for scoped source reconstruction and approved writes. The guided replay recovered the learned cache incident in fresh Codex and saved a separate closing handoff after human approval. [Integration evidence](../verification/phase-6.3.md)

### Features and technology

- Context-aware failure checks produce BLOCK, WARN or UNKNOWN where applicable.
- The Verified Fix Registry connects executable regression evidence to source IDs and repository fingerprints.
- Source-linked handoffs carry completed work, blockers and the recommended next action.
- React, Vite and Tailwind render the dashboard. Node.js, TypeScript, Fastify, Commander and Zod support the local service and CLI. Geniffy supplies persistent project memory. Vitest and Edge verify the implementation.

### Demonstrated impact

The cache demo tested two controlled unsuccessful approaches at 3/7 and 4/7. The verified fix passed 7/7. A separate fresh Codex replay independently retrieved both failures, observed two current BLOCK results, explained why it would skip each approach, and passed all seven frozen cases. A clean independent recheck also passed 7/7.

The genuine comparative benchmark was a different delay task. Both conditions solved it in one step per session, with zero steps saved over two paired trials. Mean elapsed time was 9.163 s for baseline and 10.164 s for memory-assisted. [Comparison results](../verification/phase-6.md)

### Known limitations

The cache attempts were controlled and the receiving replay was guided. Native learned-skill Review and automatic plugin capture and project scoping remain unverified. The dashboard, CLI and test runners are supported on supervised localhost. Evidence applies to the recorded fixture fingerprints. [Compliance matrix](../verification/ps05-compliance.md)
