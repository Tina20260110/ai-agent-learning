# learning-progress.md — AI Agent Learning 当前学习进度与验收证据

> **恢复位置**：**Week 5 · Day 31 · Lesson 01-B**
>
> **Lesson 01-A 已完成并通过验收。**
>
> **下一节：关联查询与私有缓存管理。**
> **记录截止**：2026-12-28；Day 31 · Lesson 01-A 已完成验收。
> **证据级别**：`[USER-VERIFIED]` 用户在原对话贴出命令、响应或明确“验收通过”；`[FILE-REVIEWED]` 已见源码附件/笔记；`[ASSIGNED]` 仅布置了题目；`[UNKNOWN]` 没有可确认的结果。不是实际登录用户机器复核或云端验证。

## 0. 进度一眼看懂

| 阶段 | 状态 | 可确认的主要结果 | 尚不能认定完成 |
|---|---|---|---|
| Week 1 | 教学已完成 | Node+TS+DeepSeek 模型调用、JSON Schema/Zod、Tool Calling、Task Agent CLI | 生产 Agent、DB、权限 |
| Week 2 | 教学已完成 | SSE、React/Reducer、Abort、Tool Cards，Day 13 九项联调验收 | 断线续传/生产完整性 |
| Week 3 | 主要功能已完成，收官逐条证据有空缺 | Run/Timeline/Zustand/Snapshot/Hydration、编辑重跑、Tool Retry 前端契约、Usage 缺失态与部分指标测试 | 真实服务端 Tool Retry；Day 21 全部清单的最终证据 |
| Week 4 | 本地教学验收完成 | NestJS、Prisma/Postgres、JWT/Authz、双用户隔离、Docker/Compose/Volume/日志/限流 | 云端部署、并发强保证、生产安全/备份 |
| Week 5 Day 29 | **完成** | CORS、JWT 前后端联调、Session GET、Auth/UI Store、请求竞态 | 正式 Workbench 全面接入后端 |
| Week 5 Day 30 | **完成** | TanStack Query 01-A/B、02-A/B、03-A/B、04-A/B、05 综合验收已通过 | Day 31 课程进行中 |
| Week 5 Day 31 | **进行中** | Lesson 01-A Session Detail API 与数据契约已通过验收 | Lesson 01-B 尚未开始 |
| Week 6–12 | **未开始/证据 UNKNOWN** | 原计划存在 | 不得声称已完成任何交付/投递 |

## 1. 已掌握/已实践（按逐日线索）

### Week 1：Task Agent CLI
- Day 1–3：LLM/Token/Message/Prompt 角色，Node/TS 运行、`tsx` 与 `tsc --noEmit`、`openai` SDK 指向 DeepSeek、API Key 通过环境变量、错误边界与 Usage。
- Day 4：Structured Output `json_object` vs `json_schema`、Zod `safeParse()`，不能把 TS 类型当运行时校验。
- Day 5：真实 Tool Calling 两轮模型请求、`function_call`/`call_id`/`function_call_output`、白名单+Zod 校验、内存任务查询。
- Day 6：把 API Demo 组合成 CLI `parse/ask/help/exit`。
- Day 7：架构复盘、什么是 LLM 提议 vs 应用执行，边界：只读、无 DB、无鉴权。

### Week 2：React Agent v0
- Day 8：Streaming 的增量文本与终态，`streamReducer()`，AbortController。
- Day 9：Node SSE、浏览器 `fetch + ReadableStream + TextDecoder`，处理分包/事件边界与 Zod。
- Day 10：React `App.tsx` 的流式 Chat UI，SSE Event → Reducer → 展示。
- Day 11：客户端取消/服务端断连处理、旧请求结果隔离、HTTP EOF ≠ SSE `done`、资源释放。
- Day 12：工具调用 `tool_start`/`tool_result`/`tool_error`，Tool Reducer、ToolCallCard。
- Day 13：前后端 Agent v0 集成；[USER-VERIFIED] **九项**端到端验收通过（历史笔记记载）。
- Day 14：结构/异常/安全边界复盘；未再次完整构建，不能据此推断所有生产指标通过。

### Week 3：Agent UI 工程化
- Day 15：独立 AgentRun `runId` 与运行历史；状态机纯 reducer（pending/running/paused/completed/failed/cancelled）。
- Day 16：Tool Execution Timeline 只追加事件，`eventId/runId/callId/sequence/timestamp`，按 Run 过滤、按 sequence 排序。
- Day 17：Zustand 管共享运行历史与 UI 选择，Reducer 管合法状态转换，尽量避免双数据源。
- Day 18：localStorage Snapshot schema v1、Zod 校验、一致性检查、Hydration、损坏数据防覆盖。
- Day 19：Edit Draft/Rerun、新 Run ID 与旧历史不变；Tool Retry `read_only` 保守规则、pending/uncertain/请求身份前端契约，Vitest 模拟链路通过。[文件有 Lesson 01-A~03-D 细目]
- Day 20：实际代码中存在 Run Duration、Tool Metrics、Token Usage UI/测试；**全日精确验收 UNKNOWN**。
- Day 21：有 v0.5 收官清单和 Dashboard 挂载目标，**收官 01-A～04 全部验收 UNKNOWN**。

### Week 4：NestJS + PostgreSQL + Prisma + 安全 + Docker
- Day 22：NestJS Controller/Service/DTO 与 Mock `/runs` 接口（Day 25 历史文档追认；精确验收细目 UNKNOWN）。
- Day 23：关系模型、主键、外键、SQL 推演；**当日尚未完成数据库真实迁移**。
- Day 24：PostgreSQL Docker Compose、Prisma Schema/Migration/Client、PrismaService、Session/AgentRun 关系、Nested Write 与回滚实测。
- Day 25：[USER-VERIFIED] `POST /runs` 201、`GET /runs/:runId` 200/404/400、`POST /runs/:runId/cancel` 200 和重复取消 409；SQL 状态变化持久化；Nest build 通过。
- Day 26：[USER-VERIFIED] Session GET 列表/详情、POST/PATCH/DELETE、Message POST/GET，DTO 空白校验、UUID 验证、RunCount；空 Session DELETE 204，活跃 Run 拒绝删除 409；Message role 非法返回 400；排序 `createdAt ASC, id ASC`。
- Day 27：[USER-VERIFIED] User & JWT/bcrypt；一个历史 `P3018`（给非空 sessions 加非空 `user_id`）已用 rolled-back 和可空过渡恢复；手动核实旧 Session 归属后回填；JwtAuthGuard + 对象级授权；双用户对抗：B 查询/修改/删除/取消 A 资源均 404，数据库内容未变。
- Day 28：[USER-VERIFIED] HTTP Request ID/日志、Service 成功日志、配置 Fail Fast、登录 3 次 401 后第 4 次 429、Docker 镜像构建及 Compose API+DB、容器端口与 DNS 修复、外部 Volume 重建前后数据一致、迁移状态 up-to-date。

### Week 5 · Day 29：联调已完成
- HTTP Client：`VITE_API_BASE_URL`、Bearer、JSON、`ApiError`、204、AbortSignal；失败文案映射 400/401/403/404/409/429/503。
- CORS：`localhost:5173 → localhost:3000`，预检 OPTIONS 204；曾误访问 Docker :3001（旧镜像 CORS）后修正环境变量及重启 Vite。
- JWT 登录：`POST /auth/login` 200，`GET /auth/me` 200。
- Session 查询：`GET /sessions` 200，页面成功显示 **11 个当时的 Session**（此数是历史时点，不是当前最新计数）。
- `useAgentUIStore`：`selectedSessionId` 与 `selectedRunId`，切 Session 同一次 set 清 Run 选择。
- `useAuthStore`：内存 Token，不写 localStorage；组件刷新清空。
- 竞态：Session 请求版本号和 Token 检查（Day 30 将由 Query 代替常规查询手动实现）；认识 Abort HTTP ≠ 取消服务端 Run。
- [USER-VERIFIED] Day29 Build/Lint/浏览器联调通过；两份 Markdown 知识卡已生成。

## 2. **当前 Day 30** 逐 Lesson 精确进度

| Lesson | 核心实践 | 作业 / 验收状态 |
|---|---|---|
| `01-A` | `npm install @tanstack/react-query`，共享 QueryClient，main.tsx Provider | ✅ `[USER-VERIFIED]` v5.108.7，Build/Lint 通过 |
| `01-B` | useQuery Sessions，`enabled`、`queryKey: ['sessions', authSessionId]`、`signal` | ✅ `[USER-VERIFIED]` 自动 GET /sessions、切用户、登出、Build/Lint 通过 |
| `02-A` | `sessionQueryKeys`、`queryClient.getQueryData()`、`refetch()` | ✅ `[USER-VERIFIED]` 缓存有 11 项；读缓存不产生 GET；刷新产生 GET；Build/Lint 通过 |
| `02-B` | `staleTime: 30_000`、`gcTime: 60_000`、焦点自动 Refetch | ✅ `[USER-VERIFIED]` A 30 秒内无额外 GET、B 30 秒后恢复焦点 GET、C 手动 Refetch GET；Build/Lint 通过 |
| **`03-A`** | `useMutation` 创建 Session、POST、DB 复核 | ✅ **最近完成**：OPTIONS 204、POST 201、PostgreSQL 查询 1 条、`user_id` 与开发用户匹配、Build/Lint 通过；用户回答了两题 |
| 03-B | invalidateQueries：创建成功后刷新列表 | ✅ 已完成 |
| 04-A | Session PATCH / DELETE、404 / 409 / 204 | ✅ 已完成（Group A、Group B） |
| 04-B | 登录身份切换、缓存隔离/清理 | ✅ 已完成 |
| 05 | Day 30 综合验收、知识卡/复习资料 | ✅ 已完成 |

### Day 30 · Lesson 03-A 最新实证

- 上传 `sessions-api(1).ts`：
  ```ts
  export function getSessions(token: string, signal?: AbortSignal) {
    return apiRequest<SessionSummary[]>('/sessions', { token, signal });
  }
  export function createSession(token: string, title: string) {
    return apiRequest<SessionSummary>('/sessions', {
      method: 'POST', token, json: { title }
    });
  }
  ```
- 历史上传版本的 `CreateSessionSmokePanel.tsx` 未见 `invalidateQueries`；本轮当前工作区源码已见 `queryClient.invalidateQueries({ queryKey: sessionQueryKeys.list(authSessionId), exact: true })`，并在成功后清空输入框。由于没有新的用户操作/Network/DB 验收记录，不能据此认定 03-B 已完成。
- 浏览器 Network 图片：`OPTIONS /sessions → 204`、`POST /sessions → 201`。
- PostgreSQL 结果截图：
  - `id = 4cb4c682-8c87-4d01-8e4c-39d501557ab6`
  - `title = Day30 TanStack Query Mutation Test`
  - `user_id = 85bc023f-a7c9-48e5-a2c8-a1d549449f63`
  - 仅说明**当时**查询返回 1 行；不推断目前该行仍存在或新 Session 已反映到 Query 缓存。
- 用户思考题：① `useQuery` 按声明/条件触发，`useMutation` 由事件调用 `mutate()`；② Mutation 成功并不自动更新列表 Query Cache。两题方向正确。
- 用户贴出 `npm run build` / `npm run lint` 通过，Vite 大 Chunk 是提示，非失败。

### Day 30 · Lesson 03-B 验收记录

状态：✅ 已通过  
验收日期：2026-12-16

实现：
- 在 `useMutation.onSuccess` 中调用 `invalidateQueries`。
- 使用 `sessionQueryKeys.list(authSessionId)` 精确匹配。
- 使用 `await` 等待关联列表 Refetch 完成。

验证：
- Network：`POST /sessions 201 → GET /sessions 200`。
- Session 列表无需手动刷新，自动出现新数据。
- `npm run build`：通过。
- `npm run lint`：通过。

思考题：
1. 理解 `invalidateQueries` 覆盖 `staleTime` 的新鲜状态。
2. 理解 `await` 对 Mutation `isPending` 生命周期的影响。
3. 已补充失效与自动 Refetch 的区别。

证据：
- `[FILE-REVIEWED]` GitHub `main` 分支相关代码。
- `[USER-VERIFIED]` 浏览器行为与构建结果。

### Day 30 · Lesson 04-A · Group A

状态：✅ 验收通过

实现：
- updateSession API
- PATCH Session 标题
- useMutation
- invalidateQueries
- Pending 状态控制
- 404 错误展示

Git：
- cdf1804
- b11c33a

验证：
- PATCH 200
- GET 200
- PostgreSQL 更新正确
- Build / Lint 通过

思考题：已完成并通过 Review。

下一阶段：Group B · DELETE Session 完整闭环。

### Day 30 · Lesson 04-A · Group B

状态：✅ 验收通过  
验收日期：2026-12-22

实现：
- `deleteSession` API 封装与 `Promise<void>`
- HTTP 204 No Content 处理
- DELETE `useMutation`
- 删除确认与 Pending 状态控制
- `invalidateQueries` 自动刷新 Session 列表
- 使用 Mutation variables 获取删除目标
- 删除后 `selectedSessionId` 清理逻辑
- HTTP 404 / 409 错误展示

Git：
- `0ef1e9e`
- `75ca1fa`

验证：
- `[USER-VERIFIED]` DELETE 204 → GET 200
- `[USER-VERIFIED]` UI 自动更新
- `[USER-VERIFIED]` PostgreSQL 删除成功
- `[USER-VERIFIED]` 404 / 409 验证通过
- `[USER-VERIFIED]` Build / Lint 通过
- `[FILE-REVIEWED]` GitHub 源码 Review 通过

思考题：
- HTTP 204 与 `Promise<void>`
- Query Cache 与 Zustand 的职责边界
- DELETE 检查与执行之间的 TOCTOU 竞态

已知技术债：
- 清理冗余 `deletedSessionId` State
- 异步回调中的状态快照风险
- 登录身份切换期间 Mutation 隔离
- 后端删除操作的并发一致性

Lesson 04-A 整体验收通过。

下一节：
Week 5 · Day 30 · Lesson 04-B  
登录身份切换、缓存隔离与清理

### Day 30 · Lesson 04-B

状态：✅ 整体验收通过

验收日期：2026-12-24

#### Group A：Query Cache 与认证清理

实现：
- `getQueriesData` 缓存观察
- `cancelQueries` 取消旧身份查询
- `removeQueries` 精确移除旧身份缓存
- `resetAuthSession` 统一认证清理
- Logout / Login 基础互斥控制
- Zustand、React State、Mutation Observer 状态重置

Git：
- `3062b05`
- `1be478a`

验证：
- `[USER-VERIFIED]` 实验 A–E 全部通过
- `[USER-VERIFIED]` Build / Lint 通过
- `[FILE-REVIEWED]` 源码 Review 通过

#### Group B：Mutation 身份隔离与异步竞态

实现：
- POST / PATCH / DELETE 身份快照
- Event Handler 身份比较
- `mutationFn` Token 与认证周期校验
- 身份失效时抛出 Error
- 使用 `variables.authSessionId` 定位 Query Key
- `onSuccess` await 前后身份二次校验
- Zustand `getState()` 实时读取选中状态
- POST 组件 `key` 与 `authSessionId` Props 隔离

Git：
- `1f6f1f8`
- `9b26880`
- `0bc8a35`

验证：
- `[USER-VERIFIED]` 实验 F–J 全部通过
- `[USER-VERIFIED]` POST / PATCH / DELETE 回归通过
- `[USER-VERIFIED]` Build / Lint 通过
- `[FILE-REVIEWED]` 源码 Review 通过

思考题：
- `gcTime` 与主动缓存清理
- 旧认证周期 ID 保存时机
- Query 取消与服务端写入的区别
- Snapshot 与 Live State
- await 前后身份校验
- Stale Closure
- `mutationFn` throw 与 `onSuccess` return 的语义

全部思考题已完成 Review。

已知边界：
- 客户端身份隔离不替代服务端授权
- 退出登录不能保证撤销已发送的写入
- `Mutation.reset` 不等于取消请求或清空全部 Mutation Cache
- 尚未实现生产级全局认证生命周期管理

Lesson 04-B 整体验收通过。

下一节：Week 5 · Day 30 · Lesson 05

Day 30 综合验收、知识卡与复习资料

### Day 30 · Lesson 05

状态：✅ 整体验收通过

验收日期：2026-12-25

验收版本：
- 功能实现：`0bc8a35`
- 最终 Git HEAD：`9d0c51d`
- `main` 与 `origin/main` 一致
- Git 工作区无未提交修改

综合验收：
- `[USER-VERIFIED]` 登录与 Session CRUD 通过
- `[USER-VERIFIED]` Query Cache 自动同步通过
- `[USER-VERIFIED]` 用户切换与旧缓存清理通过
- `[USER-VERIFIED]` 实验 A–J 全部通过
- `[USER-VERIFIED]` Build / Lint 通过
- `[USER-VERIFIED]` Vitest 6/6 文件通过
- `[USER-VERIFIED]` Vitest 26/26 用例通过
- `[FILE-REVIEWED]` GitHub 源码 Review 通过

思考题：
- 服务端写入成功与缓存同步失败的区别
- 重复 POST 的风险与错误恢复
- AgentRun Query Key 设计
- 根据数据依赖确定缓存刷新范围
- 认证隔离与资源选择校验的区别

学习资料：
- `Day30_TanStack_Query_知识卡.md`
- `Day30_TanStack_Query_复习手册与面试题.md`
- `Day30_学习上下文交接摘要.md`

后续架构方向：
- 所有用户私有业务数据需要认证隔离
- 随业务扩展逐步抽象公共认证感知层
- 统一 Query Key、Mutation 和 SSE 生命周期管理

Day 30 全部 Lesson 已完成并通过验收。

### Day 31 · Lesson 01-A

主题：Session Detail API 与数据契约

状态：✅ 验收通过

验收日期：2026-12-28

实现：
- `AgentRunSummary` 类型
- 基于 PostgreSQL CHECK 约束的 `status` 联合类型
- 使用 `Pick` 与交叉类型定义 `SessionDetail`
- `getSessionDetail()` API 封装
- `AbortSignal` 向 HTTP Client 传递

Git：
- `928f010`

验证：
- `[USER-VERIFIED]` 包含 Run 的 Session 查询成功
- `[USER-VERIFIED]` 空 Run 列表查询成功
- `[USER-VERIFIED]` 404 不存在验证通过
- `[USER-VERIFIED]` 404 跨用户访问验证通过
- `[USER-VERIFIED]` Build / Lint 通过
- `[FILE-REVIEWED]` 源码及 Migration Review 通过

思考题：
- TypeScript 与 Zod 运行时校验的区别
- 后端授权与前端缓存隔离的职责边界

两道思考题通过 Review。

下一节：
Day 31 · Lesson 01-B

关联查询与私有缓存管理

## 3. **当前课程仍未完成的任务与思考题**

**03-A**：按当前可见验收已完成；没有新的未回答思考题，也不要让学习者重复提交同样验收。

**03-B**：已完成并通过 `[FILE-REVIEWED]` `[USER-VERIFIED]` 验收；不再重复布置该节。
- 已确认目标：在创建 Session Mutation 成功后，定位当前登录周期的 `sessionQueryKeys.list(authSessionId)` 并调用 `queryClient.invalidateQueries()`，让活跃的 Session 列表自动重新获取。
- 已完成检查：当前用户 Query Key、新 Session 自动出现、无需手动刷新、`invalidateQueries` 返回 Promise 的等待，以及 Build/Lint/Network 结果。
- **03-B 思考题**：已完成；已确认 `invalidateQueries`、`staleTime`、自动 Refetch 与 `await` 对 Mutation 生命周期的关系。

### 本轮 Learning Context Audit（2026-12-15）
- 工作区根目录不是 Git 仓库；`agent-workbench-api` 是 branch `main`、尚无 commit、全部文件未跟踪的独立仓库；`agent-web` 无独立 Git 元数据。
- 本轮复现：前端 tests 26/26、lint、build 通过；后端 build/lint 通过，后端 test 因 5 个 smoke spec 未提供 Nest 依赖而失败；根 typecheck 因 `console` 与 `lib` 配置不匹配而失败。
- 未启动 API、Docker 或数据库；没有新增 HTTP/SQL 验收证据。

**Day 30**：全部 Lesson 已完成并通过验收；不要重复执行 01-A 至 05。

**Day 31 · Lesson 01-A**：已完成并通过验收；不要重复执行。

**下一节 Day 31 · Lesson 01-B**：关联查询与私有缓存管理，尚未开始。

## 4. 待解决问题 / 已知技术债（不是本次作业）

| 项目 | 当前证据/风险 | 后续方向（不等于确定实施方式） |
|---|---|---|
| Session Query 旧用户缓存 | `authSessionId` 防止同 Key 复用，但缓存可能仍留内存 | Day 30 04-B 主动 cancel/remove/clear 与身份隔离 |
| Mutation 与账号切换 | 03-A 在子组件接收 token、key=authSessionId；卸载不意味着 POST 撤销 | 03-B/04-B 审核异步副作用和缓存归属 |
| 前端 `authSessionId` | 用 UUID 标识登录周期，不是 userId 或后端 Session ID | 一直保留语义区分 |
| 本地 Snapshot 与服务端历史 | Week 3 localStorage 的 Run/Timeline 非当前用户隔离的服务端缓存 | 避免跨用户混显/覆盖，后续迁移 |
| 实际 AgentRun ID | 旧 `App.tsx` 曾使用 `crypto.randomUUID()` 与 `sessionId:'test'` | 接真实 POST /runs 后用服务端 ID；现有 Git 最新情况待验证 |
| Tool Retry / Resume | 仅前端规则与测试，缺真实安全后端执行 | Week 7+ 后续 |
| Token Usage | 目前历史界面用 `N/A`，未接真实 Usage | 取得可信 API/事件后接入 |
| SSE 重连与持久化 | 前端流式 Demo 有；真实 NestJS SSE 写 DB 未证实 | Week 5 后续 |
| Session 删除竞态 | 先 count 活跃 Run 再 delete 不是严格并发原子 | 后续事务/锁策略 |
| 服务端安全与部署 | 本地 JWT、限流、Compose 已验；云部署、共享限流/Secret 轮换/备份未验收 | Week 5 / Week 10 |
| 前端 Bundle | Vite 多次提示 chunk >500KB（最近 ~782KB） | 后续按业务分块，不阻碍本期验收 |
| 项目代码现状 | 对话上传文件与当前工作区存在版本差异；当前没有可用根 Git HEAD | **以当前工作区源码与新的运行时验收为准，先不要覆盖历史证据** |

## 5. 下一次开始学习时的恢复检查表

1. **先阅读**：`learning-roadmap.md`、本文件、`project-context.md`、`learning-guidelines.md`。
2. **先报告**：Day 30 已全部完成；当前为 `Week 5 · Day 31 · Lesson 01-B`，Lesson 01-A 已通过验收。
3. **只核实真实仓库**：`git status --short`, `git log -1 --oneline`；查看 `agent-web/src/api/sessions-api.ts`、`src/component/CreateSessionSmokePanel.tsx`、`src/query/session-query-keys.ts`、`src/query/query-client.ts`、`src/store/useAuthStore.ts`、`src/component/AuthSmokePanel.tsx`、`src/main.tsx`。具体相对路径以 Git 目录为准。
4. **不打印凭据**：不要输出 `.env` 全文、JWT、密码、DB URL 明文；查看 API Base URL 可只显示 host/port。
5. **确认后才开课**：先按既定 Day 31 · Lesson 01-B 目标说明学习目的、前置条件和任务，再分步推进；不重做 Day 30 或 Lesson 01-A。
6. 继续学习时进入 `Day 31 · Lesson 01-B`：关联查询与私有缓存管理。

## 6. 参照资料

- 原始 12 周规划：《前端 → AI Agent 前端 12 周计划 .md》。
- Week 1/2/3：`Week1_Day*_Core_Notes.md`、`Week2_Day*_Core_Notes.md`、`knowledge-card*.md`、Day 19 `learning-review.md`、`Day21_开课任务.md`。
- Week 4：`Day24_NestJS_Prisma_PostgreSQL_知识卡与复盘.md`、`Day25_Agent_Workbench_NestJS_真实API_知识卡与复盘.md`、`Week4_NestJS_Prisma_JWT_Docker_周复习手册.md`。
- Week 5 Day29：`Day29_前后端联调_认证_CORS_状态管理_知识卡.md`、`Day29_前后端联调_复习手册与面试题.md`。
- Day 30：最近学习对话、用户上传 `sessions-api(1).ts` 与 `CreateSessionSmokePanel.tsx`，浏览器 Network、PostgreSQL SQL 结果截图、用户构建反馈。

> **防误判原则**：历史“build 通过”只代表当时用户环境；“前端有类型”不表示运行时 JSON 已验证；“DB 查到新记录”不代表 Query 列表已自动更新；“已布置课”不等于“已完成课”。
