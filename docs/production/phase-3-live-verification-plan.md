# Read-only Geniffy authorization verification

**Open release blocker.** This session had no authorized pair of independent disposable restricted credentials or live project briefing/search integration. The automated negative-control tests use synthetic responses. Neither a successful test nor an application rejection establishes live authorization.

## Prerequisites

Use two previously authorized disposable individual spaces under the same verified provider account, two distinct limited keys, and two separate disposable Git worktrees. Obtain approval for the identity probes and any content reads separately. Confirm space ownership with the operator. Never substitute a personal or owner key. If either resource is missing, stop. No provisioning, write, deletion, migration or quota purchase is part of this procedure.

Use an isolated Windows profile, the tested installed CLI and private terminals. Disable transcript recording. Start without inherited Geniffy variables or legacy file opt-in. Record package hash, OS, UTC time and anonymized A/B labels only. Replace space placeholders with the authorized names.

## Identity matrix

In worktree A, enter A's restricted key at the hidden prompt.

```powershell
devrecall.cmd init --id probe_a --provider geniffy --space <space-A> --configure
devrecall.cmd doctor
devrecall.cmd doctor --check --control-space <space-B>
$LASTEXITCODE
```

Repeat in B with the opposite selection and B's restricted key.

```powershell
devrecall.cmd init --id probe_b --provider geniffy --space <space-B> --configure
devrecall.cmd doctor
devrecall.cmd doctor --check --control-space <space-A>
$LASTEXITCODE
```

Require the offline source to be Windows DPAPI, then require exit 0 and the explicit restricted-identity and denied-control result for each check. `packages/geniffy/client.ts` issues only the following requests in this probe, stopping at the first unexpected result.

| Credential | GET /v1/me without space | GET /v1/me with its own space | GET /v1/me with opposite space |
| --- | --- | --- | --- |
| A | limited true and space A | limited true and space A | HTTP 403 with out_of_scope |
| B | limited true and space B | limited true and space B | HTTP 403 with out_of_scope |

Failure to authenticate, unrelated 403s, timeouts and subscription or rate-limit responses are inconclusive. Unexpected access is a failed isolation check. In either case stop, disable use and escalate to the operator. Record only the sanitized code. Never print a request, SDK object, key or profile.

## Separate evidence for content operations

When authorized existing synthetic canary records are available, obtain their distinct external IDs and expected fingerprints from the operator. For each key in a private test harness, construct the installed Geniffy SDK client with its key supplied only in memory and retries disabled. Bind it to its own space. Use `sources.get({externalId})` followed by `sources.text(source.id)` for its known local canary. Verify the expected digest and approved provenance in memory. A missing own canary invalidates the test.

Using the same key, issue the opposite canary lookup in its own space and require absence. Then explicitly bind to the other space and issue only the same metadata lookup. Require HTTP 403 and `out_of_scope`. Stop on any unexpected success without reading the other body. Repeat in reverse. Use the SDK directly for the cross-space control because DevRecall blocks foreign selectors locally. Preserve only pass/fail, operation, sanitized status and A/B labels. Verify search and index labels separately with approved synthetic queries. Missing indexed results alone cannot establish isolation.

After the probes, stop clients and use `devrecall.cmd credentials remove` in each test worktree. Local removal leaves remote key lifecycle with the operator. Obtain separate authorization for any provider changes. Require independent review before lifting the live gate.

[Provider authorization model](https://docs.geniffy.com/keys-and-spaces) · [Provider errors](https://docs.geniffy.com/errors)
