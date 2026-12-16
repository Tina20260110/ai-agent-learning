import type { ToolCall } from "../tool-call-reducer";
import type { AgentRun } from "../types/agent-run";


export type ToolEffect = "read_only" | "write" | "unknown";

// 定义输入
export type ToolRetryContext = {
    runStatus: AgentRun["status"];
    toolStatus: ToolCall["status"];
    effect: ToolEffect; // 工具副作用风险描述，
};

// 定义输出
export type ToolRetryEligibility =
    | {
        allowed: true;
        }
    | {
        allowed: false;
        reason:
            | "run_not_failed"
            | "tool_not_failed"
            | "side_effect_risk";
    };

export function assessToolRetry(
    context: ToolRetryContext
): ToolRetryEligibility {
    if (context.runStatus !== "failed") {
        return {
        allowed: false,
        reason: "run_not_failed",
        };
    }

    if (context.toolStatus !== "error") {
        return {
        allowed: false,
        reason: "tool_not_failed",
        };
    }

    if (context.effect !== "read_only") {
        return {
        allowed: false,
        reason: "side_effect_risk",
        };
    }

    return {
        allowed: true,
    };
}