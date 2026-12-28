# Day 30 · TanStack Query 复习手册与面试题

> Week 5 · Day 30｜2026-12-24｜适用项目：ai-agent-learning / agent-web / agent-workbench-api
> 依据：已验收功能提交 `0bc8a35`、本次 GitHub main 相关源码、learning-progress.md 与学习者验收反馈。最终本地 HEAD、Vitest 结果明细待补录；不宣称导师独立运行了本地测试。

## 1. 学习路线与实际产出

| Lesson | 主题 | 结果 |
|---|---|---|
| 01-A | QueryClient、Provider | 已通过 |
| 01-B | useQuery、enabled、AbortSignal | 已通过 |
| 02-A | Query Key、缓存读取 | 已通过 |
| 02-B | staleTime、gcTime、焦点刷新 | 已通过 |
| 03-A | useMutation 创建 Session | 已通过 |
| 03-B | invalidateQueries | 已通过 |
| 04-A | PATCH / DELETE、HTTP 错误 | 已通过 |
| 04-B | 认证周期、缓存清理、异步保护 | 已通过 |
| 05 | 综合验收与复习 | 功能与思考题通过；最终工程证据待补录 |

Day 30 的目标不是把所有 API 背下来，而是能在真实业务里回答：数据从哪来、归谁管理、何时刷新、失败后怎样恢复、何时必须拒绝旧异步副作用。

## 2. Server State vs Client State

Server State 的权威来源在服务端：可能被其他客户端修改，需要处理获取、过期、重试、缓存与一致性。TanStack Query 管理的是服务端数据的客户端副本，不是数据库本身。Client State 是当前客户端自己的交互选择；不应默认所有共享数据都进入 Zustand。

| 项目状态 | 归属 | 代码位置 |
|---|---|---|
| Session 列表 | Server State / Query Cache | AuthSmokePanel.tsx |
| Session 写入 Pending、Error | Mutation 生命周期 | AuthSmokePanel、CreateSessionSmokePanel |
| JWT、认证周期 UUID | 认证 Client State | store/useAuthStore.ts |
| selectedSessionId、selectedRunId | 共享 UI State | store/useAgentUIStore.ts |
| title、editTitle、editingSessionId | Local UI State | 两个 SmokePanel |
| Session / AgentRun 持久化 | 后端 | NestJS Service、Prisma、PostgreSQL |

避免把 GET 得到的列表又完整复制进 Zustand，形成双数据源。编辑草稿是例外：草稿与服务端正式标题的语义不同，不是重复缓存。

## 3. 01-A/B：接入 Query 基础设施

真实依赖：`agent-web/package.json` 声明 `@tanstack/react-query: ^5.108.7`；进度记录曾验证 5.108.7，最终实际安装版本可由本地 lockfile / npm ls 核对。

`src/query/query-client.ts` 创建共享 `new QueryClient()`；`src/main.tsx` 使用 `QueryClientProvider` 包裹 App。Provider 共享的是 QueryClient 实例，而不是 React 每次 render 重新创建的新缓存。

当前 `AuthSmokePanel.tsx` 的 useQuery 核心配置（摘录并省略 UI 部分）：

```ts
useQuery({
    queryKey: sessionQueryKeys.list(authSessionId),
    queryFn: ({ signal }) => {
        if (!accessToken) throw new Error("用户尚未登录");
        return getSessions(accessToken, signal);
    },
    enabled: Boolean(accessToken && authSessionId),
    retry: false,
    staleTime: 30_000,
    gcTime: 60_000,
    refetchOnWindowFocus: true,
});
```

`enabled` 控制自动执行，不是授权，不代表删除数据，显式 refetch 仍可执行。真实刷新按钮额外在无 token 时禁用。`signal` 经 API 层传给 `fetch`，使取消查询能够中止正在等待的 HTTP 请求。HTTP Abort 不是服务器事务回滚。

### 查询状态的正确理解

- `status` 与 `fetchStatus` 是两条维度：前者表达数据/结果状态，后者表达请求执行状态。
- `isPending` 不等于正在 Fetch；未启用且无数据的 Query 也可能 Pending/idle。
- `isFetching` 包含初次请求和后台刷新；已有数据的后台刷新不需要把整个界面切换为首次加载。
- `isError` 表达查询错误；`isStale` 表达新鲜度，不等于 Error。
- 当前 SmokePanel 在 Query Error 时隐藏 Session 列表，保留旧数据并展示后台刷新失败是未来可以改进的 UX，而非已经实现的能力。

## 4. 02-A/B：Query Key 与生命周期

`sessionQueryKeys.all = ["sessions"]` 用于前缀匹配；`list(authSessionId) = ["sessions", authSessionId]` 精确定位当前登录周期。Query Key 不含 JWT。不同用户以及同一用户不同登录周期都使用不同 UUID。

```text
GET 成功 → Fresh（本项目 30s）→ Stale
                               └─ 恢复焦点等触发条件 → Refetch
最后一个 Observer 不再使用 Query → inactive → 60s 后可 GC
                         └─ 退出登录时主动 removeQueries，不等 GC
```

Fresh 仅表示客户端新鲜度策略成立，不保证数据库在这期间未变化；Stale 也不意味着立即发 HTTP。默认焦点刷新通常针对 stale Query。显式 refetch 可以主动重新获取；invalidateQueries 可使 fresh Query 失效。

`getQueryData(key)` 同步读一个缓存；`getQueriesData({queryKey: prefix})` 返回多个 `[key, data]` 对，不发网络。未登录期间可能出现 `["sessions", null]` 的禁用空 Query，不等于泄露旧身份数据。检查旧缓存时输出 key 和数量即可，不输出 Token、完整隐私数据。

## 5. 03-A/B、04-A：Mutation 和 CRUD

| API | 方法/返回 | 客户端处理 |
|---|---|---|
| getSessions(token, signal?) | GET /sessions → 200 | useQuery |
| createSession(token, title) | POST /sessions → 201 | useMutation + 精确 invalidation |
| updateSession(token, id, title) | PATCH /sessions/:id → 200 | useMutation + 精确 invalidation |
| deleteSession(token, id) | DELETE /sessions/:id → 204 | Promise<void> + 精确 invalidation |

真实 SessionSummary 字段为 `sessionId`, `title`, `createdAt`, `runCount`；PATCH 返回 `sessionId`, `title`, `runCount`（没有 createdAt）。POST 返回完整 SessionSummary。不要拿 PATCH 响应直接覆盖完整列表条目而丢失字段。本日选择简单可靠的 invalidation + GET，并未实现 Optimistic Update。

`http-client.ts` 统一注入 Bearer、JSON Content-Type、传递 signal；非 2xx 抛 ApiError，204 返回 `undefined as T`，其余解析 JSON。TypeScript 类型断言不是 JSON 运行时 schema 校验。普通 fetch 不会因 HTTP 404 自动 reject，必须检查 response.ok。

### 写入的状态链路

1. Event Handler 校验输入、Pending、认证周期并提交 variables。
2. mutationFn 检查 Token 和快照归属后执行真实 HTTP。
3. 成功后精确失效当前周期的 Session 列表。
4. await invalidation 等待相关刷新过程，成功/失败仍需分别判断。
5. 当前身份仍然合法时再清理表单或选中状态。

写入 retry:false 是当前教学选择，不代表所有读写都不该重试。POST 自动重试可能重复创建，需结合幂等键或业务语义设计。禁止重复点击是 UI 防护，不是服务端幂等保证。

### 404 / 409 / 204

- 404：资源不存在或当前用户无权访问；不区分是否属于其他用户，以免暴露资源存在性。
- 409：当前 Session 存在活跃 AgentRun，后端拒绝删除；保留列表与数据库数据，给出业务原因。
- 204：成功且无响应体，不调用 JSON 解析。
- 后端 `SessionsService.remove()` 先按 sessionId + userId 查找，再 count pending/running/paused Run，最后删除。这并非严格原子的并发删除；另一个写入者可能在检查与删除之间改变状态（TOCTOU）。

### 写入成功但刷新失败（Lesson 05 题 1）

POST 201 已明确写入成功，随后 GET 503 是读取/同步失败，不应重试 POST。当前 `invalidateQueries` 使用默认错误处理行为，等待其 Promise 并不意味着 refetch 必然成功；默认 refetch 错误不会以拒绝的 Promise 向调用者抛出，Query 自身仍可进入错误状态。若显式配置 `throwOnError` 或自己抛出错误，必须谨慎区分写入成功与回调异常。

合理 UX：提示「已创建成功，但列表刷新失败，请重试刷新」，保留可用旧数据并标记刷新错误（后两项为改进建议）。若 POST 本身的响应因断网而丢失，则属于写入结果不确定的另一类问题，不能简单等同于 201 已确认。

## 6. 04-B Group A：认证生命周期与 Query 清理

真实 Auth Store 以一次 set 同步维护 Token 与 authSessionId：登录 `crypto.randomUUID()`，退出两个字段同时置 null。不要把 authSessionId 当成数据库 Session ID。

当前 `clearSessionQueries` 的实现：

```ts
async function clearSessionQueries(oldAuthSessionId: string | null) {
    if (!oldAuthSessionId) return;
    const filters = {
        queryKey: sessionQueryKeys.list(oldAuthSessionId),
        exact: true,
    };
    await queryClient.cancelQueries(filters);
    queryClient.removeQueries(filters);
}
```

`resetAuthSession` 先用 getState 保存旧 ID，再清空 Auth、Zustand 选择、React 编辑与缓存提示状态，reset PATCH/DELETE Mutation Observer，然后等待旧 Query 清理。它被主动 Logout、重新 Login、Login catch 共用。Logout 与 Login 用 loading 基础互斥，finally 恢复 loading；这并非全局同步锁。

| API | 行为 |
|---|---|
| invalidateQueries | 标记 stale，默认 refetch 活跃查询 |
| cancelQueries | 取消匹配的 Query，默认可回退此前状态 |
| removeQueries | 移除匹配 Query 条目 |
| clear | 清除整个 QueryClient 的 Query 与 Mutation Cache |
| mutation.reset | 重置当前 Mutation Observer，不取消写入，也不保证删除历史 Mutation 记录 |

为什么不直接 clear？当前只需清理旧身份的 Session Query，精确匹配减少对其他模块缓存的影响；未来如果增加其他私有 Query，退出策略也要同步覆盖，而不能误认为已有的 Session 专用函数已经清理全部业务缓存。

实验 A–E 已由学习者确认通过：退出旧缓存消失、A→B 切换、同用户重新登录、新登录 UUID、Pending GET 取消、登录失败清理（其中 C 包含新 UUID）。

## 7. 04-B Group B：异步身份快照与三层保护

核心冲突：A 发起写入 → A 退出 → B 登录 → A 请求返回。数据库写入可能完成；必须阻止 A 的旧回调干扰 B。

```text
[UI 快照] event handler —— 与 live auth 比较
              ↓ 保存 variables.authSessionId / sessionId
[执行入口] mutationFn —— 校验 live auth / Token
              ↓ HTTP 写入（不可由 logout 保证撤销）
[回调入口] onSuccess —— 先校验 auth
              ↓ await invalidateQueries(variables.authSessionId)
           再校验 auth —— 允许 UI 副作用
```

以下是根据当前 PATCH 逻辑整理的核心摘录（省略输入和 reset 等细节）：

```ts
const auth = useAuthStore.getState();
if (!auth.authSessionId || auth.authSessionId !== authSessionId) return;
// updateMutation.mutate({ title, sessionId, authSessionId: auth.authSessionId })
```

```ts
mutationFn: (variables: UpdateSessionInput) => {
    const auth = useAuthStore.getState();
    if (!auth.accessToken || !auth.authSessionId) {
        throw new Error("用户尚未登录");
    }
    if (auth.authSessionId !== variables.authSessionId) {
        throw new Error("认证周期已失效");
    }
    return updateSession(auth.accessToken, variables.sessionId, variables.title);
},
retry: false,
onSuccess: async (_data, variables) => {
    if (!isCurrentAuthSession(variables.authSessionId)) return;
    await queryClient.invalidateQueries({
        queryKey: sessionQueryKeys.list(variables.authSessionId),
        exact: true,
    });
    if (!isCurrentAuthSession(variables.authSessionId)) return;
    setEditingSessionId(null);
    setEditTitle("");
},
```

在当前代码中，`isCurrentAuthSession` 比较 expected ID 与实时 Store ID；Store 同步维护 Token/ID，mutationFn 另行检查 Token。Event Handler 比较 UI 快照与 live ID，不另外显式判断 Token 是已记录的非阻塞边界。

### 为什么三个位置处理方式不同？

| 位置 | 身份失效处理 | 原因 |
|---|---|---|
| Event Handler | return | 操作尚未提交 |
| mutationFn | throw | 操作无法执行，Promise 失败而非假成功 |
| onSuccess | return | 写入已成功，只跳过不合法的后续副作用 |

### 为什么 await 后必须再检查？

第一次校验只能保证当前时点。等待 GET 或回调延迟期间身份可能变化，旧回调如果直接清空输入框，就可能影响 B。只在接下来副作用依赖的条件可能变化时重复校验，不必机械地对每个 await 都加相同代码。

### DELETE 的 Stale Closure

React 回调捕获的是某次渲染的值；不会像 Store 一样自动读取当前选择。DELETE 成功回调在 await 后执行：

```ts
const selectedSessionId = useAgentUIStore.getState().selectedSessionId;
if (selectedSessionId === variables.sessionId &&
    isCurrentAuthSession(variables.authSessionId)) {
    selectSession(null);
}
```

`selectSession(null)` 同时清除 selectedRunId。删除 S1 等待期间若选择 S2，则保留 S2。这防止错误清除 UI 选择，不是改变数据库 DELETE 目标。

### POST 组件身份

`CreateSessionSmokePanel` 保留 authSessionId Props，同时通过 `key={authSessionId}` 重新挂载。key 不会作为普通 Props 传入；组件卸载不保证旧 Mutation 生命周期回调停止。Token 执行时从 Store 获取，不在 variables 中保存。

### 已完成竞态实验 F–J

- F：旧 PATCH 不影响新用户编辑。
- G：await 后的第二次身份检查有效。
- H：DELETE 保留新选择，删除仍被选中的资源时清空。
- I：旧 POST / DELETE 不影响新登录周期。
- J：旧 Mutation 错误不会显示给新用户。

学习者曾用临时 debugDelay 控制时序并确认已移除；本轮没有导师独立运行。针对 UI 旧快照提交入口的专门竞态测试没有单独报告，不将其当成已有专项证据。

## 8. Lesson 05：把知识迁移到 AgentRun

实际后端接口（已读 runs.controller.ts / runs.service.ts）：

| 接口 | 当前契约 |
|---|---|
| POST /runs | 创建 AgentRun，并嵌套创建新 Session；返回 runId, sessionId, question, status |
| GET /runs/:runId | 按 runId 与归属用户读取；返回上述字段及 createdAt |
| POST /runs/:runId/cancel | 只允许 pending → cancelled，返回 runId/status；404 或 409 为错误分支 |

以下是未来前端设计示例，不是已实现的 Run Query：

```ts
const runQueryKeys = {
    all: ["runs"] as const,
    detail: (authSessionId: string, runId: string) =>
        ["runs", authSessionId, "detail", runId] as const,
    list: (authSessionId: string, sessionId: string) =>
        ["runs", authSessionId, "list", sessionId] as const,
};
```

`list` 仅为未来按 Session 查询的设计；目前没有据此声称已存在独立 Run 列表接口。现有 GET /sessions/:sessionId 返回含 status 的 runs 列表。GET Run 用 useQuery，创建/取消用 useMutation。取消后刷新 Run 详情、包含 Run 状态的 Session 详情；Session 列表只有 title/createdAt/runCount 等字段，取消不改变总数量，通常无需刷新该列表。创建 Run 会新建 Session，应刷新 Session 列表；新 Run 详情若已有缓存/Observer 应按需同步，不能假定 invalidate 不存在的 Key 会创建缓存。

身份与资源是两个维度：事件时捕获 authSessionId、sessionId、runId，mutationFn 校验身份与 Token，成功回调用快照定位缓存。即使用户在同一登录周期切到另一个 Session，旧目标的合法缓存仍应同步；只有针对当前选择或局部 UI 的副作用才附加资源选择校验。

## 9. 工程调试、验收与复现

在 agent-web：

```bash
npm run build
npm run lint
npm run test
```

在仓库根目录：

```bash
git status --short
git log -1 --oneline
```

DevTools Network 检查实际方法/状态码、Pending 或 canceled（不截图泄露 Authorization）。Console 用 getQueriesData 观察缓存 Key；PostgreSQL 使用本地已知 schema/mapping 复核资源实际存在性和归属，不假设 Prisma 模型名等同数据库表名。

综合验收：登录 → GET Sessions → POST 201/GET 200 → 选择 → PATCH 200/GET 200 → DELETE 204/GET 200/选中清除 → Logout → B 登录与旧缓存不存在。用户已确认这些项目及 Build/Lint；当前没有提交 Vitest 的实际通过/失败数量与最终本地 HEAD/工作区输出。

## 10. 面试问答（先自主回答再对照）

**Q1：为什么 Zustand 不能直接替代 TanStack Query？**
可以自行实现，但缓存键、失效、去重、后台刷新、错误和请求生命周期都要自己维护。当前采用 Query 专管服务端缓存，Zustand 只管认证与共享 UI 状态。

**Q2：staleTime 与 gcTime 有何不同？**
一个是数据新鲜期，一个是未使用缓存的回收期。过期不代表删除；回收也不代表安全注销。

**Q3：isPending 与 isFetching 为什么不能混用？**
无数据的禁用 Query 可能 Pending 却没有发请求；已有数据后台刷新可能 Fetching 但不是首次 Pending。

**Q4：为什么写操作成功后不会自动刷新所有 Query？**
Mutation 与 Query 没有默认的业务依赖图。业务代码需指出哪些数据受影响，并精确 invalidation 或直接更新缓存。

**Q5：invalidateQueries 与 refetch 有何不同？**
前者标记匹配缓存失效且默认刷新活跃 Query；后者明确重新获取。失效并不一定立即请求所有缓存。

**Q6：await invalidateQueries 保证什么？**
等待相关刷新工作结束，可延长 Mutation Pending；不保证所有读请求成功，更不能把读写变成数据库事务。

**Q7：为什么 204 会导致错误 JSON 解析？**
204 没有响应体，response.json() 无内容可解析；HTTP Client 应特殊处理。

**Q8：为什么 404 与 409 要分别处理？**
404 表示资源不可访问/不存在，409 表示当前业务状态冲突。后者通常需要保留资源并告知改变状态后再试。

**Q9：为什么不把 Token 直接放在 Query Key？**
避免敏感信息进入缓存标识与调试输出，使用独立 UUID 区分认证周期即可；真正授权由后端校验 Token。

**Q10：退出登录为什么先存旧 authSessionId？**
clearAuth 后值变 null；之后再读失去旧缓存的定位信息，异步读取还可能误读新身份。

**Q11：cancelQueries、removeQueries、reset 能撤销 POST 吗？**
不能保证。它们作用于客户端 Query、缓存或 Mutation Observer。已到达服务端的写操作可能继续并提交数据库。

**Q12：为什么 mutationFn 抛错，但 onSuccess 可以 return？**
前者拒绝操作，应进入错误状态；后者写入已经成功，return 只是跳过剩余副作用。

**Q13：为什么两次身份校验不是重复工作？**
await 是可能发生身份变化的时序边界；先验证缓存副作用归属，再验证等待后的 UI 副作用。

**Q14：怎样解释 Stale Closure？**
旧回调捕获某次渲染值，不能保证读取用户最新选择；getState 在调用时取最新值。读出值后跨越新的 await 仍需考虑过期。

**Q15：POST 201 后 GET 503，怎么恢复？**
显示创建成功但刷新失败，重试 GET。重复 POST 可能重复创建；不能把同步失败当作写入失败。

**Q16：怎么设计 Run 详情 Query Key？**
以认证周期与 runId 唯一标识详情；列表另用 sessionId。取消 Run 后根据实际响应字段同步相关缓存，UI 选择只影响 UI 副作用，不决定全部缓存同步。

**Q17：当前方案还有哪些生产风险？**
Mutation 历史缓存仍可能在内存中保留；认证清理仅覆盖 Session Query；无证据表明全局刷新 Token/撤销策略已实现；后端删除 count 与 delete 存在竞态；正式 Workbench 和 SSE 持久化尚未完成验收。

## 11. 可选延伸（不属于 Day 30 新任务）

- 提取共享身份校验 helper，保持所有业务 Mutation 的身份语义一致。
- 为 Session/Run 私有 Query 建立统一认证周期清理策略，按需制定 Mutation Cache 清理和敏感信息最小化策略。
- 使用 Vitest + 可控 Promise 测试 await 前后竞态，不依赖真实网络延迟；并保留端到端 HTTP/DB 验收。
- 区分读取失败、写入失败、写入结果未知、写入成功但同步失败，改善提示与恢复策略。
- 在后续真实业务中按需引入 Optimistic Update、幂等机制、服务端并发控制；不要把教学 SmokePanel 宣称为生产实现。

## 12. 官方文档索引（供日后查阅）

- TanStack Query v5： https://tanstack.com/query/v5/docs/framework/react/overview
- Query Keys： https://tanstack.com/query/v5/docs/framework/react/guides/query-keys
- QueryClient： https://tanstack.com/query/v5/docs/reference/QueryClient
- Query Cancellation： https://tanstack.com/query/v5/docs/framework/react/guides/query-cancellation
- Mutations： https://tanstack.com/query/v5/docs/framework/react/guides/mutations

上述为查阅入口；本手册的项目实现依据是当前仓库和历史验收，不代表本轮逐页浏览了官方文档。
