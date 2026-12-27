<p align="center">
  <img src="https://www.buildathon.studio1hq.com/brand-kit/readme-banner.jpg" alt="Buildathon 2026 by Studio1" width="100%" />
</p>

<h1 align="center">DevRecall</h1>

<p align="center">Different agents. One engineering memory.</p>

<p align="center">
  <img src="https://img.shields.io/badge/Buildathon-2026-2f8cff?style=flat-square" alt="Buildathon 2026" />
  <img src="https://img.shields.io/badge/Problem%20statement-PS--05-f26a1b?style=flat-square" alt="Problem statement" />
  <img src="https://img.shields.io/badge/Memory-Geniffy-17b26a?style=flat-square" alt="Built with Geniffy" />
</p>

<p align="center">
  <a href="#demo">Demo</a> ·
  <a href="#the-problem">Problem</a> ·
  <a href="#how-geniffy-is-used">Geniffy</a> ·
  <a href="#run-it-locally">Run it</a> ·
  <a href="#team">Team</a>
</p>

---

## Demo

| | |
| --- | --- |
| Video (3 minutes) | [Watch the DevRecall demo](https://drive.google.com/file/d/1rTKckAR41Rl3v9KoGcnHF_C9a8hcSzVM/view?usp=sharing) |
| Live demo | DevRecall is a local-first developer tool. A [supervised live demonstration](docs/demo/walkthrough.md) is available during judging. |
| Slides (PDF) | [View the final presentation](docs/slides.pdf) |
| Problem statement | PS-05 · Shared Memory for Coding Agents ([all statements](https://www.buildathon.studio1hq.com/problem-statements)) |

## The problem

When developers switch coding agents, the incoming agent often loses the reasoning behind earlier fixes and can repeat work that already failed. A test result without its repository context is also easy to misapply.

## What we built

DevRecall gives Codex and OpenCode a shared project memory in Geniffy. Developers can query the Dead-End Firewall before retrying an approach, inspect tests and provenance in the Verified Fix Registry, and hand off the next action to a fresh session.

## How Geniffy is used

| Step | What happens | Code |
| --- | --- | --- |
| Save | The developer approves an exact preview before DevRecall writes a verified incident or handoff to Geniffy. | [Approval service](packages/geniffy/service.ts) · [Geniffy adapter](packages/geniffy/index.ts) |
| Return | A fresh Codex session takes up the cache task first investigated in OpenCode. Both tools use the same restricted project space. | [Codex replay launcher](scripts/cache-codex-replay.mjs) · [OpenCode configuration](opencode.json) |
| Retrieve | The fresh agent calls Geniffy MCP briefing, search and fetch to recover the source, failures and verified alternative. | [Read-only MCP allowlist](scripts/cache-codex-replay.mjs) · [Scoped SDK reads](packages/geniffy/index.ts) |
| Continue | DevRecall evaluates both recalled approaches. Codex applies a verified alternative, passes 7/7 and leaves a human-approved handoff. | [Firewall and fix guidance](packages/verification/guidance.ts) · [Handoff service](packages/handoff/service.ts) |

- **Spaces:** one dedicated space, `devrecall_project`, accessed with a project-restricted credential.
- **Data:** the verified demo uses synthetic engineering fixtures. Eligible synthetic records support scoped, revision-checked correction and deletion through the approval workflow.

## Impact

In a guided cache replay, both controlled approaches returned **BLOCK**. Fresh Codex avoided both, changed only the cache implementation and passed **7/7** frozen tests. A clean independent recheck also passed 7/7. The separate two-pair OpenCode benchmark measured **zero steps saved**. Both conditions solved the task in one step per session, and mean elapsed time was 9.163 s for baseline and 10.164 s with memory. Native learned-skill Review and automatic plugin capture remain unverified. [Cache evidence](docs/verification/phase-6.3.md) · [Benchmark results](docs/verification/phase-6.md)

## How it works

![Architecture of DevRecall and its restricted Geniffy project space](docs/architecture.png)

Codex and OpenCode retrieve project context through Geniffy MCP. The React dashboard uses a read-only loopback proxy. The CLI calls Fastify for guidance, verification and approval. Fastify uses the restricted Geniffy SDK client and checks local execution receipts before recommending a fix. [Architecture notes](docs/architecture.md) · [Security boundary](docs/security.md)

## Project structure

```
.
├── README.md
├── .env.example
├── .gitignore
├── apps/
│   ├── api/             # Fastify routes and credential loading
│   ├── cli/             # Commander commands
│   └── web/             # React dashboard
├── packages/
│   ├── contracts/       # Shared Zod schemas
│   ├── geniffy/         # Restricted memory and approval gate
│   └── verification/   # Test runners, evidence and guidance
├── benchmarks/         # Frozen fixtures and protocols
└── docs/
    ├── architecture.png
    ├── demo/
    └── verification/
```

## Run it locally

This development branch requires an explicit local Git worktree binding. Public release remains blocked. See the [Phase 2 migration guide](docs/production/phase-2-migration-guide.md) before using existing credentials or replaying the historical demo.

From the project root on Windows PowerShell with Git, Node.js 22.12+ and npm, use a fresh local test profile for this offline example.

```powershell
npm.cmd ci
npm.cmd run cli -- project bind --id example --space example_private
npm.cmd run cli -- doctor
npm.cmd run dev
```

Open the [local dashboard](http://127.0.0.1:5173/). Without credentials, remote memory stays disabled. The CLI and API ignore repository `.env` files. Only supply a matching private space and restricted key after verifying scope. The [demo walkthrough](docs/demo/walkthrough.md) applies only to the explicitly bound original project.

Build with `npm.cmd run build`, type-check with `npm.cmd run typecheck`, and run tests with `npm.cmd test -- --maxWorkers=1`.

Build, type checking and the automated tests work without a live Geniffy key. The live walkthrough requires the presenter's restricted key for the project space that contains the approved records. Evaluators can inspect the checked-in [run evidence](docs/verification/phase-6.3.md) and [benchmark results](docs/verification/phase-6.md) without access to that space.

## Tech stack

| Layer | Choice |
| --- | --- |
| Frontend | React, Vite, TypeScript and Tailwind CSS |
| Backend | Node.js, Fastify, Commander and Zod |
| AI model | Codex and OpenCode run their own model sessions. The DevRecall server makes no model calls. |
| Memory | Geniffy |

## Team

| Name | Role | GitHub |
| --- | --- | --- |
| SoloStack | Solo Developer | [dibyendu-coder](https://github.com/dibyendu-coder) |

## Submission checklist

- [x] The demo shows save, return, retrieve and continue
- [x] Geniffy is used in the core flow, with links to the files above
- [x] The demo video and the slides (PDF) are linked
- [x] `.env.example` is included and contains no credentials
- [x] The developer feedback form is submitted

---

<p align="center">Built at <a href="https://www.buildathon.studio1hq.com">Buildathon 2026</a> by Studio1 · Memory by <a href="https://geniffy.com">Geniffy</a></p>
