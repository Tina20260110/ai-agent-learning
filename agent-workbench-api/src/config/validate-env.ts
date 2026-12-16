export function validateEnv(
    env: Record<string, unknown>,
): Record<string, unknown> {
    // 1. DATABASE_URL
    const databaseUrl = env.DATABASE_URL;

    if (
        typeof databaseUrl !== "string" ||
        databaseUrl.length === 0
    ) {
        throw new Error("DATABASE_URL 未配置");
    }

    try {
        const url = new URL(databaseUrl);

        if (
            !["postgresql:", "postgres:"].includes(url.protocol) ||
            !url.hostname
        ) {
            throw new Error();
        }
    } catch {
        throw new Error("DATABASE_URL 必须是有效的 PostgreSQL URL");
    }

    // 2. JWT_SECRET ：JWT 密钥，用于签名和验证 JWT 令牌
    const jwtSecret = env.JWT_SECRET;

    if (
        typeof jwtSecret !== "string" ||
        Buffer.byteLength(jwtSecret, "utf8") < 32
    ) {
        throw new Error("JWT_SECRET 必须至少包含 32 字节");
    }

    // 3. PORT
    const rawPort = env.PORT ?? "3000";
    const port = Number(rawPort);

    if (
        !Number.isInteger(port) ||
        port < 1 ||
        port > 65535
    ) {
        throw new Error("PORT 必须是 1～65535 之间的整数");
    }

    return {
        ...env,
        PORT: port,
    };
}