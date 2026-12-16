import { createToolRetryRequest, type ToolRetryRequest } from "./tool-retry-request";
import type { RetryTarget } from "./tool-retry-target";

export type RetrySubmissionState =
    | {
        status: "idle"; // 当前没有待处理的Retry请求。
        }
    | {
        status: "pending"; // 当前有待处理的Retry请求。
        request: ToolRetryRequest;
    }| {
        status: "uncertain"; // 属于网络重发，不应该由用户的重复点击直接触发。
        request: ToolRetryRequest; // 当前无法确认本次重试的服务端结果，但仍然保留原来的 Retry Request。
    };

export type BeginRetrySubmissionResult =
    | {
        ok: true;
        state: RetrySubmissionState;
        shouldSend: boolean;
        }
    | {
        ok: false;
        reason: "another_retry_pending";
    };

export function beginRetrySubmission(
    state: RetrySubmissionState,
    target: RetryTarget,
    newRetryRequestId: string
): BeginRetrySubmissionResult {
    if (state.status === "idle") {
        return {
            ok: true,
            state: {
                status: "pending",
                request: createToolRetryRequest(target, newRetryRequestId),
            },
            shouldSend: true,
        };
    }
    if (
        (state.status === "pending" || state.status === "uncertain") && 
        state.request.sourceRunId === target.runId &&
        state.request.callId === target.callId
    ) {
        return {
                    ok: true,
                    state,
                    shouldSend: false,
                };
    }
    return {
                ok: false,
                reason: "another_retry_pending",
            };

}

export function markRetryUncertain(
    state: RetrySubmissionState
): RetrySubmissionState {
    if (state.status === "pending") {
        return {
        status: "uncertain",
        request: state.request,
        };
    }
    return state;
}

// 安全地释放当前请求状态
export function finishConfirmedRetry(
    state: RetrySubmissionState,
    retryRequestId: string
): RetrySubmissionState {
  // TODO 1：
  // 如果 state.status === "idle"
  // 直接返回原 state
    if (state.status === "idle") {
        return state;
    }

  // TODO 2：
  // 如果 state.request.retryRequestId
  // 不等于传入的 retryRequestId
  // 返回原 state
    if (state.request.retryRequestId !== retryRequestId) {
        return state;
    }

  // TODO 3：
  // 如果请求身份一致
  // 且服务端已明确确认其最终完成或终止
  // 返回 { status: "idle" }
    return {
        status: "idle",
    };
        
}