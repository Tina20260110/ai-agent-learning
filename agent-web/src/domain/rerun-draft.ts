import type { AgentRun } from "../types/agent-run";

export type RerunDraft = {
    sourceRunId: string; // 这次编辑来自哪一条历史 Run
    sessionId: string; // 保留原来的会话归属
    question: string;
};

export type PrepareRerunDraftResult =
| {
    ok: true;
    draft: RerunDraft;
    }
| {
    ok: false;
    error: "empty_question";
    };



    
    
// 验证并准备输入
export function prepareRerunDraft(
    sourceRun: AgentRun,
    editedQuestion: string
): PrepareRerunDraftResult {
    const question = editedQuestion.trim();

    if (!question) {
        return {
        ok: false,
        error: "empty_question",
        };
    }

    return {
        ok: true,
        draft: {
            sourceRunId: sourceRun.runId,
            sessionId: sourceRun.sessionId,
            question,
        },
    };
}


export function createRerunAgentRun(
    draft: RerunDraft,
    newRunId: string,
    createdAt: string
): AgentRun {
    return {
        runId: newRunId,
        sessionId: draft.sessionId,
        question: draft.question,
        status: "pending",
        createdAt,
        toolCalls: [],
    }
}
