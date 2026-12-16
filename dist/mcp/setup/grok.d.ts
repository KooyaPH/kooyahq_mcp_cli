import type { DoctorReport, SetupDependencies } from './types.js';
export declare function installGrokIntegration(dependencies: SetupDependencies): Promise<void>;
export declare function doctorGrokIntegration(dependencies: SetupDependencies, online: boolean): Promise<DoctorReport>;
