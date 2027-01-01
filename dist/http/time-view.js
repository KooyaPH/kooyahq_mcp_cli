import { NetworkError } from '../core/errors.js';
function invalid() {
    throw new NetworkError('KooyaHQ returned an invalid workday response.');
}
function record(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value))
        return invalid();
    return value;
}
function text(value, max) {
    return typeof value === 'string' && value.length <= max && value.trim() ? value : invalid();
}
export function timeView(path, payload) {
    const envelope = record(payload);
    if (envelope.status !== 'success')
        return invalid();
    const data = record(envelope.data);
    if (path === '/time/workday/status') {
        if (data.dayEnded === false && data.endedAt === null) {
            return { status: 'success', data: { dayEnded: false, endedAt: null } };
        }
        if (data.dayEnded !== true || typeof data.endedAt !== 'string' || !Number.isFinite(Date.parse(data.endedAt))) {
            return invalid();
        }
        return { status: 'success', data: { dayEnded: true, endedAt: new Date(data.endedAt).toISOString() } };
    }
    if (!Array.isArray(data.workspaceTickets))
        return invalid();
    const workspaceTickets = data.workspaceTickets.map((entry) => {
        const item = record(entry);
        const priority = text(item.priority, 16);
        if (!['highest', 'high', 'medium', 'low', 'lowest'].includes(priority))
            return invalid();
        return {
            ticketKey: text(item.ticketKey, 64),
            title: text(item.title, 300),
            project: text(item.project, 200),
            status: text(item.status, 120),
            priority,
        };
    });
    return { status: 'success', data: { workspaceTickets } };
}
//# sourceMappingURL=time-view.js.map