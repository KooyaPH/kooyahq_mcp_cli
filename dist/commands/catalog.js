import { aiNewsCommands } from './ai-news/specs.js';
import { analyticsCommands } from './analytics/specs.js';
import { announcementCommands } from './announcements/specs.js';
import { authCommands } from './auth/specs.js';
import { boardCommands } from './boards/specs.js';
import { chatCommands } from './chat/specs.js';
import { documentationCommands } from './documentation/specs.js';
import { eventCommands } from './events/specs.js';
import { kooyapediaCommands } from './kooyapedia/specs.js';
import { meetCommands } from './meet/specs.js';
import { notificationCommands } from './notifications/specs.js';
import { postCommands } from './posts/specs.js';
import { presenceCommands } from './presence/specs.js';
import { projectCommands } from './projects/specs.js';
import { settingsCommands } from './settings/specs.js';
import { ticketCommands } from './tickets/specs.js';
import { commandsForTimeMode } from './time/specs.js';
import { userCommands } from './users/specs.js';
const retiredWork = new Set([
    'boards delete',
    'boards automation list',
    'boards automation add',
    'boards automation update',
    'boards automation remove',
    'tickets delete',
    'tickets improve',
    'tickets improve-draft',
    'tickets development get',
    'tickets development set',
    'tickets development clear',
    'tickets import preview',
    'tickets import apply',
]);
const retiredProjects = new Set(['projects keyword-migration preview', 'projects keyword-migration apply']);
function withoutSalary(command) {
    if (!command.body?.['monthly-salary'])
        return command;
    const { 'monthly-salary': _salary, ...body } = command.body;
    return { ...command, body };
}
export function commandsForModes(timeMode, workMode, browserMode) {
    if (browserMode !== undefined && browserMode !== 'legacy' && browserMode !== 'integrated') {
        throw new Error('KOOYAHQ_BROWSER_MODE must be legacy or integrated.');
    }
    if (workMode !== undefined && workMode !== 'legacy' && workMode !== 'integrated') {
        throw new Error('KOOYAHQ_WORK_MODE must be legacy or integrated.');
    }
    const legacyPay = ![timeMode, workMode, browserMode].includes('integrated');
    // Project administration follows the Time switch on the service.
    const work = [...boardCommands, ...ticketCommands];
    return [
        ...authCommands,
        ...(timeMode === 'integrated' ? projectCommands.filter(({ name }) => !retiredProjects.has(name)) : projectCommands),
        ...(workMode === 'integrated' ? work.filter(({ name }) => !retiredWork.has(name)) : work),
        ...commandsForTimeMode(timeMode),
        ...(legacyPay ? analyticsCommands : analyticsCommands.filter(({ name }) => !name.startsWith('analytics costs'))),
        ...(legacyPay ? userCommands : userCommands.map(withoutSalary)),
        ...notificationCommands,
        ...eventCommands,
        ...announcementCommands,
        ...presenceCommands,
        ...settingsCommands,
        ...documentationCommands,
        ...kooyapediaCommands,
        ...postCommands,
        ...aiNewsCommands,
        ...chatCommands,
        ...meetCommands,
    ];
}
export const commandCatalog = commandsForModes(process.env.KOOYAHQ_TIME_MODE, process.env.KOOYAHQ_WORK_MODE, process.env.KOOYAHQ_BROWSER_MODE);
export function commandNames(catalog) {
    return catalog.map((command) => command.name);
}
//# sourceMappingURL=catalog.js.map