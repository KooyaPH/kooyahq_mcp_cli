---
name: kooyahq-cli
description: Track authorized project work on an existing KooyaHQ board and attribute work to an already-running matching timer. Other CLI domains are reference capabilities only; never automate KooyaHQ chat.
---

# KooyaHQ work tracking

Use this skill when the user asks an agent to track work in KooyaHQ through `kooyahq` or the local MCP tools. Track only the requested task. Do not create, rename, reorder, or delete boards or columns. Never automate KooyaHQ chat: do not read, send, or modify chat messages, and do not use chat as a task-tracking fallback. The CLI exposes other areas such as projects, users, analytics, notifications, and posts; this skill does not authorize automating them.

## Required project and board gates

Before ticket work:

1. Call `kooyahq_discover` for the commands you need. Read the live project catalog with `kooyahq projects list --all --output json` and identify the exact project display name from the current work context. Do not infer a project from a repository path, ticket title, board name, or similar-looking text.
2. List every visible board with `kooyahq boards list --all --output json`. Select a board only when its name exactly equals the exact project display name or the exact current task title. Do not use search similarity, prefixes, aliases, or a board that merely looks related. If no exact board exists, make no ticket changes. Do not create a board. Timer attribution is evaluated separately below.
3. If more than one board exactly matches those names, or the returned board metadata identifies a different project, stop and report the ambiguity. Keep the selected board's exact ID or key and read its columns with `kooyahq boards columns list --board-id <exact-board-id> --output json` before choosing a status.

If no exact project display name matches the current work, make no ticket or timer changes. Do not create a project to bypass this gate. If the CLI cannot establish a required project, board, ticket, column, or timer identity, stop without guessing. A board ambiguity blocks ticket changes; it does not change the separate timer checks below.

## Ticket deduplication and lifecycle

Read the selected board's tickets across all pages. Search both active and archived tickets (`--archived false` and `--archived true`) before creating anything. A duplicate is an exact title match on the exact selected board for the same work item. If exactly one ticket matches, update that ticket as needed; do not create another. If multiple tickets match, stop and report their IDs or keys. If a matching ticket is archived, do not create a replacement; unarchive it only when the current request clearly resumes that task. Hard-deleted tickets are not visible in ordinary lists, so if the user says a matching task was deleted or asks you to reconcile deleted history, stop and report that the CLI cannot verify that history.

Use these exact nine columns in this order, matching each existing column name and then using its exact column ID:

1. `Draft` — work is being defined.
2. `Backlog` — work is accepted but not yet ready to start.
3. `Ready` — scope and acceptance are clear, and work can start.
4. `In Progress` — an agent or person is actively doing the work.
5. `On Hold` — work is waiting on a dependency or response.
6. `Blocked` — a concrete blocker prevents progress.
7. `Testing` — implementation is complete and verification is underway.
8. `Ready for Review` — work and verification are complete and the agent is handing it off. This is the final state for an agent handoff and the second-to-last column.
9. `Done` — use only after the user or an authorized owner accepts the handoff. This is the last column.

Set the ticket directly to the column that reflects the work's current reality. Do not move it through intermediate columns or create artificial transitions. Do not mark an agent's work `Done` merely because implementation or tests finished. The agent's final ticket state is `Ready for Review`; move to `Done` only after acceptance. If the board lacks the exact needed column, do not substitute a nearby status or alter the board; report the missing column.

Cancellation is an archive action, not a board column. Only archive a ticket when the user explicitly cancels the task. Use the existing `tickets archive` action with the exact ticket selector and the normal dry-run/readback checks. Add a factual cancellation comment only when the user supplied a reason; quote or summarize only that reason, and never invent one.

Before creating or changing a ticket, compare the ticket's current fields and column ID with the intended values. Make no-op updates or moves only when a value actually needs to change. For each mutation, use `--dry-run` first with the CLI, or `dryRun: true` and `confirm: true` in `kooyahq_call`; verify the exact project, board, ticket, and column IDs in the preview, then execute the same request with `confirm: true`. Routine task tracking requested by the user does not need a second confirmation prompt. Read the ticket back after every create, update, unarchive, or move and confirm its board, fields, and exact column ID.

Use exact selectors (`board-id` or `board-key`, `ticket-id` or `ticket-key`, and `column-id`) from live responses. Never send a column name where an ID is required. If you add a comment, list existing comments first and do not add the same exact comment twice. Keep comments factual: summarize new progress, verification, blockers, or the review handoff. On the final move to `Ready for Review`, add a concise review comment only if that information is not already present. After posting, list comments again and verify that the exact comment appears once. Do not post secrets or raw customer data.

## Running timer attribution

Timer attribution is independent of ticket creation and status. Never start, stop, pause, resume, or change a timer's duration as part of task tracking.

Read `kooyahq auth whoami --output json` and `kooyahq time timers list --status running --all --output json`. Add a task only when the timer response proves all of the following: the timer belongs to the authenticated user, its status is exactly `running`, and its project list contains the exact project display name selected above. Use the exact timer ID. If no timer matches, do not call any timer mutation. If multiple timers match, or ownership, status, or project cannot be verified, leave timers untouched and report why.

If the matching running timer already shows the exact current task, do nothing. Otherwise, use only `time timers add-task` to add the task attribution. This records a task boundary while the timer continues; it must not restart the timer or reset its start time or accumulated elapsed time. Read the same timer back and verify its ID, owner, project, running status, and unchanged start time. Do not use any timer command when there is no verified match.

## MCP use and verification

Call `kooyahq_discover` before relying on a command contract. Use `kooyahq_call` with the exact discovered command. Every MCP mutation must include the exact live project display name in the top-level `project` field, `confirm: true`, and an initial `dryRun: true`; inspect the preview, execute the same request, and read back the affected resource. Direct CLI mutations use the matching `--dry-run` preview followed by the same exact command without `--dry-run`.

If a readback does not show the intended ticket, project, board, column, comment, or timer state, stop and report what differs. Do not retry a non-idempotent create or comment until you have read again and confirmed it did not succeed.

## Other KooyaHQ capabilities

The CLI and MCP also expose boards, projects, chats, tickets, time tracking, users, analytics, notifications, and other operations. Treat areas outside the ticket and timer procedures above as capability references only. Never call chat commands or send chat messages.

## MCP startup

The local stdio MCP server uses the credential profile saved by `kooyahq configure`. Codex may show `Auth: Unsupported`; that is expected because MCP-level OAuth is not used. `Tools: none`, `No such file or directory`, or an incomplete startup warning is a real startup failure. Run the matching `kooyahq mcp doctor --client <client>` and `kooyahq mcp install --client <client>`, then restart the client and open a new session.
