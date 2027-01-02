import type {
    QueryClient,
    QueryKey,
} from "@tanstack/react-query";

import { isCurrentAuthSession } from "../utils/utils";

export async function refreshPrivateQueries(
    queryClient: QueryClient,
    authSessionId: string,
    queryKeys: readonly QueryKey[],
): Promise<void> {
    // 1：检查认证周期
    if (!isCurrentAuthSession(authSessionId)) {
        return;
    }

    // 2：将 queryKeys 转换成
    // { queryKey, exact: true }[]
    const queryKeyOptions = queryKeys.map((queryKey) => ({
        queryKey,
        exact: true,
    }));


    // 3：Promise.all 并行取消旧 GET
    await Promise.all(
        queryKeyOptions.map((queryKeyOption) =>
            queryClient.cancelQueries(queryKeyOption),
        ),
    );

    // 4：重新检查认证周期
    if (!isCurrentAuthSession(authSessionId)) {
        return;
    }

    // 5：Promise.all 并行 invalidate
    await Promise.all(
        queryKeyOptions.map((queryKeyOption) =>
            queryClient.invalidateQueries(queryKeyOption),
        ),
    );
}