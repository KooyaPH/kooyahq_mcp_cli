# KooyaHQ CLI installation

KooyaHQ CLI is a public GitHub package for controlled distribution. It requires Node.js 18 or newer, npm, and Git. Access to KooyaHQ data still requires an authorized account and CLI key.

As of 2026-12-17, the latest public New Console CLI release is v0.6.0; its source package reports v0.7.0, which has not been published. A KooyaHQ app deployment does not publish the standalone CLI. Check the [New CLI releases](https://github.com/KooyaPH/kooyahq-console-cli/releases) before installing or updating it. New and Legacy currently share the global `kooyahq` and `kooyahq-mcp` commands, MCP name `kooyahq`, `kooyahq-cli` skill, `~/.kooyahq/config.json`, and `KOOYAHQ_*` environment namespace. Do not install both into one user profile.

## Shared prerequisites

On every platform, use Node.js 18 or newer, npm, and Git. Verify the public repository before installation:

```sh
git ls-remote https://github.com/KooyaPH/kooyahq_mcp_cli.git
```

## Linux

```sh
npm install -g --install-links=true --ignore-scripts git+https://github.com/KooyaPH/kooyahq_mcp_cli.git#v0.3.5
hash -r
kooyahq --version
kooyahq-mcp --version
```

## macOS

Install Node.js 18 or newer from nodejs.org or your approved package manager, then run:

```sh
npm install -g --install-links=true --ignore-scripts git+https://github.com/KooyaPH/kooyahq_mcp_cli.git#v0.3.5
hash -r
kooyahq --version
kooyahq-mcp --version
```

## Windows

Install Node.js 18 or newer and Git for Windows. In PowerShell, run:

```powershell
git ls-remote https://github.com/KooyaPH/kooyahq_mcp_cli.git
npm install -g --install-links=true --ignore-scripts git+https://github.com/KooyaPH/kooyahq_mcp_cli.git#v0.3.5
kooyahq --version
kooyahq-mcp --version
```

The package installs committed `dist/` JavaScript, so the target machine does not need TypeScript. `--ignore-scripts` avoids npm Git-dependency lifecycle recursion during an upgrade. `hash -r` is not required in PowerShell.

## Update

From 0.3.0 onward, run `kooyahq update --check` to look for a newer GitHub release and `kooyahq update` (or `kooyahq update --yes`) to install it; it runs the sequence below with the latest tag and refreshes installed `kooyahq-cli` skills for supported clients. Version 0.2.0 users must reinstall once manually.

For a manual Git-based global upgrade, remove the current package before installing the new revision. This avoids npm's unreliable in-place replacement of a Git dependency:

```sh
npm uninstall -g kooyahq-cli
npm install -g --install-links=true --ignore-scripts git+https://github.com/KooyaPH/kooyahq_mcp_cli.git#v0.3.5
hash -r
kooyahq --version
```

On Windows, run the same uninstall and install commands in PowerShell; omit `hash -r`.

## Configure the KooyaHQ API profile

Create an access key in the signed-in KooyaHQ profile, then run:

```sh
kooyahq configure
kooyahq auth whoami --output json
```

The secret is accepted only by the hidden prompt. `kooyahq configure show` redacts it. Do not paste credentials into command arguments, documentation, chat, or screenshots.

## Install the Codex integration

After configuration succeeds, run the same commands on Linux, macOS, or Windows:

```sh
kooyahq mcp install --client codex
kooyahq mcp doctor --client codex
kooyahq mcp doctor --client codex --online
```

The installer registers only the `kooyahq` MCP entry, using absolute Node.js and server-script paths. It stages the complete packaged `SKILL.md`, `VERSION`, and ownership marker in a sibling directory, then swaps it under a scoped install lock with journaled crash recovery. It preserves extra files and other skills, and refuses to replace an unrecognized or locally edited same-name skill. Re-running it is safe. When `CODEX_HOME` is set it must be absolute and is used by both registration and skill checks; otherwise the root is `~/.codex`. Restart Codex and open a new thread after installation.

The offline doctor checks local files, Codex registration, the MCP handshake, the exact tool list, and that the installed skill version and contents match the package. The skill installer records ownership and file hashes, preserves extra files, and refuses to replace an unrecognized or locally edited same-name skill. `--online` additionally runs an authenticated profile check without printing credentials.

## Install the Claude Code integration

After configuration succeeds, run:

```sh
kooyahq mcp install --client claude
claude mcp get kooyahq
kooyahq mcp doctor --client claude
```

The installer registers the same local stdio server and installs the same packaged skill at `~/.claude/skills/kooyahq-cli`. Its doctor verifies the skill version and contents. Claude Code's text-only `mcp get` output cannot prove the exact persisted registration, so the registration check remains unverifiable; in a fresh Claude Code session run `/mcp` to confirm the three tools. This applies to Claude Code running locally, not Claude.ai.

## Install Cursor desktop and Cursor Agent

Install the KooyaHQ CLI on the same operating system as the Cursor client you use, then run the installer there. A Windows desktop app must use a Windows Node.js/CLI installation; a WSL Cursor Agent must use a WSL Node.js/CLI installation. After configuring KooyaHQ run:

```sh
kooyahq mcp install --client cursor
kooyahq mcp doctor --client cursor --online
cursor-agent mcp list
cursor-agent mcp list-tools kooyahq
```

The installer writes absolute Node.js and server-script paths to that operating system's `~/.cursor/mcp.json`, preserves unrelated MCP entries, and installs the bundled skill to `~/.agents/skills/kooyahq-cli`. Cursor, Gemini CLI, and local Grok Build share this user-level skill path. Restart Cursor desktop after installation. See [AI client tutorials](ai-clients/index.md) for Gemini CLI, Grok Build, Antigravity, OpenClaw, Hermes, and the remote-gateway requirement for hosted clients.

## Remove

```sh
codex mcp remove kooyahq
npm uninstall -g kooyahq-cli
hash -r
```

Remove the installed skill at `${CODEX_HOME}/skills/kooyahq-cli` when `CODEX_HOME` is set, or `~/.codex/skills/kooyahq-cli` otherwise. Do not remove the separate `kooyahq-workflow` skill.

Removing the local package does not revoke an access key. Revoke a compromised key in KooyaHQ and run `kooyahq configure clear` when local credentials must also be removed.

## Repair stale installations

If `command -v kooyahq` or `command -v kooyahq-mcp` points to a missing package file, uninstall and reinstall the package, then run `hash -r`. A stale or dangling npm shim can exist even though a command name still appears in a shell lookup.

If installation reports `tsc: not found`, reinstall current `main` with `--install-links=true`. Supported installs use committed `dist/` and do not compile TypeScript.
