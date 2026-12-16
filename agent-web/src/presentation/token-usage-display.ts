import type { RunTokenUsageResult, TokenUsageCompletenessResult } from "../domain/token-usage";

export type TokenUsageDisplay = {
    value: string;
    description: string;
    level: "normal" | "warning" | "error";
};

// 将业务状态转换为用户可读的文案和提示等级
export function buildTokenUsageDisplay(
    usageResult: RunTokenUsageResult,
    completeness: TokenUsageCompletenessResult
): TokenUsageDisplay {
    // 1. Usage 不可用时，优先返回 N/A
    if (usageResult.status === "unavailable") {
        return {
        value: "N/A",
        description: "无 Usage 数据",
        level: "warning",
        };
    }

    // 2. Presentation 层负责格式化
    const value = usageResult.usage.totalTokens.toLocaleString("zh-CN");

    // 3. 根据完整性决定展示文案
    switch (completeness.status) {
        case "complete":
        return {
            value,
            description: "统计完整",
            level: "normal",
        };

        case "partial":
        return {
            value,
            description: `部分统计：已收到 ${completeness.observedCount} / ${completeness.expectedCount} 次 LLM 调用的 Usage`,
            level: "warning",
        };

        case "unknown":
        return {
            value,
            description: "完整性未确认",
            level: "warning",
        };

        case "inconsistent":
        return {
            value,
            description: `数据异常：已收到 ${completeness.observedCount} 次调用的 Usage，预期 ${completeness.expectedCount} 次`,
            level: "error",
        };
    }
}