import type { ToolDurationResult } from "./tool-duration";

export type ToolExecutionMetrics = {
    runId: string;
    callId: string;
    toolName: string;
    status: "running" | "success" | "error";
    duration: ToolDurationResult;
};

import type { ToolTimelineEvent } from
    "../types/tool-timeline";

import { calculateToolDuration } from
    "./tool-duration";

export function buildToolExecutionMetrics(
    timeline: ToolTimelineEvent[],
    runId: string
): ToolExecutionMetrics[] {

  // TODO 1：
  // 筛选当前 Run 的事件
    const runEvents = timeline.filter(event => event.runId === runId);

  // TODO 2：
  // 使用 Map，按照 callId 分组
    const eventsByCallId = new Map<string, ToolTimelineEvent[]>();
    for (const event of runEvents) {
        if (event.runId !== runId) continue;

        const existing = eventsByCallId.get(event.callId);

        if (existing) {
            existing.push(event);
        } else {
            eventsByCallId.set(event.callId, [event]);
        }

    }


    const metrics: ToolExecutionMetrics[] = [];
  // TODO 3：
  // 遍历每组事件，按照 sequence 升序排序
    for (const events of eventsByCallId.values()) {
        events.sort((a, b) => a.sequence - b.sequence);

        const toolStartEvent = events.findLast(event => event.type === "tool_start");
        if (!toolStartEvent) continue;

        const latestEvent = events[events.length - 1];

        let status: ToolExecutionMetrics["status"] = "running";
        if (latestEvent.type === "tool_result") {
            status = "success";
        } else if (latestEvent.type === "tool_error") {
            status = "error";
        }
        
        metrics.push({
            runId,
            callId: toolStartEvent.callId,
            toolName: toolStartEvent.name,
            status,
            duration:calculateToolDuration(events, runId, toolStartEvent.callId),
        });
    }

  // TODO 4：
  // 找到最近一次 tool_start
  // 如果不存在 tool_start，跳过该组事件
    
    return metrics;

  // TODO 5：
  // 根据最大 sequence 对应的事件确定 status
  // tool_start  → running
  // tool_result → success
  // tool_error  → error

  // TODO 6：
  // 从最近一次 tool_start 获取 toolName

  // TODO 7：
  // 复用 calculateToolDuration() 计算耗时

  // TODO 8：
  // 将每个 ToolExecutionMetrics 添加到结果数组

  // TODO 9：
  // 返回结果数组
}