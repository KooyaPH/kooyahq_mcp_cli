import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const packageJson = JSON.parse(readFileSync('package.json', 'utf8')) as {
  version?: string;
  bin?: Record<string, string>;
  files?: string[];
  scripts?: Record<string, string>;
};
const packageLock = JSON.parse(readFileSync('package-lock.json', 'utf8')) as {
  version?: string;
  packages?: Record<string, { version?: string; bin?: Record<string, string> }>;
};

const readme = readFileSync('README.md', 'utf8');
const installationGuide = readFileSync('docs/installation.md', 'utf8');
const workflow = readFileSync('.github/workflows/ci.yml', 'utf8');
const legacyInstallPrompt = readFileSync('docs/ai-clients/legacy-kooyahq-install-prompt.md', 'utf8');
const gitInstallSmoke = existsSync('scripts/smoke-git-install.mjs')
  ? readFileSync('scripts/smoke-git-install.mjs', 'utf8')
  : '';

function workflowJob(name: string): string {
  const start = workflow.match(new RegExp(`^  ${name}:\\n`, 'm'));
  assert.ok(start?.index !== undefined, `workflow job ${name} exists`);
  const bodyStart = start.index + start[0].length;
  const nextJob = workflow.slice(bodyStart).search(/^  [a-z_]+:\n/m);
  return workflow.slice(bodyStart, nextJob < 0 ? undefined : bodyStart + nextJob);
}

test('GitHub installs use committed dist files without compiling TypeScript', () => {
  assert.equal(packageJson.version, '0.3.4');
  assert.equal(packageLock.version, '0.3.4');
  assert.equal(packageLock.packages?.['']?.version, '0.3.4');
  assert.equal(packageJson.bin?.kooyahq, 'dist/bin/kooyahq.js');
  assert.equal(packageJson.bin?.['kooyahq-mcp'], 'dist/bin/kooyahq-mcp.js');
  assert.equal(packageLock.packages?.['']?.bin?.['kooyahq-mcp'], 'dist/bin/kooyahq-mcp.js');
  assert.ok(packageJson.files?.includes('dist'));
  assert.ok(packageJson.files?.includes('docs'));
  assert.ok(packageJson.files?.includes('skills'));
  assert.equal(packageJson.scripts?.prepare, undefined);
  assert.equal(packageJson.scripts?.prepack, undefined);
  assert.ok(existsSync('dist/bin/kooyahq.js'));
  assert.ok(existsSync('dist/bin/kooyahq-mcp.js'));
  assert.ok(existsSync('scripts/prepare-git-install.mjs'));
  const prepare = readFileSync('scripts/prepare-git-install.mjs', 'utf8');
  for (const module of [
    'antigravity', 'claude', 'codex', 'cursor', 'gemini', 'hermes', 'index',
    'json-config', 'local-client', 'manual', 'openclaw', 'process', 'skill', 'types',
  ]) {
    assert.match(prepare, new RegExp(`dist/mcp/setup/${module}\\.js`));
  }
});

test('package includes focused MCP manuals and the shared Codex and Claude Code skill', () => {
  for (const path of [
    'docs/installation.md',
    'docs/codex-mcp.md',
    'docs/scenarios.md',
    'skills/kooyahq-cli/SKILL.md',
    'skills/kooyahq-cli/VERSION',
  ]) {
    assert.ok(existsSync(path), `${path} must be packaged`);
  }

  const skill = readFileSync('skills/kooyahq-cli/SKILL.md', 'utf8');
  assert.equal(
    readFileSync('skills/kooyahq-cli/VERSION', 'utf8').trim(),
    packageJson.version,
  );
  assert.match(skill, /discover/i);
  assert.match(skill, /exact current task\s+title/i);
  assert.match(skill, /dry.?run/i);
  assert.match(skill, /confirm:\s*true/i);
  assert.match(skill, /Read every\s+created or changed ticket back and verify/is);
  assert.match(skill, /project display name/i);
  assert.match(skill, /name exactly matches that project display name or the exact current task\s+title/i);
  assert.match(skill, /checking both\s+`--archived false` and `--archived true`/i);
  assert.match(skill, /Retain exact board, ticket, column, and timer IDs/i);
  assert.match(
    skill,
    /1\. `Draft`[\s\S]*2\. `Ready`[\s\S]*3\. `In Progress`[\s\S]*4\. `Paused \/ Waiting`[\s\S]*5\. `Blocked`[\s\S]*6\. `Testing`[\s\S]*7\. `Canceled`[\s\S]*8\. `Ready for Review`[\s\S]*9\. `Done`/,
  );
  assert.match(skill, /move the ticket directly\s+to the stage that reflects current reality/i);
  assert.match(skill, /Never create projects or boards/);
  assert.match(skill, /authorized archive action/i);
  assert.match(skill, /Ready for Review[\s\S]*second-to-last/i);
  assert.match(skill, /Done.*only after the user or an authorized owner accepts/is);
  assert.match(skill, /timer is proven to belong to the authenticated user/i);
  assert.match(skill, /status exactly `running`/i);
  assert.match(skill, /finalizes attribution for the previous task and starts a new\s+task-attribution segment while the same overall timer keeps running/i);
  assert.match(skill, /must\s+not pause, stop, or reset the timer, or change its total elapsed time/i);
  assert.match(skill, /unchanged start\s+time/i);
  assert.match(skill, /Never automate KooyaHQ chat/i);
  assert.match(skill, /Do not create\s+a replacement for an archived match/i);
  assert.match(skill, /Auth:\s*Unsupported/i);
  assert.match(skill, /Tools:\s*none/i);
  const coworkerPrompt = readFileSync('docs/ai-clients/legacy-kooyahq-install-prompt.md', 'utf8');
  assert.match(coworkerPrompt, /v0\.3\.4/);
  assert.match(coworkerPrompt, /Claude Code/);
  assert.match(coworkerPrompt, /Codex/);
  assert.match(coworkerPrompt, /automate KooyaHQ chat or use it for progress reporting/i);
  assert.match(coworkerPrompt, /Ready for Review/);
  assert.match(coworkerPrompt, /Draft, Ready, In Progress, Paused \/ Waiting, Blocked, Testing,/);
  assert.match(coworkerPrompt, /Canceled, Ready for Review, Done\. Ready for Review is the agent handoff/);
  assert.match(coworkerPrompt, /npm pack --dry-run --json --ignore-scripts/);
  assert.match(coworkerPrompt, /skills\/kooyahq-cli\/SKILL\.md/);
  assert.match(coworkerPrompt, /skills\/kooyahq-cli\/VERSION/);
  assert.match(coworkerPrompt, /Get-Command -All kooyahq/);
  assert.match(coworkerPrompt, /releases\/latest/);
  assert.match(coworkerPrompt, /published New Console CLI v0\.6\.0/);
  assert.match(coworkerPrompt, /do not co-install them in\s+one user profile/i);
  assert.doesNotMatch(coworkerPrompt, /npm uninstall -g kooyahq-cli/);
  assert.match(coworkerPrompt, /~\/\.codex\/AGENTS\.md/);
  assert.match(coworkerPrompt, /~\/\.claude\/CLAUDE\.md/);
  assert.match(coworkerPrompt, /preserving existing\s+content/i);
  assert.match(coworkerPrompt, /do not edit every repository/i);
  assert.match(coworkerPrompt, /one global instruction\/memory for all\s+projects/i);
  assert.match(coworkerPrompt, /projects, boards, tickets, time tracking/i);
  assert.match(coworkerPrompt, /analytics, users, notifications/i);
  assert.match(coworkerPrompt, /exact-project\/exact-board/);
  assert.match(coworkerPrompt, /ticket tracking and task attribution to a matching running timer/i);
  assert.match(coworkerPrompt, /During setup, do not send chat messages or publish\s+anything/i);
  assert.match(coworkerPrompt, /Keep comments factual, concise, and non-duplicated/i);
  assert.match(coworkerPrompt, /automate KooyaHQ chat or use it for progress reporting/i);
  assert.match(coworkerPrompt, /Ready for Review is the agent handoff state[\s\S]*second-to-last/i);
  assert.match(coworkerPrompt, /Timer attribution is independent of board availability/i);
  assert.doesNotMatch(coworkerPrompt, /Do not send messages or publish anything externally/i);
});

test('README documents deterministic Codex setup and startup recovery', () => {
  assert.match(readme, /kooyahq mcp install --client codex/);
  assert.match(readme, /kooyahq mcp doctor --client codex --online/);
  assert.doesNotMatch(readme, /"command": "kooyahq-mcp"/);
  assert.match(readme, /No such file or directory/);
  assert.match(readme, /Tools:\s*none/i);
  assert.match(readme, /dangling|stale.*shim/i);
  assert.match(readme, /restart Codex.*new thread/i);
  assert.match(readme, /CODEX_HOME.*skills[/\\]kooyahq-cli/is);
  assert.match(readme, /remove.*kooyahq-cli.*skill/is);
});

test('README documents global GitHub install and configuration steps', () => {
  assert.match(readme, /npm install -g --install-links=true --ignore-scripts git\+https:\/\/github\.com\/KooyaPH\/kooyahq_mcp_cli\.git#v0\.3\.4/);
  assert.match(readme, /published New Console CLI v0\.6\.0.*share.*commands.*MCP name.*skill/is);
  assert.match(readme, /npm uninstall -g kooyahq-cli/);
  assert.match(readme, /hash -r/);
  assert.match(readme, /tsc: not found/);
  assert.match(readme, /kooyahq auth whoami/);
  assert.match(readme, /kooyahq-mcp/);
  assert.match(readme, /stdio MCP/i);
  assert.match(readme, /kooyahq_discover/);
  assert.match(readme, /kooyahq_call/);
  assert.match(readme, /kooyahq --skill tickets create/);
  assert.match(readme, /Windows/);
  assert.match(readme, /macOS/);
  assert.match(readme, /100,000 items/);
  assert.match(readme, /50 MiB/);
  assert.match(readme, /--clear-whatsapp-phone/);
  assert.match(readme, /--clear-permissions/);
  assert.match(readme, /acceptanceCriteriaJson/);
  assert.match(readme, /--direction blocked-by\|blocking\|all/);
  assert.match(readme, /--user-command/);
  assert.match(readme, /24-character lowercase hexadecimal ObjectId/);
  assert.match(readme, /tickets import apply.*--operation-id 123e4567-e89b-42d3-a456-426614174000/);
  assert.match(readme, /canonical rich-text.*\{"type":"html","content":"<p>Ready to ship<\/p>"\}/i);
  assert.match(readme, /cost analytics.*system:fullAccess/i);
  assert.match(readme, /stored profile status/i);
  assert.match(readme, /subtask.*exactly one.*--parent-ticket-id\|--parent-ticket-key/i);
  assert.match(readme, /users templates list --output json/);
  assert.match(readme, /--page.*--all.*cannot be combined/);
  assert.match(readme, /--description-json.*--acceptance-criteria-json/);
  assert.doesNotMatch(readme, /\buser_123\b/);
  assert.doesNotMatch(readme, /global_prefix|globalPrefix|packagePath|binPath/);
});

test('installation guides cover CLI and Codex MCP setup on Linux, macOS, and Windows', () => {
  for (const guide of [readme, installationGuide]) {
    assert.match(guide, /## Linux/);
    assert.match(guide, /## macOS/);
    assert.match(guide, /## Windows/);
    assert.match(guide, /## Update/);
    assert.match(guide, /npm install -g --install-links=true --ignore-scripts git\+https:\/\/github\.com\/KooyaPH\/kooyahq_mcp_cli\.git#v0\.3\.4/);
    assert.match(guide, /kooyahq configure/);
    assert.match(guide, /kooyahq auth whoami --output json/);
    assert.match(guide, /kooyahq mcp install --client codex/);
    assert.match(guide, /kooyahq mcp doctor --client codex --online/);
    assert.match(guide, /restart Codex.*new thread/i);
  }
});

test('AI client tutorials distinguish supported local setup from remote-only products', () => {
  const clientGuide = readFileSync('docs/ai-clients/index.md', 'utf8');
  assert.match(readme, /## AI client tutorials/);
  assert.match(readme, /kooyahq mcp install --client cursor/);
  assert.match(readme, /ChatGPT.*remote gateway required/is);
  assert.match(readme, /Replit.*remote gateway required/is);
  for (const client of ['Cursor', 'Claude Code', 'Gemini CLI', 'Google Antigravity', 'OpenClaw', 'Hermes Agent']) {
    assert.match(clientGuide, new RegExp(`## ${client}`));
  }
  assert.match(clientGuide, /cursor-agent mcp list/);
  assert.match(clientGuide, /kooyahq mcp install --client claude/);
  assert.match(clientGuide, /mcpServers/);
  assert.match(clientGuide, /projects list/);
  assert.match(clientGuide, /confirm.*dryRun/is);
  assert.match(clientGuide, /ChatGPT.*remote gateway required/is);
  assert.match(clientGuide, /Replit.*remote gateway required/is);
});

test('each local MCP client tutorial distinguishes verified installation from manual registration', () => {
  const automaticClients = [
    ['cursor', 'Cursor'],
    ['claude', 'Claude Code'],
    ['gemini', 'Gemini CLI'],
    ['antigravity', 'Google Antigravity'],
  ] as const;
  for (const [slug, title] of automaticClients) {
    const guide = readFileSync(`docs/ai-clients/${slug}.md`, 'utf8');
    assert.match(guide, new RegExp(`^# KooyaHQ MCP for ${title}`, 'm'));
    assert.match(guide, /## Install/);
    assert.match(guide, /## Verify/);
    assert.match(guide, /## Use safely/);
    assert.match(guide, /## Troubleshooting and recovery/);
    assert.match(guide, new RegExp(`kooyahq mcp install --client ${slug}`));
  }
  for (const [slug, title] of [
    ['openclaw', 'OpenClaw'],
    ['hermes', 'Hermes Agent'],
  ] as const) {
    const guide = readFileSync(`docs/ai-clients/${slug}.md`, 'utf8');
    assert.match(guide, new RegExp(`^# KooyaHQ MCP for ${title}`, 'm'));
    assert.match(guide, /## Install/);
    assert.match(guide, /## Verify/);
    assert.match(guide, /## Use safely/);
    assert.match(guide, /## Troubleshooting and recovery/);
    assert.match(guide, new RegExp(`kooyahq mcp manual --client ${slug}`));
    assert.match(guide, /registration.*manual/i);
    assert.doesNotMatch(guide, new RegExp(`kooyahq mcp install --client ${slug}`));
  }
  const webGuide = readFileSync('docs/ai-clients/web-and-remote.md', 'utf8');
  assert.match(webGuide, /^# Hosted and web AI clients/m);
  assert.match(webGuide, /remote gateway required/i);
  assert.match(webGuide, /no.*chatgpt.*installer/i);
});

test('Claude Code tutorial documents shared skill install and verification', () => {
  const guide = readFileSync('docs/ai-clients/claude.md', 'utf8');
  assert.match(guide, /~?\.claude[/\\]skills[/\\]kooyahq-cli/is);
  assert.match(guide, /VERSION/);
  assert.match(guide, /same packaged.*skill/i);
  assert.match(guide, /Claude's text-only lookup cannot prove the exact persisted descriptor/i);
  assert.match(guide, /Claude\.ai.*hosted/i);
});

test('README defines timer projects as display names rather than identifiers', () => {
  assert.match(readme, /timer project options require project display names/i);
  assert.match(readme, /project IDs are rejected by the server/i);
  assert.match(readme, /kooyahq time timers start --project "Project Alpha" --task "Release review"/);
  assert.doesNotMatch(readme, /time timers start --project project_\d+/i);
});

test('README documents permission-gated events and steers chat live signals to events', () => {
  assert.match(readme, /notifications, events, announcements/);
  assert.match(readme, /### Events/);
  assert.match(readme, /events cursor/);
  assert.match(readme, /events poll --since CURSOR/);
  assert.match(readme, /events watch/);
  assert.match(readme, /API returns 403/);
  assert.match(readme, /--channels notifications,chat,tickets/);
  assert.match(readme, /no dedicated `chat watch`/i);
  assert.match(readme, /live chat, ticket, and notification signals.*events watch/is);
  assert.doesNotMatch(readme, /sockets, SSE, and `chat watch` are out of scope/);
});

test('CI and release jobs use approved self-hosted Linux runners and release from main', () => {
  assert.equal((workflow.match(/node scripts\/verify-dist\.mjs/g) ?? []).length, 1);
  for (const [name, tier] of Object.entries({ verify: 'mid-runner', required: 'light-runner', auto_release: 'heavy-runner' })) {
    assert.match(workflowJob(name), new RegExp(`^\\s*runs-on: \\[self-hosted, Linux, X64, ${tier}\\]$`, 'm'), `${name} uses the approved ${tier} runner`);
  }
  assert.match(workflowJob('auto_release'), /^\s*permissions:\n\s+contents: write$/m);
  assert.equal((workflow.match(/^\s+runs-on: \[self-hosted, Linux, X64, (?:light|mid|heavy)-runner\]$/gm) ?? []).length, 3);
  assert.doesNotMatch(workflow, /runs-on:\s*(?:ubuntu|windows|macos)-latest/);
  assert.match(workflow, /node: \[18, 20, 22, 24\]/);
  assert.match(workflow, /auto_release:[\s\S]*if: \$\{\{ !cancelled\(\) && needs\.required\.result == 'success'/);
  assert.match(workflow, /github\.ref == 'refs\/heads\/main'/);
  assert.match(workflow, /github\.actor != 'github-actions\[bot\]'/);
  assert.match(workflow, /\[skip ci\]/);
  assert.match(workflow, /git ls-remote --exit-code --tags origin/);
  assert.ok(existsSync('scripts/verify-dist.mjs'));
  assert.doesNotMatch(workflow, /ubuntu-latest|windows-latest|macos-latest|cross-platform-smoke|KOOYAHQ_CLI_ENABLE_HOSTED_SMOKE/);
  assert.equal((workflow.match(/^\s+runs-on:/gm) ?? []).length, 3);
  assert.match(workflow, /run: npm test/);
  assert.match(workflow, /run: npm run typecheck/);
  assert.match(workflow, /run: npm run build/);
  assert.match(workflow, /run: npm audit --omit=dev/);
  assert.match(readme, /Required CI verifies Node\.js 18, 20, 22, and 24 on the organization's approved self-hosted Linux runners/);
  assert.match(readme, /Workflow jobs use the existing self-hosted runner pool with the approved light, mid, and heavy labels/);
  assert.match(readme, /Merging a version change to `main` creates a GitHub tag and release; the package is not published to npm/);
  assert.match(workflow, /kooyahq\.js --skill/);
  assert.match(workflow, /kooyahq-mcp\.js/);
  assert.match(workflow, /node scripts\/smoke-mcp\.mjs/);
  assert.match(workflow, /node scripts\/smoke-git-install\.mjs/);
  assert.equal((workflow.match(/node scripts\/smoke-git-install\.mjs/g) ?? []).length, 2);
  assert.match(gitInstallSmoke, /--global/);
  assert.match(gitInstallSmoke, /--install-links=true/);
  assert.match(gitInstallSmoke, /--ignore-scripts/);
  assert.match(gitInstallSmoke, /uninstall/);
  assert.match(gitInstallSmoke, /git\+file:/);
});

test('legacy install instructions preserve the published New CLI namespace collision warning', () => {
  assert.match(legacyInstallPrompt, /published New Console CLI v0\.6\.0/);
  assert.match(legacyInstallPrompt, /do not co-install them in\s+one user profile/i);
  assert.match(legacyInstallPrompt, /MCP registration name `kooyahq`/);
  assert.match(legacyInstallPrompt, /`~\/\.kooyahq`/);
  assert.match(legacyInstallPrompt, /`KOOYAHQ_\*`/);
});
