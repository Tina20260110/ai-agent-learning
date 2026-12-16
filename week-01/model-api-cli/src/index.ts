import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { queryTaskStatus, parseTask } from "./agent.js";
import { streamAnswer } from "./stream-demo.js";


// const command = await rl.question("agent> ");

// 你需要自己完成循环与命令分发，支持：
// 输入	    预期行为
// help	   打印 parse / ask / help / exit 的使用说明
// parse   创建一个高优先级任务	打印识别出的命令类型和任务描述
// ask     查询 TASK-001 的状态	打印识别出的命令类型和查询内容
// exit	   退出循环，关闭 CLI
// 空输入	忽略，继续等待输入
// 未知命令	提示不支持的命令

// 有两个小要求：
// - parse 和 ask 后面必须有非空内容。
// - 要确保退出时执行 rl.close()，避免终端进程一直保持运行。

async function main(): Promise<void> {
    const rl = createInterface({
        input: stdin,
        output: stdout,
    });

    try {
        while (true) {
            const command = await rl.question("agent> ");

            const trimmedCommand = command.trim();
            const commandParts = trimmedCommand.split(/\s+/);
            const commandName = commandParts[0];
            const content = commandParts.slice(1).join(' ');

            if (!commandName) {
                continue;
            } else if (commandName === 'help') {
                console.log('parse / ask / help / exit');
                continue;
            } else if (commandName === 'exit') {
                console.log('exit');
                break;
            } else if (commandName === 'parse' || commandName === 'ask') {
                if(!content) {
                    console.log(`${commandName} command must have content`);
                    continue;
                }
                try {
                    const result = commandName === 'parse' ? 
                        await parseTask(content) : await queryTaskStatus(content);
                    console.log(result);
                } catch (e) {
                    console.log(e);
                }
                continue;
            } else {
                console.log('unknown command');
                continue;
            }
        }

    } finally {
        rl.close();
    }
}

// await main();



