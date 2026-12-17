# DevRecall slide content

Use the seven-slide [official Buildathon template](https://www.buildathon.studio1hq.com/brand-kit/Buildathon-2026-Presentation-Template.pdf) from the [brand kit](https://www.buildathon.studio1hq.com/brand-kit). This is placement-ready copy. The finished PDF and public links are pending.

## Cover · DevRecall

**Different agents. One engineering memory.**
PS-05 · Shared Memory for Coding Agents
Dibyendu Chatterjee · Solo Developer

## The problem · What's broken today?

- Developers switching coding agents lose the history behind earlier fixes.
- A fresh agent can retry a known dead end with no indication that the change already failed.
- Test evidence needs a source and matching repository context before it informs a new fix.

**Evidence box** — In the frozen cache fixture, two plausible changes passed 3/7 and 4/7. The verified fix passed 7/7. [Run evidence](../verification/phase-6.3.md)

## The solution · Meet DevRecall

- **Dead-End Firewall** gives an advisory check before replaying a known failure.
- **Verified Fix Registry** shows execution counts, repository fingerprints and the verified alternative.
- **Agent Handoffs** carry approved progress, blockers and a next action across sessions.

**Visual** — [Live cache firewall](../demo/screenshots/cache-firewall-block-2.png)

## How it works · From input to outcome

1. **Input.** A symptom, proposed approach and current execution context.
2. **Processing.** Fresh agents retrieve project evidence through Geniffy MCP. The Fastify API compares context and receipts with the scoped Geniffy source.
3. **Outcome.** The CLI and read-only dashboard show the decision and evidence. A developer approves the exact incident or handoff before any write.

**Architecture asset** — [PNG diagram](../architecture.png).
**Built with** — React, Vite, TypeScript, Node.js, Fastify, Commander and Geniffy MCP/SDK.

## Demo · See it in action

- OpenCode's discovery produces the verified cache fix. Two separately tested controlled changes fail.
- Fresh Codex retrieves the learned incident. Both incomplete changes return BLOCK in the matching context.
- Codex explains both skips, edits the cache implementation, passes 7/7 and leaves an approved learned handoff.

**Visual** — [Verified Fix Registry](../demo/screenshots/cache-verified-fix-7-of-7.png).
Live demo · supervised localhost. Public URL pending.
Code · public GitHub URL pending.
Video · three-minute link pending. [Narration and shot list](../demo/video-script.md)

## Impact and what's next · Why it matters

| Evidence | What it shows |
| --- | --- |
| 2 advisory BLOCK decisions | Guided avoidance of two controlled dead ends |
| 7/7 frozen tests and 61/61 project tests | Successful cache replay and verified submission build |
| 0 steps saved | Both arms of the separate two-pair delay benchmark solved in one step each |

Next evaluation tasks are harder counterbalanced trials on additional bugs and verification of Geniffy's native learned-skill Review and plugin capture. The current supported deployment is supervised localhost. [Benchmark evidence](../verification/phase-6.md)

## The team · Thank you

Dibyendu Chatterjee · Solo Developer · [dibyendu-coder](https://github.com/dibyendu-coder)

DevRecall carries the failure evidence and the tested next step when the coding agent changes.
