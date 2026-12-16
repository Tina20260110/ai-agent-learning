import { describe, expect, it } from "vitest";
import type { AgentRun } from "../types/agent-run";
import type { ToolTimelineEvent } from "../types/tool-timeline";
import {
    assessRetryRequest,
    type ToolEffectRegistry,
} from "./tool-retry-assessment";
import {
    beginRetrySubmission,
    finishConfirmedRetry,
    markRetryUncertain,
} from "./retry-submission";

describe("Day 19 · Retry Integration", () => {
    it("保留请求身份，直到可信服务端终结确认后才从 uncertain 释放为 idle", () => {
        const sourceRun: AgentRun = {
            runId: "run-001",
            sessionId: "session-A",
            question: "查询订单",
            status: "failed",
            createdAt: "2026-10-29T09:00:00.000Z",
            toolCalls: [],
        };
        const timeline: ToolTimelineEvent[] = [
            {
                type: "tool_start",
                eventId: "event-001",
                runId: "run-001",
                callId: "call-002",
                sequence: 1,
                timestamp: "2026-10-29T09:00:01.000Z",
                name: "searchOrders",
                args: {},
            },
            {
                type: "tool_error",
                eventId: "event-002",
                runId: "run-001",
                callId: "call-002",
                sequence: 2,
                timestamp: "2026-10-29T09:00:02.000Z",
                message: "Network timeout",
            },
        ];
        const toolEffects: ToolEffectRegistry = {
            searchOrders: "read_only",
        };
        const originalRun = structuredClone(sourceRun);
        const originalTimeline = structuredClone(timeline);

        // 1. 解析失败目标，并通过只读工具的 Retry 策略判断。
        const assessment = assessRetryRequest(
            [sourceRun], timeline, "run-001", "call-002", toolEffects,
        );
        expect(assessment.ok).toBe(true);
        if (!assessment.ok) throw new Error("Expected retry eligibility");
        expect(assessment.target).toEqual({
            runId: "run-001",
            callId: "call-002",
            toolName: "searchOrders",
            runStatus: "failed",
        });

        // 2. 首次点击从 idle 进入 pending，并创建唯一有效的请求。
        const first = beginRetrySubmission(
            { status: "idle" }, assessment.target, "retry-001",
        );
        expect(first.ok).toBe(true);
        if (!first.ok) throw new Error("Expected first submission to succeed");
        expect(first.shouldSend).toBe(true);
        expect(first.state.status).toBe("pending");
        if (first.state.status !== "pending") throw new Error("Expected pending");
        expect(first.state.request).toMatchObject({
            retryRequestId: "retry-001",
            sourceRunId: "run-001",
            callId: "call-002",
        });

        // 3. 重复点击不能用候选 retry-002 替换当前请求。
        const duplicate = beginRetrySubmission(
            first.state, assessment.target, "retry-002",
        );
        expect(duplicate.ok).toBe(true);
        if (!duplicate.ok) throw new Error("Expected duplicate to reuse state");
        expect(duplicate.shouldSend).toBe(false);
        expect(duplicate.state).toBe(first.state);
        expect(duplicate.state).toMatchObject({
            status: "pending",
            request: { retryRequestId: "retry-001" },
        });

        // 4. 网络超时只改变确定性，不改变请求身份。
        const uncertainState = markRetryUncertain(duplicate.state);
        expect(uncertainState.status).toBe("uncertain");
        if (uncertainState.status !== "uncertain") throw new Error("Expected uncertain");
        expect(uncertainState.request).toBe(first.state.request);
        expect(uncertainState.request.retryRequestId).toBe("retry-001");

        // 5. 旧请求的响应不能释放当前请求。
        const afterOldConfirmation = finishConfirmedRetry(uncertainState, "retry-old");
        expect(afterOldConfirmation).toEqual(uncertainState);
        expect(afterOldConfirmation).toMatchObject({
            status: "uncertain",
            request: { retryRequestId: "retry-001" },
        });

        // 模拟调用层收到并记录可信的服务端终结事件；不调用真实 Tool 或 SSE。
        const confirmedEvent = {
            type: "retry_terminal_confirmed",
            retryRequestId: "retry-001",
            outcome: "completed",
        } as const;
        const recordedConfirmations = [confirmedEvent];
        expect(recordedConfirmations).toContainEqual(confirmedEvent);

        const finalState = finishConfirmedRetry(
            afterOldConfirmation, confirmedEvent.retryRequestId,
        );
        expect(finalState).toEqual({ status: "idle" });
        expect([
            "idle", first.state.status, uncertainState.status, finalState.status,
        ]).toEqual(["idle", "pending", "uncertain", "idle"]);
        expect(sourceRun.status).toBe("failed");
        expect(sourceRun).toEqual(originalRun);
        expect(timeline).toEqual(originalTimeline);
    });
});
