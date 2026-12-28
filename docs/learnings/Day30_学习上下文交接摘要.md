# Day 30 · 学习上下文交接摘要

> 更新日期：2026-12-24
> 项目：Tina20260110/ai-agent-learning
> 恢复位置：Week 5 · Day 30 · Lesson 05。综合功能验收、Build/Lint、思考题 Review 通过，复习资料已生成；最终 Vitest 明细及本地 HEAD/工作区状态待补录，不提前标记整个 Day 30 已完成。

## 1. 来源与证据等级

权威顺序：学习者本地真实 Git/运行结果 → GitHub 对应代码版本 → learning-progress.md → roadmap/context/guidelines 与历史笔记。不得用旧文档否定新的明确验收记录，也不得推断未运行测试通过。

- `[USER-VERIFIED]`：学习者明确反馈的本地验收结果。
- `[FILE-REVIEWED]`：导师读取 GitHub 对应源码。
- `[UNKNOWN]`：缺少证据；不能记为通过。

当前已验收功能基线 `0bc8a35`；本次读取 GitHub main 中两个组件、RunsService、RunsController、SessionsService 等相关源码，核心逻辑与基线一致。远端文件 blob SHA 不等于本地 Git HEAD。学习者尚未提交最终 `git log -1 --oneline`、`git status --short` 的具体结果。

## 2. Day 30 精确进度

| Lesson | 状态 | 主要证据 |
|---|---|---|
| 01-A | 通过 | QueryClient / Provider；Build/Lint |
| 01-B | 通过 | useQuery / enabled / signal；自动 GET |
| 02-A | 通过 | Query Key / getQueryData / refetch 实验 |
| 02-B | 通过 | staleTime 30s、gcTime 60s、焦点刷新实验 |
| 03-A | 通过 | POST 201、DB 复核、Build/Lint |
| 03-B | 通过 | POST 201 → GET 200、列表自动刷新 |
| 04-A | 通过 | PATCH 200 / DELETE 204、404/409、DB、Build/Lint |
| 04-B | 通过 | 实验 A–J，三层 Mutation 身份校验 |
| 05 | 功能通过、工程证据待补录 | 综合 CRUD / 切换用户 / Build/Lint / 两道题已确认；复习资料交付 |

### Git 关键提交

- 04-A Group A：`cdf1804`、`b11c33a`。
- 04-A Group B：`0ef1e9e`、`75ca1fa`。
- 04-B Group A：`3062b05`、`1be478a`。
- 04-B Group B：`1f6f1f8`、`9b26880`、`0bc8a35`。

### 04-B 验收证据

A 退出清缓存；B A→B；C 同用户重新登录新周期；D 取消 Pending GET；E 登录失败清理；F 旧 PATCH 不影响新编辑；G await 后二次校验；H DELETE 最新选择；I 旧 POST/DELETE 隔离；J 旧 Mutation 错误隔离。全部 `[USER-VERIFIED]`。关键实现 `[FILE-REVIEWED]`。临时 debugDelay 已由学习者确认移除。旧 UI 提交入口的专门竞态实验没有单独报告。

### Lesson 05 本轮验收

| 项目 | 证据 |
|---|---|
| 状态分层 | 学习者确认理解，综合题 Review |
| 登录 / GET 列表 | USER-VERIFIED 通过 |
| POST / PATCH / DELETE 与自动刷新 | USER-VERIFIED 通过 |
| PATCH 保留选择、DELETE 清除对应选择 | USER-VERIFIED 通过 |
| A → B 缓存清理 | USER-VERIFIED 通过 |
| npm run build / npm run lint | USER-VERIFIED 通过 |
| npm run test | 已勾选结果检查；实际通过/失败状态、数量 UNKNOWN |
| Git 版本及工作区 | 已勾选检查；最终本地 HEAD 与 status 明细 UNKNOWN |
| 两道综合思考题 | Review 通过，已补充实际接口契约与设计区别 |

综合题 1：POST 201 后 GET 503 属于同步失败，重试 GET，不重复 POST；区分 stale 与 error。综合题 2：按 authSessionId+runId 缓存 Run 详情；按需使用 sessionId 建列表 Key；取消 Run 后刷新 Run 详情与含状态的 Session 详情；当前 Session 列表仅有总 runCount，取消不必然需要刷新列表。事件发起时记录 authSessionId/业务 ID；回调校验认证周期；当前 UI 选择只用于 UI 副作用，不能阻止同一身份下旧目标缓存的合法同步。

## 3. 技术架构与真实路径

- `agent-web/src/main.tsx` + `query/query-client.ts`：共享 QueryClientProvider。
- `query/session-query-keys.ts`：`all: ["sessions"]`、`list(authSessionId): ["sessions", authSessionId]`。
- `component/AuthSmokePanel.tsx`：登录、Session useQuery、PATCH/DELETE Mutation、缓存调试、认证结束流程。
- `component/CreateSessionSmokePanel.tsx`：POST Mutation，按 authSessionId key 重新挂载，保留 authSessionId Props。
- `store/useAuthStore.ts`：Token/UUID 同步建立与清空。
- `store/useAgentUIStore.ts`：Session/Run 选择，selectSession 同时清 Run。
- `api/http-client.ts`：Bearer、ApiError、204、AbortSignal；`api/sessions-api.ts`：GET/POST/PATCH/DELETE。
- `agent-workbench-api/src/sessions/sessions.service.ts`：归属过滤、Session 列表/详情、CRUD、活跃 Run 冲突检查。
- `agent-workbench-api/src/runs/runs.service.ts`、`runs.controller.ts`：真实 Run 创建、详情、取消；POST /runs 当前嵌套创建新 Session，取消仅 pending。

真实 Query 参数：staleTime 30000、gcTime 60000、refetchOnWindowFocus true、retry false；enabled 由 Token/周期共同决定。认证清理保存旧 ID，清除 Auth/UI/Observer，再 cancel/remove 精确旧 Session Query。三层 Mutation 保护：Event Handler 比较 UI 与 live auth、mutationFn 校验 Token 和 variables 快照并 throw、onSuccess await 前后检查并用 variables 构造 Key。DELETE 在 await 后读取最新 Zustand 选择。

## 4. 已知边界 / 技术债

- Session 专用 Query 清理不自动覆盖未来所有私有缓存；Mutation.reset 不删除全部历史 Mutation Cache，也不撤销服务端写入。
- AuthStore 保持内存 Token/周期；全局认证协调、Refresh Token/服务端撤销等生产能力未验收。
- 当前 UI 仍为 SmokePanel，不是正式 Workbench 全部真实 API 接入；Optimistic Update 未实现。
- 后端 Session 删除先查活跃 Run 再 delete，存在 TOCTOU；不宣称严格并发原子性。
- 旧历史 Run/Timeline/localStorage 的多用户隔离、真实服务端 SSE 持久化、重连/续传、真实工具执行等尚未完成本阶段验收。
- 04-A 的冗余 deletedSessionId 已删除，DELETE 过期闭包和身份切换副作用已在 04-B 处理。旧技术债表应据此更新，不再作为未实现功能重复布置。
- Lesson 05 尚缺最终工程证据；如测试有失败，应记录具体失败再判断是否阻塞；不要仅凭 Build/Lint 推断 Vitest 全部通过。

## 5. 下一次学习恢复步骤

1. 先读最新四份文档 `docs/learnings/learning-roadmap.md`、`learning-progress.md`、`project-context.md`、`learning-guidelines.md`。
2. 收集最终 `npm run test` 通过/失败摘要、`git log -1 --oneline` 和 `git status --short` 结果。无需重新做已确认 CRUD 和实验 A–J。
3. 完成证据补录后，再标记 Lesson 05 / Day 30 完成，更新进度表、恢复位置与已解决技术债；本文件为当前证据版，需同步补录。
4. 后续仍遵循原 Week 5 路线：真实前后端联调（会话、消息、历史）、SSE 持久化、部署、README 与演示。Day 31+ 的精细 Lesson 编号在现有 roadmap 中 UNKNOWN，不擅自编排为已确认历史。
5. 开始新的一天前，先列当天大纲，结合真实代码按 Task 分步推进；不复做已通过的 01-A 至 04-B。

## 6. 建议追加到 learning-progress.md 的当前记录

```markdown
### Day 30 · Lesson 05

状态：功能综合验收与思考题 Review 通过；最终工程证据待补录。
日期：2026-12-24

- [USER-VERIFIED] 登录、GET Session 列表、POST/PATCH/DELETE 自动刷新与选中状态处理通过。
- [USER-VERIFIED] 用户切换及旧缓存清理通过。
- [USER-VERIFIED] npm run build / npm run lint 通过。
- [FILE-REVIEWED] 已复核 GitHub main 的相关前后端源码；已验收功能基线 0bc8a35。
- 两道综合思考题通过 Review：写入结果与同步结果分离；Run Query Key、相关缓存范围、认证快照与 UI 选择校验。
- 已生成 Day30_TanStack_Query_知识卡.md、Day30_TanStack_Query_复习手册与面试题.md、Day30_学习上下文交接摘要.md。
- [UNKNOWN] 最终 npm run test 通过/失败明细、最终本地 HEAD 与工作区状态待补录。

下一步：补齐最终工程证据后完成 Day 30 收官，不提前标记下一天已开始。
```

该段为建议记录，不代表已写入 GitHub。当前远端 progress 仍停留在 04-B 已通过、05 尚未开始；roadmap 和 project-context 还包含早期历史描述，需按实际证据同步。
