# KooyaHQ MCP for Claude Code

The CLI registers a user-scoped local stdio server and installs the same packaged `kooyahq-cli` skill used by Codex. The skill is installed at `~/.claude/skills/kooyahq-cli`. This applies to Claude Code running locally; it does not install a server or skill into Claude.ai.

## Install

```sh
kooyahq mcp install --client claude
```

Restart Claude Code or start a new session after installation. Claude Desktop may use the same local stdio transport only when it is running on this computer; Claude.ai remains a hosted service.

The installer writes the packaged `SKILL.md` and matching `VERSION` marker inside `~/.claude/skills/kooyahq-cli`. Other skills in `~/.claude/skills` are preserved. Re-running the install replaces only the managed KooyaHQ skill directory contents.

## Verify

```sh
claude mcp get kooyahq
```

In an interactive Claude Code session, `/mcp` should show the three expected tools. `kooyahq mcp doctor --client claude` deliberately exits nonzero after reporting that Claude's text-only lookup cannot prove the exact persisted descriptor; it does not substitute a direct local handshake for that proof.

The doctor also checks that `~/.claude/skills/kooyahq-cli/SKILL.md` and its `VERSION` match the skill shipped with the installed package. It can report a valid skill while the MCP registration remains unverifiable; use `claude mcp get kooyahq` and `/mcp` in Claude Code for those checks.

## Use safely

Call `kooyahq_status`, then follow the installed `kooyahq-cli` skill for exact project and board gates, deduplicated ticket updates, exact column IDs, and matching running timer attribution. The skill's final agent handoff state is `Ready for Review`; only an accepted handoff moves to `Done`. Never automate KooyaHQ chat. MCP mutations require the exact project display name, `confirm: true`, and an initial `dryRun: true`. MCP project creation is intentionally rejected.

## Troubleshooting and recovery

If `claude mcp get kooyahq` is missing or stale, rerun the installer. A missing `claude` executable prevents registration and changes nothing; install Claude Code first. If the online doctor fails, repair the KooyaHQ profile with `kooyahq configure`, not by adding secrets to Claude configuration.
