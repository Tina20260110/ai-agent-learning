import type { AgentRun } from "../types/agent-run";
import type { ToolTimelineEvent } from "../types/tool-timeline";
import { assessToolRetry, type ToolEffect } from "./tool-retry-policy";
import { resolveFailedToolTarget, type ResolveFailedToolTargetResult, type RetryTarget } from "./tool-retry-target";

export type ToolEffectRegistry = Readonly<Record<string, ToolEffect>>;
type RetryAssessmentResult =
    | {
        ok: true;
        target: RetryTarget;
        }
    | {
        ok: false;
        stage: "resolve" | "policy";
        reason: string;
    };

export function assessRetryRequest(
    runs: AgentRun[],
    timeline: ToolTimelineEvent[],
    runId: string,
    callId: string,
    toolEffects: ToolEffectRegistry
): RetryAssessmentResult {

    const resolveResult: ResolveFailedToolTargetResult = resolveFailedToolTarget(
        runs,
        timeline,
        runId,
        callId
    );
    if (resolveResult.ok === false) {
        return {
        ok: false,
        stage: "resolve",
        reason: resolveResult.reason,
        };
    }

    const target = resolveResult.target;

    const effect = toolEffects[target.toolName] || "unknown";

    const policyResult = assessToolRetry({
        runStatus: target.runStatus,
        toolStatus: "error",
        effect,
    });

    if (policyResult.allowed===false) {
        return {
        ok: false,
        stage: "policy",
        reason: policyResult.reason,
        };
    }

    return {
        ok: true,
        target,
    };
}