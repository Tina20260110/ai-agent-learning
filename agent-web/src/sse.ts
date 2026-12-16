import z from "zod";

export type SseEvent =
    | { type: "delta"; text: string }
    | { type: "done" }
    | { type: "error"; message: string }
    | {
        type: "tool_start";
        callId: string;
        name: string;
        args: unknown;
        }
    | {
        type: "tool_result";
        callId: string;
        result: unknown;
        }
    | {
        type: "tool_error";
        callId: string;
        message: string;
    };

const DeltaSchema = z.object({
    text: z.string(),
});

const ErrorSchema = z.object({
    message: z.string(),
});

const ToolStartSchema = z.object({
    callId: z.string(),
    name: z.string(),
    args: z.unknown(),
});

const ToolResultSchema = z.object({
    callId: z.string(),
    result: z.unknown(),
})

const ToolErrorSchema = z.object({
    callId: z.string(),
    message: z.string(),
})

// 从缓冲区提取完整 SSE 消息
export function extractSseMessages(
    buffer: string
): {
    messages: string[];
    rest: string;
} {
    const msgArr = buffer.split('\n\n');
    return {
        messages: msgArr.slice(0, -1).filter(Boolean),
        rest: msgArr.at(-1) || '',
    }
}

// 解析并验证事件数据
export function parseSseMessage(message: string): SseEvent {
    const lines: string[] = message.split('\n').filter(Boolean);
    if (lines.length < 2) {
        throw new Error('消息格式错误');
    }
    const eventLine = lines.find((line) =>
        line.startsWith("event:")
    );
    const dataLine = lines.find((line) =>
        line.startsWith("data:")
    );

    const event = eventLine?.slice(6)?.trim()
    const data = dataLine?.slice(5)?.trim();
    if (!event || !data) throw new Error('原始数据错误');

    let json: unknown;
    try {
        json = JSON.parse(data);
    } catch (error) {
        throw error instanceof Error ? error : new Error('JSON 数据格式错误'); 
    }

    switch (event) {
        case 'delta':{
            const schemaParse = DeltaSchema.safeParse(json);
            if (!schemaParse.success) { throw new Error('delta.text 字段校验失败') }
            return {type: 'delta', ...schemaParse.data }
        }
        case 'done':
            return {type: 'done'}// 应用层SSE。服务端确认模型已成功完成生成。
        case 'error': {
            const errorParse = ErrorSchema.safeParse(json);
            if (!errorParse.success) { throw new Error('error.message 字段校验失败') }
            return {type: 'error', ...errorParse.data}
        }
        case 'tool_start': {
            const toolStartParse = ToolStartSchema.safeParse(json);
            if (!toolStartParse.success) { throw new Error('tool_start data校验失败')}
            return {type: 'tool_start', ...toolStartParse.data}
        }
        case 'tool_result': {
            const toolResultParse = ToolResultSchema.safeParse(json);
            if (!toolResultParse.success) { throw new Error('tool_result data校验失败')}
            return {type: 'tool_result', ...toolResultParse.data}
        }
        case 'tool_error': {
            const toolErrorParse = ToolErrorSchema.safeParse(json);
            if (!toolErrorParse.success) {throw new Error('tool_error data校验失败')}
            return {type: 'tool_error', ...toolErrorParse.data}
        }
        default:
            throw new Error('不支持的事件类型')
    }
    
}

