# Phase 2 migration and rollback

## Before starting

Stop earlier API and Vite processes. Use a trusted single-user profile outside the target repositories. Privately back up the existing `~/.devrecall` directory, including approvals and receipt files, if present. Keep backups out of Git. Check filesystem permissions, especially Windows ACLs. A binding contains a local access capability. Do not share the file.

Use Git and the private installed CLI. The declared minimum is Node.js 22.12. The [verification](phase-2-isolation-evidence.md) covers a later Windows runtime. A source checkout may use `npm.cmd run cli --` followed by the command arguments for that checkout. npm can change the working directory to the package root. Use the installed executable inside unrelated projects.

## New repositories

Run each example inside the indicated Git worktree. Replace the sample identifiers with distinct permanent local IDs and dedicated spaces you are authorized to use. Binding is offline and cannot verify provider ownership.

**First repository**

```powershell
devrecall doctor
devrecall project bind --id alpha --space space_one
devrecall project status
devrecall doctor
```

**Second repository**

```powershell
devrecall project bind --id beta --space space_two
devrecall project status
```

A new worktree, clone or submodule needs a separate binding. A new branch in the same worktree keeps its binding. Duplicate roots, IDs and spaces fail without replacing previous entries. No automatic migration, overwrite, remote provisioning or synchronization occurs. Never reuse IDs or point two installations at the same space for different projects.

**Original DevRecall repository only**

For an existing, authorized installation preserving the hackathon project, run the following in the original repository instead of assigning it an example ID.

```powershell
devrecall project bind --id devrecall_project --space devrecall_project
devrecall project status
devrecall doctor
```

The legacy pair preserves original v1 records, external IDs, absent project labels on old sources, fixture digest files and repository receipt paths. A foreign label, wrong provenance, altered text or absent local attestation is never repaired automatically. Do not copy, relabel or resubmit records. Historical benchmarks require the original evidence files in that worktree. The npm archive excludes private evidence.

## Start local services

From the first repository, start a dedicated API in its own terminal.

```powershell
$env:PORT = '3101'
devrecall serve
```

In another terminal in that worktree, select the corresponding server.

```powershell
$env:DEVRECALL_API_URL = 'http://127.0.0.1:3101'
devrecall status
devrecall check --problem "connection timeout"
```

Repeat with port 3102 in separate terminals for the second repository. In a profile with no credentials, status reports missing credentials and the check returns UNKNOWN with exit 4. A mismatched API returns an error. Correct the terminal's URL and recheck the binding. Handoff JSON must use the local project ID. The packaged API does not host the dashboard.

For the development dashboard, run this from the trusted DevRecall source checkout with its existing development dependencies. Set the root to the actual absolute path of the selected repository. Use separate Vite ports for concurrent dashboards. Keep provider secrets out of this process.

```powershell
$env:DEVRECALL_DASHBOARD_ROOT = 'C:\work\First repository'
$env:DEVRECALL_API_URL = 'http://127.0.0.1:3101'
npm.cmd run dev:web -- --port 5173
```

## Credentials and disabled state

- Leave both settings absent for offline use in a clean profile. If a legacy user file exists, an explicitly empty pair of process settings can suppress that file without changing it. Verify with doctor. Some shells remove empty environment variables, so use a separate clean profile when uncertain.
- For a separately approved live deployment, first confirm the account, dedicated individual space and restricted key through an authorized operator. See [Geniffy keys and spaces](https://docs.geniffy.com/keys-and-spaces). Use a private process environment for each API with matching `GENIFFY_SPACE` and `GENIFFY_API_KEY`. Never use an owner key. No native agent setup or key creation is part of this procedure.
- If neither process variable is defined, the API may use a private `~/.devrecall/app.env` with only those two assignments. A mismatched file prevents startup. Do not override just the space. Repository `.env` files are ignored. Keep writes disabled. Doctor is offline. Only the separate connection operation tests live identity, and it cannot establish account ownership by space name alone.
- If provider capabilities or authorization are uncertain, stay offline. Do not use the historical provisioner or agent replay scripts as onboarding tools. Direct MCP clients have independent credentials and bypass this binding layer.

## Recovery and rollback

1. Stop all affected APIs, dashboards and pending approval sessions. Keep the registry, credential file, receipt trees and original repository state private. Do not paste their contents into diagnostics.
2. For a malformed registry, restore a known-good private backup on the original machine. Do not edit paths, change IDs or rename receipt directories to force a match. After a crash, verify no registration process is active before moving a stale `projects.json.lock` or temporary file aside privately. For moved or replaced worktrees, restore the original checkout if possible. There is no automatic relocation or unbinding tool.
3. To roll back the application, retain this working tree separately and use a clean checkout of the pre-Phase-2 commit `e7d358df3e01cd8f9ff82e6a8cf2bc2bb7045415` with its previous private installation. Switch the executable path back to that installation. Keep new registry and receipts archived separately. No provider rollback is needed for local registration.
4. The previous CLI lacks these project checks and may read repository environment files. Use it only in the original trusted legacy environment. Disable access for all other repositories. Rotate any exposed credentials through the authorized operator. Never remove remote records as a rollback step.
