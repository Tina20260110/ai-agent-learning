import type { ToolTimelineEvent } from "./types/tool-timeline";

export type ToolTimelineAction =
    | {   
        type: "append";
        event: ToolTimelineEvent;
        }
    | {
        type: "reset"; // 用户明确要求清空状态的场景
        }
    | {
        type: "hydrate";
        events: ToolTimelineEvent[];
    };

// TimelineReducer 只负责保存事件，不负责判断工具最终状态。
export function toolTimelineReducer(
    state: ToolTimelineEvent[],
    action: ToolTimelineAction
    ): ToolTimelineEvent[] {
    switch (action.type) {
        case "append": {
            const exists = state.some(
                (item) => item.eventId === action.event.eventId
            );

            if (exists) return state;

            return [...state, action.event];
            }

        case "reset": {
            if(state.length===0) return state;
            return [];
        }
        case "hydrate": 
        return action.events;

        default:
        return state;
    }
}