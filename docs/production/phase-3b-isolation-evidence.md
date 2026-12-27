# Isolation and failure evidence

## Windows tests executed

The [local suite](../../tests/local.test.ts) creates canonical temporary roots, checks the worktree parents before invoking Git, and uses disposable profiles. The [package demonstration](../../scripts/phase3b-offline.mjs) uses separate CLI processes, a restarted loopback API, an allowlisted environment and two same-name worktrees. See the [command transcript](phase-3b-offline-evidence.md). No production record, project key or existing user profile is needed.

| Boundary | Observed assertion |
| --- | --- |
| Registration and provider | Local runtime ignored an incomplete Geniffy environment. A throwing fetch stub saw no network request. Disabled and missing-key states created no usable provider. Changing active providers required explicit intent, invalidated the old capability and preserved local data on return. |
| Shared contract | Both adapters implement ProjectMemory. Local exposes archive support, stored processing and credential-free diagnostics. Geniffy advertises briefing and credential requirements. Existing scoped SDK tests use synthetic responses. |
| Worktree and record | Two repositories named same used separate projects. B could neither read A's ID nor find its problem. The same ID could then hold a different record in B. Cross-project payload and wrong database owner were rejected. An installed client pointed at the other API failed its server pin check. |
| Approval | Pending records stayed absent. A wrong digest, a replayed approval and a fabricated verification failed. A manual observation only warned. Synthetic correction and deletion rechecked revisions and updated the search index. |
| Execution and freshness | Real delay verification and an approved cited handoff survived reopening. Matching context produced BLOCK. Changed dependency or environment withheld both BLOCK and recommendation. Two solutions preserved two citations and required review. |
| Retrieval bounds | Exactly 20 matching records did not set overflow. At 21 the provider flagged overflow and the six-source inspection refused recommendation and BLOCK. The earlier Phase 1B seventh-source regressions ran unchanged. |
| SQL and FTS | SQL-looking, malformed and punctuation-only strings could not execute SQL or FTS expressions. Quoted OR is a literal indexed word. Exact ID, normalized full-width text, file and environment queries retrieved the expected source. Unsafe input was rejected. |
| Concurrency | A separate process held BEGIN IMMEDIATE with uncommitted deletion. Another connection read committed data. A second writer returned LOCAL_BUSY. Terminating the first process rolled back its deletion. A subsequent write succeeded and both records were searchable. |
| Corruption and migration | Invalid JSON record shape led to UNKNOWN and LOCAL_CORRUPT. Non-database bytes failed open without replacement. The simulated v1 database migrated old rows as imported. A future version was refused. |
| Portability | Canonical export excluded the capability. Preview wrote nothing. Wrong digest, bad scope, malformed JSON, oversized file, extra fields, repeated IDs and sensitive content failed. A mid-batch collision rolled back earlier record and index inserts. Reimported verification remained reported even with an exact receipt marker. |
| Dashboard | Fastify injection exercised local project bootstrap, connection, incident list, handoff list and repository receipts with a derived read-only capability. A dashboard draft write was rejected. Existing React rendering and dashboard authorization cases ran. No interactive browser demonstration was performed. |

## Limits

A local OS user can inspect or modify the registry, database, process or receipt files. The owner check protects against accidental cross-project use. It cannot authenticate an archive or establish the truth of a note. The tests use local disks and controlled data. Race attacks by a privileged account, power loss during filesystem operations, unreliable network filesystems, credential rotation during active cloud calls and large multi-writer workloads were outside these checks. Geniffy transport and denial behavior here are mock evidence only. No live credentials, provisioning, cloud replication, agent capture or live authorization test was used.
