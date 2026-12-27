# Developer onboarding

Use Git, Node.js 22.12 or later and the private installed DevRecall CLI. Current verification covers Windows x64 with Node.js 26.15.1. See [local installation](../../README.md#getting-started). Stop after installing the tarball and checking help. Use this guide for new registrations. The Phase 2 migration guide describes the earlier credential precedence.

## Start without a memory service

In a trusted Git worktree, choose a permanent ID. Use 1–32 lowercase letters, digits, hyphens or underscores starting with a letter. Device names and selected token prefixes are reserved.

```powershell
devrecall.cmd init --id example --provider none
devrecall.cmd project status
devrecall.cmd doctor
devrecall.cmd status
devrecall.cmd verify-repo --help
```

`none` disables memory. It requires no key, API, account or subscription. Project inspection and reviewed local snapshot comparisons are available. Persistent local storage, search and recall are planned for Phase 3B. Choosing `local` or `sqlite` fails explicitly.

## Choose Geniffy when authorized

Use a pre-existing dedicated space and a key restricted to that space. Confirm account ownership first. Replace `example_private` with the actual space. This command also upgrades an existing disabled binding with the same ID.

```powershell
devrecall.cmd init --id example --provider geniffy --space example_private --configure
devrecall.cmd doctor
```

On Windows, type or paste the restricted key once when prompted, then press Enter. Input is hidden. Ctrl+C, Escape or an empty line cancels. Omit `--configure` to register offline. The binding is committed before the optional prompt. Repeat the same command after cancellation or run `devrecall.cmd credentials set`. Repeating a completed init keeps its stored key. Conflicting IDs or spaces fail. There is no implicit provider switch back, relocation or overwrite.

Use `devrecall.cmd doctor --check` only when authorized to send three read-only identity requests. For the two-space procedure see [live verification](phase-3-live-verification-plan.md). Offline doctor reports the effective source and whether a managed credential exists. An offline success says nothing about cloud authentication. A failed live probe returns 1.

Start `devrecall.cmd serve` in the bound worktree. In a second terminal in that worktree, use `devrecall.cmd status` to check the local API, then `devrecall.cmd connection` for the server's actual scoped provider identity when authorized. The CLI and API have separate environments. The API process must receive any process-level override. Missing credentials leave cloud memory disabled. Never interpret UNKNOWN or an unavailable provider as clearance to retry an approach.

## Change a credential

| Command | Effect |
| --- | --- |
| `devrecall.cmd credentials set` | Create the first managed entry in an interactive terminal. |
| `devrecall.cmd credentials replace` | Explicitly replace an existing entry. Keep an authorized recovery path to the old key until the replacement is verified. |
| `devrecall.cmd credentials remove` | Remove the managed entry locally. Provider revocation and removal of environment variables, legacy files or backups are separate. |

Restart the API after changes and verify again. DPAPI round-trip validation checks local storage only. A syntactically valid but expired or wrong-space key can still be stored. Check the selected space and effective source with doctor before testing restricted access. Avoid shell history, process arguments, terminal transcripts, shared screens and repository settings for secrets.

## Precedence and troubleshooting

1. A trusted process may inject both `GENIFFY_SPACE` and `GENIFFY_API_KEY` from a secure launcher. Either field being defined selects this pair exclusively. Remove both to return to managed selection. Both empty disables access.
2. With neither override, the matching project’s protected entry is used. Failure to unprotect stops resolution. Windows is the only implemented persistent backend. On other systems use disabled mode or a private process pair.
3. The old user file `~/.devrecall/app.env` is ignored by default. Existing users can explicitly enable a read only when no managed entry or process pair is selected, using `DEVRECALL_USE_LEGACY_APP_ENV=true`. The file must contain only the matching pair. Remove the opt-in before local removal to prevent reuse of a legacy key. This phase never creates a plaintext credential file or automatically imports it.

| Symptom | Action |
| --- | --- |
| Git or registration error | Check the nearest worktree, private registry ownership, unique ID and space, and Git installation. Keep the profile outside the checkout. |
| Interrupted registration | Run doctor. If an exclusive lock persists, stop all registration processes and verify ownership before moving only the stale lock aside. Restore a known-good private backup for damaged profiles. |
| Protected key unavailable | Check the original OS account, loaded user profile, DPAPI and PowerShell availability. Do not copy encrypted fields between projects. |
| Scope mismatch or authentication failure | Check override precedence, account, expiry, revocation and exact space. Use an independently authorized replacement. |
| Allowance, rate limit or outage | Check provider account status, wait before retrying reads, and confirm any uncertain write by record ID and revision before creating another preview. |
| API unavailable after rotation | Stop the old server, check the worktree and API port, then restart serve. |

See the [credential architecture](phase-3-credential-architecture.md) for failure handling and [Phase 3 report](phase-3-report.md) for rollback.
