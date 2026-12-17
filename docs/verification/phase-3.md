# Phase 3 verification · 16 December 2026

## Controlled TypeScript fixture

The CLI ran a fixed four-case delay regression on Node v22.17.0 in fresh temporary directories. The cases cover zero, missing, positive and negative inputs. This is an intentionally constructed fixture with actual execution evidence. The workspace has no Git history. SHA-256 fingerprints identify each implementation and harness together.

| Snapshot | Passed | Failed | Exit |
| --- | ---: | ---: | ---: |
| Original logical OR fallback | 2 | 2 | 1 |
| Clamp after logical OR | 3 | 1 | 1 |
| Nullish fallback and clamp | 4 | 0 | 0 |

## Live Geniffy evidence

The restricted pre-fix searches returned zero relevant records. The owner approved one engineering record. The compiled CLI received `accepted` with processing `reading` from the application for Geniffy source `a1b426346ac040a59084aa0d96e14a88` in `devrecall_project`. A fresh read-only API process recovered the exact source ID and every payload field. The record remains available in the project.

While processing was incomplete the exact attempt returned WARN and the fix was reported. After `learned`, the following compiled CLI checks queried Geniffy and matched one source.

| Command and condition | Result | Exit |
| --- | --- | ---: |
| get by record ID | Exact payload and source match | 0 |
| check with the same attempt | Advisory BLOCK and matching alternative | 2 |
| fixes for the fixture | Verified and recommended with matching execution evidence | 0 |
| advise with the same attempt | BLOCK with the verified fix and source | 2 |
| check with a related clamp before conversion | WARN | 3 |
| check with unrelated per-request caching | NO_KNOWN_CONFLICT | 0 |
| advise after changing the revision | WARN, potentially stale context, recommendation withheld | 3 |

## Local checks and limits

Build and type checking exited 0. Vitest passed all 37 tests across four files, including the existing 25. Tests cover real execution, command restrictions, invalid evidence, draft approval, secret rejection, injection, provider failure, conflicting solutions and context drift. Rollup removed two Zod annotations during the build.

The matching policy is advisory and retrieval is bounded. Only the reviewed fixture can generate engineering verification receipts. Trust depends on the local receipt directory. Public deployment, independent OpenCode verification and paired benchmark trials remain outside this result. The persistent record contains the test evidence. A separate session handoff was not saved.

## Exact approved Geniffy payload

The approval field describes the outgoing record after human approval. The digest covers the full create action. Local draft digest `3bbf211b3377d9341070e6f7ec03adc195ae2e8c35867f2c142f6b94ac304277`.

```json
{
  "version": 1,
  "description": "Zero delay is replaced by the default timeout",
  "provenance": {
    "recordId": "DR-d8e0bbfb-7439-496d-aea6-b7a83e185582",
    "projectId": "devrecall_project",
    "taskId": "controlled-delay",
    "symptomFingerprint": "delay-zero",
    "agent": {
      "client": "devrecall-runner",
      "sessionId": "cd7e7801-80a9-4922-bece-9cb6c6713125"
    },
    "recordedAt": "2026-12-16T12:00:53.024Z",
    "baseRevision": "1b6db49a86781f4c70515df95d27fed2caa1bcde60a9be62aa0793efa5add7c4",
    "relatedRecordIds": []
  },
  "approval": "approved",
  "failedApproaches": [
    {
      "id": "clamp",
      "approach": "Clamp negative delays after logical OR fallback",
      "expected": "Zero delay stays zero",
      "observed": "Zero delay assertion failed",
      "testId": "delay-zero",
      "exitCode": 1,
      "diffDigest": "a1b9b2bb09169e2708563613379e9bf3f9165444b0ed5eea64fd68c56a3019b6"
    }
  ],
  "evidence": [],
  "kind": "engineering",
  "decisions": [],
  "successfulFix": "Use nullish fallback before clamping negative delays",
  "context": {
    "revision": "1b6db49a86781f4c70515df95d27fed2caa1bcde60a9be62aa0793efa5add7c4",
    "files": [
      "delay.mts"
    ],
    "component": "delay",
    "framework": "Node",
    "dependencies": {
      "node": "v22.17.0"
    },
    "environment": "win32-x64"
  },
  "verification": {
    "origin": "controlled-typescript-fixture",
    "rootCause": "Logical OR treats a valid zero delay as missing and substitutes 250.",
    "runs": [
      {
        "kind": "execution",
        "testId": "delay-zero",
        "runnerVersion": "v22.17.0",
        "harnessDigest": "2dc86a99c28b94c7bb857230551bcd4116e64d3cff8574cd1b181af1896f308e",
        "evidenceDigest": "fcfbca7e160fce9582b8e9645e03d0654c008f3c1df4f9c62eeadacc45e74b7c",
        "run": {
          "runId": "06b92e07-0196-48a4-b8e8-1499cb50722a",
          "revision": "1b6db49a86781f4c70515df95d27fed2caa1bcde60a9be62aa0793efa5add7c4",
          "exitCode": 1,
          "target": "failed",
          "passed": 2,
          "failed": 2
        },
        "command": "node --no-warnings --experimental-strip-types regression.mts",
        "timestamp": "2026-12-16T12:00:52.204Z",
        "summary": "Zero delay assertion failed",
        "candidate": "base",
        "approach": "Default delay with logical OR"
      },
      {
        "kind": "execution",
        "testId": "delay-zero",
        "runnerVersion": "v22.17.0",
        "harnessDigest": "2dc86a99c28b94c7bb857230551bcd4116e64d3cff8574cd1b181af1896f308e",
        "evidenceDigest": "d8980291d113a5c4444872b60d4ef0bd8f8ffda44676f46293f547067bbfad1f",
        "run": {
          "runId": "eb44d890-0a20-40a9-b7c4-7f26da14b18f",
          "revision": "0b948a83a365b8e6df3cec5b9a59bf8ed7f035799a82351cc89e0d192445095f",
          "exitCode": 1,
          "target": "failed",
          "passed": 3,
          "failed": 1
        },
        "command": "node --no-warnings --experimental-strip-types regression.mts",
        "timestamp": "2026-12-16T12:00:52.501Z",
        "summary": "Zero delay assertion failed",
        "candidate": "attempt",
        "approach": "Clamp negative delays after logical OR fallback"
      },
      {
        "kind": "execution",
        "testId": "delay-zero",
        "runnerVersion": "v22.17.0",
        "harnessDigest": "2dc86a99c28b94c7bb857230551bcd4116e64d3cff8574cd1b181af1896f308e",
        "evidenceDigest": "7f59a7fcfe2a278d21e047ad956a2304a024277fe9971b317bd984a954724745",
        "run": {
          "runId": "7036ca94-48ef-43b9-a108-ef0e2bbb412e",
          "revision": "6975c9f999ebdd2af7360ad80e06110658735dd816f3d5c67364ac60038ee2b4",
          "exitCode": 0,
          "target": "passed",
          "passed": 4,
          "failed": 0
        },
        "command": "node --no-warnings --experimental-strip-types regression.mts",
        "timestamp": "2026-12-16T12:00:52.764Z",
        "summary": "All four assertions passed",
        "candidate": "solution",
        "approach": "Use nullish fallback before clamping negative delays"
      }
    ]
  }
}
```
