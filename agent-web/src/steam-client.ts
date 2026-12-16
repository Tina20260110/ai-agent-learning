import {
    extractSseMessages,
    parseSseMessage,
    type SseEvent,
} from "./sse.ts";


type TerminalEvent = "done" | "error" | null;

// 要求：
// 1. 使用 fetch(url) 请求 HTTP SSE。
// 2. 使用 ReadableStream + TextDecoder 读取数据。
// 3. 使用 extractSseMessages() 和 parseSseMessage() 解析事件。
// 4. 每解析出一条完整事件，立即调用 onEvent(event)。
// 5. 继续区分 HTTP 连接结束与 SSE done 事件；没有收到 done 不能当成成功。
// 6. 使用 finally 释放 Reader 锁。
export async function readSseStream(
    url: string,
    message: string,
    onEvent: (event: SseEvent) => void,
    signal?: AbortSignal
): Promise<void> {
    // 由你独立实现
    const response = await fetch(url, {signal,method:'POST',body:JSON.stringify({message}),headers:{'Content-Type': 'application/json'}});
    if (!response.ok) {
        throw new Error('请求失败');
    }

    const reader = response.body?.getReader();
    if (!reader) {
        throw new Error('响应体为空');
    }


    const decoder = new TextDecoder();
    let buffer = '';

    let terminalEvent: TerminalEvent = null;

    const consumeText = (text: string) => {
        buffer += text;
        const { messages, rest } = extractSseMessages(buffer);
        buffer = rest;

        for(const message of messages) {
            const event = parseSseMessage(message);
            if (event.type === 'error'){
                terminalEvent = 'error'
            } 
            if (event.type === 'done') {
                terminalEvent = 'done'
            } 
            onEvent(event);
            if (terminalEvent!== null) break;
        }
    };
    
    //     SSE done 告诉前端 Agent 正常完成。
    // reader.read() 的 done: true 告诉前端 HTTP 响应流结束。

    let reachedEof = false;
    try {
        // 收到 done 或 error，就代表当前 Agent 请求的应用层处理已经结束，不必继续等待 HTTP EOF。
        while (terminalEvent === null) {
            const { done, value } = await reader.read();
            
            if (done) {
                // HTTP EOF 正常结束响应流
                reachedEof = true;
                break;
            }
            consumeText(decoder.decode(value, { stream: true }));
        }

        if (reachedEof && terminalEvent === null) {
            consumeText(decoder.decode());
        }

        if (terminalEvent === null) {
            throw new Error("HTTP 流结束，但未收到终止事件");
        }
    } finally {
        // 如果因为 terminalEvent 提前退出，那么当前 Reader 可能仍然持有未消费完的响应流。
        if (!reachedEof) {
            try {
                // 对尚未自然结束的 Reader 调用 reader.cancel()，
                await reader.cancel();
            } catch {
            // 清理失败不应覆盖原始请求异常
            }
        }
        // 释放锁
        reader.releaseLock();
    }
}