import { apiRequest } from "./http-client";

export type SessionSummary = {
    sessionId: string;
    title: string;
    createdAt: string;
    runCount: number;
};
export type AgentRunSummary = {
    runId: string;
    question: string;
    // agent-workbench-api/prisma/migrations/20261120090435_init_sessions_agent_runs/migration.sql 已经约束
    status: 'pending' |
        'running' |
        'paused' |
        'completed' |
        'failed' |
        'cancelled' |
        'interrupted'
};

export type SessionDetail = Pick<
    SessionSummary,
    "title" | "sessionId" | "runCount"
> & {
    runs: AgentRunSummary[]
};

export type UpdateSessionResponse = Pick<
    SessionSummary,
    "sessionId" | "title" | "runCount"
>;

export function getSessions(token: string, signal?: AbortSignal,) {
    return apiRequest<SessionSummary[]>("/sessions", {
        token,
        signal,
    });
}

export function getSessionDetail(
    token: string,
    sessionId: string,
    signal?: AbortSignal,
) {
    return apiRequest<SessionDetail>(`/sessions/${sessionId}`, {
        token,
        signal,
    });
}

export function createSession(
    token: string,
    title: string,
) {
    return apiRequest<SessionSummary>("/sessions", {
        method: "POST",
        token,
        json: { title },
    });
}

export function updateSession(
    token: string,
    sessionId: string,
    title: string,
) {
    return apiRequest<UpdateSessionResponse>(`/sessions/${sessionId}`, {
        method: "PATCH",
        token,
        json: { title }
    })
}

export function deleteSession(
    token: string,
    sessionId: string,
): Promise<void> {
    return apiRequest(`/sessions/${sessionId}`, {
        method: "DELETE",
        token,
    })
}