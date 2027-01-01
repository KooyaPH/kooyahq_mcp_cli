import { NetworkError } from '../core/errors.js';

interface WorkdayStatus {
  dayEnded: boolean;
  endedAt: string | null;
}
interface SummaryTicket {
  ticketKey: string;
  title: string;
  project: string;
  status: string;
  priority: string;
}
type TimeRead = { status: 'success'; data: WorkdayStatus | { workspaceTickets: SummaryTicket[] } };

function invalid(): never {
  throw new NetworkError('KooyaHQ returned an invalid workday response.');
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return invalid();
  return value as Record<string, unknown>;
}

function text(value: unknown, max: number): string {
  return typeof value === 'string' && value.length <= max && value.trim() ? value : invalid();
}

export function timeView(path: '/time/workday/status' | '/time/workday/summary', payload: unknown): TimeRead {
  const envelope = record(payload);
  if (envelope.status !== 'success') return invalid();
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
  if (!Array.isArray(data.workspaceTickets)) return invalid();
  const workspaceTickets = data.workspaceTickets.map((entry: unknown): SummaryTicket => {
    const item = record(entry);
    const priority = text(item.priority, 16);
    if (!['highest', 'high', 'medium', 'low', 'lowest'].includes(priority)) return invalid();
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
