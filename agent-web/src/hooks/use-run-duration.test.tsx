// @vitest-environment jsdom

import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AgentRun } from "../types/agent-run";
import { useRunDuration } from "./use-run-duration";

const now = "2026-11-17T10:00:00.000Z";

function createRun(
    overrides: Partial<AgentRun> = {},
): AgentRun {
    return {
        runId: "run-001",
        sessionId: "session-001",
        question: "测试问题",
        status: "running",
        createdAt: now,
        startedAt: now,
        toolCalls: [],
        ...overrides,
    };
}

describe("useRunDuration", () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date(now));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it("increases a running duration by 1000ms every second", () => {
        const { result, unmount } = renderHook(() =>
            useRunDuration(createRun()),
        );

        expect(result.current).toMatchObject({
            status: "available",
            durationMs: 0,
            mode: "live",
        });

        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(result.current).toMatchObject({ durationMs: 1000 });

        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(result.current).toMatchObject({ durationMs: 2000 });
        unmount();
    });

    it("uses endedAt for a completed run and does not update in real time", () => {
        const { result, unmount } = renderHook(() =>
            useRunDuration(
                createRun({
                    status: "completed",
                    endedAt: "2026-11-17T10:00:03.500Z",
                }),
            ),
        );

        expect(result.current).toEqual({
            status: "available",
            durationMs: 3500,
            mode: "final",
        });
        expect(vi.getTimerCount()).toBe(0);

        act(() => {
            vi.advanceTimersByTime(5000);
        });

        expect(result.current).toEqual({
            status: "available",
            durationMs: 3500,
            mode: "final",
        });
        unmount();
    });

    it("returns unavailable for an interrupted run without starting a timer", () => {
        const { result, unmount } = renderHook(() =>
            useRunDuration(
                createRun({
                    status: "interrupted",
                }),
            ),
        );

        expect(result.current).toEqual({
            status: "unavailable",
            reason: "end_time_unavailable",
        });
        expect(vi.getTimerCount()).toBe(0);
        unmount();
    });

    it("cleans up the old timer and uses the new Run's time base", () => {
        const firstRun = createRun();
        const secondRun = createRun({
            runId: "run-002",
            startedAt: "2026-11-17T10:00:08.000Z",
        });

        const { result, rerender, unmount } = renderHook(
            ({ run }: { run: AgentRun }) => useRunDuration(run),
            { initialProps: { run: firstRun } },
        );

        act(() => {
            vi.advanceTimersByTime(1000);
        });
        expect(result.current).toMatchObject({ durationMs: 1000 });

        act(() => {
            vi.setSystemTime(new Date("2026-11-17T10:00:10.000Z"));
            rerender({ run: secondRun });
        });

        expect(result.current).toMatchObject({
            status: "available",
            durationMs: 2000,
            mode: "live",
        });
        expect(vi.getTimerCount()).toBe(1);

        act(() => {
            vi.advanceTimersByTime(1000);
        });

        expect(result.current).toMatchObject({ durationMs: 3000 });
        expect(vi.getTimerCount()).toBe(1);
        unmount();
    });

    it("clears the interval when unmounted", () => {
        const { unmount } = renderHook(() =>
            useRunDuration(createRun()),
        );

        expect(vi.getTimerCount()).toBe(1);

        unmount();

        expect(vi.getTimerCount()).toBe(0);
    });
});
