import type { ToolCall } from "../tool-call-reducer";
import type { AgentRun } from "../types/agent-run";
import type { ToolTimelineEvent } from
    "../types/tool-timeline";

import type { PersistedAgentSnapshotV1 } from
    "./agent-snapshot";

import { checkSnapshotConsistency } from
    "./snapshot-consistency";

import {
    classifySnapshotIssues,
    type RecoveryIssueReport,
} from "./snapshot-recovery-policy";

export type HydrationPlan =
    | {
        status: "blocked";
        report: RecoveryIssueReport;
        }
    | {
        status: "ready";
        report: RecoveryIssueReport;
        runs: AgentRun[];
        timeline: ToolTimelineEvent[];
    };

export function buildHydrationPlan(
    snapshot: PersistedAgentSnapshotV1
): HydrationPlan {
    //  1：调用 checkSnapshotConsistency()
    const consistencyIssues =  checkSnapshotConsistency(snapshot);
    //  2：调用 classifySnapshotIssues()
    const report = classifySnapshotIssues(consistencyIssues);
    //  3：如果不能恢复，返回 blocked
    if (!report.canHydrate) return {
        status: "blocked",
        report
    }
    //  4：通过 normalizeRecoveredRun()
    // 转换所有 AgentRun
    const runs = snapshot.runs.map(normalizeRecoveredRun);

    //  5：过滤孤立 TimelineEvent
    // 只保留 runId 能在 runs 中找到的事件
    const validRunIds = new Set(
        snapshot.runs.map((run) => run.runId)
    );
    const timeline = snapshot.timeline.filter((event) => validRunIds.has(event.runId));

    //  6：返回 ready，包括：
    // report、runs、timeline
    return {
        status: "ready",
        report,
        runs,
        timeline
    }
}


//安全恢复 Run 和 ToolCall 状态
export function normalizeRecoveredRun(
    run: AgentRun
): AgentRun {

    const nextToolCalls = run.toolCalls.map(normalizeRecoveredToolCall);

    const hasToolCallsChanged = nextToolCalls.some(
        (tool, index) => tool !== run.toolCalls[index]
    );

    const shouldInterruptRun =
        run.status === "pending" ||
        run.status === "running" ||
        run.status === "paused";

    if(!shouldInterruptRun && !hasToolCallsChanged) return run

    return {
        ...run,
        toolCalls: hasToolCallsChanged? nextToolCalls: run.toolCalls,
        status: shouldInterruptRun? "interrupted": run.status,
    };  

}

export function normalizeRecoveredToolCall(
    tool: ToolCall
): ToolCall {

    if (tool.status !== "running") {
        return tool;
    }

    return {
        ...tool,
        status: "interrupted",
    };
}