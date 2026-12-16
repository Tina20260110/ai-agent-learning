# Agent Web Workbench

React 19 + TypeScript + Vite 构建的 AgentRun 前端工作台。

## v0.5 功能边界

v0.5 聚焦 AgentRun 的本地恢复、SSE 事件展示和前端观测指标。下表明确当前版本已经真实实现的能力，以及仍属于后续阶段的部分：

| 能力 | 当前范围 |
| --- | --- |
| AgentRun 历史记录 | 本地持久化与恢复 |
| SSE Tool Timeline | 前端事件记录与展示 |
| Run Duration | 已支持实时与最终耗时 |
| Tool Metrics | 已支持次数、状态、成功率与耗时 |
| Token Usage | 数据模型已完成，真实 SSE Usage 尚未接入 |
| Tool Retry | 前端资格判断与防重复提交逻辑已实现；真实服务端重试执行留待后续 |
| Tool Duration | 前端观测时间，非服务端权威耗时 |

### 当前版本不承诺的能力

- Token Usage 尚未从真实 SSE 流接入，因此界面中的 Usage 数据不能视为完整的服务端统计。
- Tool Retry 目前只负责前端判断和防重复提交，尚不触发真实的服务端重试执行。
- Tool Duration 是根据前端收到的事件时间计算的观测值，不代表服务端权威耗时。

## 开发

```bash
npm ci
npm run dev
```

开发代理会将 `/chat` 转发到 `http://localhost:3000`，需要单独启动兼容的流式聊天后端。

## 验证

```bash
npm test
npm run lint
npm run build
```

## 项目结构

- `src/App.tsx`：协调聊天流、Run 历史和快照恢复。
- `src/component/`：界面组件。
- `src/store/`：Zustand 状态存储。
- `src/domain/`：重试、耗时、Tool Metrics 和 Token Usage 等业务逻辑。
- `src/persistence/`：快照校验、持久化和恢复。
- `src/types/`：共享的 Run 与 Timeline 类型。
