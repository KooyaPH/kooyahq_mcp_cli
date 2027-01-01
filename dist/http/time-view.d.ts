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
type TimeRead = {
    status: 'success';
    data: WorkdayStatus | {
        workspaceTickets: SummaryTicket[];
    };
};
export declare function timeView(path: '/time/workday/status' | '/time/workday/summary', payload: unknown): TimeRead;
export {};
