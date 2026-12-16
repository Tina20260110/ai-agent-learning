import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { RunDurationCard } from "./RunDurationCard";

describe("RunDurationCard", () => {
    it("prompts the user to select an AgentRun when duration is null", () => {
        const markup = renderToStaticMarkup(<RunDurationCard duration={null} />);

        expect(markup).toContain("请选择 AgentRun");
    });

    it("renders N/A with a Chinese reason when duration is unavailable", () => {
        const markup = renderToStaticMarkup(
            <RunDurationCard
                duration={{
                    status: "unavailable",
                    reason: "not_started",
                }}
            />,
        );

        expect(markup).toContain("N/A");
        expect(markup).toContain("尚未开始");
    });

    it("renders live duration in seconds with two decimal places", () => {
        const markup = renderToStaticMarkup(
            <RunDurationCard
                duration={{
                    status: "available",
                    durationMs: 2500,
                    mode: "live",
                }}
            />,
        );

        expect(markup).toContain("实时耗时：2.50 秒");
    });

    it("renders final duration in seconds with two decimal places", () => {
        const markup = renderToStaticMarkup(
            <RunDurationCard
                duration={{
                    status: "available",
                    durationMs: 3500,
                    mode: "final",
                }}
            />,
        );

        expect(markup).toContain("最终耗时：3.50 秒");
    });
});
