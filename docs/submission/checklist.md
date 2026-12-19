# Studio1 Buildathon 2026 submission checklist

**Track:** PS-05 · Shared Memory for Coding Agents.
**Deadline:** 19 December 2026, per the [Studio1 rulebook](https://www.buildathon.studio1hq.com/rulebook).

## Verified local material

- [x] Root [README](../../README.md) follows the official template with project-specific content and working local code references.
- [x] [Architecture PNG](../architecture.png) and [editable SVG](../architecture.svg) show Geniffy, local verification and credential boundaries.
- [x] [Local setup](../../README.md#run-it-locally) uses the supervised loopback API and dashboard. [Environment example](../../.env.example) contains a blank key and disables writes by default.
- [x] [Demo walkthrough](../demo/walkthrough.md) and [three-minute recording script](../demo/video-script.md) cover the approved save, fresh return, independent retrieval and continuation.
- [x] [Presentation content](presentation-content.md), [project description](project-description.md) and [judge Q&A](judge-qa.md) are drafted.
- [x] The live cache incident and closing handoff have exact scoped read-back. The guided replay returned two BLOCK decisions and passed 7/7. [Phase 6.3 evidence](../verification/phase-6.3.md)

## Final submission assets

- [x] The [public GitHub repository](https://github.com/dibyendu-coder/DevRecall) is available.
- [x] The [demo video](https://drive.google.com/file/d/1rTKckAR41Rl3v9KoGcnHF_C9a8hcSzVM/view?usp=sharing) is linked in the README and the Drive file page opens without sign-in.
- [x] The editable [PowerPoint](../slides.pptx) and [seven-slide PDF](../slides.pdf) are final. The PDF includes clickable video, repository and profile links.

## Pending before submission

- [ ] Confirm registration and solo eligibility with Studio1. The [official homepage](https://www.buildathon.studio1hq.com/) requires registration and describes a team of two. The [rulebook](https://www.buildathon.studio1hq.com/rulebook) does not verify this participant's status.
- [ ] Complete the [developer feedback form](https://forms.gle/mLqomeCAViCzQPEN7) linked from the [rulebook](https://www.buildathon.studio1hq.com/rulebook).
- [ ] Review the final packet and open the [official submission form](https://forms.gle/zukiuRFkHS3NA7Ga9) from **Submit your project** on the [Studio1 homepage](https://www.buildathon.studio1hq.com/). The homepage verifies the destination link. Form contents and participant registration remain unverified.

## Final verification

| Check | Result |
| --- | --- |
| Production build and TypeScript | Both passed |
| Full regression and focused checks | 61/61 across eight files. Focused verification and security subset passed 32/32. |
| Dependency audit | npm reported zero known vulnerabilities |
| Restricted live Geniffy | All five approved sources returned learned with matching source IDs and revisions |
| Live browser | All seven desktop and mobile routes passed. Both cache BLOCK answers and matching evidence passed on both viewports. |
| Credentials and packaging | The private configured key was absent from the Phase 7 source tree and production frontend bundle. Credential-shaped matches were denial-test fixtures. The Phase 8.2 initial stage is reviewed before the first commit. |
| Local documentation links | Verified project links and README anchors. The unfilled official template retains its example paths. |

## Compliance limits to disclose

- Native learned-skill Review remains unresolved. Native automatic session capture and project scoping remain unverified.
- The cache replay was guided. Its two unsuccessful changes were controlled engineering attempts.
- The separate paired benchmark measured zero steps saved. The cache demo has no paired productivity study.
- DevRecall is a local-first developer tool. A judge confirmed that the repository and demo video are acceptable for submission. A supervised localhost demonstration is available during judging.
- Use the [PS-05 compliance matrix](../verification/ps05-compliance.md) for the complete evidence and gaps.
