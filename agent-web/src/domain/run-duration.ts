import type { AgentRun } from "../types/agent-run";

export type RunDurationResult =
    | {
        status: "available";
        durationMs: number;
        mode: "live" | "final";
        }
    | {
        status: "unavailable";
        reason:
            | "not_started"
            | "end_time_unavailable"
            | "invalid_time";
    };

export function calculateRunDuration(
    run: AgentRun,
    nowMs: number
): RunDurationResult {
    if (run.status === "pending" || !run.startedAt) {
        return {
        status: "unavailable",
        reason: "not_started",
        };
    }

    const startedMs = Date.parse(run.startedAt);

    let endedMs: number;
    let mode: "live" | "final";

    if (run.status === "running") {
        endedMs = nowMs;
        mode = "live";
    } else if (
        run.status === "completed" ||
        run.status === "failed" ||
        run.status === "cancelled"
    ) {
        if (!run.endedAt) {
        return {
            status: "unavailable",
            reason: "end_time_unavailable",
        };
        }

        endedMs = Date.parse(run.endedAt);
        mode = "final";
    } else {
        // paused / interrupted
        return {
        status: "unavailable",
        reason: "end_time_unavailable",
        };
    }

    if (
        !Number.isFinite(startedMs) ||
        !Number.isFinite(endedMs) ||
        endedMs < startedMs
    ) {
        return {
        status: "unavailable",
        reason: "invalid_time",
        };
    }

    return {
        status: "available",
        durationMs: endedMs - startedMs,
        mode,
    };
}
