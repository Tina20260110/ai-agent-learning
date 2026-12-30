import { apiRequest } from "./http-client";
import type { AgentRunSummary } from "./sessions-api";

export type AgentRunDetail = AgentRunSummary & {
    sessionId: string;
    createdAt: string;

};
export function getRunDetail(
    token: string,
    runId: string,
    signal?: AbortSignal,
) {
    return apiRequest<AgentRunDetail>(`/runs/${runId}`, {
        token,
        signal,
    })

}