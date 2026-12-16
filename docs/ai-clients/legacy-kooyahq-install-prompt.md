# Coworker prompt: install and use the Legacy KooyaHQ CLI

Copy and paste this prompt into Codex or Claude Code. Use it only after a
published Legacy release includes the approved skill rules below. The next
expected release is `v0.3.4`; do not proceed while the latest stable release is
older or its packaged skill does not match.

```text
Install and configure only the KooyaHQ Legacy CLI and local MCP for the client
I am using. Do not install or modify the separate New Console CLI.

The published New Console CLI v0.6.0 (`@kooya/cli`) and Legacy package
`kooyahq-cli` currently share the global commands `kooyahq` and `kooyahq-mcp`,
MCP registration name `kooyahq`, skill name `kooyahq-cli`, profile directory
`~/.kooyahq`, and `KOOYAHQ_*` environment namespace. Do not co-install them in
one user profile until New publishes distinct namespaces. New Console requires
an organization UUID in its profile; the Legacy profile is not automatically
migrated.

Before installation, inspect the owner and resolved path for `kooyahq` and
`kooyahq-mcp`, the client's MCP entry named `kooyahq`, and the
`kooyahq-cli` skill directory. Inspect only relevant package names, paths, and
skill metadata; never print full config files or environment values. If
`@kooya/cli`, New Console, or any unknown package, registration, or skill owns
one of these names, stop and report the conflict. Do not uninstall, overwrite,
or edit it. Continue only if there is no conflicting installation or it is
positively identified as this Legacy CLI being updated.

Use Node.js 18+, npm, Git, and the same operating system/environment as the
Codex or Claude Code client. Do not cross from Windows to WSL or vice versa.
Before changing the global installation, verify the latest published stable
release through the GitHub Releases API and inspect the package at that exact
tag. Never install `main`, an untagged branch, a draft, a prerelease, or a tag
older than `v0.3.4`. Stop if the latest stable release is older than `v0.3.4`,
the tag and package version differ, the skill is absent from the npm package
file list, or any approved rule below is missing from its packaged `SKILL.md`.

On Linux or macOS, fetch the latest published stable tag with:

```sh
release_json="$(curl -fsSL https://api.github.com/repos/KooyaPH/kooyahq_mcp_cli/releases/latest)"
tag="$(printf '%s' "$release_json" | node -p 'JSON.parse(require("node:fs").readFileSync(0, "utf8")).tag_name')"
```

On Windows PowerShell, use:

```powershell
$release = Invoke-RestMethod -Uri 'https://api.github.com/repos/KooyaPH/kooyahq_mcp_cli/releases/latest'
$tag = $release.tag_name
```

Confirm the GitHub release is published and not a prerelease, and that its tag
matches `^v\d+\.\d+\.\d+$`. Create a uniquely named directory under the
operating system's temporary directory and clone the exact tag there. Linux or
macOS example:

```sh
verify_dir="$(mktemp -d)"
git clone --quiet --depth 1 --branch "$tag" https://github.com/KooyaPH/kooyahq_mcp_cli.git "$verify_dir/repo"
```

PowerShell example:

```powershell
$verifyRoot = Join-Path ([IO.Path]::GetTempPath()) ("kooyahq-legacy-verify-" + [guid]::NewGuid().ToString('N'))
$verifyRepo = Join-Path $verifyRoot 'repo'
New-Item -ItemType Directory -Path $verifyRoot | Out-Null
git clone --quiet --depth 1 --branch $tag https://github.com/KooyaPH/kooyahq_mcp_cli.git $verifyRepo
if ($LASTEXITCODE -ne 0) { throw 'Could not inspect the selected Legacy release.' }
```

Inspect the cloned package and run `npm pack --dry-run --json --ignore-scripts`
from its root. Linux/macOS can use `(cd "$verify_dir/repo" && npm pack
--dry-run --json --ignore-scripts)`; PowerShell can use `Push-Location
$verifyRepo`, run npm, then `Pop-Location`. Fail if npm pack fails or its JSON
does not list both skill paths below. Before global installation verify all of
the following:

1. `package.json` names `kooyahq-cli`; its version equals the tag without `v`
   and is at least `0.3.4`.
2. `package-lock.json` root version and `skills/kooyahq-cli/VERSION` equal the
   package version.
3. `npm pack --dry-run --json --ignore-scripts` lists both
   `skills/kooyahq-cli/SKILL.md` and `skills/kooyahq-cli/VERSION` in the
   package's `files` array.
4. Read that packaged skill and compare its project discovery, exact board
   selection, timer attribution, no-chat, nine-column order, review handoff,
   Done acceptance, and other-domain rules with the policy in this prompt.

On Linux/macOS, pipe the npm pack JSON to Node.js and fail unless
`files[].path` contains both exact skill paths. In PowerShell, capture the
output, convert it with `ConvertFrom-Json`, and fail unless both paths are
present. Remove only the uniquely named verification directory you created
(`rm -rf -- "$verify_dir"` on Linux/macOS or
`Remove-Item -LiteralPath $verifyRoot -Recurse -Force` in PowerShell), after
recording the verified tag and package version. Never delete or clean another
directory.

After this check, install the exact verified tag. If upgrading, uninstall
`kooyahq-cli` only after confirming the current package and both command paths
belong to this Legacy CLI; do not remove an unknown or New Console package.
Linux/macOS:

```sh
npm install -g --install-links=true --ignore-scripts "git+https://github.com/KooyaPH/kooyahq_mcp_cli.git#$tag"
hash -r
command -v kooyahq
command -v kooyahq-mcp
kooyahq --version
kooyahq-mcp --version
```

PowerShell:

```powershell
npm install -g --install-links=true --ignore-scripts "git+https://github.com/KooyaPH/kooyahq_mcp_cli.git#$tag"
if ($LASTEXITCODE -ne 0) { throw 'Legacy CLI installation failed.' }
Get-Command -All kooyahq
Get-Command -All kooyahq-mcp
kooyahq --version
kooyahq-mcp --version
```

Confirm both commands resolve to the selected Legacy package and report their
versions. If paths or npm prefixes disagree, resolve the stale path only after
verifying its owner; do not touch New or unknown files.

Preserve existing credentials and configuration. Run
`kooyahq auth whoami --output json`. If authentication is missing or invalid,
run `kooyahq configure` in a real terminal so I can enter the key through its
hidden prompt. Never ask me to paste credentials into chat or put them in
command arguments. Do not print credentials, configuration contents, or
environment values.

Install the MCP and bundled `kooyahq-cli` skill for the active client:
- Codex: run `kooyahq mcp install --client codex`, then
  `kooyahq mcp doctor --client codex --online`.
- Claude Code: run `kooyahq mcp install --client claude`, then
  `claude mcp get kooyahq`. In a fresh Claude Code session, run `/mcp` and
  confirm it exposes `kooyahq_status`, `kooyahq_discover`, and
  `kooyahq_call`.

Verify the installed skill's `SKILL.md` and `VERSION` match the selected
release. Codex uses `${CODEX_HOME}/skills/kooyahq-cli` when `CODEX_HOME` is
set, otherwise `~/.codex/skills/kooyahq-cli`; Claude Code uses
`~/.claude/skills/kooyahq-cli`. Preserve unrelated skills. Claude Code's
text-only `claude mcp get` output cannot prove the saved descriptor; report any
CLI doctor limitation and verify the tools with `/mcp`. The doctor should still
report the Claude skill version check separately. Restart the client and open a
fresh session.

Add the following standing rule as one global instruction/memory for all
projects in the active client's user-level instructions, preserving existing
content and merging with an equivalent section if present. Do not copy it into
individual project repositories:
- Codex: `~/.codex/AGENTS.md`
- Claude Code: `~/.claude/CLAUDE.md`
If I use both clients, update both. This is user-level guidance for all
projects; do not edit every repository or create project-specific instruction
files. Store no credentials or private customer data.

> For KooyaHQ work, use the installed `kooyahq-cli` skill and live discovery
> tools. The CLI also exposes projects, boards, tickets, time tracking,
> analytics, users, notifications, events, announcements, presence locations,
> settings, documentation, KooyaPedia, posts, AI News, chat, and meet. Treat
> these as capability references; automate only exact-project/exact-board
> ticket tracking and task attribution to a matching running timer. Never
> automate KooyaHQ chat or use it for progress reporting.
>
> Before mutations, read the live project catalog and resolve the exact project
> display name for the current work. Never infer it from a repository, branch,
> task title, board name, or a similar name. Then list boards and use a board
> only if its name exactly matches that project display name or the exact
> current task title. Use exact live IDs and keys. Do not create projects or
> boards. If there is no exact project, make no ticket or timer changes. If the
> project exists but there is no exact board, skip board/ticket actions and
> evaluate timer attribution independently. Do not ask me to provide command
> flags one at a time; discover the command schemas and proceed within these
> rules.
>
> On an exact board, read all pages of active and archived tickets before
> creating anything. Reuse a single exact-title ticket for the same work item;
> update it instead of creating a duplicate. If there are multiple exact
> matches or an identity is unclear, stop and report it. Use exact column IDs
> and move directly to the stage matching current reality. The approved columns
> in order are: Draft, Ready, In Progress, Paused / Waiting, Blocked, Testing,
> Canceled, Ready for Review, Done. Ready for Review is the agent handoff state
> and is second-to-last. Done is only after the user or authorized owner accepts
> the handoff. If the user explicitly cancels work, use Canceled and follow the
> authorized archive action. Never restore deleted or archived records without
> an explicit request. Keep comments factual, concise, and non-duplicated.
>
> Approved column label colors for authorized board migrations/admin work:
> Draft—Slate gray `#94A3B8`; Ready—Blue `#3B82F6`; In Progress—Indigo
> `#6366F1`; Paused / Waiting—Orange `#F97316`; Blocked—Red `#EF4444`;
> Testing—Amber `#F59E0B`; Canceled—Slate `#64748B`; Ready for Review—Purple
> `#A855F7`; Done—Green `#22C55E`. This color list is reference only during
> routine task tracking: do not add, rename, reorder, delete, or recolor board
> columns unless I explicitly authorize a board migration/admin change.
>
> Timer attribution is independent of board availability. Check the
> authenticated user and running timers. Add the task only when exactly one
> timer belongs to the authenticated user, its status is exactly running, and
> its project list contains the exact project display name. Use that timer's
> exact ID and `time timers add-task`; if the same task is already present, do
> nothing. Verify the same timer is still running with the same start time and
> elapsed accounting. Never start, pause, resume, stop, or change duration as
> part of tracking, and do not create manual time entries. If no matching
> running timer exists, make no timer change. A matching running timer may
> receive task attribution even when no exact board exists. If ownership,
> project, or timer identity is ambiguous, leave the timer untouched and report
> why.

For MCP mutations, follow the installed skill's live project gate, exact command
discovery, dry-run preview, `confirm: true`, and readback requirements. Do not
access the database directly. During setup, do not send chat messages or publish
anything. If any setup or verification step fails, stop before unrelated
changes and report the CLI version, client, MCP/skill checks, whether the hidden
auth prompt was needed, and the blocker.
```
