# Phase 3B local search measurements

Executed on Windows x64 10.0.26300, 12th Gen Intel Core i5-12450H, 12 logical CPUs, 16,802,910,208 bytes RAM, Node 26.15.1 and built-in SQLite 3.54.1 with FTS5 enabled. Reproduce with `npm.cmd run build` then `node scripts/phase3b-performance.mjs`. [Harness](../../scripts/phase3b-performance.mjs)

One temporary profile and one growing database. Deterministic canonical engineering observations with sequential IDs, monotonically increasing ISO timestamps, one failed attempt, one file, component, environment, shared parser vocabulary and one unique token each. Imported in batches of at most 500. No execution claims. At each size, 10 warmups then 100 measured iterations, using index (97 × iteration) modulo count. Sequential get by ID, unique token search and common token search. Nearest-rank percentiles in milliseconds using performance.now. Includes SQL, validation and provider results. Excludes setup, assertions, CLI startup, HTTP, guidance, embedding and remote work. The machine also ran regression work during this measurement, so comparisons across sizes may reflect varying background load.

| Records | Operation | p50 | p95 | p99 | Max |
| ---: | --- | ---: | ---: | ---: | ---: |
| 100 | Get | 0.823 | 4.016 | 6.876 | 10.673 |
| 100 | Unique | 2.519 | 6.585 | 11.422 | 12.619 |
| 100 | Common | 10.814 | 24.069 | 48.029 | 79.218 |
| 1,000 | Get | 0.790 | 1.434 | 1.765 | 5.767 |
| 1,000 | Unique | 1.878 | 2.671 | 4.919 | 5.070 |
| 1,000 | Common | 9.684 | 14.503 | 19.785 | 34.382 |
| 10,000 | Get | 0.754 | 1.103 | 1.569 | 1.572 |
| 10,000 | Unique | 3.847 | 4.948 | 5.782 | 5.798 |
| 10,000 | Common | 12.891 | 16.143 | 20.485 | 36.712 |

| Records | Main file bytes | WAL bytes | Shared memory bytes |
| ---: | ---: | ---: | ---: |
| 100 | 53,248 | 214,272 | 32,768 |
| 1,000 | 53,248 | 2,031,192 | 32,768 |
| 10,000 | 15,605,760 | 5,150,032 | 32,768 |

These are open-file sizes at the measurement points. WAL checkpoints can shift data between files and reuse pages. The main file alone understates the footprint.

**Correctness** — All 330 iterations including warmup checked the exact description, unique hit ID, top 20 common hits in descending timestamp order and positive truncation. One absent-token query per size returned no hits. Exit 0. Earlier experiments exposed a large sort and slow scans. A synthetic EXPLAIN QUERY PLAN showed a temporary sorting tree. The final query bounds each candidate stream and uses recency and exact-description indexes.

This is a warm single-process synthetic test. Query selectivity, disk, contention, cache state, record sizes, integrity checks at startup and FTS availability matter. No service-level target, real-world recall rate, productivity improvement or cross-platform inference follows from these latencies.
