import type { CommandSpec } from './types.js';
export declare function commandsForModes(timeMode?: string, workMode?: string, browserMode?: string, collaborationMode?: string): CommandSpec[];
export declare const commandCatalog: CommandSpec[];
export declare function commandNames(catalog: CommandSpec[]): string[];
