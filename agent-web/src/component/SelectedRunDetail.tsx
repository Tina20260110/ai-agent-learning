import { Button } from "antd";
import { useRunDuration } from "../hooks/use-run-duration";
import { useAgentRunStore } from "../store/useAgentRunStore";
import { useAgentUIStore } from "../store/useAgentUIStore";
import type { AgentRun } from "../types/agent-run";
import type { ToolTimelineEvent } from "../types/tool-timeline";
import ToolExecutionTimeline from "./ToolExecutionTimeline";
import { RunDurationCard } from "./RunDurationCard";
import { ToolMetricsPanel } from "./ToolMetricsPanel";
import { TokenUsagePanel } from "./TokenUsagePanel";
import type { TokenUsageDisplay } from "../presentation/token-usage-display";

const tokenUsageDisplay: TokenUsageDisplay = {
        value: "N/A",
        description: "尚未接入 Token Usage 数据源",
        level: "warning",
};

type SelectedRunDetailProps = {
    // runs: AgentRun[];
    events: ToolTimelineEvent[];
    onEditRun: (run: AgentRun) => void;
};

export default function SelectedRunDetail(props: SelectedRunDetailProps) {
    
    const { events, onEditRun } = props;
    const selectedRunId = useAgentUIStore(
        (state) => state.selectedRunId
    );

    const selectedRun = useAgentRunStore(
        (state) =>
            state.runs.find(
            (run) => run.runId === selectedRunId // 订阅被选中的那条数据。
    )
);

    // Hook 必须在组件顶层调用，不能写在 JSX 的表达式里
    const duration = useRunDuration(selectedRun || null);
    

    return (
    selectedRunId ? 
    selectedRun? (
        <div>
            <section>
                <h3>Selected Run Detail</h3>
                <div>Question: {selectedRun.question}</div>
                <div>Status: {selectedRun.status}</div>
                <div>Created At: {selectedRun.createdAt}</div>
                <ToolExecutionTimeline runId={selectedRunId} events={events} />
                <Button onClick={() => onEditRun(selectedRun)}>编辑并重新运行</Button>
            </section>
            <section>
                <RunDurationCard duration={duration} />
                <ToolMetricsPanel run={selectedRun} timeline={events} />
                <TokenUsagePanel display={tokenUsageDisplay} />
            </section>

        </div>
        
    ) : <div>运行记录不存在</div>
    :<div>请选择一次运行</div>
    )
}