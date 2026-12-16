import type { ToolTimelineEvent } from "../types/tool-timeline";

export function countRunToolCalls(
    timeline: ToolTimelineEvent[],
    runId: string
): number {
    const runEvents = timeline.filter(event => event.runId === runId);
    
    const toolStartEvents = runEvents.filter(event => event.type === "tool_start");

    const uniqueCallIds = new Set(toolStartEvents.map(event => event.callId));

    return uniqueCallIds.size;
}