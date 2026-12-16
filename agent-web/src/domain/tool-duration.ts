export type ToolDurationResult =
    | {
        status: "available";
        durationMs: number;
        }
    | {
        status: "unavailable";
        reason:
            | "tool_not_found"
            | "tool_start_missing"
            | "end_time_unavailable"
            | "invalid_time";
    };

import type { ToolTimelineEvent } from
    "../types/tool-timeline";

export function calculateToolDuration(
    timeline: ToolTimelineEvent[],
    runId: string,
    callId: string
): ToolDurationResult {
  // 根据 runId + callId 筛选事件
  // 没有匹配事件 → tool_not_found
    const events = timeline.filter(event => event.runId === runId && event.callId === callId);
    if (events.length === 0) {
        return {
            status: "unavailable",
            reason: "tool_not_found",
        };
    }

  // 根据 sequence 找到最新事件
  // 如果最新事件为 tool_start
  // 返回 end_time_unavailable
    events.sort((a, b) => a.sequence - b.sequence);

    const latest = events[events.length - 1];

  // 如果最新事件为 tool_start
    if (latest.type === "tool_start") {
        return {
            status: "unavailable",
            reason: "end_time_unavailable",
        };
    }


  // 找到最新终止事件之前
  // sequence 最大的 tool_start
  // 找不到 → tool_start_missing
    const toolStartEvents = events.filter(event => event.type === "tool_start"&& event.sequence < latest.sequence);
    const latestToolStart = toolStartEvents[toolStartEvents.length - 1];
    if (!latestToolStart) {
        return {
            status: "unavailable",
            reason: "tool_start_missing",
        };
    }

  // 使用 Date.parse() 转换两个时间戳
    const startTime = Date.parse(latestToolStart.timestamp);
    const endTime = Date.parse(latest.timestamp);

  // 校验时间是否为有限数字
  // 结束时间是否早于开始时间
  // 异常 → invalid_time
    if (
        !Number.isFinite(startTime) ||
        !Number.isFinite(endTime) ||
        endTime < startTime) {
        return {
            status: "unavailable",
            reason: "invalid_time",
        };
    }

  // 返回 available 和 durationMs
    const durationMs = endTime - startTime;
    return {
        status: "available",
        durationMs,
    };
}