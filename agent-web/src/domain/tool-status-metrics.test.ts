import { describe, expect, it } from "vitest";
import type { ToolTimelineEvent } from "../types/tool-timeline";
import { summarizeRunToolStatuses } from "./tool-status-metrics";

function event(
    type: ToolTimelineEvent["type"],
    callId: string,
    sequence: number,
    runId = "run-001"
): ToolTimelineEvent {
    const common = {
        eventId: `${runId}-${callId}-${sequence}`,
        runId,
        callId,
        sequence,
        timestamp: "2026-10-30T09:00:00.000Z",
    };
    switch (type) {
        case "tool_start": return { ...common, type, name: "searchOrders", args: {} };
        case "tool_result": return { ...common, type, result: [] };
        case "tool_error": return { ...common, type, message: "Network timeout" };
    }
}

describe("summarizeRunToolStatuses", () => {
    it("一个 tool_start + tool_result：total=1，success=1", () => {
        expect(summarizeRunToolStatuses([
            event("tool_start", "call-001", 1),
            event("tool_result", "call-001", 2),
        ], "run-001")).toEqual({ total: 1, running: 0, success: 1, error: 0 });
    });

    it("一个 tool_start + tool_error：total=1，error=1", () => {
        expect(summarizeRunToolStatuses([
            event("tool_start", "call-001", 1),
            event("tool_error", "call-001", 2),
        ], "run-001")).toEqual({ total: 1, running: 0, success: 0, error: 1 });
    });

    it("只有 tool_start：total=1，running=1", () => {
        expect(summarizeRunToolStatuses([
            event("tool_start", "call-001", 1),
        ], "run-001")).toEqual({ total: 1, running: 1, success: 0, error: 0 });
    });

    it("两个成功、一个失败：total=3，success=2，error=1", () => {
        expect(summarizeRunToolStatuses([
            event("tool_start", "call-001", 1),
            event("tool_start", "call-002", 2),
            event("tool_result", "call-001", 3),
            event("tool_start", "call-003", 4),
            event("tool_result", "call-002", 5),
            event("tool_error", "call-003", 6),
        ], "run-001")).toEqual({ total: 3, running: 0, success: 2, error: 1 });
    });

    it("同一 callId 先 error 后 result：仅计为一个成功调用", () => {
        expect(summarizeRunToolStatuses([
            event("tool_start", "call-001", 1),
            event("tool_error", "call-001", 2),
            event("tool_result", "call-001", 3),
        ], "run-001")).toEqual({ total: 1, running: 0, success: 1, error: 0 });
    });

    it("孤立的 tool_error 没有 tool_start：total=0", () => {
        expect(summarizeRunToolStatuses([
            event("tool_error", "call-001", 1),
        ], "run-001")).toEqual({ total: 0, running: 0, success: 0, error: 0 });
    });

    it("不同 Run 使用相同 callId：仅统计目标 Run", () => {
        const timeline = [
            event("tool_start", "call-001", 1),
            event("tool_result", "call-001", 2),
            event("tool_start", "call-001", 3, "run-002"),
            event("tool_error", "call-001", 4, "run-002"),
        ];
        expect(summarizeRunToolStatuses(timeline, "run-001")).toEqual({
            total: 1, running: 0, success: 1, error: 0,
        });
        expect(summarizeRunToolStatuses(timeline, "run-002")).toEqual({
            total: 1, running: 0, success: 0, error: 1,
        });
    });

    it("Timeline 数组顺序被打乱：统计不变，且不修改输入", () => {
        const timeline = [
            event("tool_start", "call-001", 1),
            event("tool_error", "call-001", 2),
            event("tool_result", "call-001", 3),
            event("tool_start", "call-002", 4),
            event("tool_error", "call-002", 5),
            event("tool_start", "call-003", 6),
        ];
        const expected = { total: 3, running: 1, success: 1, error: 1 };
        const shuffled = [
            timeline[2], timeline[4], timeline[5],
            timeline[1], timeline[3], timeline[0],
        ];
        const original = structuredClone(shuffled);

        expect(summarizeRunToolStatuses(timeline, "run-001")).toEqual(expected);
        expect(summarizeRunToolStatuses(shuffled, "run-001")).toEqual(expected);
        expect(shuffled).toEqual(original);
    });

    it("空 Timeline 或不存在的 Run 返回全零", () => {
        const empty = { total: 0, running: 0, success: 0, error: 0 };
        expect(summarizeRunToolStatuses([], "run-001")).toEqual(empty);
        expect(summarizeRunToolStatuses([
            event("tool_start", "call-001", 1),
        ], "missing-run")).toEqual(empty);
    });
});
