# KooyaHQ MCP for local Grok Build

The Legacy CLI supports local Grok Build through its local stdio MCP integration. This covers the Grok Build terminal UI and desktop Agents Window. It does not configure hosted Grok chat or cloud agents, which cannot launch this local process.

## Install

```sh
kooyahq mcp install --client grok
```

The installer safely updates only `kooyahq` in `~/.cursor/mcp.json` and preserves other servers. Grok Build reads this config in the Agents Window and imports it in the Terminal UI. It installs the bundled skill under `~/.agents/skills/kooyahq-cli`, shared by local Grok Build, Cursor, and Gemini CLI.

If another `kooyahq-cli` skill directory already exists under `~/.cursor/skills`, the installer and doctor stop and report the duplicate. Review it before removing or merging anything.

## Verify

```sh
kooyahq mcp doctor --client grok --online
grok mcp list
grok mcp doctor kooyahq
```

Restart or reload Grok Build. Confirm the `kooyahq_status`, `kooyahq_discover`, and `kooyahq_call` tools and the `kooyahq-cli` skill are available. The doctor verifies the stored MCP descriptor, local protocol handshake, bundled skill contents/version, and authenticated profile without printing credentials.

If Cursor is also installed in this same OS account, both clients share `~/.cursor/mcp.json` and `~/.agents/skills/kooyahq-cli`. One install configures their shared local integration; restart and verify each client you use.

## Use safely

Start with `kooyahq_status`, discover the exact operation, and read the target. For any mutation, first call `projects list --all`, then supply its exact project display name as top-level `project`, `confirm: true`, and `dryRun: true`. Repeat only after review, read the result, and clean up test data. MCP project creation is unavailable.

## Troubleshooting and recovery

If the client does not load the MCP entry, run `grok mcp doctor kooyahq` and `grok mcp list`, then restart Grok Build. If the skill is missing, confirm `~/.agents/skills/kooyahq-cli/SKILL.md` and run `kooyahq mcp install --client grok` again. If the online check fails, run `kooyahq configure`; never put credentials in the MCP configuration.
