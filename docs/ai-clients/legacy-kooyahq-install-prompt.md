# Coworker prompt: install Legacy KooyaHQ

Paste into Codex, Claude Code, Cursor, Gemini CLI, or local Grok Build. The
Legacy repository is public; downloading it does not require GitHub login.

```text
Set up the Legacy KooyaHQ CLI, local MCP, and bundled `kooyahq-cli` skill.
Follow all mandatory instructions on this machine. Save the workflow below in
your user-level agent instructions or memory so it applies across projects;
merge with existing rules and preserve them. Do not write it into every repo
or save credentials in instructions or memory.

Install/update: Check the latest stable Legacy release and its official guide:
https://github.com/KooyaPH/kooyahq_mcp_cli/releases
https://github.com/KooyaPH/kooyahq_mcp_cli/blob/main/docs/installation.md
Update only an install confirmed as Legacy; install the latest published tag
if missing. New Console CLI releases are separate from app deployments and
source versions. As of 2026-12-17 its latest public release is v0.6.0; its
source reports v0.7.0, which is not published:
https://github.com/KooyaPH/kooyahq-console-cli/releases
New and Legacy share command, MCP, profile, environment, and skill names. Do
not install both in one profile or uninstall an unknown/New installation.

Key: Sign in to your own KooyaHQ profile, create your own CLI key, then run
`kooyahq configure` and enter it only at the hidden prompt. Verify with
`kooyahq auth whoami --output json`. Ask a KooyaHQ admin if your profile cannot
create a key. Never share or print the key.

MCP and skill: run `kooyahq mcp install --client <codex|claude|cursor|gemini|grok>`
and `kooyahq mcp doctor --client <your-client> --online`. Reload the client and
verify its KooyaHQ tools and skill. Grok support is for local Grok Build only.
Cursor and Grok share `~/.cursor/mcp.json`; Cursor, Gemini, and Grok share the
skill at `~/.agents/skills/kooyahq-cli`.

One-time existing-board cleanup: Discover every board you can access,
including archived boards returned by the CLI, all its columns, and every page
of active and archived tickets. Do not hardcode names or IDs. Standardize
editable columns, map old columns to the nearest stage,
move tickets accurately, and verify them before removing obsolete columns.
Use this order and colors:
Draft #94A3B8 → Ready #3B82F6 → In Progress #6366F1 → Paused / Waiting
#F97316 → Blocked #EF4444 → Testing #F59E0B → Canceled #64748B → Ready for
Review #A855F7 → Done #22C55E.
Keep archived records archived; never restore them to move them. Do not delete
tickets. Never restore soft-deleted records. They are not visible in the CLI;
do not access the database and report that limitation. If a ticket cannot be
mapped safely, leave it and report it. This one-time cleanup is separate from
routine tracking.

For future tasks, discover exact projects and boards live. Use only an exact
project plus a board named exactly for that project or the task. Reuse the
matching ticket, move it to the accurate stage, add a useful factual comment,
and verify the result. Ready for Review is the final agent handoff and
second-to-last column; use Done only after the user or owner accepts the work.

Timer: Add attribution only to exactly one running timer owned by the signed-in
user whose project matches exactly. Preserve timer state, start, and elapsed
time; never start, stop, pause, resume, or reset it. If there is no timer but
the exact board exists, use the board only. If the matching timer exists but
the exact board does not, attribute the timer only.

KooyaHQ also has projects, analytics, users, notifications, events,
announcements, presence, settings, docs, KooyaPedia, posts, AI News, chat, and
Meet. Know these areas exist, but automate only boards, tickets, and timers.
Never use KooyaHQ chat or send progress reports there.

Report the Legacy version, MCP/skill checks, boards and tickets reviewed or
changed, and anything left unresolved. Never include secrets.
```
