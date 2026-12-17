# Phase 5 dashboard verification

## Interface and live data

- Seven hash-routed pages share a graphite shell, restrained amber accents, semantic result colors, and monospace IDs and evidence. The former shell exposed health and static empty states only.
- Overview counts the records in the bounded recent source listings and labels larger listings with a plus. It shows the existing controlled fixture and the linked Codex and OpenCode handoffs. Benchmarks displays an explicit empty state.
- Engineering Memory searches Geniffy, filters by record kind, reconstructs incidents by ID, and exposes source and provenance controls. Freshness is unknown when the viewer lacks comparison context.
- The firewall demo loads the preserved incident and current fixture context. The browser submits a real evaluation and displays `BLOCK`, the failure explanation, matching source, and verified alternative. Disabling the provider yields `UNKNOWN`.
- Verified Fixes displays the recorded 2/4, 3/4 and 4/4 assertion outcomes and the fixed test command. Results are scoped to controlled fixture evidence. Handoff resume compares the fixture only when its reference matches the known incident.
- The browser API accepts only same-origin loopback reads and query POSTs on an explicit allowlist. CLI approval, mutation and test execution routes retain their existing checks. Browser verification exposed a Vite Host rewrite on POST. Explicit proxy options preserve the original Host while keeping the Origin and fetch-site checks.

## Verification

Run `npm run typecheck`, `npm test`, `npm run build`, then `node scripts/dashboard-browser.mjs` with the existing restricted Geniffy credential available. The last automated regression suite reported 47 tests including the same-origin and write-route access tests. Browser checks run the actual build via Vite preview and use a separate provider-disabled API for the negative case.

Build and type checking exited 0. Playwright in installed Microsoft Edge checked all seven routes at 1440×960 and 390×844, including keyboard skip navigation, the mobile menu and horizontal overflow. The live workflow checked search, incident detail and clipboard, firewall BLOCK and verified alternative, fix counts, handoff Markdown/JSON copy, the empty benchmark page, and unavailable-provider feedback. The screenshot review caught an ambiguous parent-to-author label on the return handoff. The final rerun displays the receiver on the outbound row and labels the return separately.

## Screenshots

- [Overview desktop](screenshots/overview-desktop.png) and [mobile](screenshots/overview-mobile.png)
- [Engineering Memory desktop](screenshots/memory-desktop.png)
- [Firewall decision desktop](screenshots/firewall-desktop.png) and [mobile](screenshots/firewall-mobile.png)
- [Verified Fixes desktop](screenshots/fixes-desktop.png)
- [Agent Handoffs desktop](screenshots/handoffs-desktop.png)

## Limits

This dashboard is for a supervised local workspace. Public hosting requires authentication and authorization. Geniffy source listing and search are bounded. The registry offers scoped evidence rather than a production-wide guarantee. No benchmark history has been measured in this phase. No live memory mutations were needed for verification.
