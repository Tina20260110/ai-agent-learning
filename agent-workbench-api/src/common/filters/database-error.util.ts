const DATABASE_UNAVAILABLE_CODES = new Set([
    "P1001",//无法连接数据库服务器
    "P1002",//数据库连接超时
    "P1017",//数据库连接失败
]);

export function isDatabaseUnavailable(
    exception: unknown,
): boolean {
    if (
        typeof exception !== "object" ||
        exception === null ||
        !("code" in exception)
    ) {
        return false;
    }

    const code = exception.code;

    return (
        typeof code === "string" &&
        DATABASE_UNAVAILABLE_CODES.has(code)
    );
}