export { streamReducer, initialState };

export type {
    StreamState,
    StreamAction,
    StreamStatus,
};

type StreamStatus =
    | "idle"
    | "streaming"
    | "completed"
    | "aborted"
    | "error";

interface StreamState {
    status: StreamStatus;
    text: string;
    error: string | null;
}

const initialState: StreamState = {
    status: "idle",
    text: "",
    error: null,
};

type StreamAction =
    | { type: "start" }
    | { type: "delta"; text: string }
    | { type: "complete" }
    | { type: "abort" }
    | { type: "fail"; message: string };

// 状态变化规则
// Action	预期变化
// start	status = streaming，清空旧文本和错误
// delta	仅在 streaming 状态追加文本
// complete	仅在 streaming 状态进入 completed
// abort	仅在 streaming 状态进入 aborted，保留已有文本
// fail	    仅在 streaming 状态进入 error，记录错误信息并保留已有文本
// 其他无效的状态转移暂时保持原状态，不做修改。

// 根据事件更新 Streaming 状态
function streamReducer(
    state: StreamState,
    action: StreamAction
): StreamState {
    if(state.status !== 'streaming' && action.type !== 'start') { return state }
    switch (action.type) {
    case "start":
        return {...state, status: 'streaming', error: null, text: ''}

    case "delta":
        return {
            ...state,
            text: state.text + action.text
        } 

    case "complete":
        return {
            ...state,
            status: 'completed'
        }

    case "abort":
        return {
            ...state,
            status: 'aborted'
        }

    case "fail":
        return {
            ...state,
            status: 'error',
            error: action.message
        }

    default:
        return state;
    }
}
