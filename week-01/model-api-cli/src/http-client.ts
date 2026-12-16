
import { error } from "node:console";
import z from "zod";
import {
    streamReducer,
    initialState,
    type StreamState,
} from "./stream-reducer.js"; 

type SseEvent =
    | { type: "delta"; text: string }
    | { type: "done" }
    | { type: "error"; message: string };

const DeltaSchema = z.object({
    text: z.string(),
});

const ErrorSchema = z.object({
    message: z.string(),
});

// 从缓冲区提取完整 SSE 消息
function extractSseMessages(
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
function parseSseMessage(message: string): SseEvent {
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
        throw new Error('JSON 数据格式错误');
    }

    switch (event) {
        case 'delta':
            const schemaParse = DeltaSchema.safeParse(json);
            if (!schemaParse.success) { throw new Error('delta.text 字段校验失败') }
            return {type: 'delta', ...schemaParse.data }
        case 'done':
            return {type: 'done'}// 应用层SSE。服务端确认模型已成功完成生成。
        case 'error':   
            const errorParse = ErrorSchema.safeParse(json);
            if (!errorParse.success) { throw new Error('error.message 字段校验失败') }
            return {type: 'error', ...errorParse.data}
        default:
            throw new Error('不支持的事件类型')
    }
    
}

// 通过 Fetch API 读取 HTTP 字节流
async function readStream(url: string): Promise<StreamState> {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error('请求失败');
    }

    const reader = response.body?.getReader();
    if (!reader) {
        throw new Error('响应体为空');
    }

    const decoder = new TextDecoder();
    let buffer = '';
    let streamState = streamReducer(initialState, { type: "start" });
    
    const consumeText = (text: string) => {
        buffer += text;
        const { messages, rest } = extractSseMessages(buffer);
        buffer = rest;

        for (const message of messages) {
            const event = parseSseMessage(message);
            switch (event.type) {
            case 'delta':
                streamState = streamReducer(state, { type: 'delta', text: event.text });
                break;
            case 'done':
                streamState = streamReducer(state, { type: 'complete' });
                break;
            case 'error':
                streamState = streamReducer(state, { type: 'fail', message: event.message });
                break;
            }
        }
    };

    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            consumeText(decoder.decode(value, { stream: true }));
        }

        // 先冲刷解码器，再处理末尾事件，再核对终态
        consumeText(decoder.decode());

        if (buffer.length > 0 && state.status === 'streaming') {
            streamState = streamReducer(state, { type: 'fail', message: 'SSE 消息不完整' });
        }
        if (state.status === 'streaming') {
            streamState = streamReducer(state, { type: 'fail', message: 'HTTP 流结束但缺少 done' });
        }
        return state;
    } finally {
        reader.releaseLock();
    }

}


const state = await readStream("http://localhost:3000/stream");

console.log({
    status: state.status,
    textLength: state.text.length,
    error: state.error,
    preview: state.text.slice(0, 100),
});