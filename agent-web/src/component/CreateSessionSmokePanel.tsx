
import { useState } from "react";
import type { FormEvent } from "react";
import { createSession } from "../api/sessions-api";
import { getApiErrorMessage } from "../api/api-error-message";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { sessionQueryKeys } from "../query/session-query-keys";

type Props = {
    accessToken: string;
    authSessionId: string;
};

export function CreateSessionSmokePanel({ accessToken, authSessionId }: Props) {
    const [title, setTitle] = useState("");
    const queryClient = useQueryClient();

    const createMutation = useMutation({
        mutationFn: (newTitle: string) =>
            createSession(accessToken, newTitle),

        // 本节暂不自动重试写入请求
        retry: false,

        onSuccess: async() => {
            // 让当前登录周期的 Session 列表缓存失效
            // 活动中的 Query 会重新获取最新数据
            await queryClient.invalidateQueries({
                queryKey: sessionQueryKeys.list(authSessionId),
                exact: true,
            });

            setTitle("");
        },
    });

    function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const newTitle = title.trim();

        if (!newTitle || createMutation.isPending) {
            return;
        }
        // 触发创建 Session 请求
        createMutation.mutate(newTitle);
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
