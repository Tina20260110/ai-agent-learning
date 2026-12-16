const API_BASE_URL: string | undefined =
    import.meta.env.VITE_API_BASE_URL;

if (!API_BASE_URL) {
    throw new Error("VITE_API_BASE_URL 未配置");
}

export class ApiError extends Error {
    constructor(
        public readonly status: number,
        message: string,
    ) {
        super(message);
        this.name = "ApiError";
    }
}

type ApiRequestOptions = {
    method?: "GET" | "POST" | "PATCH" | "DELETE";
    token?: string;
    json?: unknown;
    signal?: AbortSignal;
};

// 用于处理 NestJS 可能返回的字符串或数组形式的错误信息。
function readErrorMessage(body: unknown): string | undefined {
    if (
        typeof body !== "object" ||
        body === null ||
        !("message" in body)
    ) {
        return undefined;
    }

    const message = body.message;

    if (typeof message === "string") {
        return message;
    }

    if (
        Array.isArray(message) &&
        message.every((item: unknown) => typeof item === "string")
    ) {
        return message.join("；");
    }

    return undefined;
}

export async function apiRequest<T>(
    path: string,
    options: ApiRequestOptions = {},
): Promise<T> {
    const headers = new Headers();

    if (options.token) {
        headers.set("Authorization", `Bearer ${options.token}`);
    }

    if (options.json !== undefined) {
        headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
        method: options.method ?? "GET",
        headers,
        body:
            options.json === undefined
                ? undefined
                : JSON.stringify(options.json),
        signal: options.signal,
    });

    // 统一处理非 2xx 状态
    if (!response.ok) {
        let message = `HTTP ${response.status}`;

        try {
            const errorBody: unknown = await response.json();
            message = readErrorMessage(errorBody) ?? message;

        } catch {
            // 响应不一定是 JSON，保留默认错误信息
        }

        throw new ApiError(response.status, message); 
    }

    // DELETE 成功时，NestJS 返回 HTTP 204
    if (response.status === 204) {
        return undefined as T;
    }

    return (await response.json()) as T;
}
