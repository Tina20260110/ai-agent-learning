import type { ToolTimelineEvent } from "../types/tool-timeline";

export type ToolStatusMetrics = {
    total: number;
    running: number;
    success: number;
    error: number;
};

export function summarizeRunToolStatuses(
    timeline: ToolTimelineEvent[],
    runId: string
): ToolStatusMetrics {
    const eventsByCallId = new Map<string, {
        hasStart: boolean;
        latest: ToolTimelineEvent;
    }>();

    for (const event of timeline) {
        if (event.runId !== runId) continue;

        const existing = eventsByCallId.get(event.callId);
        if (!existing) {
            eventsByCallId.set(event.callId, {
                hasStart: event.type === "tool_start",
                latest: event,
            });
            continue;
        }

        if (event.type === "tool_start") existing.hasStart = true;
        if (event.sequence > existing.latest.sequence) existing.latest = event;
    }

    const metrics: ToolStatusMetrics = {
        total: 0,
        running: 0,
        success: 0,
        error: 0,
    };

    for (const { hasStart, latest } of eventsByCallId.values()) {
        // 缺少 tool_start 的孤立结果或错误不代表有效的工具调用。
        if (!hasStart) continue;

        metrics.total += 1;
        switch (latest.type) {
            case "tool_start":
                metrics.running += 1;
                break;
            case "tool_result":
                metrics.success += 1;
                break;
            case "tool_error":
                metrics.error += 1;
                break;
        }
    }

    return metrics;
}

export type ToolSuccessRateResult =
    | {
        status: "available";
        rate: number; // 范围 0~1
        settledCount: number;
        }
    | {
        status: "unavailable";
        reason: "no_settled_calls";
    };

export function calculateToolSuccessRate(
    metrics: ToolStatusMetrics
): ToolSuccessRateResult {
    const settledCount = metrics.success + metrics.error;

    if (settledCount === 0) {
        return {
            status: "unavailable",
            reason: "no_settled_calls",
        };
    }
    const rate = metrics.success / settledCount;

    return {
        status: "available",
        rate,
        settledCount,
    };
}
