export const authQueryKeys = {
    all: ["private"] as const,

    scope: (authSessionId: string | null) =>
        [...authQueryKeys.all, authSessionId] as const,
};