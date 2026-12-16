import type { LoadResult, StoragePort } from "./agent-storage";
import type { HydrationPlan } from "./agent-hydration";

import { loadAgentSnapshotText } from "./agent-storage";
import { parsePersistedSnapshot } from "./agent-snapshot-schema";
import { buildHydrationPlan } from "./agent-hydration";

export type PrepareHydrationResult =
    | {
        status: "empty";
        }
    | {
        status: "error";
        error: "read_failed" | "invalid_json" | "invalid_schema";
        }
    | {
        status: "prepared";
        plan: HydrationPlan;
    };

export function prepareHydration(
    storage: StoragePort
): PrepareHydrationResult {
    // 1. 读取持久化数据
    const loadResult: LoadResult =  loadAgentSnapshotText(storage);

    // 2. 如果读取失败，返回 status: "error"
    if (loadResult.ok === false) return {
        status: "error", error: loadResult.error 
    }
    
    
    // 2. 首次使用，没有历史记录
    if (loadResult.raw === null) return {status: "empty"}
  
    // 3. JSON 解析与完整 Schema 校验
    const parseResult = parsePersistedSnapshot(loadResult.raw)
    if (parseResult.ok ===false) return {status: "error", error: parseResult.error}

  // 4. 一致性检查和恢复计划
    const plan = buildHydrationPlan(parseResult.data);
    return {status: "prepared", plan}
}