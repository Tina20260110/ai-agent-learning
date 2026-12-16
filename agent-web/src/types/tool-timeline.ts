export type ToolTimelineEvent =
    | {
        type: "tool_start";
        // TODO：公共字段
        eventId: string;
        runId: string;
        callId: string;
        sequence: number;
        timestamp: string;
        name: string;
        args: unknown;
        }
    | {
        type: "tool_result";
        // TODO：公共字段
        eventId: string;
        runId: string;
        callId: string;
        sequence: number;
        timestamp: string;
        result: unknown;
        }
    | {
        type: "tool_error";
        // TODO：公共字段
        eventId: string;
        runId: string;
        callId: string;
        sequence: number;
        timestamp: string;
        message: string;
        };

// const runId = crypto.randomUUID();
// const testArr: ToolTimelineEvent[]= [
//     {
//         type: 'tool_start',
//         eventId: crypto.randomUUID(),
//         runId,
//         callId: 'call-001',
//         sequence: 1,
//         timestamp: new Date().toISOString(),
//         name: 'get_task_status',
//         args: { taskId: 'TASK-001' },
//     },
//     {
//         type: 'tool_start',
//         eventId: crypto.randomUUID(),   
//         runId,
//         callId: 'call-002',
//         sequence: 2,
//         timestamp: new Date().toISOString(),
//         name: 'get_task_status',
//         args: { taskId: 'TASK-002' },
//     },
//     {
//         type: 'tool_result',
//         eventId: crypto.randomUUID(),
//         runId,
//         callId: 'call-001',
//         sequence: 3,
//         timestamp: new Date().toISOString(),
//         result: { status: 'completed' },
//     },
//     {
//         type: 'tool_error',
//         eventId: crypto.randomUUID(),
//         runId,
//         callId: 'call-002',
//         sequence: 4,
//         timestamp: new Date().toISOString(),
//         message: '工具执行错误',
//     },
// ]
