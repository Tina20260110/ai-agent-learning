import type { AgentRun } from "./types/agent-run";
import type { AgentRunAction } from "./agent-run-reducer";
import { agentRunReducer } from "./agent-run-reducer";

export type RunHistoryAction =
    | {
        type: "add";
        run: AgentRun;
        }
    | {
        type: "runAction";
        runId: string;
        action: AgentRunAction;
    };

// 独立 runHistoryReducer 函数
// 因此：
// - 单元测试不依赖 Zustand。
// - 业务状态转换规则集中管理。
// - 将来更换状态管理工具，可以继续复用 Reducer。
// 这体现了一个重要的架构原则：业务规则与状态存储机制解耦。
export function runHistoryReducer(
    state: AgentRun[],
    action: RunHistoryAction
): AgentRun[] {
    switch (action.type) {
        case "add":{
            const runItem = state.find((item) => item.runId === action.run.runId);
            if (runItem) return state
            return [
                ...state,
                action.run
            ]
        }

        case "runAction": {
            const runIndex = state.findIndex(
                (run) => run.runId === action.runId
            );

            if (runIndex === -1) return state;

            const currentRun = state[runIndex];
            if (!currentRun) return state;

            const nextRun = agentRunReducer(
                currentRun,
                action.action
            );

            if (nextRun === currentRun) return state;

            return [
                ...state.slice(0, runIndex),
                nextRun,
                ...state.slice(runIndex + 1),
            ];
        }

        default:
        return state;
    }
}