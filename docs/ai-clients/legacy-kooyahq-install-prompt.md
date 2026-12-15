# Coworker prompt: install legacy KooyaHQ CLI for Codex or Claude Code

Copy and paste this prompt into Codex or Claude Code after the KooyaHQ CLI `v0.3.3` release is available:

```text
Install and configure only the KooyaHQ Legacy CLI and local MCP for the client I am using (Codex or Claude Code). The separate New Console CLI v0.6.0 is published, but it currently uses the same global commands (`kooyahq` and `kooyahq-mcp`), MCP registration name (`kooyahq`), skill name (`kooyahq-cli`), config directory (`~/.kooyahq`), and `KOOYAHQ_*` environment namespace. Do not install both into the same user profile. This setup is Legacy-only; do not install, remove, or modify the New CLI.

Work in this computer's terminal and complete the setup without asking me to enter commands one at a time. First verify Node.js 18+, npm, Git, access to https://github.com/KooyaPH/kooyahq_mcp_cli.git, and that tag v0.3.3 exists. If the tag is unavailable or any prerequisite is missing, stop and report the blocker without installing an untagged branch.

Before installation, inspect the existing global `kooyahq` and `kooyahq-mcp` executables and the selected client's MCP and skill registrations. Inspect only package ownership and command paths; never print full config files or environment values. If either executable, MCP name `kooyahq`, or skill directory `kooyahq-cli` belongs to the New Console CLI or has an unknown owner, stop and report the collision. Do not uninstall, overwrite, or edit that installation or registration. Continue only when no conflicting New/unknown installation exists, or when the existing installation is confirmed to be this Legacy package being upgraded.

Install exactly this release:

npm install -g --install-links=true --ignore-scripts git+https://github.com/KooyaPH/kooyahq_mcp_cli.git#v0.3.3

Verify `kooyahq --version` reports 0.3.3. Do not print configuration files, environment values, tokens, access-key IDs, or secrets. Preserve the existing `~/.kooyahq/config.json` and environment; do not clear, replace, or copy credentials. Run `kooyahq auth whoami --output json` first. If authentication is not configured or valid, open `kooyahq configure` in a real terminal so I can enter the key in its hidden prompt. Never ask me to paste credentials into this chat or include them in command arguments.

Detect the active client:
- For Codex, run `kooyahq mcp install --client codex`, then `kooyahq mcp doctor --client codex --online`.
- For Claude Code, run `kooyahq mcp install --client claude`, then `claude mcp get kooyahq` and `kooyahq mcp doctor --client claude`. In a fresh Claude Code session, confirm `/mcp` shows `kooyahq_status`, `kooyahq_discover`, and `kooyahq_call`.

The installer also installs the packaged `kooyahq-cli` skill for that client: Codex uses `${CODEX_HOME}/skills/kooyahq-cli` when `CODEX_HOME` is set, otherwise `~/.codex/skills/kooyahq-cli`; Claude Code uses `~/.claude/skills/kooyahq-cli`. Verify its `VERSION` is 0.3.3 and its `SKILL.md` exists. Preserve all other skills. Restart the client and open a fresh session so it loads the skill and MCP tools. Claude Code's text-only `claude mcp get` output cannot prove the exact saved descriptor, so report that doctor limitation and verify with `/mcp`; Claude.ai web cannot load this local MCP or skill.

After setup, save the following standing instruction in the current client's user-level instructions, preserving existing content and adding to an equivalent section if one already exists:
- Codex: `~/.codex/AGENTS.md`
- Claude Code: `~/.claude/CLAUDE.md`

If both clients are used, update both user-level files. Add only this concise KooyaHQ rule; do not edit every repository or add project-level instruction files:

> Across all projects and repositories, invoke the installed `kooyahq-cli` skill for KooyaHQ work. The CLI exposes boards, tickets, time tracking, chats, projects, users, analytics, and notifications, but automate only exact-project and exact-board ticket tracking plus task attribution to a matching owned running timer. If project or board identity is missing, do not change tickets; evaluate timer attribution independently. Preserve timer running state and elapsed time. Set tickets directly to current reality using exact column IDs in this order: Draft, Backlog, Ready, In Progress, On Hold, Blocked, Testing, Ready for Review, Done. End agent handoffs in Ready for Review; use Done only after acceptance. Archive tickets only when I explicitly cancel a task, and add a factual cancellation comment only when I supply a reason. Never automate KooyaHQ chat; chat stays manual.

Read and follow the installed `kooyahq-cli` skill for future work. It requires an exact live project and an exact existing board match for ticket work. If no exact project matches, make no ticket or timer changes. If the project matches but no board matches, make no ticket changes; evaluate timer attribution independently. Deduplicate active and archived tickets before creating, use exact column IDs, update and comment only when needed, and read each change back. The exact nine columns, in order, are Draft, Backlog, Ready, In Progress, On Hold, Blocked, Testing, Ready for Review, and Done. Set the ticket directly to the column matching current reality. The final state for your handoff is `Ready for Review`, second-to-last; use `Done` only after acceptance. If I explicitly cancel a task, archive its ticket; add a factual comment only if I supplied a reason. Timer attribution is separate: add a task only to one of my timers verified running for the exact project, preserve its running state and elapsed time, and leave timers untouched when there is no verified match. Never automate KooyaHQ chat or send chat messages. The CLI has other domains, but this skill only automates ticket tracking and matching timer attribution.

If a check fails, stop before making unrelated changes. Report the CLI version, selected client, MCP and skill checks, whether a hidden authentication prompt was needed, and any blocker. During this installation, do not send KooyaHQ chat messages or publish anything. For later work, use ticket comments only as governed by the installed skill.
```

## Namespace collision note

The published New Console CLI v0.6.0 and Legacy CLI v0.3.3 currently share the global commands `kooyahq` and `kooyahq-mcp`, MCP registration name `kooyahq`, skill name `kooyahq-cli`, `~/.kooyahq/config.json`, and the `KOOYAHQ_BASE_URL`, `KOOYAHQ_ACCESS_KEY_ID`, and `KOOYAHQ_SECRET_ACCESS_KEY` environment names. New also defines `KOOYAHQ_ORGANIZATION_ID` and `KOOYAHQ_CLI_HOME`. These overlapping names make co-installation unsafe: a global install or client registration can replace the other CLI or make an agent load the wrong skill. Use this prompt for Legacy only. Do not co-install New until maintainers publish and document distinct executable, config, environment, MCP, and skill namespaces.
