
import { create } from "zustand";

type AgentUIState = {
    selectedRunId: string | null;
    selectedSessionId: string | null;

    selectRun: (runId: string | null) => void;
    selectSession: (sessionId: string | null) => void;
};

export const useAgentUIStore =
    create<AgentUIState>()((set) => ({
        selectedRunId: null,
        selectedSessionId: null,

        selectRun: (runId) => {
            set({ selectedRunId: runId });
        },

        selectSession: (sessionId) => {
            set({ selectedSessionId: sessionId, selectedRunId: null });
        },
    }));
