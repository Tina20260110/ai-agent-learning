import type { ToolTimelineEvent } from "../types/tool-timeline";

type ToolExecutionTimelineProps = {
    runId: string;
    events: ToolTimelineEvent[];
};

export default function ToolExecutionTimeline({
    runId,
    events,
}: ToolExecutionTimelineProps) {

// const runEvents = useMemo(() => {
//   return events
//     .filter((event) => event.runId === runId)
//     .sort((a, b) => a.sequence - b.sequence);
// }, [events, runId]);
  // TODO 1：筛选出属于 runId 的事件
    const runEvents = events.filter((event) => event.runId === runId);

  // TODO 2：按照 sequence 从小到大排序
    runEvents.sort((a, b)=> a.sequence - b.sequence);

    function buildToolNameMap(
    events: ToolTimelineEvent[]
    ): Map<string, string> {
        const map = new Map<string,string>();
        events.forEach((event) => {
            if (event.type === 'tool_start'){
                map.set(event.callId, event.name);
            }
        })
        return map;
    }
    const toolNameMap = buildToolNameMap(runEvents);

    function getEventTitle(event: ToolTimelineEvent , toolNameMap:Map<string,string>): string {
        const toolName = toolNameMap.get(event.callId) ?? event.callId;
        switch (event.type) {
            case "tool_start":
            return `${toolName} Started`;
            case "tool_result":
            return `${toolName} Succeeded`;
            case "tool_error":
            return  `${toolName} Failed`;
        }
    }
  // TODO 3：渲染事件列表
    return(
        <section aria-label="Tool Execution Timeline">
            <h4>Tool Execution Timeline</h4>
            {
                runEvents.length === 0 ? (<p>暂无工具执行记录</p>) : (
                <ol>
                    {runEvents.map((event: ToolTimelineEvent) => {
                        return <li key={event.eventId}>
                            <h5> {getEventTitle(event,toolNameMap)}</h5>
                            <div>Time: {new Date(event.timestamp).toLocaleString()}</div>
                            <div>Sequence: {event.sequence}</div>
                            <div>CallID: {event.callId}</div>
                            {event.type === "tool_error" && <div>{event.message}</div>}
                        </li>
                    })}
                </ol>
                )
            }
        </section>
    )  

}