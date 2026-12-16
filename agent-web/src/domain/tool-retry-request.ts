import type { RetryTarget } from "./tool-retry-target";

export type ToolRetryRequest = {
    retryRequestId: string; // 本次逻辑重试请求的唯一标识
    sourceRunId: string; // 来源历史run
    callId: string;
    toolName: string;
};

export function createToolRetryRequest(
    target: RetryTarget,
    retryRequestId: string
): ToolRetryRequest {
    return {
        retryRequestId,
        sourceRunId: target.runId,
        callId: target.callId,
        toolName: target.toolName,
    }
}