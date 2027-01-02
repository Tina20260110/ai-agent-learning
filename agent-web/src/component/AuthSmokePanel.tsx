import { useState } from "react";
import type { FormEvent } from "react";
import { login, getCurrentUser } from "../api/auth-api";
import { getApiErrorMessage } from "../api/api-error-message";
import { deleteSession, getSessions, updateSession, getSessionDetail } from "../api/sessions-api";
import { useAgentUIStore } from "../store/useAgentUIStore";
import { useAuthStore } from "../store/useAuthStore";
import { useMutation, useQuery } from "@tanstack/react-query";
import { sessionQueryKeys } from "../query/session-query-keys";
import { useQueryClient } from "@tanstack/react-query";
import type { SessionDetail, SessionSummary } from "../api/sessions-api";
import { CreateSessionSmokePanel } from "./CreateSessionSmokePanel";
import { ApiError } from "../api/http-client";
import { authQueryKeys } from "../query/auth-query-keys";
import { runQueryKeys } from "../query/run-query-keys";
import { cancelRun, getRunDetail, type AgentRunDetail } from "../api/runs-api";
import { isCurrentAuthSession } from "../utils/utils";
import { CreateRunSmokePanel } from "./CreateRunSmokePanel";
import { refreshPrivateQueries } from "../query/private-query-utils";

type UpdateSessionInput = {
    sessionId: string;
    title: string;
    authSessionId: string;
};

type DeleteSessionInput = {
    sessionId: string;
    authSessionId: string;
};

type CancelRunInput = {
    authSessionId: string;
    sessionId: string;
    runId: string;
};

export function AuthSmokePanel() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [status, setStatus] = useState("未登录");
    const [loading, setLoading] = useState(false);
    const [editingSessionId, setEditingSessionId] =
        useState<string | null>(null);

    const [editTitle, setEditTitle] = useState("");

    const selectedSessionId = useAgentUIStore(
        (state) => state.selectedSessionId
    );

    const selectSession = useAgentUIStore(
        (state) => state.selectSession
    );
    const selectedRunId = useAgentUIStore((state) => state.selectedRunId);
    const selectRun = useAgentUIStore((state) => state.selectRun);

    const accessToken = useAuthStore((state) => state.accessToken);

    const setAccessToken = useAuthStore(
        (state) => state.setAccessToken
    );

    const clearAuth = useAuthStore(
        (state) => state.clearAuth
    );

    const authSessionId = useAuthStore((state) => state.authSessionId);

    const queryClient = useQueryClient();

    const [cacheStatus, setCacheStatus] = useState("");

    function inspectSessionCache() {
        if (!authSessionId) {
            setCacheStatus("当前没有登录会话");
            return;
        }

        // 读取 QueryClient 中缓存的数据，本身不会发起 Http 请求
        const cached = queryClient.getQueryData<SessionSummary[]>(
            sessionQueryKeys.list(authSessionId),
        );

        setCacheStatus(
            cached
                ? `缓存中有 ${cached.length} 个 Session`
                : "当前没有已缓存的 Session 数据",
        );
    }

    function inspectAllPrivateCaches() {
        const caches = queryClient.getQueriesData<
            unknown
        >({
            queryKey: authQueryKeys.all,
        });

        const result = caches.map(([queryKey, data]) => {
            return {
                queryKey,
                hasData: data !== undefined,
            }
        })

        console.table(result);

    }

    async function clearPrivateQueries(
        oldAuthSessionId: string | null,
    ) {
        if (!oldAuthSessionId) return;
        const filters = {
            queryKey: authQueryKeys.scope(oldAuthSessionId),
            // exact: true, 表示精确匹配
        };
        // 取消旧身份正在执行的查询。
        await queryClient.cancelQueries(filters);
        // 清除旧身份已经存在的查询缓存。
        queryClient.removeQueries(filters);
    }

    // 认证结束函数
    async function resetAuthSession() {
        // 保存旧 authSessionId
        const oldAuthSessionId =
            useAuthStore.getState().authSessionId;
        clearAuth();

        // 清理 Zustand UI 选择
        selectSession(null);

        // 清理组件本地状态
        setEditingSessionId(null);
        setEditTitle("");
        setCacheStatus("");
        updateMutation.reset();
        deleteMutation.reset();
        cancelRunMutation.reset();

        // 清理旧 Query Cache
        await clearPrivateQueries(oldAuthSessionId);
    }

    // Query: 管理单个查询的数据和生命周期
    const sessionDetailQuery = useQuery({
        queryKey: sessionQueryKeys.detail(
            authSessionId,
            selectedSessionId,
        ),

        queryFn: ({ signal, queryKey }) => {
            // 从 queryKey 获取本次查询的认证周期和 Session ID。请求参数直接来源于缓存身份
            const [, queryAuthSessionId, , queryType, querySessionId] = queryKey;

            if (
                queryType !== "detail" ||
                typeof queryAuthSessionId !== "string" ||
                typeof querySessionId !== "string" ||
                !querySessionId
            ) {
                throw new Error("Session Detail Query Key 无效");
            }

            // 读取最新认证状态，避免使用闭包中的旧 Token。
            const auth = useAuthStore.getState();

            // 检查 Token、认证周期和 Session ID。
            if (!auth.accessToken) {
                throw new Error("用户尚未登录");
            }

            if (auth.authSessionId !== queryAuthSessionId) {
                throw new Error("认证周期已失效");
            }

            // 调用 getSessionDetail() 并传递 AbortSignal。
            return getSessionDetail(
                auth.accessToken,
                querySessionId,
                signal,
            );
        },

        enabled: Boolean(
            accessToken &&
            authSessionId &&
            selectedSessionId,
        ),

        retry: false,
        staleTime: 30_000,
        gcTime: 60_000,
        refetchOnWindowFocus: true,
    });

    const isSessionDetailNotFound =
        sessionDetailQuery.error instanceof ApiError &&
        sessionDetailQuery.error.status === 404;


    // 确认 Session Detail 属于当前 Session
    // 使用 runs.some() 检查 selectedRunId
    const isSelectedRunInSession = Boolean(
        !isSessionDetailNotFound &&
        selectedSessionId &&
        selectedRunId &&
        sessionDetailQuery.data?.sessionId === selectedSessionId &&
        sessionDetailQuery.data.runs.some(
            (run) => run.runId === selectedRunId
        )
    );

    const runDetailQuery = useQuery({
        queryKey: runQueryKeys.detail(
            authSessionId,
            selectedSessionId,
            selectedRunId,
        ),

        queryFn: async ({ signal, queryKey }) => {
            // 解构预期认证周期、Session ID、Run ID
            const [, queryAuthSessionId, , , querySessionId, queryRunId] = queryKey;
            // 读取实时 Auth Store
            const auth = useAuthStore.getState();

            // 检查 Token、认证周期与资源 ID
            if (!auth.accessToken) {
                throw new Error("用户尚未登录");
            }

            if (auth.authSessionId !== queryAuthSessionId) {
                throw new Error("认证周期已失效");
            }
            if (!querySessionId || !queryRunId) {
                throw new Error("AgentRun Detail Query Key 无效")
            }
            // 调用 getRunDetail() 并传递 AbortSignal。
            const result = await getRunDetail(
                auth.accessToken,
                queryRunId,
                signal,
            );
            if (
                result.sessionId !== querySessionId ||
                result.runId !== queryRunId
            ) {
                throw new Error("AgentRun 资源归属不匹配");
            }
            return result;
        },

        enabled: Boolean(
            accessToken &&
            authSessionId &&
            isSelectedRunInSession
        ),

        retry: false,
        staleTime: 30_000,
        gcTime: 60_000,
        refetchOnWindowFocus: true,
    });

    // 使用 useQuery 来管理会话状态
    // 这里使用 useQuery 来自动处理查询状态，如 pending、fetching、error 等
    // 解构 useQuery 返回的对象，获取属性并且 重命名属性名
    const {
        data: sessions = [],
        isPending: sessionsPending,
        isFetching: sessionsFetching,
        isError: sessionsIsError,
        error: sessionsError,
        isStale: sessionsStale,
        dataUpdatedAt,
        refetch: refetchSessions,
    } = useQuery({
        // queryKey 用于唯一标识查询，当 queryKey 变化时，查询将重新执行
        queryKey: sessionQueryKeys.list(authSessionId),

        // 是查询函数，用于获取数据
        queryFn: ({ signal, queryKey }) => {
            const [, queryAuthSessionId] = queryKey;
            // 读取最新认证状态，避免使用闭包中的旧 Token。
            const auth = useAuthStore.getState();

            // 检查 Token、认证周期和 Session ID。
            if (!auth.accessToken) {
                throw new Error("用户尚未登录");
            }

            if (auth.authSessionId !== queryAuthSessionId) {
                throw new Error("认证周期已失效");
            }

            return getSessions(auth.accessToken, signal);
        },
        // enabled 用于控制是否执行查询，未登录时不执行请求
        enabled: Boolean(accessToken && authSessionId),

        // 本节关闭自动重试，便于观察真实错误
        retry: false,
        staleTime: 30_000, // 30 秒内数据保持新鲜
        gcTime: 60_000, // 缓存过期时间，单位毫秒
        refetchOnWindowFocus: true, // 当窗口获得焦点时，重新请求数据
    });

    async function handleLogout() {
        // 防止重复认证操作
        if (loading) return;
        setLoading(true);
        try {
            // 调用并等待 resetAuthSession()
            await resetAuthSession();

            // 更新退出状态
            setStatus("已退出登录");
        } finally {
            setLoading(false);
        }

    }

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (loading) return;

        setLoading(true);
        setStatus("正在登录...");


        const submittedPassword = password;
        setPassword("");

        try {

            await resetAuthSession();
            const result = await login({
                email,
                password: submittedPassword,
            });

            if (
                typeof result.accessToken !== "string" ||
                !result.accessToken
            ) {
                throw new Error("服务端没有返回有效的 Access Token");
            }

            setAccessToken(result.accessToken);
            setStatus("登录成功，正在验证 /auth/me...");

            // 使用真实 JWT 请求受保护资源
            await getCurrentUser(result.accessToken);

            setStatus("登录成功，/auth/me 返回 HTTP 200");
        } catch (error: unknown) {
            await resetAuthSession();
            setStatus(getApiErrorMessage(error));

        } finally {
            setLoading(false);
        }
    }

    function startEditing(session: SessionSummary) {
        if (
            deleteMutation.isPending &&
            deleteMutation.variables?.sessionId === session.sessionId
        ) {
            return;
        }

        setEditingSessionId(session.sessionId);

        setEditTitle(session.title);
    }

    function cancelEditing() {
        setEditingSessionId(null);
        setEditTitle("");
    }

    function handleSave() {
        const title = editTitle.trim();
        const auth = useAuthStore.getState();

        if (!editingSessionId
            || !title || updateMutation.isPending
            || !auth.authSessionId ||
            auth.authSessionId !== authSessionId ||
            (deleteMutation.isPending &&
                deleteMutation.variables?.sessionId === editingSessionId)
        ) return;
        updateMutation.reset();
        updateMutation.mutate({ title, sessionId: editingSessionId, authSessionId: auth.authSessionId });
    }

    const deleteMutation = useMutation({
        mutationFn: (variables: DeleteSessionInput) => {
            const auth = useAuthStore.getState();
            if (!auth.accessToken || !auth.authSessionId) {
                throw new Error("用户尚未登录");
            }
            if (auth.authSessionId !== variables.authSessionId) throw new Error("认证周期已失效");
            return deleteSession(auth.accessToken, variables.sessionId);
        },

        retry: false,

        onSuccess: async (_data, variables) => {
            // 保留原有身份校验

            // 保留原有最新选择判断及 selectSession(null)
            if (!isCurrentAuthSession(variables.authSessionId)) return;
            const selectedSessionId = useAgentUIStore.getState().selectedSessionId;

            if (selectedSessionId === variables.sessionId && isCurrentAuthSession(variables.authSessionId)) {
                selectSession(null);
            }
            const sessionFilters = {
                queryKey: sessionQueryKeys.detail(
                    variables.authSessionId,
                    variables.sessionId,
                ),
                exact: true,
            };

            const runFilters = {
                queryKey: runQueryKeys.bySession(
                    variables.authSessionId,
                    variables.sessionId,
                ),
            };

            await Promise.all([
                queryClient.cancelQueries(sessionFilters),
                // 取消所属 Run 查询
                queryClient.cancelQueries(runFilters),
            ]);

            // 重新校验认证周期
            if (!isCurrentAuthSession(variables.authSessionId)) return;
            queryClient.removeQueries(sessionFilters);

            // 移除所属 Run 缓存
            queryClient.removeQueries(runFilters)

            await refreshPrivateQueries(queryClient, variables.authSessionId, [sessionQueryKeys.list(variables.authSessionId)]);

        },
    });

    function handleDelete(session: SessionSummary): void {
        if (deleteMutation.isPending) return;

        if (!window.confirm("确认要删除？")) return;
        const auth = useAuthStore.getState();

        if (!auth.authSessionId || auth.authSessionId !== authSessionId) return;

        if (
            cancelRunMutation.isPending &&
            cancelRunMutation.variables?.sessionId === session.sessionId
        ) {
            return;
        }

        if (
            updateMutation.isPending &&
            updateMutation.variables?.sessionId === session.sessionId
        ) {
            return;
        }

        deleteMutation.reset();
        deleteMutation.mutate({ sessionId: session.sessionId, authSessionId: auth.authSessionId });

    }


    const updateMutation = useMutation({
        mutationFn: (variables: UpdateSessionInput) => {
            const auth = useAuthStore.getState();
            if (!auth.accessToken || !auth.authSessionId) {
                throw new Error("用户尚未登录");
            }
            if (auth.authSessionId !== variables.authSessionId) {
                throw new Error("认证周期已失效");
            }
            return updateSession(auth.accessToken, variables.sessionId, variables.title);
        },

        retry: false,


        onSuccess: async (_data, variables) => {
            await refreshPrivateQueries(
                queryClient,
                variables.authSessionId,
                [
                    sessionQueryKeys.list(variables.authSessionId),
                    sessionQueryKeys.detail(variables.authSessionId, variables.sessionId),
                ]
            );

            if (!isCurrentAuthSession(variables.authSessionId)) return;
            setEditingSessionId(null);
            setEditTitle("");
        },


    });

    const cancelRunMutation = useMutation({
        mutationFn: (variables: CancelRunInput) => {
            const auth = useAuthStore.getState();
            if (!auth.accessToken || !auth.authSessionId) {
                throw new Error("用户尚未登录");
            }
            if (auth.authSessionId !== variables.authSessionId) {
                throw new Error("认证周期已失效");
            }
            return cancelRun(auth.accessToken, variables.runId);
        },

        retry: false,

        onSuccess: async (result, variables) => {
            // 校验认证周期
            if (!isCurrentAuthSession(variables.authSessionId)) return;
            // 确认 result.runId 和 status 符合预期
            if (result.runId !== variables.runId || result.status !== "cancelled") return;

            const runDetailKey = runQueryKeys.detail(
                variables.authSessionId,
                variables.sessionId,
                variables.runId,
            );

            const sessionDetailKey = sessionQueryKeys.detail(
                variables.authSessionId,
                variables.sessionId,
            );

            await Promise.all([
                queryClient.cancelQueries({
                    queryKey: runDetailKey,
                    exact: true,
                }),
                queryClient.cancelQueries({
                    queryKey: sessionDetailKey,
                    exact: true,
                }),]);

            if (!isCurrentAuthSession(variables.authSessionId)) return;

            queryClient.setQueryData<AgentRunDetail>(
                runDetailKey,
                (oldData) => {
                    if (!oldData) return undefined;
                    return {
                        ...oldData,
                        status: "cancelled"
                    }
                }
            );
            queryClient.setQueryData<SessionDetail>(
                sessionDetailKey,
                (oldData) => {
                    if (!oldData) return undefined;

                    return {
                        ...oldData,

                        runs: oldData.runs.map((run) =>
                            run.runId === variables.runId
                                ? {
                                    ...run,
                                    status: result.status,
                                }
                                : run
                        ),
                    };
                },
            );

            // Promise.all 精确 invalidate 两份缓存
            await Promise.all([
                queryClient.invalidateQueries({
                    queryKey: runDetailKey,
                    exact: true,
                }),
                queryClient.invalidateQueries({
                    queryKey: sessionDetailKey,
                    exact: true,
                }),
            ]);

        },

        onError: async (error, variables) => {
            if (!(error instanceof ApiError)) return;
            if (error.status === 409 || error.status === 404) {
                // 构造原目标 Query Key
                const runDetailKey = runQueryKeys.detail(
                    variables.authSessionId,
                    variables.sessionId,
                    variables.runId,
                );
                const sessionDetailKey = sessionQueryKeys.detail(
                    variables.authSessionId,
                    variables.sessionId,
                );
                await refreshPrivateQueries(queryClient, variables.authSessionId, [runDetailKey, sessionDetailKey]);

            }
        },
    });

    function handleCancelRun() {
        // 1. 读取实时 Auth Store / UI Store，避免使用旧闭包状态。
        const auth = useAuthStore.getState();
        const ui = useAgentUIStore.getState();

        // 2. 必须存在有效认证周期、Session ID 和 Run ID，且认证周期没有变化。
        if (
            !auth.accessToken ||
            !auth.authSessionId ||
            !ui.selectedSessionId ||
            !ui.selectedRunId ||
            auth.authSessionId !== authSessionId
        ) {
            return;
        }

        if (!runDetailQuery.isSuccess) return;

        const { selectedSessionId, selectedRunId } = ui;
        const runDetail = runDetailQuery.data;

        // 3. 当前 Run Detail 必须属于当前选择的 Session/Run。

        if (
            !isSelectedRunInSession ||
            runDetail.sessionId !== selectedSessionId ||
            runDetail.runId !== selectedRunId
        ) {
            return;
        }

        // 4. 只允许取消 pending 状态的 Run。
        if (runDetail.status !== "pending") {
            return;
        }
        if (
            deleteMutation.isPending &&
            deleteMutation.variables?.sessionId === selectedSessionId
        ) {
            return;
        }

        // 5. 防止重复提交取消请求。
        if (cancelRunMutation.isPending) {
            return;
        }

        // 6. 提交不可变的认证周期和资源 ID 快照。
        cancelRunMutation.mutate({
            authSessionId: auth.authSessionId,
            sessionId: selectedSessionId,
            runId: selectedRunId,
        });
    }

    const isRunDetailNotFound =
        runDetailQuery.error instanceof ApiError &&
        runDetailQuery.error.status === 404;

    const isCurrentCancelTarget =
        cancelRunMutation.variables?.authSessionId === authSessionId &&
        cancelRunMutation.variables?.sessionId === selectedSessionId &&
        cancelRunMutation.variables?.runId === selectedRunId;

    return (
        <section>
            <h2>JWT 登录联调</h2>

            <form onSubmit={handleSubmit}>
                <label>
                    邮箱
                    <input
                        type="email"
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        autoComplete="username"
                        required
                    />
                </label>

                <label>
                    密码
                    <input
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        autoComplete="current-password"
                        required
                    />
                </label>

                <button type="submit" disabled={loading}>
                    {loading ? "处理中..." : "登录"}
                </button>

                <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loading || !accessToken}
                >
                    退出登录
                </button>
            </form>

            <p role="status">{status}</p>

            <button
                type="button"
                disabled={!accessToken || sessionsFetching}
                onClick={() => void refetchSessions()}
            >
                {sessionsFetching ? "正在加载..." : "刷新我的会话"}
            </button>

            <button type="button" onClick={inspectSessionCache}>
                查看 Session 缓存
            </button>
            <button
                type="button"
                onClick={inspectAllPrivateCaches}
            >
                查看全部私有缓存
            </button>
            {accessToken && authSessionId && (
                <CreateSessionSmokePanel
                    key={`create-session-${authSessionId}`} // 保证切换登录周期后，表单组件能重新创建
                    authSessionId={authSessionId}
                />
            )}
            {accessToken && authSessionId && (
                <CreateRunSmokePanel
                    key={`create-run-${authSessionId}`}
                    authSessionId={authSessionId}
                />
            )}

            <p>{cacheStatus}</p>

            <p role="status">
                {!accessToken
                    ? "请先登录"
                    : sessionsPending
                        ? "正在加载会话..."
                        : sessionsIsError
                            ? getApiErrorMessage(sessionsError)
                            : `成功加载 ${sessions.length} 个会话`}
            </p>
            {updateMutation.isError && (
                <p role="alert">
                    {getApiErrorMessage(updateMutation.error)}
                </p>
            )}
            {deleteMutation.isError
                && (deleteMutation.error instanceof ApiError && deleteMutation.error.status === 409
                    ? <p>{deleteMutation.error.message}</p> : <p>{getApiErrorMessage(deleteMutation.error)}</p>)
            }

            {accessToken && !sessionsPending && !sessionsIsError && (
                <ul>
                    {sessions.map((session) => (
                        <li key={session.sessionId}>
                            <button
                                type="button"
                                aria-pressed={
                                    selectedSessionId === session.sessionId
                                }
                                disabled={deleteMutation.isPending && deleteMutation.variables?.sessionId === session.sessionId}
                                onClick={() => selectSession(session.sessionId)}
                            >
                                {session.title}（{session.runCount} Runs）
                            </button>
                            <button
                                disabled={
                                    updateMutation.isPending ||
                                    (deleteMutation.isPending &&
                                        deleteMutation.variables?.sessionId === session.sessionId)
                                }
                                type="button"
                                onClick={() => startEditing(session)}
                            >编辑</button>
                            {editingSessionId === session.sessionId && (
                                <>
                                    <input maxLength={100} disabled={updateMutation.isPending} value={editTitle} onChange={(event) => setEditTitle(event.target.value)}></input>
                                    <button
                                        type="button"
                                        disabled={
                                            !editTitle.trim() ||
                                            updateMutation.isPending ||
                                            (deleteMutation.isPending &&
                                                deleteMutation.variables?.sessionId === editingSessionId)
                                        }
                                        onClick={() => handleSave()}
                                    >保存</button>
                                    <button type="button" disabled={updateMutation.isPending} onClick={(() => cancelEditing())}>取消</button>
                                </>
                            )}
                            <button disabled={deleteMutation.isPending ||
                                (updateMutation.isPending &&
                                    updateMutation.variables?.sessionId === session.sessionId) ||
                                (cancelRunMutation.isPending &&
                                    cancelRunMutation.variables?.sessionId === session.sessionId)
                            }
                                type="button" onClick={() => handleDelete(session)}>删除</button>
                        </li>
                    ))}
                </ul>
            )}
            {!accessToken
                ? "请先登录" : selectedSessionId ? (
                    <section>
                        <h3>Session Detail</h3>
                        {sessionDetailQuery.isPending && <p>正在加载详情...</p>}
                        {sessionDetailQuery.isError && (
                            <p role="alert">
                                {getApiErrorMessage(sessionDetailQuery.error)}
                            </p>
                        )}
                        {sessionDetailQuery.data && !isSessionDetailNotFound && (
                            <>
                                <p>
                                    {sessionDetailQuery.data.title}（
                                    {sessionDetailQuery.data.runCount} Runs）
                                </p>
                                {sessionDetailQuery.data.runCount === 0 ? <p>暂无运行记录</p> :
                                    <ul>
                                        {sessionDetailQuery.data.runs.map((run) => (
                                            <li key={run.runId}>
                                                <button type="button" disabled={deleteMutation.isPending &&
                                                    deleteMutation.variables?.sessionId === selectedSessionId}
                                                    aria-pressed={selectedRunId === run.runId} onClick={() => selectRun(run.runId)}>
                                                    <p>Run: {run.runId}</p>
                                                    <p>Question: {run.question}</p>
                                                    <p>Status: {run.status}</p>
                                                </button>
                                            </li>
                                        ))}
                                    </ul>}
                            </>
                        )}
                    </section>
                ) : <p>请选择一个 Session</p>}
            {accessToken && (
                <div>
                    <p>数据状态：{sessionsStale ? "Stale" : "Fresh"}</p>

                    <p>
                        网络状态：
                        {sessionsFetching ? "Fetching" : "Idle"}
                    </p>

                    <p>
                        最近成功更新时间：
                        {dataUpdatedAt
                            ? new Date(dataUpdatedAt).toLocaleTimeString()
                            : "尚未获取"}
                    </p>
                </div>
            )}


            {
                // 未登录、未选择 Session、未选择 Run、Loading、Error 和 Success。
                !accessToken ? "请先登录" :
                    !selectedSessionId ? "请选择一个 Session" :
                        !selectedRunId ? "请选择一个 Run" :
                            isSelectedRunInSession &&
                            (
                                <section>
                                    <p>AgentRun detail</p>
                                    {runDetailQuery.data && !isRunDetailNotFound && (
                                        <>
                                            <p>Run ID: {runDetailQuery.data?.runId}</p>
                                            <p>Session ID: {runDetailQuery.data?.sessionId}</p>
                                            <p>Created At: {runDetailQuery.data?.createdAt}</p>
                                            <p>Question: {runDetailQuery.data?.question}</p>
                                            <p>Status: {runDetailQuery.data?.status}</p>
                                            <button
                                                type="button"
                                                disabled={
                                                    !authSessionId ||
                                                    !isSelectedRunInSession ||
                                                    !runDetailQuery.isSuccess ||
                                                    runDetailQuery.data.status !== "pending" ||
                                                    cancelRunMutation.isPending ||
                                                    (
                                                        deleteMutation.isPending &&
                                                        deleteMutation.variables?.sessionId === selectedSessionId
                                                    )
                                                }
                                                onClick={handleCancelRun}
                                            >
                                                {cancelRunMutation.isPending
                                                    ? "取消中..."
                                                    : "取消 Run"}
                                            </button>
                                        </>
                                    )}
                                    {isCurrentCancelTarget && cancelRunMutation.isSuccess && (
                                        <p role="status">Run 取消成功</p>
                                    )}
                                    {isCurrentCancelTarget && cancelRunMutation.isError && (
                                        <p role="alert">
                                            {
                                                cancelRunMutation.error instanceof ApiError &&
                                                    cancelRunMutation.error.status === 409
                                                    ? cancelRunMutation.error.message
                                                    : getApiErrorMessage(cancelRunMutation.error)
                                            }
                                        </p>
                                    )}
                                    {runDetailQuery.isError && (
                                        <p role="alert">
                                            {getApiErrorMessage(runDetailQuery.error)}
                                        </p>
                                    )}
                                    {
                                        runDetailQuery.isPending && <p>正在加载..</p>
                                    }
                                </section>
                            )
            }


        </section>
    );
}
