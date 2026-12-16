import type { ToolCall } from "../tool-call-reducer";

export type AgentRunStatus =
    | "pending"
    | "running"
    | "paused"
    | "completed"
    | "failed"
    | "cancelled"
    | "interrupted";

export type AgentRun = {
    runId: string;
    sessionId: string;
    question: string;
    status: AgentRunStatus;

    createdAt: string;
    startedAt?: string;
    endedAt?: string;

    toolCalls: ToolCall[];
    error?: string;
};
