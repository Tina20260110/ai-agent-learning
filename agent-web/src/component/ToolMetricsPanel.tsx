import type { AgentRun } from "../types/agent-run";
import type { ToolTimelineEvent } from "../types/tool-timeline";

type ToolMetricsPanelProps = {
    run: AgentRun | null;
    timeline: ToolTimelineEvent[];
};

import { useMemo } from "react";

import {
    summarizeRunToolStatuses,
    calculateToolSuccessRate,
} from "../domain/tool-status-metrics";

import {
    buildToolExecutionMetrics,
    type ToolExecutionMetrics,
} from "../domain/tool-execution-metrics";

export function ToolMetricsPanel({
    run,
    timeline,
}: ToolMetricsPanelProps) {
    const runId = run?.runId;

    const metrics = useMemo(() => {
        if (runId === undefined) {
            return null;
        }

        const summary = summarizeRunToolStatuses(
            timeline,
            runId
        );

        const successRate = calculateToolSuccessRate(
            summary
        );

        const tools = buildToolExecutionMetrics(
            timeline,
            runId
        );

        return {
            summary,
            successRate,
            tools,
            };
    }, [runId, timeline]);

    const getToolStatusDes = (toolStatus:ToolExecutionMetrics["status"], runStatus:AgentRun["status"]): string => {
        if (toolStatus === "running") {
            if(runStatus === "running"){
                return "执行中"
            } else if (runStatus === "interrupted") {
                return "执行已中断"
            } else {
                return "未收到结束事件"
            }
        } else if(toolStatus === "success") {
            return "成功"
        } else {
            return "失败"
        }
    }

  // TODO 1：
  // 未选择 Run 时，显示提示
    if (run === null) {
        return <p>请选择一个 Run</p>;
    }
    if (metrics === null) {
        return <p>工具指标暂不可用</p>;
    }

  // TODO 2：
  // 展示工具调用总数

  // TODO 3：
  // 展示成功率

  // TODO 3：
  // 展示成功率

  // TODO 4：
  // 展示每个工具的名称、状态、耗时
    return (
        <section aria-label="Tool Metrics">
        <h4>Tool Metrics</h4>
        <div>Total Tool Calls: {metrics.summary.total}</div>
        
        <div>Success Rate: { metrics.successRate.status === "available" ? 
            `${(metrics.successRate.rate*100).toFixed(1)}%` : "N/A"}</div> 
        <div>
            {metrics.tools.map((tool) => {
            return <div key={tool.callId}>
                <div>Tool Name: {tool.toolName}</div>
                <div>Status: {getToolStatusDes(tool.status, run.status)}</div>
                {tool.duration.status === "available" ?
                <div>Duration: {tool.duration.durationMs} milliseconds</div>: <div>Duration: N/A</div>}
            </div>;
            })}
        </div>
        </section>
    );
}