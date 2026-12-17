# Phase 2.1 approved incident preview

The owner approved the exact record below for one create operation through DevRecall in the restricted project space. The evidence and revision placeholders are synthetic. Correction and deletion require separate approvals.

```json
{
  "version": 1,
  "description": "Synthetic duration fixture replaces a zero delay with the default.",
  "provenance": {
    "recordId": "DR-07e2042b-e8a8-4365-a84f-cf5a463ee5f6",
    "projectId": "devrecall_project",
    "taskId": "duration-zero",
    "symptomFingerprint": "zero-delay",
    "agent": {
      "client": "devrecall-cli",
      "sessionId": "a724ed40-7322-4d17-a0a0-d9aba5b862d1"
    },
    "recordedAt": "2026-12-16T09:09:32.310Z",
    "baseRevision": "0000000000000000000000000000000000000000",
    "relatedRecordIds": []
  },
  "approval": "approved",
  "failedApproaches": [
    {
      "id": "clamp",
      "approach": "Clamp negative values",
      "expected": "Preserve zero",
      "observed": "Zero still replaced",
      "testId": "delay-zero",
      "exitCode": 1,
      "diffDigest": "0000000000000000000000000000000000000000000000000000000000000000"
    }
  ],
  "evidence": [
    {
      "kind": "synthetic",
      "testId": "delay-zero",
      "expectedOutcome": "Zero is preserved"
    }
  ],
  "handoff": {
    "done": [
      "Identified fallback"
    ],
    "next": [
      "Check negative delays"
    ],
    "broken": [],
    "activeRecordIds": [
      "DR-07e2042b-e8a8-4365-a84f-cf5a463ee5f6"
    ],
    "targetRevision": "0000000000000000000000000000000000000000"
  },
  "kind": "synthetic",
  "decisions": [
    {
      "choice": "Accept zero",
      "reason": "Immediate scheduling",
      "revisitWhen": "Delay policy changes"
    }
  ],
  "successfulFix": "Use a nullish fallback in the synthetic fixture."
}
```
