import type {
    PersistedAgentSnapshotV1
} from "./agent-snapshot";

export type SnapshotConsistencyIssue =
    | {
        type: "orphan_event"; // 孤立事件
        eventId: string;
        runId: string;
        }
    | {
        type: "duplicate_run_id"; // 重复 runId
        runId: string;
    }| {
        type: "duplicate_event_id";
        eventId: string;
        }
    | {
        type: "duplicate_sequence";
        runId: string;
        sequence: number;
    };



// 发现跨记录一致性问题
export function checkSnapshotConsistency(
    snapshot: PersistedAgentSnapshotV1
): SnapshotConsistencyIssue[] {
    const issues: SnapshotConsistencyIssue[] = [];

    // 遍历 runs，检查是否有重复 runId
    const runIdsSet = new Set<string>();
    for (const run of snapshot.runs) {
        if (runIdsSet.has(run.runId)) {
            issues.push({ type: "duplicate_run_id", runId: run.runId });
        } else {
            runIdsSet.add(run.runId);
        }
    }

    const eventIdsSet = new Set<string>();
    const sequencesByRun = new Map<string, Set<number>>();
    // 遍历 timeline，检查是否有孤立事件
    for (const event of snapshot.timeline) {
        if (!runIdsSet.has(event.runId)) {
            issues.push({ type: "orphan_event", eventId: event.eventId, runId: event.runId });
        }
        if (eventIdsSet.has(event.eventId)) {
            issues.push({ type: "duplicate_event_id", eventId: event.eventId });
        } else {
            eventIdsSet.add(event.eventId);
        }
        let sequences = sequencesByRun.get(event.runId);

        if (!sequences) {
            sequences = new Set<number>();
            sequencesByRun.set(event.runId, sequences);
        }

        if (sequences.has(event.sequence)) {
            issues.push({
                type: "duplicate_sequence",
                runId: event.runId,
                sequence: event.sequence,
            });
        } else {
            sequences.add(event.sequence);
        }
    }

    return issues;
}



