# Day 30 · TanStack Query 知识卡

> Week 5 · Session CRUD、缓存一致性与认证生命周期｜2026-12-24
> 代码基线：已验收的功能提交 `0bc8a35`；本次复核 GitHub `main` 相关源码。综合联调与 Build/Lint 已由学习者确认；最终本地 HEAD、Vitest 结果明细待补录。

## 1. 一句话心智模型

TanStack Query 管理服务端数据在客户端的缓存、查询和写入生命周期；Zustand 管理跨组件共享的客户端状态；React useState 管理局部交互状态。数据库才是持久化业务数据的权威来源。

```text
React UI
  ├─ useQuery / useMutation → QueryClient / Cache
  │      ↓ sessions-api.ts → http-client.ts → NestJS → Prisma → PostgreSQL
  ├─ useAuthStore → accessToken / authSessionId
  ├─ useAgentUIStore → selectedSessionId / selectedRunId
  └─ useState → editTitle / editingSessionId / 表单状态
```

## 2. Query：查询与缓存

| 概念/API | 速记 |
|---|---|
| QueryClient / Provider | 在应用入口共享缓存与查询基础设施 |
| queryKey | 标识一份缓存；包含所有影响该查询数据归属的变量 |
| queryFn | 执行读取，返回 Promise；失败抛出异常 |
| enabled | 控制自动查询；false 不代表删除缓存，也不禁止显式 refetch |
| isPending | 尚未取得成功数据的状态；不等于正在联网 |
| isFetching | 正在执行查询，包括后台刷新 |
| isStale | 数据是否过期（需结合 enabled 等选项理解） |
| staleTime | 新鲜期；到期本身不等于立即发起 GET |
| gcTime | Query 无活跃使用后保留缓存的时长；不是登录安全策略 |
| refetch | 显式重新获取指定 Query |
| getQueryData | 同步读单条缓存，不发 HTTP |
| getQueriesData | 同步读一组匹配的缓存，不发 HTTP |

真实项目：`agent-web/src/query/session-query-keys.ts`。

```ts
export const sessionQueryKeys = {
    all: ["sessions"] as const,
    list: (authSessionId: string | null) =>
        ["sessions", authSessionId] as const,
};
```

当前 Session Query：`enabled: Boolean(accessToken && authSessionId)`、`retry: false`、`staleTime: 30_000`、`gcTime: 60_000`、`refetchOnWindowFocus: true`；将 `signal` 传到 `getSessions` → `apiRequest` → `fetch`。

## 3. Mutation：写入与同步

| HTTP | 操作 | 成功结果 |
|---|---|---|
| GET /sessions | useQuery | 200，读取列表 |
| POST /sessions | useMutation | 201，创建 |
| PATCH /sessions/:sessionId | useMutation | 200，更新标题 |
| DELETE /sessions/:sessionId | useMutation | 204，无响应体，Promise<void> |

```text
事件 → mutate(variables) → mutationFn → HTTP 写入成功
   → onSuccess → invalidateQueries(精确 Key) → 活跃 GET 刷新
   → 更新本地交互状态
```

`await invalidateQueries` 使 Mutation 等待刷新过程结束，但不保证 GET 成功，更不是数据库事务。POST 201 后 GET 503：写入成功、刷新失败；重试 GET，不盲目重复 POST。

## 4. 四个 Cache API 的区别

| API | 核心职责 |
|---|---|
| invalidateQueries | 标记匹配 Query 失效，默认重新获取活跃 Query |
| cancelQueries | 取消匹配查询；消费 AbortSignal 的 fetch 可被中止 |
| removeQueries | 移除匹配 Query 缓存 |
| clear | 清空整个 QueryClient 的 Query Cache 与 Mutation Cache |

`exact: true` 精确匹配；`sessionQueryKeys.all` 可作为前缀匹配。清除 Mutation Cache 或 `mutation.reset()` 均不能保证撤销已经发送的 HTTP 写入。`reset()` 主要重置 Mutation Observer 状态。

## 5. 认证周期：三个 ID 不混淆

- `authSessionId`：前端登录周期 UUID，重新登录即更新；不是 JWT、User ID 或业务 Session ID。
- `sessionId` / `runId`：业务资源身份。
- `accessToken`：后端 JWT 凭据，不放进 Query Key 或 Mutation variables。

退出/重新登录/登录失败的统一流程：先保存旧 authSessionId → clearAuth → 清理 UI、编辑状态、Mutation Observer → await cancelQueries(旧 Key) → removeQueries(旧 Key)。仅按新 Key 隔离不代表旧缓存已经清理。

## 6. Mutation 三层身份保护

| 时间点 | 校验 | 不一致时 |
|---|---|---|
| Event Handler | UI 渲染身份 vs Store 实时身份 | return，不提交 |
| mutationFn | variables.authSessionId vs Store 实时身份，并检查 Token | throw Error，拒绝请求 |
| onSuccess | variables.authSessionId vs Store 实时身份；await 前后均检查 | return，跳过旧副作用 |

```ts
// 示意：与当前 onSuccess 设计一致
if (!isCurrentAuthSession(variables.authSessionId)) return;
await queryClient.invalidateQueries({
    queryKey: sessionQueryKeys.list(variables.authSessionId),
    exact: true,
});
if (!isCurrentAuthSession(variables.authSessionId)) return;
// 执行当前周期的 UI 副作用
```

DELETE 还要在 await 后用 `useAgentUIStore.getState().selectedSessionId` 获取最新选择，只有当前选择仍是被删除目标才清空。React 闭包值是渲染快照，getState 是调用时的最新值（读出后也可能随时间过期）。

POST 子组件：`key={authSessionId}` 负责重新挂载；`authSessionId={authSessionId}` 负责传递所属周期。key 不是普通 Props，卸载也不等于取消 Mutation。

## 7. 常见误区

- Fresh 不代表数据库绝对最新；Stale 不代表请求失败。
- `enabled: false` 不是安全授权；前端隔离不能替代后端 JWT Guard 和对象级授权。
- mutationFn 直接 return undefined 仍可进入成功状态；被拒绝的操作应 throw。
- 204 无响应体，不应调用 response.json()。
- 一次 await 前的校验不能保证 await 后条件仍成立。
- 取消浏览器请求不保证撤销数据库写入；后端 DELETE 先 count 再 delete 存在 TOCTOU 边界。

## 8. 五道自测题（先闭卷）

1. 为什么 staleTime 和 gcTime 不能替代退出登录时的 removeQueries？
2. POST 201、GET 503 时，应重试什么，为什么？
3. 为什么 Mutation 需要保存发起时的 authSessionId，而不能只读当前身份？
4. 删除 S1 后用户选中 S2，应该如何保护当前选择？
5. 取消 Run 后，如何根据接口返回字段决定应刷新哪些缓存？

答案速查：1. 回收与身份隔离不同；2. GET，写入已成功；3. 比较来源与当前身份；4. getState + 删除目标比较；5. 优先 Run 详情及含 Run 状态的 Session 详情，列表仅在字段发生变化时刷新。

## 9. 当前验收边界

已确认 01-A 至 04-B 通过，04-B 实验 A–J 通过；Lesson 05 的综合 CRUD、身份切换、Build/Lint 和思考题已确认。最终 Test 通过/失败及数量、本地 HEAD 与工作区状态待补录。正式 Workbench 全量接入、生产级全局认证、服务端 SSE 持久化、Optimistic Update 并非本日已验收功能。
