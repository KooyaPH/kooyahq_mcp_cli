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

const CLIENT_NAME = 'Gemini CLI';

export async function installGeminiIntegration(dependencies: SetupDependencies): Promise<void> {
  const descriptor = await requireLocalMcpDescriptor(dependencies);
  const skillRoot = join(dependencies.homeDirectory, '.agents', 'skills');
  const conflictingSkillRoots = [join(dependencies.homeDirectory, '.gemini', 'skills')];
  await assertSkillInstallable(dependencies.packageRoot, skillRoot, conflictingSkillRoots);
  await installJsonMcpEntry(geminiConfigPath(dependencies), descriptor, CLIENT_NAME);
  await installSkill(dependencies.packageRoot, skillRoot, { conflictingSkillRoots });
}

export async function doctorGeminiIntegration(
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
      [join(dependencies.homeDirectory, '.gemini', 'skills')],
    ),
    projectGateCheck(),
  ];
  if (online) checks.push(await onlineStatusCheck(dependencies));
  return { ok: checks.every((check) => check.ok), checks };
}

function geminiConfigPath(dependencies: SetupDependencies): string {
  return join(dependencies.homeDirectory, '.gemini', 'settings.json');
}

async function registrationCheck(dependencies: SetupDependencies): Promise<DoctorCheck> {
  try {
    const config = await readJsonMcpConfig(geminiConfigPath(dependencies), CLIENT_NAME);
    return localMcpEntryMatches(config.mcpServers?.kooyahq, localMcpDescriptor(dependencies))
      ? {
        name: 'Gemini CLI registration',
        ok: true,
        message: 'Gemini CLI uses the expected absolute stdio command.',
      }
      : {
        name: 'Gemini CLI registration',
        ok: false,
        message: 'Gemini CLI has no current KooyaHQ MCP entry.',
      };
  } catch {
    return {
      name: 'Gemini CLI registration',
      ok: false,
      message: 'Gemini CLI configuration could not be read safely.',
    };
  }
}
