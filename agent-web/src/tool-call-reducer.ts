export type ToolCall = {
  callId: string;
  name: string;
  args: unknown;
  status: "running" | "success" | "error" | "cancelled" | "interrupted";
  result?: unknown;
  error?: string;
};

export type ToolAction =
  | {
      type: "start";
      callId: string;
      name: string;
      args: unknown;
    }
  | {
      type: "success";
      callId: string;
      result: unknown;
    }
  | {
      type: "fail";
      callId: string;
      message: string;
    }
  | {
      type: "reset";
    }
  | {
      type: "cancelRunning";
    }
  | { type: "interruptRunning" };

export type ToolCallState = ToolCall[];

// 需要满足四条规则：
// 1. start：添加一条工具记录，初始状态为 running。
// 2. success：只更新匹配 callId 且状态为 running 的记录。
// 3. fail：只更新匹配 callId 且状态为 running 的记录。
// 4. 不允许重复的 callId 创建两条记录，也不允许已经成功或失败的工具被后续事件覆盖。
// 不要直接修改原 State，而是返回新的 State。
export function toolCallReducer(
  state: ToolCallState,
  action: ToolAction,
): ToolCallState {
  switch (action.type) {
    case "start":
      if (state.find((item) => item.callId === action.callId)) {
        return state;
      }
      return [
        ...state,
        {
          status: "running",
          callId: action.callId,
          name: action.name,
          args: action.args,
        },
      ];
    case "success": {
      // 状态转换必须受到当前状态约束，而不是仅凭 Action 类型决定
      return state.map((item) =>
        item.callId === action.callId && item.status === "running"
          ? { ...item, status: "success", result: action.result }
          : item,
      );
    }
    case "fail":
      return state.map((item) =>
        item.callId === action.callId && item.status === "running"
          ? { ...item, status: "error", error: action.message }
          : item,
      );
    case "interruptRunning":
        return state.map((item) =>
          item.status === "running"
          ? { ...item, status: "interrupted" }
          : item,
      );
    case "reset":
      return [];
    case "cancelRunning":
      return state.map((item) =>
        item.status === "running" ? { ...item, status: "cancelled" } : item,
      );
    default:
      return state;
  }
}
