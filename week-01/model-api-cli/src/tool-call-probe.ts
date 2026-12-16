import { z } from "zod";
import { OpenAI } from "openai/client.js";
import "dotenv/config";

const apiKey = process.env.DEEPSEEK_API_KEY?.trim();
if (!apiKey) throw new Error("DEEPSEEK_API_KEY 未设置");

const client = new OpenAI({
    apiKey,
    baseURL: "https://api.deepseek.com",
});

const TaskSchema = z.object({
    title: z.string().min(1),
    priority: z.enum(["low", "medium", "high"]),
    tasks: z.array(z.string().min(1)).min(1),
});

type Task = z.infer<typeof TaskSchema>;

type TaskStatus = "todo" | "in_progress" | "done";
const taskStore: Record<string, TaskStatus> = {
    "TASK-001": "in_progress",
    "TASK-002": "todo",
    "TASK-003": "done",
};

function getTaskStatus(taskId: string): TaskStatus | "not_found" {
    return taskStore[taskId] ?? "not_found";
}

// 函数设计要求
// 1. 使用 DeepSeek Responses API 和 json_schema 输出模式。
// 2. 根据 description 构造 Prompt，让模型生成任务数据。
// 3. 使用 JSON.parse() 解析模型输出。
// 4. 使用 TaskSchema.safeParse() 校验结果。
// 5. 校验成功时，返回 result.data，不要直接打印。
// 6. 校验失败时抛出异常，不要返回不符合 Schema 的数据。

export async function parseTask(
    description: string
): Promise<Task> {
    if (!description.trim()) {
        throw new Error("任务描述不能为空");
    }

    const response = await client.responses.create({
        model: "deepseek-flash",
        input: `根据以下描述生成一个任务（以 JSON 格式输出）：${description}`,
        text: {
            format: {
                type: "json_schema",
                name: "task",
                schema: z.toJSONSchema(TaskSchema),
            },
        },
    });

    const json:unknown = JSON.parse(response.output_text);
    const result = TaskSchema.safeParse(json);

    if (result.success) {
        return result.data;
    }
    throw new Error(
        `任务数据校验失败: ${JSON.stringify(result.error.issues, null, 2)}`
    );
}

const TaskStatusSchema = z.strictObject({
    taskId: z.string().trim().min(1),
});
const tools: OpenAI.Responses.Tool[] = [
    {
        type: "function",
        name: "get_task_status",
        description: "查询指定任务 ID 的当前状态",
        parameters: z.toJSONSchema(TaskStatusSchema),
        strict: true,
    }
];


// 沿用 Week 1 的 OpenAI client 和 tools 定义

const response = await client.responses.create({
    model: "deepseek-flash",
    input: "请查询任务 T-001 的状态",
    tools,
    tool_choice: "required",
    reasoning: { effort: "none" },
});

const calls = response.output.filter(
    (item) => item.type === "function_call"
);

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

  // 4. 调用你 Week 1 编写的底层业务函数
    const taskId = parsed.data.taskId;
    const status = getTaskStatus(taskId);


  // 5. 输出真实执行结果
    console.log('本地工具执行结果',{taskId,status});
}

// 请完成以下三个要求：
// 1. 把 Day 5 的 Tool Calling 流程整理到 queryTaskStatus(question) 中，使用传入的 question，不要再硬编码 TASK-001。
// 2. 工具参数验证失败、工具名称不匹配时，抛出异常；不要仅设置 process.exitCode。
// 3. 最终使用 return finalResponse.output_text 返回回答，不要在业务函数中打印最终结果。
// queryTaskStatus(question)
// 第一次 responses.create()
// 让模型选择 get_task_status
// 获取 function_call
// 验证工具名称和 arguments
// 执行 getTaskStatus(taskId)
// 查询本地 taskStore
// 第二次 responses.create()
// 回传 function_call_output
// return finalResponse.output_text
export async function queryTaskStatus(
    question: string
): Promise<string> {
    if(!question.trim()) {
        throw new Error('查询问题不能为空')
    }
    const first = await client.responses.create({
        model: "deepseek-flash",
        input: question,
        tools,
        tool_choice: "required", // 仅为练习演示强制工具调用
        reasoning: { effort: "none" },
    });

    const calls = first.output.filter((item) => item.type === "function_call");
    if (calls.length !== 1) {
        throw new Error(`本演示预期只有一个工具调用，实际 ${calls.length} 个`);
    }
    const call = calls[0];
    // 工具名称校验
    if (!call || call.name !== "get_task_status") {
        throw new Error(`工具调用名称错误，预期 get_task_status`);  
    }

    // 参数 arguments 校验
    const parsed = TaskStatusSchema.safeParse(
        JSON.parse(call.arguments),
    );
    if (!parsed.success) {
        throw new Error('工具参数校验失败');
    }

    // 后端执行函数
    const taskId = parsed.data.taskId;
    const status = getTaskStatus(taskId);

    if (status === 'not_found') {
        return `在当前任务数据中未找到 ${taskId} 。`
    }

    const second = await client.responses.create({
        model: "deepseek-flash",
        input: [
            {
                role: 'user',
                content: question
            },
            {
                type: 'function_call',
                name: call.name,
                arguments: call.arguments,
                call_id: call.call_id
            },
            {
                type: "function_call_output", // 回传 function call output
                call_id: call.call_id,
                output: JSON.stringify({taskId, status})
            }
        ],
        // tools,
        // tool_choice: "none", 
        reasoning: { effort: "none" },
    })

    if (!second.output_text) {
        throw new Error('模型没有返回最终文本')
    }

    // console.log(second.output_text)
    return second.output_text;
}
