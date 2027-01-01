import { legacyIdSelector, legacyOptionalIdSelector, listQuery } from '../shared.js';
const entryBody = {
    projects: {
        apiName: 'projects', type: 'csv', maxItems: 20,
        caseInsensitiveUniqueItems: true, itemMaxLength: 100,
    },
    task: { apiName: 'task', maxLength: 1_000 },
    duration: { apiName: 'duration', type: 'integer', min: 1, max: 1_000_000 },
    'start-time': { apiName: 'startTime', format: 'datetime' },
    'end-time': { apiName: 'endTime', format: 'datetime' },
    'is-overtime': { apiName: 'isOvertime', type: 'boolean' },
};
const entryUpdateBody = {
    projects: entryBody.projects,
    task: entryBody.task,
    duration: entryBody.duration,
};
const allTimeCommands = [
    { name: 'time timers list', method: 'GET', path: '/time/timers', query: listQuery({
            status: { apiName: 'status', choices: ['running', 'paused'] },
            search: { apiName: 'search', maxLength: 200 },
        }, ['createdAt', 'startTime']) },
    { name: 'time timers start', method: 'POST', path: '/time/timers', body: {
            project: { apiName: 'projects', type: 'singleton', maxLength: 100 },
            task: { apiName: 'task', maxLength: 1_000 },
            'is-overtime': { apiName: 'isOvertime', type: 'boolean' },
        }, requiredOptions: ['project'] },
    {
        name: 'time timers pause',
        method: 'POST',
        ...legacyOptionalIdSelector('timer-id', 'timerId', '/time/timers/:timerId'),
        pathVariants: [{ path: '/time/timers/:timerId/pause', when: ['timer-id'] }],
        path: '/time/timers/:timerId/pause',
        timerEligibility: { status: 'running', positional: 'timer-id', pathParam: 'timerId' },
    },
    {
        name: 'time timers resume',
        method: 'POST',
        ...legacyOptionalIdSelector('timer-id', 'timerId', '/time/timers/:timerId/resume'),
        timerEligibility: { status: 'paused', positional: 'timer-id', pathParam: 'timerId' },
    },
    {
        name: 'time timers stop',
        method: 'POST',
        ...legacyOptionalIdSelector('timer-id', 'timerId', '/time/timers/:timerId/stop'),
        timerEligibility: { status: 'running', positional: 'timer-id', pathParam: 'timerId' },
    },
    { name: 'time timers stop-all', method: 'POST', path: '/time/timers/stop-all', confirmation: 'Stop all running timers?' },
    { name: 'time timers add-task', method: 'POST', ...legacyIdSelector('timer-id', 'timerId', '/time/timers/:timerId/tasks'), body: {
            task: { apiName: 'task', maxLength: 1_000 },
        }, requireBody: true },
    { name: 'time entries list', method: 'GET', path: '/time/entries', query: listQuery({
            project: { apiName: 'project' }, active: { apiName: 'active', type: 'boolean' },
            paused: { apiName: 'paused', type: 'boolean' },
            'start-date': { apiName: 'startDate', format: 'date' },
            'end-date': { apiName: 'endDate', format: 'date' },
            scope: { apiName: 'scope', choices: ['me', 'team'] },
            'user-id': { apiName: 'userId', format: 'object-id' },
            search: { apiName: 'search', maxLength: 200 },
        }, ['createdAt', 'startTime', 'duration']), conditionalRequirements: [
            { option: 'user-id', requires: 'scope', value: 'team' },
        ], pairedOptions: [['start-date', 'end-date']],
        dateRange: { startOption: 'start-date', endOption: 'end-date', maxDays: 366 } },
    { name: 'time entries get', method: 'GET', ...legacyIdSelector('entry-id', 'entryId', '/time/entries/:entryId') },
    {
        name: 'time entries create', method: 'POST', path: '/time/entries', body: entryBody,
        requireBody: true, requiredOptions: ['projects', 'task', 'duration'],
        dateTimeRange: { startOption: 'start-time', endOption: 'end-time' },
    },
    { name: 'time entries update', method: 'PATCH', ...legacyIdSelector('entry-id', 'entryId', '/time/entries/:entryId'), body: entryUpdateBody, requireBody: true },
    { name: 'time entries delete', method: 'DELETE', ...legacyIdSelector('entry-id', 'entryId', '/time/entries/:entryId'), confirmation: 'Delete time entry {entry-id}?' },
    {
        name: 'time timers start-many',
        method: 'POST',
        path: '/time/timers/start-many',
        body: {
            projects: {
                apiName: 'projects', type: 'csv', maxItems: 20,
                caseInsensitiveUniqueItems: true, itemMaxLength: 100,
            },
            task: { apiName: 'task', maxLength: 1_000 },
            'is-overtime': { apiName: 'isOvertime', type: 'boolean' },
        },
        requiredOptions: ['projects'],
    },
    { name: 'time workday status', method: 'GET', path: '/time/workday/status' },
    { name: 'time workday summary', method: 'GET', path: '/time/workday/summary' },
    {
        name: 'time workday end',
        method: 'POST',
        path: '/time/workday/end',
        confirmation: 'End the current workday and stop all active timers?',
    },
    {
        name: 'time entries today',
        method: 'GET',
        path: '/time/entries/today',
        query: listQuery({
            scope: { apiName: 'scope', choices: ['me', 'team'] },
            'user-id': { apiName: 'userId', format: 'object-id' },
            project: { apiName: 'project' },
            search: { apiName: 'search', maxLength: 200 },
        }, ['createdAt', 'startTime', 'duration']),
        conditionalRequirements: [
            { option: 'user-id', requires: 'scope', value: 'team' },
        ],
    },
];
/** The CLI and MCP discovery and execution paths share the same catalog. */
export function commandsForTimeMode(mode) {
    if (mode === undefined || mode === 'legacy')
        return allTimeCommands;
    if (mode !== 'integrated')
        throw new Error('KOOYAHQ_TIME_MODE must be legacy or integrated.');
    const retired = new Set(['time workday end', 'time entries update', 'time entries delete']);
    return allTimeCommands.filter(({ name }) => !retired.has(name)).map(command => {
        if (command.name !== 'time entries create')
            return command;
        // The public duration is in minutes. The service owns conversion to seconds.
        const { dateTimeRange: _range, ...manual } = command;
        return {
            ...manual,
            body: {
                projects: { ...entryBody.projects, maxItems: 1 },
                task: entryBody.task,
                duration: { ...entryBody.duration, max: 1440 },
                'is-overtime': entryBody['is-overtime'],
            },
        };
    });
}
export const timeCommands = commandsForTimeMode(process.env.KOOYAHQ_TIME_MODE);
//# sourceMappingURL=specs.js.map