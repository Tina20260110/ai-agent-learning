// 任务目标
// 实现一个 buildReviewMessages() 函数，为未来的 AI Code Review 应用准备模型输入。
// 需求：
// 1. 使用 TypeScript 定义 Message 类型，包含 role 和 content。
// 2. role 只允许 developer、user、assistant。
// 3. 定义固定的 Code Review 规则，要求审查 React + TypeScript 代码的类型安全、错误处理和可维护性。
// 4. 实现 buildReviewMessages(code: string)，返回 Message[]。
// 5. 返回数组第一条是 Developer Message，第二条是包含用户代码的 User Message。

interface Message {
    role: 'developer' | 'user' | 'assistant',
    content: string
}

const buildReviewMessages = (code: string): Message[] => {

    const messages: Message[] = [
        {role: 'developer', content: '审查 React + TypeScript 代码的类型安全、错误处理和可维护性'},
    ];

    messages.push({role: 'user',content: code});
    
    return messages;

}

function appendExchange(
  messages: Message[],
  userInput: string,
  assistantReply: string
): Message[] {
  const userMessage: Message = {role:'user', content: userInput};
  const assistantMsg: Message = {role:'assistant', content: assistantReply};
  return messages.concat(assistantMsg, userMessage);
}

// 新需求
// 用户第一次提交代码后，AI 返回了 Review 结果。
// 用户继续提问：
// 你能解释一下为什么这个 useEffect 会产生内存泄漏吗？

// 我们希望在后续模型调用中保留必要的历史消息。
// 实现 appendExchange 函数

// 要求：
// 1. 保留原来的全部 Messages 和顺序。
// 2. 追加一条 user 消息。
// 3. 再追加一条 assistant 消息。
// 4. 不能修改传入的原始 messages 数组。


function getModelApiKey(): string {
  // 请你独立实现
  const key = process.env?.OPENAI_API_KEY?.trim();
  if (!key) {
    throw new Error('OPENAI_API_KEY environment variable is not set');
  }
  return key;
}