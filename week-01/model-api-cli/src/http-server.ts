import { createServer, IncomingMessage } from "node:http";
import OpenAI from "openai";
import 'dotenv/config';
import { setTimeout as delay } from "node:timers/promises";
import { getTaskStatus, TaskStatusSchema, tools } from "./agent.js";
import z from "zod";
// sse 事件格式
// event: delta
// data: {"text":"React "}

// event: delta
// data: {"text":"Fiber "}

// event: done
// data: {}
const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
if (!apiKey) throw new Error("DEEPSEEK_API_KEY 未设置");
const client = new OpenAI({
    apiKey,
    baseURL: "https://api.deepseek.com",
});

// [x] 1. 在每个 /stream 请求处理函数内部创建 AbortController。
// [x] 2. 监听 res 的 close 事件。
// [x] 3. 如果 HTTP 响应尚未正常结束就关闭，调用 controller.abort()。
// [x] 4. 将 controller.signal 传给 client.responses.create()。
// 5. 在 catch 中区分主动取消与真正的模型错误。
// 6. 如果连接已经关闭，不再尝试发送 SSE error 事件。
// 7. 在 finally 中清理事件监听，并安全结束尚未结束的 HTTP 响应。

const server = createServer(async (req, res) => {
    if (req.method !== "GET" || req.url !== "/stream") {
        res.writeHead(404);
        res.end("Not Found");
        return;
    }

    res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
    });

    // HTTP 响应头已经设置完成

    const sendSse = (event: string, data: unknown) => {
        if (res.destroyed || res.writableEnded) {
            return;
        }

        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
    };

    const controller = new AbortController();
    const handleClose = () => {
        // 正常执行 res.end() 后也会触发 close，排除非用户取消 
        if (!res.writableEnded) {
            console.log("客户端连接提前关闭，取消 DeepSeek 请求");
            controller.abort();
        }
    };
    res.on("close", handleClose);

    

    try {
        const userQuestion = "请查询任务 T-001 的状态";
        const response = await client.responses.create({
            model: "deepseek-flash",
            input: userQuestion,
            tools,
            tool_choice: "required",
            reasoning: { effort: "none" },
        }, {
            signal: controller.signal // 当服务端 执行 controller.abort() 后，传递信息给 SDK
        });

        const calls = response.output.filter(
            (item) => item.type === "function_call"
        );
        if (calls.length === 0) {
            throw new Error("模型未返回预期的工具调用");
        }

        const toolOutputs: Array<{
            type: "function_call_output";
            call_id: string;
            output: string;
        }> = [];

        for (const call of calls) {
        
            // 1. 检查工具名称
            if (call.name !== "get_task_status") {
                throw new Error(`不支持的工具: ${call.name}`);
            }

            // 2. JSON.parse
            let args: unknown;

            try {
                // TODO：解析 call.arguments
                args =  JSON.parse(call.arguments)
            } catch {
                throw new Error("工具参数不是合法 JSON");
            }

            // 3. Zod 校验
            const parsed = TaskStatusSchema.safeParse(args);

            if (!parsed.success) {
                throw new Error("工具参数校验失败");
            }

            // 4. 发送工具开始事件
            sendSse("tool_start", {
                callId: call.call_id,
                name: call.name,
                args: parsed.data,
            });

            await delay(3000, undefined, {
                signal: controller.signal,
            });
            try {
                // 5. 执行真实工具
                const status = getTaskStatus(parsed.data.taskId);

                // 6. 发送工具执行结果
                sendSse("tool_result", {
                    callId: call.call_id,
                    result: {
                        taskId: parsed.data.taskId,
                        status,
                    },
                });

                toolOutputs.push({
                    type: "function_call_output",
                    call_id: call.call_id,
                    output: JSON.stringify({
                        taskId: parsed.data.taskId,
                        status,
                    }),
                });
            } catch {
            // TODO：检查是否为客户端主动取消
            if(controller.signal.aborted) return;
            // TODO：发送 tool_error
            sendSse('tool_error', {
                callId: call.call_id,
                message: '任务查询服务暂时不可用'
            })
            // TODO：收集表示工具失败的 function_call_output
            toolOutputs.push({
                type: "function_call_output",
                call_id: call.call_id,
                output: JSON.stringify({
                    success: false,
                    error: "任务查询失败",
                }),
            });
        }

        }

        const answerStream = await client.responses.create(
            {
                model: "deepseek-flash",
                input: [
                { role: "user", content: userQuestion },
                ...response.output,
                ...toolOutputs,
                ] as OpenAI.Responses.ResponseCreateParams["input"],
                stream: true,
                reasoning: { effort: "none" },
            },
            {
                signal: controller.signal,
            }
        );

        let completed = false;
        for await (const event of answerStream) {
            switch (event.type) {
                case 'response.output_text.delta':
                    sendSse('delta', {text: event.delta});
                    break;
                case 'response.completed':
                    sendSse('done', {});
                    completed = true;
                    break;
                case 'response.failed':
                case 'response.incomplete':
                    throw new Error('模型没有正常完成')
            }
        }

        if (!completed) throw new Error('未收到 completed 事件')

            
        





        // const stream = await client.responses.create({
        //     model: "deepseek-flash",
        //     input: "请介绍 React Fiber 的核心原理，大约 300 字",
        //     stream: true,
        //     reasoning: { effort: "none" },
        // }, {
        //     signal: controller.signal // 当服务端 执行 controller.abort() 后，传递信息给 SDK
        // });

        // let completed = false;
        // // 遍历Deepseek api 流式响应，并将每个事件转换为 SSE 格式发送给客户端 。
        // for await (const event of stream) {

        //     switch (event.type) {
        //         case 'response.output_text.delta':
        //             sendSse('delta', {text: event.delta});
        //             break;
        //         case 'response.completed':
        //             sendSse('done', {});
        //             completed = true;
        //             break;
        //         case 'response.failed':
        //         case 'response.incomplete':
        //             throw new Error('模型没有正常完成')
        //     }
        // }

        // if (!completed) throw new Error('未收到 completed 事件')
    } catch (error: unknown) {
        if(controller.signal.aborted) return; 

        console.error(
            "模型请求失败：",
            error instanceof Error ? error.name : "UnknownError"
        );
        console.log("上游是否已取消1：", controller.signal.aborted);
        
        // res.destroyed 表示响应流是否销毁，用于检测连接是否异常中断
        // res.writableEnded => 正常调用 res.end() 后为 true
        if (!res.destroyed && !res.writableEnded) {
            res.write(
            `event: error\ndata: ${JSON.stringify({
                message: "模型生成失败，请稍后重试",
            })}\n\n`
            );
        }
    } finally {
        console.log("上游是否已取消2：", controller.signal.aborted);
        res.off("close", handleClose); // 清理事件监听
        if (!res.writableEnded && !res.destroyed) {
            res.end();
        }
    }

});

const ChatRequestSchema = z.strictObject({
    message: z.string().trim().min(1).max(500),
});

server.listen(3001, () => {
    console.log("HTTP Server: http://localhost:3001");
});

const server1 = createServer(async (req,res) => {
    if (req.method !== "POST" || req.url !== "/chat") {
        res.writeHead(404);
        res.end("Not Found");
        return;
    }

    async function readChatMessage(
    req: IncomingMessage
    ): Promise<string> {
    // TODO 1：读取 HTTP 请求体
    // 请求体超过 8 KB，返回 413 错误
        let body = "";
        let bodyLength = 0;
        const chunks: Buffer[] = [];
        for await (const chunk of req) {
        const bytes = Buffer.isBuffer(chunk)
            ? chunk
            : Buffer.from(chunk);

            bodyLength += bytes.byteLength;

            if (bodyLength > 8*1024) {
                res.writeHead(413);
                res.end("Payload Too Large");
                return "";
            }

            chunks.push(bytes);
        }
        body = Buffer.concat(chunks).toString("utf-8");
        // TODO 2：JSON.parse
        let chatRequest: unknown;
        try {
            chatRequest = JSON.parse(body);
        } catch (error: unknown) {
            // 返回 400 错误
            res.writeHead(400);
            res.end("Bad Request");
            return "";
        }
        
        // TODO 3：ChatRequestSchema.safeParse
        const result = ChatRequestSchema.safeParse(chatRequest);
        if (!result.success) {
            // 返回 400 错误
            res.writeHead(400);
            res.end("Bad Request");
            return "";
        }
    // TODO 4：返回验证后的 message
        return result.data.message;
    }

    const message = await readChatMessage(req);
    if (!message) {
        return;
    }
    res.writeHead(200, {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache",
    });

    const sendSse = (event: string, data: unknown) => {
        if (res.destroyed || res.writableEnded) {
            return;
        }

        res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
    };

    const controller = new AbortController();
    const handleClose = () => {
        // 正常执行 res.end() 后也会触发 close，排除非用户取消 
        if (!res.writableEnded) {
            console.log("客户端连接提前关闭，取消 DeepSeek 请求");
            controller.abort();
        }
    };
    res.on("close", handleClose);

    try {

        const response = await client.responses.create({
            model: "deepseek-flash",
            input: message,
            tools,
            tool_choice: "required",
            reasoning: { effort: "none" },
        }, {
            signal: controller.signal // 当服务端 执行 controller.abort() 后，传递信息给 SDK
        });

        const calls = response.output.filter(
            (item) => item.type === "function_call"
        );
        if (calls.length === 0) {
            throw new Error("模型未返回预期的工具调用");
        }

        const toolOutputs: Array<{
            type: "function_call_output";
            call_id: string;
            output: string;
        }> = [];

        for (const call of calls) {
        
            // 1. 检查工具名称
            if (call.name !== "get_task_status") {
                throw new Error(`不支持的工具: ${call.name}`);
            }

            // 2. JSON.parse
            let args: unknown;

            try {
                // TODO：解析 call.arguments
                args =  JSON.parse(call.arguments)
            } catch {
                throw new Error("工具参数不是合法 JSON");
            }

            // 3. Zod 校验
            const parsed = TaskStatusSchema.safeParse(args);

            if (!parsed.success) {
                throw new Error("工具参数校验失败");
            }

            // 4. 发送工具开始事件
            sendSse("tool_start", {
                callId: call.call_id,
                name: call.name,
                args: parsed.data,
            });

            try {
                // 5. 执行真实工具
                const status = getTaskStatus(parsed.data.taskId);

                // 6. 发送工具执行结果
                sendSse("tool_result", {
                    callId: call.call_id,
                    result: {
                        taskId: parsed.data.taskId,
                        status,
                    },
                });

                toolOutputs.push({
                    type: "function_call_output",
                    call_id: call.call_id,
                    output: JSON.stringify({
                        taskId: parsed.data.taskId,
                        status,
                    }),
                });
            } catch {
            // TODO：检查是否为客户端主动取消
            if(controller.signal.aborted) return;
            // TODO：发送 tool_error
            sendSse('tool_error', {
                callId: call.call_id,
                message: '任务查询服务暂时不可用'
            })
            // TODO：收集表示工具失败的 function_call_output
            toolOutputs.push({
                type: "function_call_output",
                call_id: call.call_id,
                output: JSON.stringify({
                    success: false,
                    error: "任务查询失败",
                }),
            });
        }

        }

        const answerStream = await client.responses.create(
            {
                model: "deepseek-flash",
                input: [
                { role: "user", content: message },
                ...response.output,
                ...toolOutputs,
                ] as OpenAI.Responses.ResponseCreateParams["input"],
                stream: true,
                reasoning: { effort: "none" },
            },
            {
                signal: controller.signal,
            }
        );

        let completed = false;
        for await (const event of answerStream) {
            switch (event.type) {
                case 'response.output_text.delta':
                    sendSse('delta', {text: event.delta});
                    break;
                case 'response.completed':
                    sendSse('done', {});
                    completed = true;
                    break;
                case 'response.failed':
                case 'response.incomplete':
                    throw new Error('模型没有正常完成')
            }
        }

        if (!completed) throw new Error('未收到 completed 事件')


        // if (!completed) throw new Error('未收到 completed 事件')
    } catch (error: unknown) {
        if(controller.signal.aborted) return; 

        console.error(
            "模型请求失败：",
            error instanceof Error ? error.name : "UnknownError"
        );
        console.log("上游是否已取消1：", controller.signal.aborted);
        
        // res.destroyed 表示响应流是否销毁，用于检测连接是否异常中断
        // res.writableEnded => 正常调用 res.end() 后为 true
        if (!res.destroyed && !res.writableEnded) {
            res.write(
            `event: error\ndata: ${JSON.stringify({
                message: "模型生成失败，请稍后重试",
            })}\n\n`
            );
        }
    } finally {
        console.log("上游是否已取消2：", controller.signal.aborted);
        res.off("close", handleClose); // 清理事件监听
        if (!res.writableEnded && !res.destroyed) {
            res.end();
        }
    }

})
server1.listen(3000, () => {
    console.log("HTTP Server: http://localhost:3000");
});

