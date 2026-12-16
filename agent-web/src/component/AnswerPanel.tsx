import { Flex, Tag, Typography } from "antd";
import type { StreamState } from "../stream-reducer";

type AnswerPanelProps = {
  streamState: StreamState;
};

export default function AnswerPanel({ streamState }: AnswerPanelProps) {
  return (
    <section style={{ margin: 20 }} aria-label="AI 回答">
      <Flex justify="space-between" align="center">
        <Typography.Title style={{ margin: 0 }} level={5}>
          AI 回答
        </Typography.Title>
        <Tag>{streamState.status}</Tag>
      </Flex>

      {streamState.status === "streaming" && <p>AI 正在生成回答...</p>}

      <div
        aria-live="polite"
        aria-atomic="false"
        style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
      >
        {streamState.text}
      </div>
      {streamState.status === "error" && (
        <Tag color={"error"}>错误信息：{streamState.error}</Tag>
      )}
      {streamState.status === "aborted" && <p>取消生成</p>}
    </section>
  );
}
