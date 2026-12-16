import { createHash, randomUUID } from 'node:crypto';
import {
  cp,
  copyFile,
  lstat,
  mkdir,
  readFile,
  readdir,
  rename,
  rm,
  stat,
  writeFile,
} from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';

import type { DoctorCheck } from './types.js';

export interface SkillInstallOptions {
  staleLockMs?: number;
  waitTimeoutMs?: number;
  retryMs?: number;
  beforePublish?: (relativePath: string) => Promise<void>;
  conflictingSkillRoots?: string[];
}

interface ManagedSkillMarker {
  owner: 'KooyaPH/kooyahq_mcp_cli';
  version: string;
  files: {
    'SKILL.md': string;
    VERSION: string;
  };
}

interface SkillPublishJournal {
  stage: string;
  backup: string;
  targetExisted: boolean;
  expected: ManagedSkillMarker;
}

const DEFAULT_STALE_LOCK_MS = 30_000;
const DEFAULT_WAIT_TIMEOUT_MS = 10_000;
const DEFAULT_RETRY_MS = 50;
const OWNER_MARKER = '.kooyahq-cli-owner.json';
const PUBLISH_JOURNAL = '.kooyahq-cli-publish.json';
const LEGACY_SKILL_HASHES = new Map([
  ['0.3.0', 'b3096f6b1e8cc4e02afae66bbab6727467c10d7d9c98ce419ae3414422afb263'],
  ['0.3.1', 'b3096f6b1e8cc4e02afae66bbab6727467c10d7d9c98ce419ae3414422afb263'],
  ['0.3.2', '6ceffd51a32648060e0e0eed4e80c0552540ac881c3dc1caf57760c9a770c007'],
  ['0.3.3', '6ceffd51a32648060e0e0eed4e80c0552540ac881c3dc1caf57760c9a770c007'],
]);

export async function installSkill(
  packageRoot: string,
  skillRoot: string,
  options: SkillInstallOptions = {},
): Promise<void> {
  await mkdir(skillRoot, { recursive: true });
  const release = await acquireInstallLock(skillRoot, options);
  try {
    await recoverSkillPublication(skillRoot);
    await publishSkill(packageRoot, skillRoot, options);
  } finally {
    await release();
  }
}

export async function assertSkillInstallable(
  packageRoot: string,
  skillRoot: string,
  conflictingSkillRoots: string[] = [],
): Promise<void> {
  const conflict = await findConflictingSkill(conflictingSkillRoots);
  if (conflict) {
    throw new Error(`Refusing to install a duplicate kooyahq-cli skill while another copy exists at ${conflict}.`);
  }
  const source = join(packageRoot, 'skills', 'kooyahq-cli');
  await verifyOrAdoptSkillTarget(join(skillRoot, 'kooyahq-cli'), source);
  assertSingleDocumentSkill(await listFiles(source));
}

export async function installedSkillCheck(
  packageRoot: string,
  skillRoot: string,
  version: string,
  clientName: string,
  conflictingSkillRoots: string[] = [],
): Promise<DoctorCheck> {
  try {
    const conflict = await findConflictingSkill(conflictingSkillRoots);
    if (conflict) {
      return {
        name: `${clientName} skill`,
        ok: false,
        message: `A second kooyahq-cli skill exists at ${conflict}; inspect it before resolving the duplicate.`,
      };
    }
    const packageSkill = join(packageRoot, 'skills', 'kooyahq-cli');
    const installedSkill = join(skillRoot, 'kooyahq-cli');
    const [packageVersion, packageDocument, installedVersion, installedDocument, markerContent] = await Promise.all([
      readFile(join(packageSkill, 'VERSION'), 'utf8'),
      readFile(join(packageSkill, 'SKILL.md'), 'utf8'),
      readRegularFile(join(installedSkill, 'VERSION')),
      readRegularFile(join(installedSkill, 'SKILL.md')),
      readRegularFile(join(installedSkill, OWNER_MARKER)),
    ]);
    const marker = parseManagedSkillMarker(markerContent);
    if (
      marker.version !== installedVersion.trim()
      || marker.files.VERSION !== sha256(installedVersion)
      || marker.files['SKILL.md'] !== sha256(installedDocument)
    ) {
      return {
        name: `${clientName} skill`,
        ok: false,
        message: 'Installed KooyaHQ CLI skill ownership or contents could not be verified safely.',
      };
    }
    if (packageVersion.trim() !== version) {
      return {
        name: `${clientName} skill`,
        ok: false,
        message: 'The packaged KooyaHQ CLI skill version does not match the installed CLI.',
      };
    }
    if (installedVersion.trim() !== version) {
      return {
        name: `${clientName} skill`,
        ok: false,
        message: 'Installed KooyaHQ CLI skill version is stale.',
      };
    }
    if (installedDocument !== packageDocument) {
      return {
        name: `${clientName} skill`,
        ok: false,
        message: 'Installed KooyaHQ CLI skill contents do not match this package.',
      };
    }
    return {
      name: `${clientName} skill`,
      ok: true,
      message: `KooyaHQ CLI skill ${version} is installed and matches this package.`,
    };
  } catch {
    return {
      name: `${clientName} skill`,
      ok: false,
      message: 'KooyaHQ CLI skill is missing or incomplete.',
    };
  }
}

async function publishSkill(
  packageRoot: string,
  skillRoot: string,
  options: SkillInstallOptions,
): Promise<void> {
  const source = join(packageRoot, 'skills', 'kooyahq-cli');
  const target = join(skillRoot, 'kooyahq-cli');
  const token = randomUUID();
  const stagedName = `.kooyahq-cli-stage-${token}`;
  const backupName = `.kooyahq-cli-backup-${token}`;
  const stagedRoot = join(skillRoot, stagedName);
  const backupRoot = join(skillRoot, backupName);
  let journalWritten = false;

  try {
    const conflict = await findConflictingSkill(options.conflictingSkillRoots ?? []);
    if (conflict) {
      throw new Error(`Refusing to install a duplicate kooyahq-cli skill while another copy exists at ${conflict}.`);
    }
    const existingTarget = await verifyOrAdoptSkillTarget(target, source);
    await mkdir(stagedRoot);
    if (existingTarget) await cp(target, stagedRoot, { recursive: true });
    const files = await listFiles(source);
    assertSingleDocumentSkill(files);
    files.sort((left, right) => {
      if (left === 'VERSION') return 1;
      if (right === 'VERSION') return -1;
      return left.localeCompare(right);
    });
    for (const relativePath of files) {
      const sourceFile = join(source, relativePath);
      const stagedFile = join(stagedRoot, relativePath);
      await mkdir(dirname(stagedFile), { recursive: true });
      await copyFile(sourceFile, stagedFile);
      await options.beforePublish?.(relativePath);
    }
    const markerContent = await createManagedSkillMarker(source);
    const expected = parseManagedSkillMarker(markerContent);
    await writeFile(join(stagedRoot, OWNER_MARKER), markerContent);
    await writeSkillPublishJournal(skillRoot, {
      stage: stagedName,
      backup: backupName,
      targetExisted: existingTarget,
      expected,
    });
    journalWritten = true;
    if (existingTarget) await rename(target, backupRoot);
    await rename(stagedRoot, target);
    await recoverSkillPublication(skillRoot);
  } catch (error) {
    if (journalWritten) await recoverSkillPublication(skillRoot);
    else await rm(stagedRoot, { recursive: true, force: true });
    throw error;
  }
}

async function writeSkillPublishJournal(skillRoot: string, journal: SkillPublishJournal): Promise<void> {
  const token = randomUUID();
  const journalPath = join(skillRoot, PUBLISH_JOURNAL);
  const stagedJournal = join(skillRoot, `.kooyahq-cli-publish-${token}.tmp`);
  try {
    await writeFile(stagedJournal, `${JSON.stringify(journal)}\n`, { flag: 'wx' });
    await rename(stagedJournal, journalPath);
  } catch (error) {
    await rm(stagedJournal, { force: true });
    throw error;
  }
}

async function recoverSkillPublication(skillRoot: string): Promise<void> {
  const journalPath = join(skillRoot, PUBLISH_JOURNAL);
  let journalContent: string;
  try {
    journalContent = await readRegularFile(journalPath);
  } catch (error) {
    if (hasCode(error, 'ENOENT')) return;
    throw error;
  }
  const journal = parseSkillPublishJournal(journalContent);
  const target = join(skillRoot, 'kooyahq-cli');
  const staged = join(skillRoot, journal.stage);
  const backup = join(skillRoot, journal.backup);
  const targetExists = await pathExists(target);
  const stagedExists = await pathExists(staged);
  const backupExists = await pathExists(backup);

  if (backupExists) await assertDirectoryWithoutSymlink(backup);
  if (!targetExists && backupExists) {
    await rename(backup, target);
  } else if (targetExists && backupExists) {
    await assertDirectoryWithoutSymlink(target);
    if (!await skillDirectoryMatchesMarker(target, journal.expected)) {
      throw new Error('KooyaHQ skill publication was interrupted and cannot be recovered safely; all copies were preserved.');
    }
    await rm(backup, { recursive: true, force: true });
  } else if (targetExists && !backupExists) {
    const matchesNewSkill = await skillDirectoryMatchesMarker(target, journal.expected);
    if (!matchesNewSkill && (!journal.targetExisted || !stagedExists)) {
      throw new Error('KooyaHQ skill publication state is ambiguous; the current skill and recovery files were preserved.');
    }
  } else if (journal.targetExisted) {
    throw new Error('KooyaHQ skill publication recovery is missing both the original target and its backup.');
  }

  if (stagedExists) {
    await assertDirectoryWithoutSymlink(staged);
    await rm(staged, { recursive: true, force: true });
  }
  await rm(journalPath, { force: true });
}

function parseSkillPublishJournal(content: string): SkillPublishJournal {
  const parsed: unknown = JSON.parse(content);
  if (!parsed || typeof parsed !== 'object') throw new Error('Invalid KooyaHQ skill publication journal.');
  const value = parsed as Partial<SkillPublishJournal>;
  const safeName = (name: unknown, prefix: string): name is string =>
    typeof name === 'string'
    && name.startsWith(prefix)
    && /^[a-f0-9-]{36}$/.test(name.slice(prefix.length));
  if (
    !safeName(value.stage, '.kooyahq-cli-stage-')
    || !safeName(value.backup, '.kooyahq-cli-backup-')
    || typeof value.targetExisted !== 'boolean'
    || !value.expected
  ) {
    throw new Error('Invalid KooyaHQ skill publication journal.');
  }
  const expected = parseManagedSkillMarker(JSON.stringify(value.expected));
  return { stage: value.stage, backup: value.backup, targetExisted: value.targetExisted, expected };
}

async function skillDirectoryMatchesMarker(target: string, expected: ManagedSkillMarker): Promise<boolean> {
  try {
    await assertDirectoryWithoutSymlink(target);
    const marker = parseManagedSkillMarker(await readRegularFile(join(target, OWNER_MARKER)));
    const version = await readRegularFile(join(target, 'VERSION'));
    const document = await readRegularFile(join(target, 'SKILL.md'));
    return marker.owner === expected.owner
      && marker.version === expected.version
      && marker.files.VERSION === expected.files.VERSION
      && marker.files['SKILL.md'] === expected.files['SKILL.md']
      && version.trim() === expected.version
      && sha256(version) === expected.files.VERSION
      && sha256(document) === expected.files['SKILL.md'];
  } catch {
    return false;
  }
}

async function assertDirectoryWithoutSymlink(path: string): Promise<void> {
  const info = await lstat(path);
  if (!info.isDirectory() || info.isSymbolicLink()) {
    throw new Error(`Refusing to recover a KooyaHQ skill through a non-directory or symbolic link at ${path}.`);
  }
}

async function pathExists(path: string): Promise<boolean> {
  try {
    await lstat(path);
    return true;
  } catch (error) {
    if (hasCode(error, 'ENOENT')) return false;
    throw error;
  }
}

async function findConflictingSkill(skillRoots: string[]): Promise<string | undefined> {
  for (const root of skillRoots) {
    const target = join(root, 'kooyahq-cli');
    if (await pathExists(target)) return target;
  }
  return undefined;
}

async function verifyOrAdoptSkillTarget(target: string, source: string): Promise<boolean> {
  let targetInfo;
  try {
    targetInfo = await lstat(target);
  } catch (error) {
    if (hasCode(error, 'ENOENT')) return false;
    throw error;
  }
  if (!targetInfo.isDirectory() || targetInfo.isSymbolicLink()) {
    throw new Error('Refusing to replace a non-directory or symbolic-link kooyahq-cli skill target.');
  }

  const markerPath = join(target, OWNER_MARKER);
  let markerInfo;
  try {
    markerInfo = await lstat(markerPath);
  } catch (error) {
    if (!hasCode(error, 'ENOENT')) throw error;
    const installedVersion = (await readRegularFile(join(target, 'VERSION'))).trim();
    const installedDocument = await readRegularFile(join(target, 'SKILL.md'));
    const installedHash = sha256(installedDocument);
    const sourceVersion = (await readFile(join(source, 'VERSION'), 'utf8')).trim();
    const sourceDocument = await readFile(join(source, 'SKILL.md'), 'utf8');
    const isKnownLegacy = LEGACY_SKILL_HASHES.get(installedVersion) === installedHash;
    const isExactPackageCopy = installedVersion === sourceVersion && installedHash === sha256(sourceDocument);
    if (isKnownLegacy || isExactPackageCopy) return true;
    throw new Error(
      'Refusing to replace an unmarked kooyahq-cli skill because its owner or local edits cannot be verified. Preserve it and move it aside only after review.',
    );
  }
  if (!markerInfo.isFile() || markerInfo.isSymbolicLink()) {
    throw new Error('Refusing to replace a kooyahq-cli skill with an invalid ownership marker.');
  }

  const marker = parseManagedSkillMarker(await readFile(markerPath, 'utf8'));
  const installedVersion = await readRegularFile(join(target, 'VERSION'));
  const installedDocument = await readRegularFile(join(target, 'SKILL.md'));
  if (
    marker.version !== installedVersion.trim()
    || marker.files.VERSION !== sha256(installedVersion)
    || marker.files['SKILL.md'] !== sha256(installedDocument)
  ) {
    throw new Error(
      'Refusing to replace a kooyahq-cli skill whose files changed after installation. Preserve its edits and review them before upgrading.',
    );
  }
  return true;
}

async function createManagedSkillMarker(source: string): Promise<string> {
  const [version, document] = await Promise.all([
    readFile(join(source, 'VERSION'), 'utf8'),
    readFile(join(source, 'SKILL.md'), 'utf8'),
  ]);
  const marker: ManagedSkillMarker = {
    owner: 'KooyaPH/kooyahq_mcp_cli',
    version: version.trim(),
    files: { 'SKILL.md': sha256(document), VERSION: sha256(version) },
  };
  return `${JSON.stringify(marker, null, 2)}\n`;
}

function parseManagedSkillMarker(content: string): ManagedSkillMarker {
  const parsed: unknown = JSON.parse(content);
  if (!parsed || typeof parsed !== 'object') throw new Error('Invalid KooyaHQ skill ownership marker.');
  const value = parsed as Partial<ManagedSkillMarker>;
  if (
    value.owner !== 'KooyaPH/kooyahq_mcp_cli'
    || typeof value.version !== 'string'
    || !value.files
    || typeof value.files['SKILL.md'] !== 'string'
    || !/^[a-f0-9]{64}$/.test(value.files['SKILL.md'])
    || typeof value.files.VERSION !== 'string'
    || !/^[a-f0-9]{64}$/.test(value.files.VERSION)
  ) {
    throw new Error('Invalid KooyaHQ skill ownership marker.');
  }
  return value as ManagedSkillMarker;
}

async function readRegularFile(path: string): Promise<string> {
  const info = await lstat(path);
  if (!info.isFile() || info.isSymbolicLink()) {
    throw new Error(`Refusing to read a non-regular KooyaHQ skill file at ${path}.`);
  }
  return readFile(path, 'utf8');
}

function sha256(content: string): string {
  return createHash('sha256').update(content).digest('hex');
}

function assertSingleDocumentSkill(files: string[]): void {
  if (
    files.length !== 2
    || !files.includes('SKILL.md')
    || !files.includes('VERSION')
  ) {
    throw new Error('The packaged KooyaHQ skill must contain only SKILL.md and VERSION.');
  }
}

async function listFiles(root: string, directory = root): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await listFiles(root, path));
    else if (entry.isFile()) files.push(relative(root, path));
    else throw new Error(`Unsupported skill entry ${entry.name}.`);
  }
  return files;
}

async function acquireInstallLock(
  skillRoot: string,
  options: SkillInstallOptions,
): Promise<() => Promise<void>> {
  const lock = join(skillRoot, '.kooyahq-cli-install.lock');
  const recoveryGuard = `${lock}.recovery`;
  const owner = join(lock, 'owner.json');
  const token = randomUUID();
  const staleLockMs = options.staleLockMs ?? DEFAULT_STALE_LOCK_MS;
  const deadline = Date.now() + (options.waitTimeoutMs ?? DEFAULT_WAIT_TIMEOUT_MS);
  const retryMs = options.retryMs ?? DEFAULT_RETRY_MS;

  while (true) {
    try {
      await mkdir(lock);
      await writeFile(owner, JSON.stringify({ token, pid: process.pid, createdAt: Date.now() }));
      return async () => {
        try {
          const current = JSON.parse(await readFile(owner, 'utf8')) as { token?: string };
          if (current.token === token) await rm(lock, { recursive: true, force: true });
        } catch {
          // A missing or replaced lock is not ours to remove.
        }
      };
    } catch (error) {
      if (!hasCode(error, 'EEXIST')) throw error;
      if (await staleLockCanBeRecovered(lock, owner, staleLockMs)) {
        await recoverStaleLock(lock, owner, recoveryGuard, staleLockMs);
        continue;
      }
      if (Date.now() >= deadline) throw new Error('Timed out waiting for the KooyaHQ skill install lock.');
      await delay(retryMs);
    }
  }
}

async function recoverStaleLock(
  lock: string,
  owner: string,
  recoveryGuard: string,
  staleLockMs: number,
): Promise<void> {
  try {
    await mkdir(recoveryGuard);
  } catch (error) {
    if (hasCode(error, 'EEXIST')) return;
    throw error;
  }
  try {
    if (await staleLockCanBeRecovered(lock, owner, staleLockMs)) {
      await rm(lock, { recursive: true, force: true });
    }
  } finally {
    await rm(recoveryGuard, { recursive: true, force: true });
  }
}

async function staleLockCanBeRecovered(
  lock: string,
  owner: string,
  staleLockMs: number,
): Promise<boolean> {
  try {
    if (Date.now() - (await stat(lock)).mtimeMs <= staleLockMs) return false;
    try {
      const metadata = JSON.parse(await readFile(owner, 'utf8')) as { pid?: number };
      return typeof metadata.pid !== 'number' || !processIsAlive(metadata.pid);
    } catch {
      return true;
    }
  } catch {
    return false;
  }
}

function processIsAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return hasCode(error, 'EPERM');
  }
}

function hasCode(error: unknown, code: string): boolean {
  return Boolean(error && typeof error === 'object' && 'code' in error && error.code === code);
}

async function delay(milliseconds: number): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, milliseconds));
}
