
import { useState } from "react";
import type { FormEvent } from "react";
import { createSession } from "../api/sessions-api";
import { getApiErrorMessage } from "../api/api-error-message";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { sessionQueryKeys } from "../query/session-query-keys";
import { useAuthStore } from "../store/useAuthStore";

type CreateSessionInput = {
    title: string;
    authSessionId: string;
};
type Props = {
    authSessionId: string;
};


export function CreateSessionSmokePanel({authSessionId}: Props) {
    const [title, setTitle] = useState("");
    const queryClient = useQueryClient();

    function isCurrentAuthSession(
        expectedAuthSessionId: string,
    ): boolean {
        return expectedAuthSessionId === useAuthStore.getState().authSessionId;
    }
    const createMutation = useMutation({
        mutationFn: (variables: CreateSessionInput) => {
            const auth = useAuthStore.getState();
            if (!auth.accessToken || !auth.authSessionId || auth.authSessionId !== variables.authSessionId) throw new Error("认证周期已失效");
            return createSession(auth.accessToken, variables.title)
        },

        // 本节暂不自动重试写入请求
        retry: false,

        onSuccess: async(_data,variables) => {
            if(!isCurrentAuthSession(variables.authSessionId)) return;
            
            // 让当前登录周期的 Session 列表缓存失效
            // 活动中的 Query 会重新获取最新数据
            await queryClient.invalidateQueries({
                queryKey: sessionQueryKeys.list(variables.authSessionId),
                exact: true,
            });
            if(!isCurrentAuthSession(variables.authSessionId)) return;
            setTitle("");
        },
    });

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const auth = useAuthStore.getState();
        
        const newTitle = title.trim();

        if (!newTitle || createMutation.isPending || !auth.authSessionId || auth.authSessionId !== authSessionId) {
            return;
        }
        // 触发创建 Session 请求
        createMutation.mutate({ title: newTitle, authSessionId: auth.authSessionId });
    }

    return (
        <section>
            <h3>创建 Session</h3>

            <form onSubmit={handleSubmit}>
                <label>
                    Session 标题
                    <input
                        value={title}
                        onChange={(event) => setTitle(event.target.value)}
                        disabled={createMutation.isPending}
                        required
                    />
                </label>

                <button
                    type="submit"
                    disabled={createMutation.isPending || !title.trim()}
                >
                    {createMutation.isPending
                        ? "创建中..."
                        : "创建 Session"}
                </button>
            </form>

            {createMutation.isSuccess && (
                <p role="status">
                    创建成功：{createMutation.data.title}
                </p>
            )}

            {createMutation.isError && (
                <p role="alert">
                    {getApiErrorMessage(createMutation.error)}
                </p>
            )}
        </section>
    );
}
