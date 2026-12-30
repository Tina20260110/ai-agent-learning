

import { authQueryKeys } from "./auth-query-keys";

export const sessionQueryKeys = {
    all: (authSessionId: string | null) =>
        [...authQueryKeys.scope(authSessionId), "sessions"] as const,

    list: (authSessionId: string | null) =>
        [...sessionQueryKeys.all(authSessionId), "list"] as const,

    detail: (
        authSessionId: string | null,
        sessionId: string | null,
    ) =>
        [...sessionQueryKeys.all(authSessionId), "detail", sessionId] as const,
};