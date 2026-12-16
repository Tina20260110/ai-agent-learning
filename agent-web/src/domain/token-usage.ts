
export type TokenUsage = {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
};
export type CreateTokenUsageResult =
    | {
        ok: true;
        usage: TokenUsage;
        }
    | {
        ok: false;
        reason: "invalid_token_count";
    };

// - 每个 llmCallId 对应一次独立的 LLM 调用。
// - Usage Event 包含该次调用的最终 Token 消耗，而不是增量数据。
// - 同一次 LLM Call 的最终 Usage 数据可以被重复发送，但不应该发生变化。
// - 不同 AgentRun 可以包含相同的 llmCallId。
export type TokenUsageEvent = {
    type: "usage";
    runId: string;
    llmCallId: string;
    inputTokens: number;
    outputTokens: number;
};

// 单次调用的数值是否合法
export function createTokenUsage(
    inputTokens: number,
    outputTokens: number
): CreateTokenUsageResult {
    if (!Number.isSafeInteger(inputTokens) ||
        !Number.isSafeInteger(outputTokens) ||
        inputTokens < 0 ||
        outputTokens < 0) {
        return {
            ok: false,
            reason: "invalid_token_count",
        };
    }

    const totalTokens = inputTokens + outputTokens;

    if (!Number.isSafeInteger(totalTokens)) {
        return {
            ok: false,
            reason: "invalid_token_count",
        };
    }

    return {
        ok: true,
        usage: {
            inputTokens,
            outputTokens,
            totalTokens,
        },
    };
}

export type RunTokenUsageResult =
    | {
        status: "available";
        usage: TokenUsage;
        observedLlmCallCount: number;
        }
    | {
        status: "unavailable";
        reason:
            | "no_usage_events"
            | "invalid_token_count"
            | "conflicting_usage";
    };

    // 已收到的数据能否去重并累计？计算 Token 数值、去重、检测冲突
export function summarizeRunTokenUsage(
    events: TokenUsageEvent[],
    runId: string
): RunTokenUsageResult {
    const runEvents = events.filter(event => event.runId === runId);

    const usageByLlmCallId = new Map<string, TokenUsage>();
    for (const event of runEvents) {
        const result = createTokenUsage(event.inputTokens, event.outputTokens);
        if(result.ok === false) return {
            status: "unavailable",
            reason: result.reason,
        };

        const existingLlmUsage = usageByLlmCallId.get(event.llmCallId);
        if (existingLlmUsage) {
            if(existingLlmUsage.inputTokens !== result.usage.inputTokens || 
                existingLlmUsage.outputTokens !== result.usage.outputTokens ) {
                return {
                    status: "unavailable",
                    reason: "conflicting_usage",
                };
            }
        } else {
            usageByLlmCallId.set(event.llmCallId, result.usage);
        }

    }

    if(usageByLlmCallId.size === 0) return {
        status: "unavailable",
        reason: "no_usage_events",
    };

    let inputTokens = 0;
    let outputTokens = 0;
    for (const usage of usageByLlmCallId.values()) {
        inputTokens += usage.inputTokens;
        outputTokens += usage.outputTokens;
    }

    const result = createTokenUsage(inputTokens, outputTokens);
    if(result.ok === false) return {
        status: "unavailable",
        reason: result.reason,
    };

    const usage = result.usage;
    const observedLlmCallCount = usageByLlmCallId.size;

    return {
        status: "available",
        usage,
        observedLlmCallCount,
    };
}

export type TokenUsageCompletenessResult =
    | {
        status: "complete";
        observedCount: number;
        expectedCount: number;
        }
    | {
        status: "partial";
        observedCount: number;
        expectedCount: number;
        }
    | {
        status: "inconsistent";
        observedCount: number;
        expectedCount: number;
        }
    | {
        status: "unknown";
        reason:
        | "usage_unavailable"
        | "expected_count_unavailable"
        | "invalid_expected_count";
    };

    // 已观测的数据是否覆盖了预期调用？判断完整、部分、未知或不一致
export function assessTokenUsageCompleteness(
    usageResult: RunTokenUsageResult,
    expectedLlmCallCount: number | null
): TokenUsageCompletenessResult {
  // TODO 1：
  // 如果 usageResult.status === "unavailable"
  // 返回 unknown / usage_unavailable
    if(usageResult.status === "unavailable") return {
        status: "unknown",
        reason: "usage_unavailable",
    };

  // TODO 2：
  // 如果 expectedLlmCallCount === null
  // 返回 unknown / expected_count_unavailable
    if(expectedLlmCallCount === null) return {
        status: "unknown",
        reason: "expected_count_unavailable",
    };

  // TODO 3：
  // 校验 expectedLlmCallCount
  // 必须是非负安全整数
  // 否则返回 unknown / invalid_expected_count
    if(!Number.isSafeInteger(expectedLlmCallCount) || expectedLlmCallCount < 0) return {
        status: "unknown",
        reason: "invalid_expected_count",
    };

  // TODO 4：
  // 取得 observedLlmCallCount
    const observedLlmCallCount = usageResult.observedLlmCallCount;

  // TODO 5：
  // observed === expected → complete
  // observed < expected   → partial
  // observed > expected   → inconsistent
    if(observedLlmCallCount < expectedLlmCallCount) return {
        status: "partial",
        observedCount: observedLlmCallCount,
        expectedCount: expectedLlmCallCount,
    };
    if(observedLlmCallCount > expectedLlmCallCount) return {
        status: "inconsistent",
        observedCount: observedLlmCallCount,
        expectedCount: expectedLlmCallCount,
    };
    return {
        status: "complete",
        observedCount: observedLlmCallCount,
        expectedCount: expectedLlmCallCount,
    };
}


