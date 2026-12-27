# Phase 1A · Test evidence

New verification on Windows x64, OS build 26300, Node 26.15.1 and npm 11.17.0. Provider traffic in the existing automated suite used mocked transports. The package smoke used an independent Git repository and temporary profile. [Package commands and outputs](phase-1a-package-verification.md)

| Command | Exit | Observed result |
| --- | --- | --- |
| `npm.cmd pack --json --pack-destination <artifact> --foreground-scripts` | 0 | Prepack ran `npm run build`. TypeScript emitted compiled modules, Vite 7.3.8 built the three web files and the build staged the three reviewed cache inputs. Actual archive inspected. |
| `npm.cmd run typecheck` | 0 | TypeScript check completed without diagnostics. |
| `npm.cmd test -- --no-file-parallelism` | 0 | Vitest 4.1.12 ran all eight files. 60 passed and one hard-link case was skipped in 43.22 seconds. |
| `npm.cmd test -- tests/phase6.test.ts -t 'rejects hard-linked implementation files' --reporter=verbose` | 0 | Selected case passed outside the Windows sandbox, where the test could create the hard link. Twelve cases were filtered by name. |
| Packaged executable and installed fixture smoke | 0 for help, version, empty and configured doctor, and cache fixture | Commands ran with the source checkout outside the working directory and module resolution path. Unreadable-profile doctor returned expected exit 1. |

The hard-link test skips on EPERM when creating its fixture. The targeted rerun exercised the rejection condition and passed. Across the two test runs, **all 61 existing test cases passed**, with no unresolved skip or failure. No live provider test or fresh dependency vulnerability scan was performed. The declared minimum Node version and Unix kernels were outside the exercised matrix.

The existing guidance test suite still passes. Those tests do not close the Phase 0 seven-source truncation blocker. See [Phase 0 evidence](readiness-audit.md) and [Phase 1A decision](phase-1a-report.md).
