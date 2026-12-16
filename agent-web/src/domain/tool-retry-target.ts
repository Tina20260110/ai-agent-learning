import type { AgentRun } from "../types/agent-run";
import type { ToolTimelineEvent } from "../types/tool-timeline";

export type RetryTarget = {
    runId: string;
    callId: string;
    toolName: string;
    runStatus: AgentRun["status"];
};

export type ResolveFailedToolTargetResult =
    | {
        ok: true;
        target: RetryTarget;
        }
    | {
        ok: false;
        reason:
            | "run_not_found"
            | "tool_not_found"
            | "tool_not_failed"
            | "tool_start_missing";
    };

export function resolveFailedToolTarget(
    runs: AgentRun[],
    timeline: ToolTimelineEvent[],
    runId: string,
    callId: string
): ResolveFailedToolTargetResult {

    const run = runs.find((r) => r.runId === runId);
    if (!run) {
        return {
        ok: false,
        reason: "run_not_found",
        };
    }

    const toolEvents = timeline.filter((e) => e.runId === runId && e.callId === callId);
    if (toolEvents.length === 0) {
        return {
        ok: false,
        reason: "tool_not_found",
        };
    }

    const lastEvent = toolEvents.sort((a, b) => a.sequence - b.sequence)[toolEvents.length - 1];
    if (lastEvent.type !== "tool_error") {
        return {
        ok: false,
        reason: "tool_not_failed",
        };
    }

    const toolStartEvent = [...toolEvents].reverse().find(
        (e): e is ToolTimelineEvent & { type: "tool_start" } =>
            e.type === "tool_start" && e.sequence < lastEvent.sequence
    );
    if (!toolStartEvent) {
        return {
        ok: false,
        reason: "tool_start_missing",
        };
    }

    return {
        ok: true,
        target: {
            runId,
            callId,
            toolName: toolStartEvent.name,
            runStatus: run.status,
        },
    };
}