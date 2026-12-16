# Coworker prompt: install Legacy KooyaHQ

Paste into Codex, Claude Code, Cursor, Gemini CLI, or local Grok Build after Legacy v0.3.4 is published.

```text
Install and configure the Legacy KooyaHQ CLI, its local MCP server, and bundled `kooyahq-cli` skill. Do not install or change the New CLI.

1. Check the latest stable release at https://github.com/KooyaPH/kooyahq_mcp_cli/releases. Continue only when v0.3.4 or newer is published and the tag, CLI, and bundled skill versions agree. Read https://github.com/KooyaPH/kooyahq_mcp_cli/blob/main/docs/installation.md. Check existing commands, profile, MCP entry, and skill first. Legacy and New currently share the `kooyahq` and `kooyahq-mcp` commands, MCP registration name `kooyahq`, skill name `kooyahq-cli`, `~/.kooyahq`, and `KOOYAHQ_*`; do not co-install them in one user profile. Stop if an unknown/New install or unowned skill uses those names. Never print or copy credentials.

2. Install the exact published tag using Node.js 18+ and Git. Replace `v0.3.4` in this command with the newer verified tag if step 1 found one:
   `npm install -g --install-links=true --ignore-scripts git+https://github.com/KooyaPH/kooyahq_mcp_cli.git#v0.3.4`
   Check `kooyahq --version` and `kooyahq-mcp --version`. If no profile is configured, run `kooyahq configure` and let the user enter the key in its hidden prompt; verify with `kooyahq auth whoami --output json`.

3. Install for the local client and verify it:
   - Codex: `kooyahq mcp install --client codex`; `kooyahq mcp doctor --client codex --online`.
   - Claude Code: use `--client claude`; verify with `claude mcp get kooyahq` and `/mcp` in a fresh session.
   - Cursor: use `--client cursor`; verify with its doctor and `cursor-agent mcp list`.
   - Gemini CLI: use `--client gemini`; verify with its doctor, `/mcp list`, and `/skills list`.
   - Local Grok Build only: use `--client grok`; verify with its doctor and `grok mcp doctor kooyahq`. Hosted Grok chat/cloud agents are not supported for this local stdio server.
   Cursor and Grok Build share `~/.cursor/mcp.json`. Cursor, Gemini CLI, and Grok Build share `~/.agents/skills/kooyahq-cli`. Follow the client guide's reload steps; verify the three tools `kooyahq_status`, `kooyahq_discover`, and `kooyahq_call`, and that the installed skill version matches `kooyahq --version` and appears in the client's skill list. Stop on any failure; don't edit unrelated config.

4. Add the skill and a short rule to the client's documented user-level instructions or memory so the behavior applies across projects. Read and merge existing instructions; preserve all unrelated content and rules. Do not edit every repository. Mention these CLI areas for reference only: projects, boards, tickets, time tracking, analytics, users, notifications, events, announcements, presence, settings, documentation, KooyaPedia, posts, AI News, chat, and Meet. Automate only boards, tickets, and matching timer attribution. Never use chat or send progress reports.

For each work task, resolve its exact project from the live project list; never infer it. If none exists, make no board, ticket, or timer changes. Use a board only when its name exactly matches that project or the exact current task title. If no exact board exists, skip board/ticket actions; still check for the matching running timer. Never create boards or change columns during routine tracking. Use each board's live editable columns; the standard default template order is Draft, Ready, In Progress, Paused / Waiting, Blocked, Testing, Canceled, Ready for Review, Done. Matching label colors: Draft slate #94A3B8, Ready blue #3B82F6, In Progress indigo #6366F1, Paused / Waiting orange #F97316, Blocked red #EF4444, Testing amber #F59E0B, Canceled slate #64748B, Ready for Review purple #A855F7, Done green #22C55E. Ready for Review is the agent handoff and second-to-last; Done is final and only after user/owner acceptance.

On a matching board, read active and archived tickets before creating. Reuse one exact active match; if matches are multiple or ambiguous, stop. Never replace an archived/deleted match or restore one without explicit user direction. Update or create the ticket, add a concise factual comment when useful, move it to the stage that reflects current reality, then read back and verify the exact board, ticket, fields, and column.

For time tracking, read the authenticated user and running timers. Add task attribution only when exactly one running timer is verified as owned by that user and its project exactly matches. If already attributed to this task, do nothing. Otherwise add the task to that exact timer; preserve its running state, start, and total elapsed time. Never start, stop, pause, resume, or reset a timer. Read back and verify ownership, project, status, start, and elapsed time. If no exact timer exists or anything is ambiguous, leave timers untouched.
```
