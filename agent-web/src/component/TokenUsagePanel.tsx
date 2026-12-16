import { Tag } from "antd";
import type { TokenUsageDisplay } from
    "../presentation/token-usage-display";

type TokenUsagePanelProps = {
    display: TokenUsageDisplay;
};

const tagColors: Record<TokenUsageDisplay["level"], string> = {
    normal: "default",
    warning: "warning",
    error: "error",
};

export function TokenUsagePanel({
    display,
}: TokenUsagePanelProps) {
    return (
        <section aria-label="Token Usage">
        <h4>Token Usage</h4>

        <div>Value: {display.value}</div>

        <Tag color={tagColors[display.level]}>
            {display.description}
        </Tag>
        </section>
    );
}