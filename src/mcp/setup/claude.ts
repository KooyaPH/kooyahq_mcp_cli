import { join } from 'node:path';

import { ConfigError } from '../../core/errors.js';
import {
  localMcpTargetCheck,
  onlineStatusCheck,
  projectGateCheck,
  requireCommandRegistrationAbsent,
  requireLocalMcpDescriptor,
  runRegistrationCommand,
  unverifiableCommandRegistrationCheck,
} from './local-client.js';
import { installSkill, installedSkillCheck } from './skill.js';
import type { DoctorReport, SetupDependencies } from './types.js';

const CLIENT_NAME = 'Claude Code';
const CLAUDE_NOT_FOUND_MESSAGE = 'No MCP server named "kooyahq". Run `claude mcp add` to add one.';

export async function installClaudeIntegration(dependencies: SetupDependencies): Promise<void> {
  const descriptor = await requireLocalMcpDescriptor(dependencies);
  await requireCommandRegistrationAbsent(
    dependencies,
    CLIENT_NAME,
    dependencies.claudeCommand,
    ['mcp', 'get', 'kooyahq'],
    (result) => result.status === 1
      && !result.stdout.trim()
      && result.stderr.trim() === CLAUDE_NOT_FOUND_MESSAGE,
    `claude mcp add-json --scope user kooyahq ${JSON.stringify({ type: 'stdio', ...descriptor })}`,
  );
  await runRegistrationCommand(dependencies, CLIENT_NAME, dependencies.claudeCommand, [
    'mcp', 'add-json', '--scope', 'user', 'kooyahq', JSON.stringify({ type: 'stdio', ...descriptor }),
  ]);
  try {
    await installSkill(
      dependencies.packageRoot,
      join(dependencies.homeDirectory, '.claude', 'skills'),
    );
  } catch {
    throw new ConfigError('Unable to install the KooyaHQ Claude Code skill.');
  }
}

export async function doctorClaudeIntegration(
  dependencies: SetupDependencies,
  online: boolean,
): Promise<DoctorReport> {
  const checks = [
    await localMcpTargetCheck(dependencies),
    await unverifiableCommandRegistrationCheck(
      dependencies,
      CLIENT_NAME,
      dependencies.claudeCommand,
      ['mcp', 'get', 'kooyahq'],
    ),
    await installedSkillCheck(
      dependencies.packageRoot,
      join(dependencies.homeDirectory, '.claude', 'skills'),
      dependencies.version,
      'Claude Code',
    ),
    projectGateCheck(),
  ];
  if (online) checks.push(await onlineStatusCheck(dependencies));
  return { ok: checks.every((check) => check.ok), checks };
}
