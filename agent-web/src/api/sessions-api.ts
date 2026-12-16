import { apiRequest } from "./http-client";

export type SessionSummary = {
    sessionId: string;
    title: string;
    createdAt: string;
    runCount: number;
};

export function getSessions(token: string, signal?: AbortSignal,) {
    return apiRequest<SessionSummary[]>("/sessions", {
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