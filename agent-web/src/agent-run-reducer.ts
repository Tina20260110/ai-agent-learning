export type AgentRunAction =
    | { type: "start"; at: string }
    | { type: "pause" }
    | { type: "resume" } // 从 paused 恢复执行
    | { type: "complete"; at: string }
    | { type: "fail"; at: string; message: string }
    | { type: "cancel"; at: string };


    import type { AgentRun } from "./types/agent-run";

export function agentRunReducer(
    state: AgentRun,
    action: AgentRunAction
    ): AgentRun {
    switch (action.type) {
        case "start":
        if (state.status !== "pending") return state;
        return {
            ...state,
            status: "running",
            startedAt: action.at
        }
        case "pause":
        if (state.status !== "running") return state;
        return {
            ...state,
            status: "paused",
        }
        case "resume":
        if (state.status !== "paused") return state;
        return {
            ...state,
            status: "running"
        }
        case "complete":
        if (state.status !== "running") return state;
        return {
            ...state,
            status:"completed",
            endedAt: action.at
        }
        case "fail":
        if (state.status !== "running") return state;
        return {
            ...state,
            status: "failed",
            endedAt: action.at,
            error: action.message
        }
        case "cancel":
        if (state.status !== "running") return state;
        return {
            ...state,
            status: "cancelled",
            endedAt: action.at
        }
        default:
        return state;
    }
}