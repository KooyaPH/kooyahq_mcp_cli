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

const CLIENT_NAME = 'Cursor';

export async function installCursorIntegration(dependencies: SetupDependencies): Promise<void> {
  const descriptor = await requireLocalMcpDescriptor(dependencies);
  const skillRoot = join(dependencies.homeDirectory, '.agents', 'skills');
  const conflictingSkillRoots = [join(dependencies.homeDirectory, '.cursor', 'skills')];
  await assertSkillInstallable(dependencies.packageRoot, skillRoot, conflictingSkillRoots);
  await installJsonMcpEntry(cursorConfigPath(dependencies), descriptor, CLIENT_NAME);
  await installSkill(dependencies.packageRoot, skillRoot, { conflictingSkillRoots });
}

export async function doctorCursorIntegration(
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

function cursorConfigPath(dependencies: SetupDependencies): string {
  return join(dependencies.homeDirectory, '.cursor', 'mcp.json');
}

async function registrationCheck(dependencies: SetupDependencies): Promise<DoctorCheck> {
  try {
    const config = await readJsonMcpConfig(cursorConfigPath(dependencies), CLIENT_NAME);
    return localMcpEntryMatches(config.mcpServers?.kooyahq, localMcpDescriptor(dependencies))
      ? {
        name: 'Cursor registration',
        ok: true,
        message: 'Cursor uses the expected absolute stdio command on this operating system.',
      }
      : { name: 'Cursor registration', ok: false, message: 'Cursor has no current KooyaHQ MCP entry.' };
  } catch {
    return {
      name: 'Cursor registration',
      ok: false,
      message: 'Cursor configuration could not be read safely.',
    };
  }
}
