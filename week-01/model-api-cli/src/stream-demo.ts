import OpenAI from "openai";


const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
if (!apiKey) throw new Error("DEEPSEEK_API_KEY 未设置");
const client = new OpenAI({
    apiKey,
    baseURL: "https://api.deepseek.com",
});

export async function streamAnswer(prompt: string, signal?: AbortSignal): Promise<string> {

    const stream = await client.responses.create({
        model: "deepseek-flash",
        input: prompt,
        stream: true,
        reasoning: { effort: "none" },
    }, {
        signal
    });

    let str = '';
    let completed = false;
    for await (const event of stream) {
        if (event.type === 'response.output_text.delta') {
            process.stdout.write(event.delta);
            str += event.delta;
        } else if (event.type === 'response.completed') {
            completed = true;
            break;   
        } else if (event.type === 'response.failed' || event.type === 'response.incomplete') {
            throw new Error(`模型响应未成功完成: ${event.type}`);
        }
    }

    if (!completed) {
        throw new Error("流已结束，但未收到 response.completed");
    }
    
    process.stdout.write('\n'); // 它让终端在流式输出结束后换行,为CLI展示添加的格式。
    return str;

}


const controller = new AbortController();
const timer = setTimeout(() => {
    controller.abort();
}, 1000);

try {
    console.log('signal:', controller.signal)
    await streamAnswer(
        "请详细介绍 React Fiber 的架构、调度机制和实现原理，至少 1000 字",
        controller.signal
    );
} catch (error: unknown) {
    if (controller.signal.aborted) {
        console.log('[用户已主动取消]')
    } else {
        console.error("流式请求失败：",
        error instanceof Error ? error.message : "未知错误")
    }
    process.exitCode = 1;
} finally {
    clearTimeout(timer);
}
