import { join } from 'node:path';

import { installJsonMcpEntry, readJsonMcpConfig } from './json-config.js';
import {
  localMcpDescriptor,
  localMcpEntryMatches,
  localMcpHandshakeCheck,
  localMcpTargetCheck,
  onlineStatusCheck,
  projectGateCheck,
  requireLocalMcpDescriptor,
} from './local-client.js';
import { assertSkillInstallable, installSkill, installedSkillCheck } from './skill.js';
import type { DoctorCheck, DoctorReport, SetupDependencies } from './types.js';

const CLIENT_NAME = 'Grok Build';

export async function installGrokIntegration(dependencies: SetupDependencies): Promise<void> {
  const descriptor = await requireLocalMcpDescriptor(dependencies);
  const skillRoot = join(dependencies.homeDirectory, '.agents', 'skills');
  const conflictingSkillRoots = [join(dependencies.homeDirectory, '.cursor', 'skills')];
  await assertSkillInstallable(dependencies.packageRoot, skillRoot, conflictingSkillRoots);
  await installJsonMcpEntry(grokConfigPath(dependencies), descriptor, CLIENT_NAME);
  await installSkill(dependencies.packageRoot, skillRoot, { conflictingSkillRoots });
}

export async function doctorGrokIntegration(
  dependencies: SetupDependencies,
  online: boolean,
): Promise<DoctorReport> {
  const checks = [
    await localMcpTargetCheck(dependencies),
    await registrationCheck(dependencies),
    await localMcpHandshakeCheck(dependencies),
    await installedSkillCheck(
      dependencies.packageRoot,
      join(dependencies.homeDirectory, '.agents', 'skills'),
      dependencies.version,
      CLIENT_NAME,
      [join(dependencies.homeDirectory, '.cursor', 'skills')],
    ),
    projectGateCheck(),
  ];
  if (online) checks.push(await onlineStatusCheck(dependencies));
  return { ok: checks.every((check) => check.ok), checks };
}

function grokConfigPath(dependencies: SetupDependencies): string {
  // Grok Build's Agents Window reads this file; its Terminal UI also imports it by compatibility default.
  return join(dependencies.homeDirectory, '.cursor', 'mcp.json');
}

async function registrationCheck(dependencies: SetupDependencies): Promise<DoctorCheck> {
  try {
    const config = await readJsonMcpConfig(grokConfigPath(dependencies), CLIENT_NAME);
    return localMcpEntryMatches(config.mcpServers?.kooyahq, localMcpDescriptor(dependencies))
      ? {
        name: 'Grok Build registration',
        ok: true,
        message: 'Grok Build uses the expected local stdio command from its Cursor-compatible configuration.',
      }
      : {
        name: 'Grok Build registration',
        ok: false,
        message: 'Grok Build has no current KooyaHQ MCP entry in its Cursor-compatible configuration.',
      };
  } catch {
    return {
      name: 'Grok Build registration',
      ok: false,
      message: 'Grok Build MCP configuration could not be read safely.',
    };
  }
}
