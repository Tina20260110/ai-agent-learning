# project-context.md — Agent Workbench 实践项目上下文与技术契约

> **目的**：让新的 AI 会话理解 Agent Workbench 的业务、技术选择、已实现范围、API、数据库、测试/调试方法；**不能把上传的旧文件快照视作本地 Git HEAD**。
> **来源**：本轮对本地工作区的源码、README、package-lock、Prisma schema/migrations、测试与验证命令审计，以及历史学习资料。审计日期 2026-12-15。工作区根目录不是 Git 仓库；`agent-workbench-api/` 是一个尚无 commit 的独立 Git 仓库，`agent-web/` 没有独立 Git 元数据。
> **记号**：`CONFIRMED` 实际记录/提交可见；`HISTORICAL` 历史版本；`PLANNED` 只规划；`UNKNOWN` 待仓库确认。

## 1. 项目背景、业务目标与领域词汇

### 项目目标
逐步构建一个 **AI Agent Workbench**：用户可以登录、创建/选择 Session、发送 Message 或执行 AgentRun、观察模型流式回答和工具执行过程、浏览历史、取消运行、查看耗时/工具指标/Token Usage，并最终跨会话持久化、部署和展示。原计划由 v0 → v0.5 → v1 → v2/v2.1 → v3 渐进交付。

### 业务实体与区别

| 实体/概念 | 含义 | 当前权威来源 |
|---|---|---|
| User | 可登录账户，拥有 Session | PostgreSQL（NestJS Auth） |
| Session | 一段对话/任务上下文容器，可包含多条 Message、多次 Run | PostgreSQL；前端 Query 存缓存副本 |
| Message | 用户/助手的对话历史，归属于 Session | PostgreSQL |
| AgentRun | 一次独立执行记录（question、status、时间等） | 后端数据库有 Run；旧前端 Demo Run 历史仍独立存在 |
| ToolCall | 单次工具调用/当前状态（running/success/error 等） | 旧前端 Reducer/类型，服务端持久化未见完整证据 |
| ToolTimelineEvent | 工具执行事实事件（start/result/error），带身份与序号 | 旧前端 Timeline/Snapshot；未来后端 Event Log 为规划 |
| Auth Session ID | 前端每次登录 `crypto.randomUUID()` 的隔离标识 | 内存 `useAuthStore`，**非后端 Session ID / 非 JWT** |
| selectedSessionId / selectedRunId | 当前界面选择 | Zustand `useAgentUIStore` |

### v1 目标（未完全交付）
- JWT 登录与对象级授权、Session/Message/Run REST、真实 PostgreSQL 持久化。
- React 页面使用真实会话及历史，创建/更新/删除可见且缓存一致。
- SSE 流式答复与工具事件从真实后端发出并持久化；断线/重连及数据恢复策略。
- README、云部署和可演示端到端应用（原定 Week 5）。

## 2. 项目仓库与目录边界

历史对话显示学习工作区为 `ai-agent-learning`，含至少三条实践工程线：

```text
ai-agent-learning/
├── week-01/model-api-cli/   # Week 1 Node/TS + OpenAI SDK/DeepSeek 练习；Week 2 SSE/HTTP 练习的早期后端
│   └── src/
│       ├── index.ts         # CLI（历史课程）
│       ├── agent.ts         # 工具 Schema/内存 task 函数/模型请求
│       ├── http-server.ts   # /stream 或 /chat 练习；早期版本与正式 NestJS 不同
│       └── tool-call-probe.ts # 早期 function_call 测试（历史资料引用）
├── agent-web/               # React + Vite + TypeScript 前端
│   ├── src/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── api/              # http-client.ts / auth-api.ts / sessions-api.ts / api-error-message.ts
│   │   ├── query/            # query-client.ts / session-query-keys.ts（Day30）
│   │   ├── component/        # AuthSmokePanel / CreateSessionSmokePanel + Agent UI 组件
│   │   ├── store/            # useAuthStore / useAgentUIStore / useAgentRunStore
│   │   ├── domain/           # Retry / Rerun / Token/Duration/Tool Metrics 纯函数
│   │   ├── persistence/      # Snapshot、Storage、Hydration、Consistency
│   │   ├── types/            # AgentRun / Timeline 类型
│   │   ├── hooks/            # use-run-duration 等
│   │   ├── sse.ts            # SSE 解析相关
│   │   ├── steam-client.ts   # 注意历史源码文件名确为 steam-client（不是 stream-client）
│   │   ├── stream-reducer.ts / tool-call-reducer.ts / tool-timeline-reducer.ts
│   │   └── run-history-reducer.ts / agent-run-reducer.ts
│   ├── package.json
│   └── .env.local             # VITE_API_BASE_URL；真实内容不上传
└── agent-workbench-api/      # NestJS 后端（Week4 起）
    ├── src/
    │   ├── main.ts
    │   ├── app.module.ts
    │   ├── config/validate-env.ts
    │   ├── common/filters/all-exceptions.filter.ts
    │   ├── auth/             # login DTO / AuthService / JwtAuthGuard
    │   ├── sessions/        # SessionsController/Service/DTO
    │   ├── messages/        # MessagesController/Service/DTO
    │   ├── runs/            # RunsController/Service/DTO
    │   ├── prisma/          # PrismaService/Module
    │   ├── generated/prisma/ # Prisma Client 7 生成输出
    │   └── health/          # 模块存在；具体路由以源码为准
    ├── prisma/
    │   ├── schema.prisma
    │   └── migrations/
    ├── prisma7.config.ts
    ├── Dockerfile            # 历史已构建多阶段镜像；内容待 HEAD 核对
    └── compose.yaml          # PostgreSQL 与预构建 API 容器的 Compose 配置
```

**重要注意**：目录树综合历史 `find src`、上传文件、课堂目标。`src/component`（单数）已出现在前端用户实际 `find` 输出；`agent-web` 完整真实布局和各个文件是否仍存在需要以本地 `find`/`git ls-files` 为准。不要因为上图出现某文件就认定 HEAD 一定存在。

## 3. 已采用技术栈与选型理由

| 模块 | 采用/版本（历史记录） | 作用及 WHY |
|---|---|---|
| Frontend | React 19.3.0 + TypeScript 6.0.3、Vite 8.3.4 | 组件化流式交互、TS 状态/协议安全，Vite 快速开发 |
| UI | Ant Design 6.6.7 | 实现 Card/Input/Tag/ToolCallCard 等；现有组件不随意重写 |
| Client UI State | Zustand | 共享 Token、当前选择、Run 历史；通过 Selector 控制订阅范围 |
| Reducers | 纯 TypeScript React Reducer/领域函数 | Run 状态合法转移、Stream/Tool 状态、事件历史，不把副作用放 Reducer |
| Frontend server cache | TanStack Query `@tanstack/react-query@5.108.7` | QueryKey、Refetch、过期/GC、Mutation；已安装并接入 |
| HTTP | 原生 `fetch`, `ReadableStream`, `TextDecoder`, AbortController | 学习 SSE 帧解析/取消与错误边界；不等于已采用 Vercel AI SDK |
| Validation | Zod（前端 Snapshot/SSE/Tool）+ `class-validator`（后端 DTO） | 数据运行时约束；TS 类型不足以保护运行时 |
| Early LLM | `openai` JavaScript SDK + DeepSeek Responses API（曾用 `deepseek-flash`） | Week1/2 CLI、Function Calling、流式教学环境；当前模型配置需重核 |
| Backend | NestJS 12.5.1 + TypeScript 6.0.3 + Node.js（本轮命令环境 24.14.1） | Controller/Service/Module 分层、DI、Guard/Pipe/Filter |
| Database | PostgreSQL 17（Compose 镜像未固定 patch）、Prisma 7.10.1 + `@prisma/adapter-pg` 7.10.1 | 关系数据、事务/约束、类型化查询和迁移 |
| Auth | `bcrypt`, `@nestjs/jwt`, `JwtAuthGuard` | Hash + compare、签名/过期验证、所有权授权 |
| Rate limit | `@nestjs/throttler` 6.8.0 | 全局 60 秒/100 次，登录接口 60 秒/3 次；当前存储为内存（非跨实例） |
| Config/logs | `@nestjs/config` 校验、Nest Logger、Request ID Middleware | Fail Fast、分层日志、故障定位 |
| Container | Docker 29.7.2（历史）、Docker Compose + 外部命名 Volume | 重建服务、容器内 DNS、数据存续 |
| Tests | Vitest/Testing Library、浏览器 Network、curl、psql、Build/Lint | 低成本反馈；有测试，但不要求每天手写测试套件 |

**原始长期规划**包括 Next.js、Vercel AI SDK、OpenAI Agents SDK TS、Electron、pgvector、MCP、云部署；**未见证据不能将规划写为已采用**。

## 4. 运行与请求架构

### 4.1 Week 5 当前浏览器联调（已真实验证）

```text
Browser localhost:5173 (React/Vite)
  └─ AuthSmokePanel / CreateSessionSmokePanel
      ├─ useAuthStore: accessToken + authSessionId
      ├─ useAgentUIStore: selectedSessionId / selectedRunId
      ├─ TanStack Query (QueryClientProvider)
      │    ├─ GET /sessions  useQuery(['sessions',authSessionId])
      │    └─ POST /sessions useMutation + onSuccess invalidateQueries
      └─ api/{auth-api,sessions-api,http-client}
           │ HTTPS? 本地 HTTP，Origin localhost:5173
           │ Authorization: Bearer <accessToken>
           ▼
     NestJS macOS process localhost:3000
        → JwtAuthGuard → Controller → Service
        → PrismaService → PostgreSQL 容器宿主机映射 localhost:5432
```

### 4.2 Docker 同网络（历史已真实验证）

```text
Browser/Mac → 127.0.0.1:3001 → Compose api:3000
                               → DATABASE_URL host=postgres:5432
                               → Compose postgres:5432
                                  → external named volume agent_workbench_pgdata
```

- `127.0.0.1:3001:3000`：前者 Mac 端口，后者 API 容器监听端口。
- `127.0.0.1:5432:5432`：开发机只向 loopback 发布数据库端口；**容器间通过服务名 `postgres:5432`**，容器内部 `localhost` 指容器自己。
- `EXPOSE 3000` ≠ `ports` 实际发布；`depends_on` 健康检查不保证运行期连接永不掉线。
- Docker Compose 环境变量更改后，一般需要重建 API 容器令配置生效。
- 数据持久化：`agent_workbench_pgdata` external named volume；重建 postgres 容器前后曾核验 users=2、sessions=11、runs=10、messages=2，**历史时点**数据一致。
- 云部署仍属原计划：云入口 HTTPS/反向代理、云 PostgreSQL 内网连接、Secret 管理、Migration Job、备份/恢复、监控均需后续验证。

### 4.3 Week2/3 老 SSE 链路（仍未与 NestJS 业务完全统一）

```text
React Agent Workbench → readSseStream('/chat' 或旧 '/stream')
    → Week 2 Node HTTP/DeepSeek 编排练习后端
       → SSE delta/tool_start/tool_result/tool_error/done/error
    → streamReducer + toolCallReducer + Timeline + RunHistory
    → localStorage Snapshot/Hydration
```

不得假设 NestJS `/runs` 已拥有上述真实 SSE 协议，也不得把前端旧 `sessionId:'test'` 当成数据库 UUID。当前工作重点是**渐进整合，避免重写旧状态机**。

## 5. API Contracts（历史已验证，签名/响应以最新 Git 为最终准）

> 受保护 API 使用 `Authorization: Bearer <JWT>`；登录不要求 JWT。DTO 还会通过全局 `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })`。以下只写已知核心字段，不把可选/未来字段写成必需。

### 5.1 Auth

| Method | Path | 请求 | 核心响应 / 常见状态 |
|---|---|---|---|
| POST | `/auth/login` | `{ "email": string, "password": string }` | HTTP 200，至少 `{ "accessToken": "<JWT>" }`；错误邮箱/密码统一 401；超频 429 |
| GET | `/auth/me` | Bearer JWT | HTTP 200，历史 Controller 返回 `{ "userId": "<UUID>" }`；无效/过期 401 |

- 登录流程：按邮箱 `User.findUnique`，`bcrypt.compare(password, passwordHash)`，`JwtService.signAsync({sub:user.id})`；JWT Guard 的 `verifyAsync` 检查签名、过期和 issuer，限制 HS256；`decode()` 只解析，不验证。
- 当前源码 `AuthService.login` 明确返回 `{ accessToken, tokenType: "Bearer", expiresIn: 900 }`；`auth-api.ts` 使用同一类型。历史“只有 accessToken”的记录属于旧版本/旧实测，不再代表当前源码。
- 密码修改不会自动使已有 JWT 失效；服务端 Token 撤销、Refresh Token、Cookie 登录均未确认实现。

### 5.2 Sessions

| Method | Path | 关键输入 | 返回（已知） | 重要状态/规则 |
|---|---|---|---|---|
| GET | `/sessions` | JWT | `SessionSummary[]` | 200；`where: {userId}` 仅自己的会话；无 Token 401 |
| GET | `/sessions/:sessionId` | UUID、JWT | `{sessionId,title,runCount,runs:[{runId,question,status}]}` | 200，非法 UUID 400，不存在/非拥有者 404 |
| POST | `/sessions` | `{title:string}` | `SessionSummary` | 201；trim 且不允许空白 title；使用已验证 `request.user.id` 绑定 User |
| PATCH | `/sessions/:sessionId` | `{title:string}` | `{sessionId,title,runCount}` | 200；Prisma where `id+userId`；P2025 → 404 |
| DELETE | `/sessions/:sessionId` | UUID、JWT | 无 Body | 204；pending/running/paused 活跃 Run 存在 → 409；不存在/不归属 404 |

```ts
type SessionSummary = {
  sessionId: string; title: string;
  createdAt: string; // API JSON 的 ISO 时间
  runCount: number;
};
```

### 5.3 Messages

| Method | Path | 输入 | 返回/状态 |
|---|---|---|---|
| POST | `/sessions/:sessionId/messages` | `{role:'user'|'assistant', content:string}` | 201 `{messageId,sessionId,role,content,createdAt}`；Session 非拥有者 404，role 非法 400 |
| GET | `/sessions/:sessionId/messages` | UUID、JWT | 200 Message[]，`createdAt ASC, id ASC`，不存在/越权 404 |

- 业务上 Message 从属于 Session；先用 `Session.id + userId` 校验所有权后再访问 Message。
- `createdAt,id` 的排序是稳定的确定性排序，不表示随机 UUID 能还原同毫秒内的**真实先后顺序**；若严格顺序需 sequence/独立协议。
- 当前学习版允许 HTTP 客户端提交 `assistant` role，生产边界有待强化（服务端写 assistant 通常更可靠）。

### 5.4 AgentRun

| Method | Path | 输入 | 返回/状态 |
|---|---|---|---|
| POST | `/runs` | `{question:string}` | 201 `{runId,sessionId,question,status:'pending'}`；当前源码总是为当前 user 新建 Session 并通过 Nested Write 创建 Run，不支持复用已有 `sessionId` |
| GET | `/runs/:runId` | UUID、JWT | 200 `{runId,sessionId,question,status,createdAt}`；非法 UUID 400，越权/不存在 404 |
| POST | `/runs/:runId/cancel` | UUID、JWT | 200 `{runId,status:'cancelled'}`；只取消 `pending`；其他状态 409；越权/不存在 404 |

- 取消使用条件 `updateMany({ where: {id, session:{is:{userId}},status:'pending'}, data:{status:'cancelled',endedAt:new Date()} })`，`count=0` 后区分 404/409。
- 后端按 `AgentRun.session.userId` 授权，没有必要把 `userId` 复制到 Run 表。
- Day25 早期 `/runs/db-check/*` 曾是测试路由，后续清理；当前是否全部删除待 Git 核实。
- 真正 Agent 执行启动、暂停/恢复、SSE Run 事件、服务端 Tool Retry 与幂等还没有完整已验证契约。

### 5.5 辅助端点/错误格式
- `GET /health` 当前源码返回 `{ status: "ok" }`；本轮未启动服务，HTTP 可达性仍未验证。
- 全局异常过滤器历史返回 `{statusCode,message,timestamp,path}`；`message` 可能为 string 或 string[]。HTTP 日志有 `X-Request-Id`（UUID）、耗时、方法、状态。
- 401（认证）、404（不存在或非拥有者）、409（业务状态冲突）、429（限流）、503（后端不可用）已见学习和部分手动测试；不是每个端点所有分支都完成自动化回归。

## 6. Prisma/SQL 数据模型

### 6.1 关系图（实际后端方向）

```text
User (id UUID PK, email UNIQUE, password_hash, created_at)
  1 ─────── N Session (id UUID PK, title, created_at, user_id FK)
                    1 ├──── N Message (id UUID PK, session_id FK, role, content, created_at)
                      └──── N AgentRun (id UUID PK, session_id FK, question, status,
                                               created_at, started_at?, ended_at?)
```

- `Session.userId` 是从旧无 User 数据迁移过渡而来，历史 `\d sessions` 显示 **可 NULL**，虽然手动回填后当时 NULL 行数为 0；**尚不能宣称数据库已加 `NOT NULL`**。
- `User.email` 的 UNIQUE 在数据库 `\d users` 里已验收。
- Prisma 模型 TS 字段到 SQL 列：`createdAt→created_at`、`sessionId→session_id`、`userId→user_id`、`passwordHash→password_hash`；表 `@@map('sessions'/'messages'/'agent_runs'/'users')`。
- `Session→Message`、`Session→AgentRun` FK 使用 `ON DELETE CASCADE`；但**业务层仍需阻止存在活跃 Run 的 Session 删除**，当前实现存在“先查后删”并发窗口。
- PostgreSQL CHECK：`messages.role IN ('user','assistant')`（实际 `\d` 已确认）；`agent_runs.status` 合法值：`pending,running,paused,completed,failed,cancelled,interrupted`；`ended_at >= started_at`（SQL 迁移曾定义）。
- 前端 Snapshot schema 中的 Run 状态集合可能与 DB 的 `interrupted` 不完全一致，未来迁移时核对映射（不静默统一）。

### 6.2 Migration 历史（截至 Week 4）

```text
20261120090435_init_sessions_agent_runs
20261124110708_add_messages
20261124135041_add_users_and_session_owner
```

- 曾因旧 sessions 中存在数据、却尝试直接添加 `user_id NOT NULL` 触发 PostgreSQL 23502 / Prisma P3018。后手动 `prisma migrate resolve --rolled-back ...`、修复为可空迁移、`prisma migrate dev` 成功；SQL `_prisma_migrations` 有该迁移一条 rolled back 和一条 applied，共 4 行。
- 旧 Session 的归属回填必须经过明确业务确认，不能随意归属陌生用户。用户曾手动 `BEGIN; UPDATE sessions ... WHERE user_id IS NULL AND id IN (...); COMMIT;` 处理 7 条，事后 `unassigned_count = 0`（历史记录）。
- Prisma 7 `generator client { provider='prisma-client'; output='../src/generated/prisma' }`；`datasource db { provider='postgresql' }`；配置见 `prisma7.config.ts`。
- `npx prisma format`/`validate`：格式/校验；`generate`：生成 Client，不改表；`migrate dev`：开发迁移；`migrate deploy`：部署既有迁移。生产考虑独立 Migration Job，并审查 SQL。
- 状态 Timeline / Delete History 表仅是用户思考题提出的**未来提案**，未确认建立表/迁移，不能写成已实现。

## 7. 现有前端模块边界与技术决策

### 7.1 已有模块的职责
| 模块 | 职责 | 关键边界 |
|---|---|---|
| `AuthSmokePanel` | 本地登录/GET me/Session 列表教学验证 | 不是最终完整登录页面 |
| `CreateSessionSmokePanel` | `useMutation` POST Session；成功后使当前登录周期的 Session 列表 Query 失效 | 当前源码已包含 `invalidateQueries`；学习者是否完成/掌握 03-B 仍需人工确认 |
| `useAuthStore` | 内存 JWT 与每次登录的 authSessionId | 不写 localStorage；刷新丢失；登出不等于服务端撤销 JWT |
| `useAgentUIStore` | selectedSessionId/selectedRunId | 切换 Session 原子清除 Run 选择 |
| `useAgentRunStore` | AgentRun 历史及 reducer dispatch/hydration | 旧 Demo 数据未绑定真实 User 的 Server State |
| `http-client.ts` | Base URL、Bearer、JSON、AbortSignal、响应状态与错误 | `fetch` HTTP 4xx/5xx 不自动 reject；204 无 JSON |
| `api-error-message.ts` | 通用友好错误文案 | Service/业务上下文可以覆盖默认提示 |
| `auth-api.ts`、`sessions-api.ts` | 具体 API 协议层 | 不放 HTTP 基础细节、不负责后端业务验证 |
| `query-client.ts` | 共享 QueryClient | 放在组件生命周期外，Provider 位于 React Root |
| `session-query-keys.ts` | `['sessions', authSessionId]` 统一 Key | 不把 JWT 放进 Key；创建成功后由 Mutation 失效精确列表 Key |
| `stream-reducer` / `tool-call-reducer` | 流/工具状态机 | Reducer 保持纯函数、不可随意破坏终态 |
| `tool-timeline-*` | Tool Event Log 适配、归属、排序与渲染 | eventId / runId / callId / sequence 各有含义 |
| `persistence/*` | localStorage Snapshot、Zod、Hydration、防覆盖 | 不把旧本地历史当作当前用户数据库历史 |
| `domain/*` | 纯函数：Rerun、Retry 资格、Token/耗时/Tool Metrics | Tool Retry 真实后端执行未完成 |

### 7.2 Day30 最新实现（真实上传文件）

```ts
// sessions-api(1).ts
export type SessionSummary = {
  sessionId: string;
  title: string;
  createdAt: string;
  runCount: number;
};
export function getSessions(token: string, signal?: AbortSignal) {
  return apiRequest<SessionSummary[]>('/sessions', { token, signal });
}
export function createSession(token: string, title: string) {
  return apiRequest<SessionSummary>('/sessions', {
    method: 'POST', token, json: { title },
  });
}
```

```tsx
// CreateSessionSmokePanel.tsx 当前源码的关键设计
const mutation = useMutation({
  mutationFn: (newTitle: string) => createSession(accessToken, newTitle),
  retry: false,
  onSuccess: async () => {
    await queryClient.invalidateQueries({
      queryKey: sessionQueryKeys.list(authSessionId), exact: true,
    });
    setTitle('');
  },
});
// form submit 前 trim title；pending 时禁重复提交；分别显示 success/error。
```

- 历史资料确认过 POST 201、DB 行所有权、Build/Lint；本轮文件审计确认当前源码已经加入精确 `invalidateQueries`。这不是本轮对浏览器 Network/DB 的重新验收，也不能单独证明学习者已完成 03-B。
- Query 层前两课已实验 `getQueryData()`（同步缓存不发 HTTP）、`refetch()`（主动刷新）、`staleTime`/`gcTime`/焦点重获刷新；登录自动请求由 `enabled: Boolean(accessToken && authSessionId)` 控制。
- `authSessionId` 解决每次登录不同 Key，但**不能替代主动清理旧身份缓存**。用户切换隔离是后续 04-B。

## 8. 关键安全与一致性决策（保留）

1. **认证 ≠ 授权**：JWT Guard 只验证身份；每个 Session/Message/Run 读写都在 Prisma 层按 `userId`/关联检查，避免 BOLA/IDOR。
2. **HTTP 边界三层**：React UI → `*-api.ts` 业务访问模块 → `http-client.ts`。Controller/Service/Prisma 在后端独立分层。
3. **缓存副本 ≠ 权威源**：服务端历史以 PostgreSQL 为准；Query 是前端 Server State 缓存；Zustand 管客户端 UI 选择、认证凭据和当前 Demo Run 状态。
4. **本地 Snapshot 与后端归属数据分离**：切换登录用户不能混合显示旧本地历史。
5. **Run 历史不可篡改**：Rerun 建新 Run；失败 Tool Retry 不能因网络超时直接认定失败或成功。
6. **取消网络 ≠ 取消业务**：AbortController 让客户端停止 Fetch，但不保证服务器 AgentRun 终止/事务回滚。
7. **条件写入优于先查再改**：Cancel 使用 pending 状态条件；删除 Session 的“count 再 delete”仍有并发竞态，需要未来改进。
8. **服务端数据权限不可由请求 Body 提供**：`request.user.id` 必须来源于 verify 的 JWT，不信任客户端发来的 userId。
9. **保持原有技术方案**：不擅自换成 Redux、Drizzle、其他数据库、别的前端框架，不把未用的 Agents SDK 当已用。
10. **不泄密**：日志不打印用户密码、passwordHash、JWT、完整数据库 URL 或 API Key；向 AI 提交 HTTP 结果时隐藏 Header 与凭据。

## 9. 本地运行、调试与验收（历史方式）

### 9.1 前端
```bash
cd agent-web
# .env.local 中仅公共配置：VITE_API_BASE_URL=http://localhost:3000
npm run dev -- --port 5173 --strictPort
npm run build        # tsc -b && vite build
npm run lint         # eslint .
npm ls @tanstack/react-query
```

### 9.2 后端和 PostgreSQL
```bash
cd agent-workbench-api
docker compose up -d postgres
docker compose ps
docker compose exec postgres pg_isready -U agent_dev -d agent_workbench
npx prisma validate
npx prisma migrate status
# 已有 migration 时按当前开发流程执行，不能对生产库随意 migrate dev
npx prisma generate
npm run build
npm run start:dev   # 本机 API 默认 :3000（validateEnv 控制 PORT）
```

### 9.3 Docker 部署实验
```bash
docker compose up -d api
docker compose ps
docker compose logs --since=2m --tail=100 api
# 容器里的 DB URL 应指向 postgres:5432，而不是 127.0.0.1:5432
# 注意不能直接打印完整 DATABASE_URL
```

### 9.4 CORS / HTTP / 数据库核验
```bash
# 预检：Authorization 会导致跨源预检
curl -i -X OPTIONS http://localhost:3000/sessions \
  -H 'Origin: http://localhost:5173' \
  -H 'Access-Control-Request-Method: GET' \
  -H 'Access-Control-Request-Headers: Authorization'

# 未带 JWT：预期 401，说明接口有身份保护
curl -i http://localhost:3000/auth/me

# DB 模型及数据存在性；不粘贴生产机密
cd agent-workbench-api
docker compose exec postgres psql -U agent_dev -d agent_workbench -c '\d sessions'
docker compose exec postgres psql -U agent_dev -d agent_workbench -c 'SELECT COUNT(*) FROM sessions;'
```

**曾真实观察**：Day30 OPTIONS `/sessions` 204、POST 201、SQL 查得新建 `Day30 TanStack Query Mutation Test` 归属开发用户；Day29 POST `/auth/login` 200、GET `/auth/me` 200、GET `/sessions` 200；Week4 Run 状态测试和双用户 404/数据库零未授权写入。

### 9.5 测试与质量门禁
- `agent-web`：`npm run build`、`npm run lint`；`npm run test`/Vitest 可以运行，但每课不强制学习者手写测试套件，AI 可辅助生成测试供其 Review。
- `agent-workbench-api`：`npm run build`、`npm run lint`（若 package.json 有）、`npm run test`/`test:e2e`（历史脚本包含 Vitest）；以真实 package scripts 为准。
- 浏览器 DevTools Network 观察 CORS OPTIONS、实际 GET/POST、状态码、是否重复请求/Refetch。
- `curl -i` 覆盖 200/201/204/400/401/404/409/429/503 等分支；SQL 核对真实数据更改/未更改，不能只凭 HTTP 404 推断 DB 未篡改。
- Prisma Migration：检查 `migrate status` 与 `_prisma_migrations`，不能混淆 `generate` 和 schema DDL。
- 保留关键终端/截图证据，敏感信息脱敏。

### 9.6 本轮可重复验证结果（2026-12-15）
- `agent-web`: `npm test` 6 个文件/26 个测试通过；`npm run lint` 通过；`npm run build` 通过。Vite 报告产物存在约 786 kB 的 minified chunk 警告，不是失败。
- `agent-workbench-api`: `npm run build` 与 `npm run lint` 通过；`npm test` 1 个测试文件通过、5 个文件失败。失败原因是 smoke spec 未提供被测类的 Nest 依赖（例如 `HealthService`、`PrismaService`、`JwtService`），不是本轮修改造成的运行时诊断。
- 根目录 `npm run typecheck` 失败：`src/index.ts` 使用 `console`，而根 `tsconfig.json` 的 `lib` 只有 `ES2022`，未包含 `DOM`。
- 本轮未启动 API、Docker 或数据库，未重新执行 HTTP/SQL 联调；历史联调结果仍按历史证据标注，不能升级为本轮验证。

## 10. 真实 Git 仓库核实结果

```bash
# 工作区根目录：不是 Git 仓库
git -C . status --short                 # fatal: not a git repository
# 后端独立仓库：尚无 commit，所有项目文件当前为 untracked
git -C agent-workbench-api status --short --branch
git -C agent-workbench-api rev-parse HEAD # fatal: ambiguous argument 'HEAD'
find agent-web/src -maxdepth 3 -type f | sort
find agent-workbench-api/src -maxdepth 3 -type f | sort
# 确认 package scripts、Prisma schema、compose 文件和真实 API
```

核实结果：根目录无 branch/commit；`agent-web` 无独立 Git；`agent-workbench-api` 当前 branch 名为 `main`，但尚无 commit SHA，工作树内文件全部未跟踪。故不能声称存在“当前 Git HEAD”或可比较的未提交 diff。核实优先级仍为当前源码/命令结果 > 历史证据；冲突已在本文件和 `learning-progress.md` 标明。

## 11. 待确认 / 未实现清单

- 后端 Git 尚无 commit；根目录/前端无可用 Git 历史，因此无法确认历史变更归属或生成 commit 对照。
- `POST /runs` 当前源码只接受 `question` 并新建 Session；不支持复用已有 Session 的输入字段。
- 原有 Week2 SSE HTTP 服务是否仍在当前主项目部署，NestJS 是否实现了与前端兼容的流式 Run Endpoint：当前目录可见 NestJS 没有 SSE controller，仍待端到端确认。
- 当前源码已使用 `sessionQueryKeys`，且 `CreateSessionSmokePanel` 已有 `invalidateQueries`；但其浏览器/Network 行为及学习者 03-B 掌握状态仍 UNKNOWN。
- 后续 PATCH/DELETE、用户切换时主动清理 Query Cache、完整综合验收仍未开始/未确认。
- 数据库 `sessions.user_id NOT NULL` 的最终约束状态；只确认旧迁移为可空及当时历史数据已回填。
- 生产 Secrets、RefreshToken、服务端撤销 Token、多实例 Redis 限流、备份恢复、云部署、真实 Tool Retry/Resume、RAG/MCP/Electron 全链路均未验收。

> **恢复指令**：开始下一课先读 `learning-progress.md`：当前位置是 Day 30 **Lesson 03-B**，但用户本次只要求迁移，**不要直接授课或改代码**。
