export const sessionQueryKeys = {
    all: ["sessions"] as const,

    list: (authSessionId: string | null) =>
        ["sessions", authSessionId] as const,
};