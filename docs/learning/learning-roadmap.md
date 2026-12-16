# learning-roadmap.md — AI Agent Learning 原计划与已细化课程索引

> **用途**：在全新 AI 会话恢复原学习方向、原课程编号、依赖与阶段产物，而不是重新制定学习路线。
> **迁移基准**：截至 2026-12-15 可访问的历史对话、Project/Library Markdown 与上传文件；Day 30 最近一次实质验收为 **Lesson 03-A `useMutation` 创建 Session**。
> **最重要的来源**：《前端 → AI Agent 前端 12 周计划 .md》（标题为“修订版 12 周计划：前端 → AI Agent 前端（A 类纯前端岗）”）。本文件按照原版的**12 周**顺序保存，不擅自前移 Electron、RAG、MCP，也不把教学中的后续增强混入原始计划。
> **确定性**：`CONFIRMED` = 文档或对话明确记载；`PARTIAL` = 任务部分完成、或仅从实现推断；`UNKNOWN / 待确认` = 暂无可直接确认的原始编号/验收。新会话应先阅读 `learning-progress.md` 定位当前课程。

## 1. 学习背景、定位与最终目标

### 1.1 已有基础（CONFIRMED）
- 学习者正在从**前端开发**向 **AI Agent 前端 / AI 应用前端 / 偏前端全栈**转型；原 12 周路线图将首要岗位目标设为 **A 类纯前端岗（AI Agent 前端）**。
- 已有前端开发基础，正在通过 React、TypeScript、SSE、工具执行、持久化、NestJS 进行体系化补足。原资料曾描述 React/Next.js 的能力目标为 L3；这是**历史阶段性自评/教学定位**，不等于本次独立能力考核结果。
- 曾用“从 Angular 到 React Agent 前端”作为**博客标题示例**；它不能单独证明具体工作年限、公司经历或完整履历。真实履历与年资：**UNKNOWN / 待确认**。
- 更看重“能解释、能独立实现、能修改、能排错”，避免仅靠 Vibe Coding 快速拼出应用。

### 1.2 原始学习与求职目标
1. **短期**：掌握 LLM、Messages、Structured Output、Tool Calling 与浏览器 Streaming，完成本地 Agent 工作台。
2. **中期**：用 React + Zustand 构建可靠的 Agent 状态管理和工具可视化，接入 NestJS、PostgreSQL、Prisma、JWT、Docker，形成能演示的全栈 Agent 工作台。
3. **求职主线**：围绕 AI 应用前端、AI Agent 前端、偏前端全栈及后续 Agent 产品工程岗位，准备可展示项目、技术决策故事、简历与多轮岗位投递。
4. **后期拓展**：Agent Loop/人工审批、Electron、最小 RAG、最小 MCP、生产化、Portfolio。
5. **最终目标**：独立做出、解释、调试并部署 AI Agent 应用，而不是只能照搬 AI 生成的代码；通过项目与面试反馈获取合适的 AI 应用开发岗位。

### 1.3 原始技术栈（保留，不作为全部已采用的声明）
| 方向 | 原始规划 | 当前是否完全实现 |
|---|---|---|
| 前端 | React、TypeScript、Next.js、Zustand | React/TS/Zustand 已用；Next.js 实践范围待确认 |
| AI UI | Vercel AI SDK | **规划技术**；当前 SSE 使用过原生 Fetch/ReadableStream，不得写成已采用 SDK |
| Agent | OpenAI Agents SDK TypeScript | **规划技术**；Week 1–2 已用 `openai` JavaScript SDK 兼容 DeepSeek；不等同 Agents SDK |
| 服务端 | Node.js，优先 NestJS | 已采用 Node.js + NestJS |
| 数据 | PostgreSQL，Prisma/Drizzle | 已采用 PostgreSQL + Prisma 7；Drizzle 未见实际采用 |
| 桌面端 | Electron（Week 7–8） | 未开始/UNKNOWN |
| 部署 | Docker | 本地 Docker/Compose 已验证；云部署未验收 |
| RAG | pgvector（Week 9 前半） | 未开始 |
| MCP | TypeScript MCP Server（Week 9 后半） | 未开始 |
| Python | 只要求能读 FastAPI、改 Schema/Prompt/Tool、做联调 | 具体每周练习完成度 UNKNOWN |

## 2. 原始 **12 周**路线图（按原文顺序）

> 原始文件大多按 Week 描述，并**没有提供完整 Day 01–84 与 Lesson 的固定清单**。不要将下面第 3 节后来出现的教学编号反向伪称为原始完整逐日计划。

### Week 1–2｜AI 对话基本链路
- 学习：LLM Messages、结构化输出、Tool Calling；Streaming、停止生成、重试和超时；React 分片渲染；Tool 参数/结果卡片；错误、空、加载状态。
- 实践项目：Node/TypeScript 模型调用与 Task Agent CLI → React Agent 工作台。
- **原定交付**：Agent 工作台 **v0**（本地可运行、无后端持久化）。
- Python 穿插：Week 2 末用约 1 小时阅读 FastAPI 路由和 Pydantic Schema。
- 技术决策：Vercel AI SDK 对比原生 fetch；Tool Call 卡片状态机 `idle → loading → success/error`。
- 依赖：JS/TS/Node、消息结构 → API 调用 → 结构化输出及工具调用 → SSE → React UI。

### Week 3｜Agent UI 工程化
- 学习：Tool Timeline；运行状态机 `pending → running → paused → completed/failed`；历史编辑与重新运行；localStorage/IndexedDB 本地持久化；AbortController；失败步骤重试；Token、耗时与工具指标展示。
- 实践项目：工程化升级 Agent 工作台，保留历史 Run 和工具事件。
- **原定交付**：Agent 工作台 **v0.5**（本地持久化，可回顾历史会话）。
- Python：阅读 FastAPI Tool 函数与 SSE 端点。
- 技术决策：Zustand 与 Redux 的订阅粒度；失败重试幂等性。
- 依赖：Week 2 的 SSE/Reducers/Tool Calling → Run + Timeline → Store/Hydration → 重新运行/指标/验收。

### Week 4｜Node 全栈基础
- 学习：NestJS（或 Next.js API Route）；User、Session、Message、AgentRun；Prisma/Drizzle Migration；Session CRUD、Message、Run；基本 JWT/session 认证；日志、限流；Dockerfile/Compose + PostgreSQL。
- 实践项目：独立的 Node 服务端和 PostgreSQL 持久化层。
- **原定交付**：独立可运行的后端服务，供前端 API 读写。
- Python：阅读 FastAPI pytest 测试结构。
- 技术决策：NestJS vs Express；Message/AgentRun 为什么分表。
- 依赖：Week 3 的实体/状态模型 → 数据库关系 → Controller/Service/Prisma → 鉴权/授权 → 运行部署。

### Week 5｜全栈联调与 Electron 准备
- 学习：前端接 API（创建会话、发送消息、加载历史）；SSE 流数据持久化；云端部署（原文候选 Vercel/Railway 前端 + Render/Fly 后端）；README 架构图/技术栈/功能；2 分钟演示。
- 实践项目：统一 React + NestJS + PostgreSQL 的 Agent 工作台。
- **原定交付**：Agent 工作台 **v1**（在线可访问、流式 + 工具卡片 + 持久化）。
- Python：为 FastAPI 项目增加 Pydantic 字段并修改 Tool 函数。
- 技术决策：SSE 指数退避与消息 ID 续传；PostgreSQL vs MongoDB。
- 依赖：Week 4 API/auth/DB + Week 3 UI/SSE → 前端联调 → 服务端 SSE 持久化 → 部署和演示。
- **当前进度**：正在 Week 5 Day 30；整体交付未完成。

### Week 6｜首轮投递 + 面试反馈
- 周一至三：打磨简历（突出 v1）；周四至日：每天投递 5–10 个 AI 应用前端/偏全栈岗位。
- **原定交付**：简历 v1 + 至少 20 次投递；每次面试后记录反馈并调整 Week 7–8 优先级。
- Python：阅读 FastAPI SSE 数据格式，和 Node 前端对齐。
- **原文强调本周不学新技术，只投递和收集反馈。**
- 依赖：Week 5 的可演示项目、README 与技术决策故事。

### Week 7｜Agent Loop + Electron 壳（并行）
- Agent Loop：多步骤工具调用、人工审批、中断后恢复、幂等。
- Electron：main/renderer 隔离、IPC、本地 SQLite/JSON 保存、托盘。
- Vibe Coding：2 次 × 30 分钟短原型（示例：审批式邮件草稿 Agent）。
- **交付**：Agent 工作台 v2（多步 + 审批）+ Electron 可运行桌面版（无自动更新）。
- Python：修改 FastAPI Prompt 并观察输出。
- 决策：审批事件驱动 vs 轮询；`nodeIntegration` 关闭的安全原因。
- 依赖：Week 5 v1、SSE/状态机、Tool 身份和安全边界。

### Week 8｜Agent 增强 + 第二轮投递
- Agent：写操作 vs 只读工具权限、短期 Memory；Electron 快捷键 `Ctrl+Shift+A`；2 次 × 30 分钟 Vibe Coding 训练；周二至周日第二轮投递。
- **交付**：Agent 工作台 v2.1 + Electron 演示版。
- Python：FastAPI SSE 前后端联调。
- 决策：Tool Call 前权限检查、短期 Memory 过期策略。
- 依赖：Week 7 的 Agent Loop 与 Electron 壳。

### Week 9｜最小 RAG + 最小 MCP
- 前 3–4 天 RAG：按段切块、Embedding（原计划示例 `text-embedding-ada-002` 或本地模型；实际实施前再选型）、pgvector cosine 检索、引用片段高亮、相关度不足拒答。
- 后 3–4 天 MCP：TypeScript MCP Server 暴露 2 个工具（示例天气/GitHub Issues），通过 Agents SDK 接入、`list_tools → call_tool → 展示`。
- **交付**：文档问答 RAG Demo + 自定义 MCP 工具 Demo。
- Python：添加 FastAPI Tool 和 Schema。
- 决策：为什么最小 RAG 不做 rerank；MCP 标准化工具调用。
- 依赖：Agent 工具执行/后端服务 + PostgreSQL + 前端展示。

### Week 10｜生产化加固
- 20–30 条固定评测用例；工具成功率；首 Token 时间/端到端耗时；Trace 与错误日志；Prompt Injection 基础防护；Playwright/Vitest 关键路径；架构图和 README 更新。
- **交付**：Agent 工作台 v3（基本可观测与安全）。
- Python：阅读 FastAPI 异常处理中间件。
- 决策：评测边界与故障注入；Prompt Injection 防护局限。
- 依赖：可运行 v1/v2 与可评测 Agent 链路。

### Week 11｜AI 辅助编程显性化 + 第三轮投递
- AI Engineering Log：记录 Cursor/Claude Code 的使用情境、上下文、生成结果、人工修改、耗时对比；写博客或 LinkedIn；第三轮投递。
- **交付**：公开 AI Engineering Log + 技术文章/帖子。
- Python：调整 FastAPI Tool 返回格式。
- 决策：何时信任 AI、何时必须人工重写。
- 依赖：前 10 周项目与真实排错/设计日志。

### Week 12｜收尾与复盘
- 以 Next.js Portfolio 汇总作品和链接；录制 3–5 分钟覆盖 Workbench/RAG/MCP/Electron 的演示；更新简历 v3；持续投递。
- **交付**：Portfolio 网站 + 完整演示视频。
- 依赖：Week 5/7/8/9/10 的作品及 Week 6/8/11 的面试反馈。

### 全周期附加任务（原文）
- 每周至少 1 个技术决策故事（Obsidian/Notion）；Week 7 起每周 2 次 30 分钟 Vibe Coding 原型，存 `prototypes/`。
- Python 维护每周约 2–3 小时；每天至少 1 次 Git commit，持续维护 README，每周更新 AI Engineering Log。
- 三波投递：Week 6、Week 8、Week 11（原文“三波投递节奏”小标题下未提供额外细节）。
- 原计划中的时间和投递数量属于**目标**；当前是否已执行：UNKNOWN。

## 3. 实际教学中已出现的 Day 编号和名称（非原计划新增）

> 状态是“有足够证据完成该日主要教学实践”而非生产质量保证。精确 Lesson 名称只在找到明确来源时列出；其他均标 `Lesson 细目 UNKNOWN`。

| Week | Day | 课程主题（以历史资料为准） | 状态 / 说明 |
|---|---:|---|---|
| 1 | 01 | LLM 基础与调用架构 | 已学习；发现 Day 1 Flashcards；Lesson 细目 UNKNOWN |
| 1 | 02 | Messages、Prompt 与上下文 | 已学习（Day 6/7 复盘引用）；Lesson 细目 UNKNOWN |
| 1 | 03 | Node.js + TypeScript 调用真实 LLM API | 已完成核心练习；Lesson 细目 UNKNOWN |
| 1 | 04 | Structured Output + Zod | 已完成；Day 4 知识卡记录 Lesson 01–07 |
| 1 | 05 | Tool Calling 完整闭环 | 已完成；Day 5 笔记记录 Lesson 01–05 |
| 1 | 06 | 从 API Demo 到可交互 Task Agent CLI | 已完成；Lesson 细目 UNKNOWN |
| 1 | 07 | CLI 工程边界、独立复盘与面试表达 | 已完成；Lesson 细目 UNKNOWN |
| 2 | 08 | Streaming + AbortController + streamReducer | 已完成；Lesson 细目 UNKNOWN |
| 2 | 09 | Node HTTP SSE、浏览器解析、Zod | 已完成；Lesson 细目 UNKNOWN |
| 2 | 10 | React Chat UI 流式渲染 | 已完成；Lesson 细目 UNKNOWN |
| 2 | 11 | Streaming 取消、资源清理、错误恢复、竞态 | 已完成；笔记记录 Lesson 01–05 |
| 2 | 12 | Tool Calling UI 与 Tool 状态机 | 已完成；Lesson 细目 UNKNOWN |
| 2 | 13 | React Agent v0 集成与工程化 | 已完成；用户报告 9 项端到端验收通过 |
| 2 | 14 | Week 2 综合复盘 / v0 阶段验收 | 已复盘；Day 14 本日未重新执行全仓库测试 |
| 3 | 15 | AgentRun 状态机与运行历史 | 已完成；Lesson 细目 UNKNOWN |
| 3 | 16 | Tool Execution Timeline / Event Log | 已完成；Lesson 细目 UNKNOWN |
| 3 | 17 | Zustand 共享状态边界 | 已完成；Lesson 细目 UNKNOWN |
| 3 | 18 | Agent Snapshot、Persistence、Hydration | 已完成；Lesson 细目 UNKNOWN |
| 3 | 19 | 历史编辑、Rerun、安全 Tool Retry 前端契约 | 已完成教学/部分模拟验证；详细 Lesson 见下 |
| 3 | 20 | Token / Duration / Tool Metrics 主题 | **具体当日官方题名及逐 Lesson 验收 UNKNOWN**；有相关文件和后续进度佐证 |
| 3 | 21 | Agent Workbench v0.5 收官与集成验收 | 已布置 Day 21 计划；逐条验收是否全部通过 UNKNOWN |
| 4 | 22 | NestJS Controller/Service 与 Mock `/runs` API | 有 Day25 回顾证据；精确 Lesson 细目 UNKNOWN |
| 4 | 23 | PostgreSQL 数据模型设计、SQL 推演 | 已完成设计学习；当日未实机连接 DB，不能当成迁移完成 |
| 4 | 24 | NestJS + Docker PostgreSQL + Prisma 真正落库 | 已完成，知识卡及迁移/事务验证 |
| 4 | 25 | PostgreSQL 真实 AgentRun API | 已完成 POST/GET/Cancel，包含条件更新与状态码验收 |
| 4 | 26 | Session / Message CRUD | 已完成主要后端练习与 HTTP 验收 |
| 4 | 27 | User / bcrypt / JWT / 对象级授权 | 已完成双用户对抗、数据库复核 |
| 4 | 28 | 后端工程化：日志、配置、限流、Docker/Compose、Volume、Migration | 已完成本地验证与周复盘 |
| 5 | 29 | HTTP Client、CORS、JWT 联调、Server/Client State、请求竞态 | 已完成，知识卡与复习手册生成 |
| 5 | 30 | TanStack Query、Session CRUD 与缓存一致性 | **进行中；Lesson 03-A 已验收，下一节 03-B** |

### Day 19 已确认 Lesson 精细编号（保留）
- `01-A` RerunDraft / prepareRerunDraft；`01-B` 历史 Run 编辑模式。
- `02-A` createRerunAgentRun；`02-B` executeAgentRun 重构与 SSE 入口。
- `03-A` assessToolRetry；`03-B1` resolveFailedToolTarget；`03-B2` assessRetryRequest。
- `03-C1` createToolRetryRequest；`03-C2` beginRetrySubmission；`03-C3` markRetryUncertain；`03-C4` finishConfirmedRetry；`03-D` Tool Retry flow 测试。
- **边界**：这些是前端请求资格与模拟状态契约，**不是已完成真实服务端重试**。

### Day 21 已发现的教学安排（不等于全通过）
`01-A` Dashboard Panel 挂载；`01-B` Dashboard 冒烟；`02` 历史持久化恢复验收；`03` Stream/Abort/Rerun/Retry 合约回顾；`04` v0.5 质量门禁。具体完成证据需核对历史记录/仓库。

### Day 29 已确认细化教学编号
- `01` HTTP Client（更细原始编号 UNKNOWN）；`02-A` CORS / Preflight；`02-B` React JWT 登录；`03-A` API 错误处理；`03-B` 真实 Session 列表。
- `04-A` Server State vs Client State；`04-B` selectedSessionId；`04-C-1` 共享 Auth Store；`04-C-2` 认证切换与竞态。
- 已完成；参见 Day29 两份 Markdown 复习资料。

### Day 30 已确定的大纲（按当时课堂，不调整编号）
| Lesson | 名称 / 目标 | 当前状态 |
|---|---|---|
| 01-A | TanStack Query 安装、QueryClient、Provider | ✅ 已完成 |
| 01-B | 第一个 useQuery；认证周期隔离、AbortSignal | ✅ 已完成 |
| 02-A | Query Key、getQueryData 与缓存读取 | ✅ 已完成 |
| 02-B | staleTime / gcTime / 自动 Refetch | ✅ 已完成，A/B/C 浏览器实验验收 |
| 03-A | useMutation 创建 Session、POST 201、DB 复核 | ✅ **最近完成，尚未进行新会话的代码重新核验** |
| 03-B | invalidateQueries：创建成功后刷新 Sessions 列表 | ⏭ **下一节，尚未布置具体作业，也未验收** |
| 04-A | Session PATCH / DELETE、409 | 未开始 |
| 04-B | 登录身份切换、缓存隔离/清理 | 未开始 |
| 05 | Day 30 综合验收、知识卡、复习资料 | 未开始 |

> **重要**：用户要求“仅迁移上下文”，本轮**不得开始 03-B**。继续学习前先按 `learning-progress.md` 对照最新 Git 代码。Day 31 及以后详细 Lesson 编号：**UNKNOWN / 待确认**，不要擅自编排。

## 4. 核心课程前置依赖图

```text
Week 1: LLM/Messages → SDK调用 → JSON Schema/Zod → Tool Calling → Task Agent CLI
                                  ↓
Week 2: Streaming → HTTP SSE → React Reducer/Abort → Tool Card → Agent v0
                                  ↓
Week 3: Run/Timeline → Zustand → Snapshot/Hydration → Rerun/Retry 设计 → v0.5
                                  ↓
Week 4: NestJS/DTO → PostgreSQL/Prisma → Session/Message/Run → JWT/Authz
                                          → Docker/Compose/Migration
                                  ↓
Week 5: HTTP Client/CORS/Auth → QueryClient/useQuery → Query Key/缓存时效
                               → useMutation POST (Day30 03-A 已完成)
                               → invalidateQueries (Day30 03-B 下一步)
                               → PATCH/DELETE + 用户隔离 → SSE真实持久化 → v1
                                  ↓
Week 6 求职 → Week 7 Agent Loop/Electron → Week 8 增强/投递
                  → Week 9 RAG/MCP → Week 10 生产化 → Week 11 展示/投递
                  → Week 12 Portfolio/复盘
```

## 5. 溯源与待确认清单

**主要来源**：原始《前端 → AI Agent 前端 12 周计划 .md》；`Week1_Day*_Core_Notes.md`、`Week2_Day*_Core_Notes.md`、`knowledge-card*.md`、Day19 `learning-review.md`、`Day21_开课任务.md`、`Day24...复盘.md`、`Week4_NestJS_Prisma_JWT_Docker_周复习手册.md`、Day29 知识卡、最近对话与附件。

**UNKNOWN / 待确认**：完整 Day 1–84 的“原始逐日课程表”并未在原始 12 周文档中出现；大多数旧 Lesson 原始编号、Week 3 Day 20 全部验收、Week 3 Day 21 全部验收、Next.js/Electron/RAG/MCP/云部署实践成果、投递真实数量，以及当前本地 Git HEAD。

**维护原则**：本文件记录“计划与课程序列”；实际完成进度写入 `learning-progress.md`，真实代码与 Contracts 以仓库为准，禁止因课程名称而推断已实现。
