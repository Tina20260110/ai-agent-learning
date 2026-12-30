import { authQueryKeys } from "./auth-query-keys";

export const runQueryKeys = {
    all: (authSessionId: string | null) =>
        // Run 模块前缀
        [...authQueryKeys.scope(authSessionId), "runs"] as const,

    bySession: (
        authSessionId: string | null,
        sessionId: string | null,
    ) =>
        // 指定 Session 下的详情缓存前缀
        [...runQueryKeys.all(authSessionId), "detail", sessionId] as const,

    detail: (
            authSessionId: string | null,
            sessionId: string | null,
            runId: string | null,
        ) =>
        // 单个 Run 详情 Key
        [...runQueryKeys.bySession(authSessionId, sessionId), runId] as const,
};


// Run 模块
// ["private", authSessionId, "runs"]

// 某 Session 下的 Run Detail 前缀
// ["private", authSessionId, "runs", "detail", sessionId]

// 单个 Run Detail
// ["private", authSessionId, "runs", "detail", sessionId, runId]