import type { RunDurationResult } from
    "../domain/run-duration";

type RunDurationCardProps = {
    duration: RunDurationResult | null;
};
const durationReasonLabels = {
    not_started: "尚未开始",
    end_time_unavailable: "暂无可用的结束时间",
    invalid_time: "时间数据异常",
} as const;

export function RunDurationCard({
    duration,
}: RunDurationCardProps) {
    if (duration === null) {
        return <p>请选择 AgentRun</p>;
    }

    if (duration.status === "unavailable") {
        return <p>N/A: {durationReasonLabels[duration.reason]}</p>;
    }

    const durationSec = duration.durationMs / 1000;

    if (duration.mode === "live") {
        return <p>实时耗时：{durationSec.toFixed(2)} 秒</p>;
    }
    return <p>最终耗时：{durationSec.toFixed(2)} 秒</p>;
}
