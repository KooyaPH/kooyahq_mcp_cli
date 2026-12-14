# Coworker prompt: install legacy KooyaHQ CLI for Codex or Claude Code

Copy and paste this prompt into Codex or Claude Code after the KooyaHQ CLI `v0.3.2` release is available:

```text
Install and configure the KooyaHQ legacy CLI and local MCP for the client I am using (Codex or Claude Code). Use the legacy package only; the new KooyaHQ CLI is still in development.

Work in this computer's terminal and complete the setup without asking me to enter commands one at a time. First verify Node.js 18+, npm, Git, access to https://github.com/KooyaPH/kooyahq_mcp_cli.git, and that tag v0.3.2 exists. If the tag is unavailable or any prerequisite is missing, stop and report the blocker without installing an untagged branch.

Install exactly this release:

npm uninstall -g kooyahq-cli
npm install -g --install-links=true --ignore-scripts git+https://github.com/KooyaPH/kooyahq_mcp_cli.git#v0.3.2

Verify `kooyahq --version` reports 0.3.2. Do not print configuration files, environment values, tokens, access-key IDs, or secrets. Preserve the existing `~/.kooyahq/config.json` and environment; do not clear, replace, or copy credentials. Run `kooyahq auth whoami --output json` first. If authentication is not configured or valid, open `kooyahq configure` in a real terminal so I can enter the key in its hidden prompt. Never ask me to paste credentials into this chat or include them in command arguments.

Detect the active client:
- For Codex, run `kooyahq mcp install --client codex`, then `kooyahq mcp doctor --client codex --online`.
- For Claude Code, run `kooyahq mcp install --client claude`, then `claude mcp get kooyahq` and `kooyahq mcp doctor --client claude`. In a fresh Claude Code session, confirm `/mcp` shows `kooyahq_status`, `kooyahq_discover`, and `kooyahq_call`.

The installer also installs the packaged `kooyahq-cli` skill for that client: Codex uses `${CODEX_HOME}/skills/kooyahq-cli` when `CODEX_HOME` is set, otherwise `~/.codex/skills/kooyahq-cli`; Claude Code uses `~/.claude/skills/kooyahq-cli`. Verify its `VERSION` is 0.3.2 and its `SKILL.md` exists. Preserve all other skills. Restart the client and open a fresh session so it loads the skill and MCP tools. Claude Code's text-only `claude mcp get` output cannot prove the exact saved descriptor, so report that doctor limitation and verify with `/mcp`; Claude.ai web cannot load this local MCP or skill.

Read and follow the installed `kooyahq-cli` skill for future work. It requires an exact live project and an exact existing board match for ticket work. If no exact project matches, make no ticket or timer changes. If the project matches but no board matches, make no ticket changes; evaluate timer attribution independently. Deduplicate active and archived tickets before creating, use exact column IDs, update and comment only when needed, and read each change back. The exact nine columns, in order, are Draft, Backlog, Ready, In Progress, On Hold, Blocked, Testing, Ready for Review, and Done. Set the ticket directly to the column matching current reality. The final state for your handoff is `Ready for Review`, second-to-last; use `Done` only after acceptance. If I explicitly cancel a task, archive its ticket; add a factual comment only if I supplied a reason. Timer attribution is separate: add a task only to one of my timers verified running for the exact project, preserve its running state and elapsed time, and leave timers untouched when there is no verified match. Never automate KooyaHQ chat or send chat messages. The CLI has other domains, but this skill only automates ticket tracking and matching timer attribution.

If a check fails, stop before making unrelated changes. Report the CLI version, selected client, MCP and skill checks, whether a hidden authentication prompt was needed, and any blocker. Do not send messages or publish anything externally.
```

## Namespace collision note

The legacy package owns the commands `kooyahq` and `kooyahq-mcp`, the `~/.kooyahq` config directory, `KOOYAHQ_*` environment variables, MCP server name `kooyahq`, and skill name `kooyahq-cli`. Keep those names assigned to legacy KooyaHQ. Before installing the new CLI alongside it, give the new package distinct executable, config, environment, MCP server, and skill names; sharing any of those can replace the legacy registration or make agents load the wrong instructions. Do not install the new CLI until its maintainers publish and document those separate namespaces.
