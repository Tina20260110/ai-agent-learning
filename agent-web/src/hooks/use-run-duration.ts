import { useEffect, useMemo, useState } from "react";

import type { AgentRun } from "../types/agent-run";
import {
    calculateRunDuration,
    type RunDurationResult,
} from "../domain/run-duration";

export function useRunDuration(
    run: AgentRun | null
): RunDurationResult | null {
    const [nowMs, setNowMs] = useState(() => Date.now());

    useEffect(() => {
        
        if (run?.status !== "running")  return;
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setNowMs(Date.now());
        const intervalId = setInterval(() => {
            setNowMs(Date.now());
        }, 1000);
        
        
        return () => clearInterval(intervalId);

    }, [run?.runId, run?.status]);

  // TODO 2:
  // 使用 useMemo 调用 calculateRunDuration()
  // run 不存在时返回 null
    return useMemo(() => {
        if (run === null)  return null;
        return calculateRunDuration(run, nowMs);
    }, [run, nowMs]);

}