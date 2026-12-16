// 本阶段先采用保守策略：
// Issue 类型	Severity	处理方式
// orphan_event	Warning	允许部分恢复，但需隔离孤立事件
// duplicate_run_id	Blocking	暂时阻止自动恢复
// duplicate_event_id	Blocking	事件身份冲突
// duplicate_sequence	Blocking	同一个 Run 内事件顺序冲突

import type {
    SnapshotConsistencyIssue
} from "./snapshot-consistency";

export type RecoveryIssueReport = {
    warnings: SnapshotConsistencyIssue[];//允许降级恢复的问题。
    blocking: SnapshotConsistencyIssue[];//暂时不允许自动恢复的问题。
    canHydrate: boolean;//是否允许继续执行后面的恢复流程。
};

//将问题分为 Warning / Blocking
export function classifySnapshotIssues(
    issues: SnapshotConsistencyIssue[]
): RecoveryIssueReport {
    const warnings: SnapshotConsistencyIssue[] = [];
    const blocking: SnapshotConsistencyIssue[] = [];

    for (const issue of issues) {
        if (issue.type === "orphan_event") {
            warnings.push(issue);
        } else {
            blocking.push(issue);
        }
    }

    const canHydrate = blocking.length === 0;

    return {
        warnings,
        blocking,
        canHydrate,
    };
}