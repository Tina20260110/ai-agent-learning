
import { create } from "zustand";

type AgentUIState = {
    selectedRunId: string | null;
    selectedSessionId: string | null;
    selectionRevision: number;

    selectRun: (runId: string | null) => void;
    selectSession: (sessionId: string | null) => void;
    selectSessionAndRun:(sessionId: string, runId: string) => void;
};

export const useAgentUIStore =
    create<AgentUIState>()((set) => ({
        selectedRunId: null,
        selectedSessionId: null,
        selectionRevision: 0,

        selectRun: (runId) => {
            set({ selectedRunId: runId });
        },

        selectSession: (sessionId) => {
            set({ selectedSessionId: sessionId, selectedRunId: null });
        },
        selectSessionAndRun: (
            sessionId: string,
            runId: string,
        ) => set((state) => ({
            selectedSessionId: sessionId,
            selectedRunId: runId,
            selectionRevision: state.selectionRevision + 1,
        }))
    }))
