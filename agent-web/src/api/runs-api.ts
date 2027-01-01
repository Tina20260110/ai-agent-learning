import { apiRequest } from "./http-client";
import type { AgentRunSummary } from "./sessions-api";

export type AgentRunDetail = AgentRunSummary & {
    sessionId: string;
    createdAt: string;

};

export type CreateRunResponse = Pick<AgentRunDetail, "runId" | "sessionId" | "question" | "status">;

export type CancelRunResponse = {
    runId: string;
    status: "cancelled"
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

export function createRun(
    token: string,
    question: string,
) {
    return apiRequest<CreateRunResponse>("/runs", {
        token,
        method: "POST",
        json: {
            question,
        },
    })
}

export function cancelRun(
    token: string,
    runId: string,
) {
    return apiRequest<CancelRunResponse>(`/runs/${runId}/cancel`, {
        token,
        method: "POST",
    })
}
