import type { CommandSpec } from '../types.js';
/** The CLI and MCP discovery and execution paths share the same catalog. */
export declare function commandsForTimeMode(mode: string | undefined): CommandSpec[];
export declare const timeCommands: CommandSpec[];
