# Geniffy smoke test · 15 December 2026

## Follow-up · 16 December 2026

User-provided live evidence supersedes the historical blocked attempt below. Codex successfully called remember, search and fetch. OpenCode independently retrieved incident `DEVRECALL-SYN-MXOUODFJ-X17T6NCG`, matched the identifier across ten memory facts and the saved source, and recovered all eleven fields verbatim. Cross-agent retrieval is reported PASS. Phase 1 did not rerun the experiment.

Phase 0.5 remains CONDITIONAL GO. Reverse handoff, dedicated project isolation, negative controls and memory lifecycle verification remain pending. The standalone application has no live adapter in Phase 1.

## Historical blocked attempt

| Check | Result | Evidence |
| --- | --- | --- |
| Authentication | FAIL | No Geniffy tools exposed. Codex MCP list omitted Geniffy. Codex MCP get returned “No MCP server named 'geniffy' found.” |
| Storage | FAIL (blocked) | No authenticated writer. No write attempted. |
| Retrieval | FAIL (blocked) | No authenticated reader or stored incident. |
| Structured evidence recovery | FAIL (blocked) | No returned fields to compare. |

Codex plugin list reports the marketplace is registered and geniffy@geniffy is uninstalled. GENIFFY_API_KEY is absent from the process and Windows user environment. These findings apply to this session.

The live tool inventory could not be retrieved. The [rulebook](https://www.buildathon.studio1hq.com/rulebook) lists briefing, search, fetch, ask, profile, list_memories, skills, sessions, remember, correct, forget, check_skill and skill_outcome.

## Test space and unsent incident

Proposed space is team_devrecall_smoke. Its existence and permissions are unverified. Use separate keys restricted to that space in both clients. Configure Codex using the [Geniffy Codex guide](https://docs.geniffy.com/mcp/codex) and provision keys through [Keys and spaces](https://docs.geniffy.com/keys-and-spaces).

- ID: DR-SMOKE-20261215-26afc498b73e
- Bug: A synthetic duration parser replaces zero with the default.
- Failed approach: Clamp negatives while leaving the truthiness fallback.
- Successful fix: Use a nullish fallback so zero survives.
- Test evidence: Synthetic payload only. Expected assertion fails before the fix and passes after it. No suite was run.
- Handoff: Done, isolate zero handling. Next, rerun boundary assertions. Broken, negative-input behavior remains unverified.

Once connected, inspect live tool schemas, save this payload using remember, then search by ID and fetch the match if needed. Compare each field against the payload.

## OpenCode

Installed version is 1.18.16. Merge the following into the project's opencode.json using the [Studio1 Path 2 setup](https://www.buildathon.studio1hq.com/rulebook). [OpenCode MCP docs](https://opencode.ai/docs/mcp-servers/) distinguish this v1 shape from v2, which uses mcp.servers.

```json
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "geniffy": {
      "type": "remote",
      "url": "https://api.geniffy.com/mcp",
      "oauth": false,
      "headers": { "Authorization": "Bearer {env:GENIFFY_API_KEY}" }
    }
  }
}
```

1. Privately load the OpenCode key restricted to the Codex test space as GENIFFY_API_KEY in the launching shell.
2. From the project directory, run opencode mcp list and confirm Geniffy is connected.
3. Start a fresh session, call briefing and search using the synthetic symptom, and fetch the matching incident if needed. Compare the returned ID and fields.
