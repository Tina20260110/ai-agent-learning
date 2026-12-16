// @vitest-environment jsdom

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ToolMetricsPanel } from "./ToolMetricsPanel";
import type { AgentRun } from "../types/agent-run";
import type { ToolTimelineEvent } from "../types/tool-timeline";

const run: AgentRun = {
    runId: "run-001",
    sessionId: "session-001",
    question: "查询订单",
    status: "running",
    createdAt: "2026-11-17T10:00:00.000Z",
    startedAt: "2026-11-17T10:00:00.000Z",
    toolCalls: [],
};

const toolStart: ToolTimelineEvent = {
    type: "tool_start",
    eventId: "event-001",
    runId: run.runId,
    callId: "call-001",
    sequence: 1,
    timestamp: "2026-11-17T10:00:00.000Z",
    name: "searchOrders",
    args: { status: "pending" },
};

const toolResult: ToolTimelineEvent = {
    type: "tool_result",
    eventId: "event-002",
    runId: run.runId,
    callId: "call-001",
    sequence: 2,
    timestamp: "2026-11-17T10:00:02.000Z",
    result: { orders: [] },
};

describe("ToolMetricsPanel", () => {
    afterEach(() => {
        cleanup();
    });

    it("renders zero metrics and no tool execution record for an empty Timeline", () => {
        render(<ToolMetricsPanel run={run} timeline={[]} />);

        expect(screen.getByText("Total Tool Calls: 0")).toBeTruthy();
        expect(screen.getByText("Success Rate: N/A")).toBeTruthy();
        expect(screen.queryByText(/Tool Name:/)).toBeNull();
        expect(screen.queryByText(/Status:/)).toBeNull();
    });

    it("refreshes metrics when Timeline is updated with a tool result", () => {
        const { rerender } = render(
            <ToolMetricsPanel run={run} timeline={[toolStart]} />,
        );

        expect(screen.getByText("Total Tool Calls: 1")).toBeTruthy();
        expect(screen.getByText("Success Rate: N/A")).toBeTruthy();
        expect(screen.getByText("Status: 执行中")).toBeTruthy();

        rerender(
            <ToolMetricsPanel
                run={run}
                timeline={[toolStart, toolResult]}
            />,
        );

        expect(screen.getByText("Total Tool Calls: 1")).toBeTruthy();
        expect(screen.getByText("Success Rate: 100.0%")).toBeTruthy();
        expect(screen.getByText("Status: 成功")).toBeTruthy();
        expect(screen.getByText("Tool Name: searchOrders")).toBeTruthy();
        expect(screen.getByText("Duration: 2000 milliseconds")).toBeTruthy();
    });

    it("updates the tool status description when the Run is interrupted", () => {
        const timeline = [toolStart];

        const { rerender } = render(
            <ToolMetricsPanel run={run} timeline={timeline} />,
        );

        expect(screen.getByText("Status: 执行中")).toBeTruthy();

        const interruptedRun: AgentRun = {
            ...run,
            status: "interrupted",
        };

        rerender(
            <ToolMetricsPanel
                run={interruptedRun}
                timeline={timeline}
            />,
        );

        expect(screen.getByText("Status: 执行已中断")).toBeTruthy();
    });

    it("shows empty metrics when switching to a Run with no matching events", () => {
        const timeline = [toolStart];

        const { rerender } = render(
            <ToolMetricsPanel run={run} timeline={timeline} />,
        );

        expect(screen.getByText("Total Tool Calls: 1")).toBeTruthy();
        expect(screen.getByText("Tool Name: searchOrders")).toBeTruthy();

        const anotherRun: AgentRun = {
            ...run,
            runId: "run-002",
            status: "completed",
        };

        rerender(
            <ToolMetricsPanel
                run={anotherRun}
                timeline={timeline}
            />,
        );

        expect(screen.getByText("Total Tool Calls: 0")).toBeTruthy();
        expect(screen.getByText("Success Rate: N/A")).toBeTruthy();
        expect(screen.queryByText("Tool Name: searchOrders")).toBeNull();
    });
});
