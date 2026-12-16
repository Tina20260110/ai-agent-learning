import type { SseEvent } from "./sse";
import type { ToolTimelineEvent } from "./types/tool-timeline";

export function toToolTimelineEvent(
    event: SseEvent,
    runId: string,
    eventId: string,
    sequence: number,
    timestamp: string
    ): ToolTimelineEvent | null {
    switch (event.type) {
        case "tool_start":
        case "tool_result":
        case "tool_error":
        return {
            ...event,
            runId,
            eventId,
            sequence,
            timestamp
        }
        default:
        // 其他 SSE 事件不属于 Tool Timeline
        return null;
    }
}