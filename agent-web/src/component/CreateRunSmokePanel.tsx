import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuthStore } from "../store/useAuthStore";
import { useAgentUIStore } from "../store/useAgentUIStore";
import { useState, type FormEvent } from "react";
import { getApiErrorMessage } from "../api/api-error-message";
import { createRun } from "../api/runs-api";
import { sessionQueryKeys } from "../query/session-query-keys";
import { isCurrentAuthSession } from "../utils/utils";

type Props = {
    authSessionId: string;
};
type CreateRunInput = {
    question: string;
    authSessionId: string;
    selectionRevision: number;
};


export function CreateRunSmokePanel({ authSessionId }: Props) {
    const [question, setQuestion] = useState("");

    const queryClient = useQueryClient();

    const selectSessionAndRun = useAgentUIStore((state) => state.selectSessionAndRun);

    function handleSubmit(
        event: FormEvent<HTMLFormElement>,
    ) {
        event.preventDefault();
        const auth = useAuthStore.getState();
        const uiStore = useAgentUIStore.getState();
        const newQuestion = question.trim();

        if (!newQuestion || createRunMutation.isPending || !auth.authSessionId || auth.authSessionId !== authSessionId) {
            return;
        }
        // 触发创建 Session 请求
        createRunMutation.mutate({ question: newQuestion, authSessionId: auth.authSessionId, selectionRevision: uiStore.selectionRevision });
    }

    const createRunMutation = useMutation({
        mutationFn: (variables: CreateRunInput) => {
            const auth = useAuthStore.getState();
            if (!auth.accessToken || !auth.authSessionId || auth.authSessionId !== variables.authSessionId) throw new Error("认证周期已失效");

            return createRun(auth.accessToken, variables.question);
        },

        retry: false,

        onSuccess: async (result, variables) => {
            if (!isCurrentAuthSession(variables.authSessionId)) return;

            const listFilters = {
                queryKey: sessionQueryKeys.list(
                    variables.authSessionId,
                ),
                exact: true,
            };
            await queryClient.cancelQueries(listFilters);
            if (!isCurrentAuthSession(variables.authSessionId)) return;
            await queryClient.invalidateQueries(listFilters);
            if (!isCurrentAuthSession(variables.authSessionId)) return;
            const uiStore = useAgentUIStore.getState();
            if (uiStore.selectionRevision === variables.selectionRevision) {
                selectSessionAndRun(result.sessionId, result.runId);
            }
            setQuestion("");
        },
    });
    return (
        <section>
            <h3>创建 AgentRun</h3>

            <form onSubmit={handleSubmit}>
                <label>
                    Run Question
                    <input
                        value={question}
                        onChange={(event) => setQuestion(event.target.value)}
                        disabled={createRunMutation.isPending}
                        required
                    />
                </label>

                <button
                    type="submit"
                    disabled={createRunMutation.isPending || !question.trim()}
                >
                    {createRunMutation.isPending
                        ? "创建中..."
                        : "创建"}
                </button>
            </form>

            {createRunMutation.isSuccess && (
                <p role="status">
                    创建成功：{createRunMutation.data.question}
                </p>
            )}

            {createRunMutation.isError && (
                <p role="alert">
                    {getApiErrorMessage(createRunMutation.error)}
                </p>
            )}
        </section>
    );
}
