import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TokenUsagePanel } from "./TokenUsagePanel";
import type { TokenUsageDisplay } from "../presentation/token-usage-display";

function renderPanel(display: TokenUsageDisplay) {
    return renderToStaticMarkup(<TokenUsagePanel display={display} />);
}

describe("TokenUsagePanel", () => {
    it("renders N/A and the unavailable message when Usage is unavailable", () => {
        const markup = renderPanel({
            value: "N/A",
            description: "尚未接入 Token Usage 数据源",
            level: "warning",
        });

        expect(markup).toContain("Value: N/A");
        expect(markup).toContain("尚未接入 Token Usage 数据源");
    });

    it("renders the formatted total and complete status for complete Usage", () => {
        const markup = renderPanel({
            value: "1,500",
            description: "统计完整",
            level: "normal",
        });

        expect(markup).toContain("Value: 1,500");
        expect(markup).toContain("统计完整");
    });

    it("renders the anomaly description with an error-level tag for inconsistent Usage", () => {
        const markup = renderPanel({
            value: "1,500",
            description: "数据异常：已收到 3 次调用的 Usage，预期 2 次",
            level: "error",
        });

        expect(markup).toContain("数据异常：已收到 3 次调用的 Usage，预期 2 次");
        expect(markup).toContain("ant-tag-error");
    });
});
