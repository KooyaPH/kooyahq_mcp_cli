import type { DoctorCheck } from './types.js';
export interface SkillInstallOptions {
    staleLockMs?: number;
    waitTimeoutMs?: number;
    retryMs?: number;
    beforePublish?: (relativePath: string) => Promise<void>;
    conflictingSkillRoots?: string[];
}
export declare function installSkill(packageRoot: string, skillRoot: string, options?: SkillInstallOptions): Promise<void>;
export declare function assertSkillInstallable(packageRoot: string, skillRoot: string, conflictingSkillRoots?: string[]): Promise<void>;
export declare function installedSkillCheck(packageRoot: string, skillRoot: string, version: string, clientName: string, conflictingSkillRoots?: string[]): Promise<DoctorCheck>;
