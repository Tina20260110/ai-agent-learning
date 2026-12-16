import { create } from "zustand";
import type { AgentRun } from "../types/agent-run";
import { runHistoryReducer, } from "../run-history-reducer";
import type { RunHistoryAction, } from "../run-history-reducer";

type AgentRunStore = {
    runs: AgentRun[];
    dispatchRun: (action: RunHistoryAction) => void;
    hydrateRuns: (runs: AgentRun[]) => void;
};

export const useAgentRunStore =
    create<AgentRunStore>()((set) => ({
        runs: [],

        dispatchRun: (action) => {
            set((state) => {
                const nextRuns = runHistoryReducer(state.runs, action);
                // 比较的是数组引用，而不是数组内容
                if (nextRuns === state.runs) return state;

                return { runs: nextRuns };
            });
        },
        hydrateRuns: (runs) => { // 只负责应用数据，只有上层确认 HydrationPlan 为 ready 才应调用它
            set(() => {
                return { runs }
            })
        }
    }));
