import { useAgentRunStore } from "../store/useAgentRunStore";
import { useAgentUIStore } from "../store/useAgentUIStore";
import { memo } from "react";

export default memo(function RunHistoryList() {
    console.count("RunHistoryList render");

    const runs = useAgentRunStore((state) => state.runs);

    const selectedRunId = useAgentUIStore(
        (state) => state.selectedRunId
    );

    const selectRun = useAgentUIStore(
        (state) => state.selectRun
    );
    return (
        <section>
            <h3>Agent Run History</h3>
            {runs.map((run) => (
                <button
                    type="button"
                    key={run.runId}
                    onClick={() => selectRun(run.runId)}
                    aria-pressed={selectedRunId === run.runId}
                    style={{
                    display: "block",
                    width: "100%",
                    textAlign: "left",
                    border:
                        selectedRunId === run.runId
                        ? "2px solid #1677ff"
                        : "1px solid #ddd",
                    }}
                >
                    <strong>{run.question}</strong>
                    <div>Status: {run.status}</div>
                </button>
            ))}
        </section>
    );
})
