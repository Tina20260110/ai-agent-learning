import type { AgentRun } from "../types/agent-run";
import type { ToolTimelineEvent } from "../types/tool-timeline";

export type PersistedAgentSnapshotV1 = {
    schemaVersion: 1;
    savedAt: string;
    runs: AgentRun[];
    timeline: ToolTimelineEvent[];
};

export function createSnapshot(
    runs: AgentRun[],
    timeline: ToolTimelineEvent[],
    savedAt: string
): PersistedAgentSnapshotV1 {
    return {
        schemaVersion: 1,
        savedAt,
        runs,
        timeline
    }
}

export function serializeSnapshot(
    snapshot: PersistedAgentSnapshotV1
): string {
    return JSON.stringify(snapshot);
}