import { useEffect, useReducer, useRef, useState } from "react";
import { initialState, streamReducer } from "./stream-reducer.ts";
import type { SseEvent } from "./sse.ts";
import { readSseStream } from "./steam-client.ts";
import { toolCallReducer } from "./tool-call-reducer.ts";
import { Card, Button, Divider, Flex } from "antd";
import ChatInput from "./component/ChatInput.tsx";
import ToolCallCard from "./component/ToolCallCard.tsx";
import AnswerPanel from "./component/AnswerPanel.tsx";
import type { AgentRun } from "./types/agent-run.ts";
import { toolTimelineReducer } from "./tool-timeline-reducer.ts";
import { toToolTimelineEvent } from "./tool-timeline-adapter.ts";
import RunHistoryList from "./component/RunHistoryList.tsx";
import SelectedRunDetail from "./component/SelectedRunDetail.tsx";
import { useAgentRunStore } from "./store/useAgentRunStore.ts";
import { saveAgentSnapshot, type StoragePort } from "./persistence/agent-storage.ts";
import { prepareHydration } from "./persistence/prepare-hydration.ts";
import { createSnapshot } from "./persistence/agent-snapshot.ts";
import { createRerunAgentRun, prepareRerunDraft } from "./domain/rerun-draft.ts";
import { AuthSmokePanel } from "./component/AuthSmokePanel.tsx";
type HydrationStatus =
  | "initializing"
  | "ready"
  | "blocked"
  | "error";

type PersistenceStatus =
  | "idle"
  | "pending"
  | "saved"
  | "save_failed";

export default function App() {
  console.count("App render");
  const [input, setInput] = useState("");
  const [editingSourceRunId, setEditingSourceRunId] = useState<string | null>(null);
  const [submittedQuestion, setSubmittedQuestion] = useState("");

  const [streamState, dispatch] = useReducer(streamReducer, initialState);
  const [toolCalls, dispatchTool] = useReducer(toolCallReducer, []);
  // const [runHistory, dispatchRun] = useReducer(runHistoryReducer,[]);
  const dispatchRun = useAgentRunStore((state) => state.dispatchRun);
  const [timeline, dispatchTimeline] = useReducer(toolTimelineReducer,[]);
  //  防止旧请求异步回调影响新请求
  const requestIdRef = useRef<number>(0);
  //  管理当前请求的取消控制器
  const controllerRef = useRef<AbortController | null>(null);
  //  记录当前请求对应哪个 AgentRun
  const activeRunIdRef = useRef<string | null>(null);

  const isStreaming = streamState.status === "streaming";

  const sequenceByRunRef = useRef(
    new Map<string, number>()
  );

  const runs = useAgentRunStore(
    (state) => state.runs
  );
const [persistenceStatus, setPersistenceStatus] = useState<PersistenceStatus>("idle");
  const [hydrationStatus, setHydrationStatus] = useState<HydrationStatus>("initializing");
  const [autoSaveAllowed, setAutoSaveAllowed] = useState(false);
  const hydrateRuns = useAgentRunStore(
    (state) => state.hydrateRuns
  );
  // 初始化 hydration : 把持久化数据恢复到内存
  useEffect(() => {
    const storage: StoragePort = {
      getItem: (key) => window.localStorage.getItem(key),
      setItem: (key, value) =>
        window.localStorage.setItem(key, value),
    };

    const result = prepareHydration(storage);

    //  1：
    // result.status === "empty"
    // → 初始化成功，没有历史数据
    // → 允许后续自动保存
    if(result.status === "empty") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setAutoSaveAllowed(true);
      setHydrationStatus("ready");
      return;
    }

    // result.status === "error"
    // → 设置 error
    // → 禁止自动保存
    if(result.status === "error") {
      setHydrationStatus("error");
      setAutoSaveAllowed(false);
      return;
    }

    // result.status === "prepared"
    // 继续判断 result.plan.status
    if(result.status === "prepared") {

      // plan.status === "blocked"
      // → 设置 blocked
      // → 禁止自动保存
      if(result.plan.status === "blocked") {
        setHydrationStatus("blocked");
        setAutoSaveAllowed(false);
        return;
      }

      // plan.status === "ready"
      // → hydrateRuns(plan.runs)
      // → dispatchTimeline({ type: "hydrate", events: plan.timeline })
      if(result.plan.status === "ready") {
        // 恢复 Runs + Timeline
        hydrateRuns(result.plan.runs);
        dispatchTimeline({ type: "hydrate", events: result.plan.timeline });
        
        // 根据 plan.report.warnings.length
        // 决定 autoSaveAllowed
        setAutoSaveAllowed(result.plan.report.warnings.length === 0);

        // 最后将 hydrationStatus 设置为 ready
        setHydrationStatus("ready");

      }
    }

  }, [hydrateRuns]);

  // 自动保存自动持久化: 把内存数据保存到持久化存储。
  useEffect(() => {
    if(hydrationStatus !== "ready") {
      return;
    }

    if(!autoSaveAllowed) {
      return;
    }
    // 新数据发生变化，尚未完成持久化
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPersistenceStatus("pending");
    const timer = setTimeout(() => {
      const storage: StoragePort = {
        getItem: (key) => window.localStorage.getItem(key),
        setItem: (key, value) =>
          window.localStorage.setItem(key, value),
      };

      const snapshot = createSnapshot(
        runs,
        timeline,
        new Date().toISOString()
      );


      const result = saveAgentSnapshot(storage, snapshot);

      if(result.ok === false) {
        console.log(result.error);
        setPersistenceStatus("save_failed");
      } else {
        setPersistenceStatus("saved");
      }
    }, 500)
    
  return () => clearTimeout(timer);
  }, [
    hydrationStatus,
    autoSaveAllowed,
    runs,
    timeline,
  ]);

  function startEditRun(run: AgentRun) {
    // 记录 editingSourceRunId
    setEditingSourceRunId(run.runId);
    setInput(run.question);
  }

  function nextSequence(runId: string): number {
    const current =
      sequenceByRunRef.current.get(runId) ?? 0;

    const next = current + 1;

    sequenceByRunRef.current.set(runId, next);

    return next;
  }

  function createNormalAgentRun(
    question: string
  ): AgentRun {
    const runId = crypto.randomUUID();

    return {
        runId,
        sessionId: "test",
        question,
        status: "pending",
        createdAt: new Date().toISOString(),
        toolCalls: [],
    }
  }

  // function handleCreateRun(question: string): string {
  //   const runId = crypto.randomUUID();

  //   const agentRun: AgentRun = {
  //     runId,
  //     sessionId: "test",
  //     question,
  //     status: "pending",
  //     createdAt: new Date().toISOString(),
  //     toolCalls: [],
  //   }
  //   dispatchRun({type: "add", run: agentRun})
  //   dispatchRun({type: "runAction", runId, action: {type: "start", at: new Date().toISOString()}})
  

  //   return runId;
  // }
// 合理的结束语义是：
// 情况	                  处理者
// SSE done	             onEvent → completed
// SSE error	           onEvent → failed
// 网络异常	              catch → failed
// 没收到终止事件便断流	    catch → failed
// AbortSignal 被触发	    catch → cancelled
  const onEvent = (event: SseEvent) => {
    switch (event.type) {
      case "delta":
        dispatch({ type: "delta", text: event.text });
        break;
      // SSE error 是协议层明确收到的失败终止事件
      case "error":
        dispatch({ type: "fail", message: event.message });
        dispatchTool({type: "interruptRunning"})
        break;
      case "done":
        dispatch({ type: "complete" });
        break;
      case "tool_start":
        dispatchTool({
          type: "start",
          callId: event.callId,
          name: event.name,
          args: event.args,
        });
        break;
      case "tool_result":
        dispatchTool({
          type: "success",
          callId: event.callId,
          result: event.result,
        });
        break;
      case "tool_error":
        dispatchTool({
          type: "fail",
          message: event.message,
          callId: event.callId,
        });
    }
  };

  const handleSubmit = () => {
    const question = input.trim();
    if (!question) return;
    if (hydrationStatus !== "ready") return;
    if (controllerRef.current !== null) return;

    let nextRun: AgentRun;
    if(editingSourceRunId === null) {
      nextRun = createNormalAgentRun(question);
    } else {
      const sourceRun = runs.find((run) => run.runId === editingSourceRunId);
      if (sourceRun === undefined) {
        console.error("sourceRun not undefined");
        return;
      }
      const draftResult = prepareRerunDraft(sourceRun, question);
      if(draftResult.ok === false) {
        console.error(draftResult.error);
        return;
      }
        nextRun = createRerunAgentRun(draftResult.draft, crypto.randomUUID(), new Date().toISOString());
      
    }
    setSubmittedQuestion(question);
    executeAgentRun(nextRun);
    setEditingSourceRunId(null); 
  };

  async function executeAgentRun(
    run: AgentRun
  ): Promise<void> {
    //  1：检查是否已有活跃请求
    if (controllerRef.current !== null) {
      return;
    }

    //  2：检查 Hydration 是否 ready, 避免恢复历史时创建新 Run，随后又被 Hydration 覆盖。
    if (hydrationStatus !== "ready") {
      return;
    }

    //  3：从 run 提取 runId 和 question
    const {runId, question} = run;

    //  4：创建 requestId 和 AbortController
    const requestId = ++requestIdRef.current;
    const controller = new AbortController();
    controllerRef.current = controller;

    dispatch({ type: "start" });
    
    //  5：添加 Run 到 Zustand
    dispatchRun({type: "add", run})

    //  6：将 pending 转成 running
    dispatchRun({type: "runAction", runId, action: {type: "start", at: new Date().toISOString()}})
    dispatchTool({ type: "reset" }); // 新请求清空工具记录
    //  7：复用之前的 SSE 逻辑

    activeRunIdRef.current = runId;
    try {
      await readSseStream(
        "/chat",
        question,
        (event) => {
          // 请求竞态保护
          if (requestId === requestIdRef.current 
            && activeRunIdRef.current === runId
            && !controller.signal.aborted
          ) {
            onEvent(event);
            if (event.type === "done") {
              dispatchRun({
                type: "runAction", 
                runId,
                action: {
                  type: "complete", 
                at: new Date().toISOString()
                }
              })
            }
            if(event.type === "error"){
              dispatchRun({
                type: "runAction",
                runId,
                action: {
                  type: "fail",
                  at: new Date().toISOString(),
                  message: event.message,
                },
              });
            }
            if (event.type === 'tool_start' || event.type === 'tool_result' || event.type === 'tool_error') {
              const sequence = nextSequence(runId);
              const eventId = crypto.randomUUID();
              const timeStamp = new Date().toISOString();
              const timelineEvent = toToolTimelineEvent(event, runId, eventId, sequence, timeStamp);
              if (timelineEvent!== null) {
                dispatchTimeline({type: "append", event: timelineEvent});
              }
            }
          }
        },
        controller.signal,
      );
    } catch (error: unknown) {
      if (requestId !== requestIdRef.current) return;
      if (runId!==activeRunIdRef.current) return;
      // 用户取消
      if (controller.signal.aborted) {
        dispatch({ type: "abort" });
        dispatchTool({ type: "cancelRunning" });
        dispatchRun({
          type: "runAction", 
          runId,
          action: {
            type: "cancel", 
          at: new Date().toISOString()
          }
        })
      } else {
        // 网络异常
        dispatch({ type: "fail", message: "请求失败，请稍后重试" });
        dispatchTool({type: "interruptRunning"});
        dispatchRun({
          type: "runAction", 
          runId,
          action: {
          type: "fail", 
          at: new Date().toISOString(),
          message: "请求失败，请稍后重试"
          }
        })
      }
    } finally {
      // 清理时最好确认 Ref 里保存的还是当前请求对应的 Controller，避免旧请求清理掉新请求的引用
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
      if (activeRunIdRef.current === runId) {
        activeRunIdRef.current = null;
      } ;
    }
    //  8：保留 catch / finally 清理
  }

  const handleStop = () => {
    controllerRef.current?.abort();
  };

  return (
    <Flex align="center" justify="center">
      <AuthSmokePanel />
      <Card style={{ width: 600 }}>
        {submittedQuestion && (
          <section>
            <h3>用户</h3>
            <p>{submittedQuestion}</p>
          </section>
        )}

        <div>
          {toolCalls.map((tool) => (
            <ToolCallCard key={tool.callId} tool={tool} />
          ))}
        </div>

        <div>
          {streamState.status === "streaming" && (
            <Button onClick={handleStop}>停止生成</Button>
          )}
        </div>

        <AnswerPanel streamState={streamState}></AnswerPanel>

        <Divider />
        <ChatInput
          value={input}
          onChange={setInput}
          onSubmit={handleSubmit}
          disabled={isStreaming}
        />
      </Card>
      <Card style={{ width: 600 }}>
        <div>{persistenceStatus}</div>
        <RunHistoryList/>
        <SelectedRunDetail events={timeline} onEditRun={startEditRun} />
      </Card>
      
    </Flex>
    
  );
}
