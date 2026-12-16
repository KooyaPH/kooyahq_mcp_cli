---
name: kooyahq-cli
description: Track authorized project work on an exact existing KooyaHQ board and attribute work to an already-running matching timer. Other CLI domains are reference capabilities only; never automate KooyaHQ chat.
---

# KooyaHQ work tracking

Use this skill for proactive work tracking through the Legacy `kooyahq` CLI or
its local MCP. Track only the task being worked on. Discover command contracts
from the installed CLI/MCP instead of asking the user to supply commands or
flags one at a time.

The CLI also exposes projects, boards, tickets, time tracking, analytics, users,
notifications, events, announcements, presence locations, settings,
documentation, KooyaPedia, posts, AI News, chat, and meet. These are capability
references only for this skill. Automate board/ticket tracking and matching
timer attribution only. Never read, send, or modify KooyaHQ chat messages, and
never use chat as a task-reporting fallback.

## Exact project and board gates

Before ticket or timer mutations:

1. Discover the needed commands with `kooyahq_discover` or `kooyahq --skill ...`.
2. Read `kooyahq projects list --all --output json`. Resolve the work to one
   exact live project display name. Do not infer it from a repository path,
   branch, task title, board name, or similar-looking text.
   Never create projects or boards.
3. Read `kooyahq boards list --all --output json`. Select a board only when its
   name exactly matches that project display name or the exact current task
   title. Do not use fuzzy search, prefixes, aliases, or a related-looking
   board. Never create a board to bypass this gate.
4. If no exact project exists, make no ticket or timer changes. If the project
   exists but no exact board exists, skip all board/ticket actions and evaluate
   a matching running timer independently. If multiple boards match, or their
   metadata conflicts with the intended work, stop and report the ambiguity.
5. Retain exact board, ticket, column, and timer IDs or keys from live reads.
   Read the selected board's columns before choosing a status.

An exact board without an exact project does not authorize work mutations. If a
required identity is missing or uncertain, stop without guessing.

## Board and ticket workflow

On an exact board, read tickets across every page, checking both
`--archived false` and `--archived true` before creating anything. Reuse one
exact-title ticket for the same work item; update it instead of creating a
duplicate. If multiple exact matches exist, stop and report them. Do not create
a replacement for an archived match; unarchive it only when the user clearly
resumes that task.

Use these approved columns, in this exact order, and move the ticket directly
to the stage that reflects current reality:

1. `Draft` — work is being defined.
2. `Ready` — scope and acceptance are clear and work can start.
3. `In Progress` — work is active.
4. `Paused / Waiting` — work is waiting on a dependency or response.
5. `Blocked` — a concrete blocker prevents progress.
6. `Testing` — implementation is complete and verification is underway.
7. `Canceled` — the user explicitly canceled the work.
8. `Ready for Review` — work and verification are complete and this is the
   agent's handoff. This is second-to-last and the final state for an agent
   handoff.
9. `Done` — use only after the user or an authorized owner accepts the handoff.

The approved label colors are:

| Column | Color | Hex |
| --- | --- | --- |
| Draft | Slate gray | `#94A3B8` |
| Ready | Blue | `#3B82F6` |
| In Progress | Indigo | `#6366F1` |
| Paused / Waiting | Orange | `#F97316` |
| Blocked | Red | `#EF4444` |
| Testing | Amber | `#F59E0B` |
| Canceled | Slate | `#64748B` |
| Ready for Review | Purple | `#A855F7` |
| Done | Green | `#22C55E` |

Do not move tickets through artificial intermediate states. Do not mark work
`Done` merely because implementation or tests finished. For an explicit
cancellation, move to `Canceled` and apply the authorized archive action; never
restore a deleted or previously archived record without an explicit request.

This skill is for ticket tracking, not board-schema migration. Do not create,
rename, reorder, delete, or recolor boards or columns during routine work
tracking. The table is the reference palette for an explicitly authorized
migration or board-admin task only. If a needed column is missing, report it and
stop ticket mutations. Never change column colors as part of routine ticket
tracking.

Before changing a ticket, compare its current fields and column ID with the
intended values and avoid no-op updates. Add a concise factual comment only when
it records meaningful progress, a blocker, verification, cancellation reason
provided by the user, or review handoff. Read existing comments first and do not
post the same comment twice. On the final move to `Ready for Review`, add a
review comment only if that information is not already present. Read every
created or changed ticket back and verify its board, fields, and exact column
ID.

Soft-deleted tickets and boards are not visible through ordinary CLI list
commands. Never claim a migration or reconciliation covers those records. If
the user asks to reconcile deleted history, stop and use the separately
authorized all-retained migration path; do not access the database directly.

## Running timer attribution

Timer attribution is independent of board availability. Read
`kooyahq auth whoami --output json` and
`kooyahq time timers list --status running --all --output json`. Add attribution
only when exactly one timer is proven to belong to the authenticated user, has
status exactly `running`, and contains the exact project display name selected
above. If there is no matching timer, do not mutate a timer. If more than one
matches, or ownership, status, or project cannot be verified, leave timers
untouched and report why.

If the matching timer already attributes the exact current task, do nothing.
Otherwise use only `time timers add-task` with the exact timer ID and task text.
This finalizes attribution for the previous task and starts a new
task-attribution segment while the same overall timer keeps running. It must
not pause, stop, or reset the timer, or change its total elapsed time. Read the
same timer back and verify its owner, project, status, ID, unchanged start time,
and preserved accumulated elapsed time. Do not start, pause, resume, stop, or
change timer duration as part of routine tracking. Do not create manual time
entries. When no timer is running, continue with the exact board if one exists
and make no timer change.

## CLI and MCP mutation safety

Use the exact command contract and selectors from discovery. For MCP mutations,
send the exact live project display name as top-level `project`, set
`confirm: true`, and first use `dryRun: true`. Inspect the preview, execute the
same request, then read back the changed resource. For direct CLI mutations,
use the matching `--dry-run` preview and then execute the same exact command.
Routine tracking requested by the user does not need a second confirmation
prompt. Ask only if identity is ambiguous or the requested action exceeds this
authorization. Never edit MongoDB or another datastore directly.

If a readback does not prove the intended state, stop and report the difference.
Before retrying a non-idempotent create or comment, read again and confirm it
did not succeed.

## MCP startup

The local stdio MCP server uses the profile saved by `kooyahq configure`.
Codex may show `Auth: Unsupported`; that alone is expected. `Tools: none`, a
missing executable, or an incomplete startup warning is a real failure. Run
`kooyahq mcp doctor --client <client>` and
`kooyahq mcp install --client <client>`, then restart the client and open a
fresh session.
