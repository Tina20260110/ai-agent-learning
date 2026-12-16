import { Card, Typography, Tag, Flex } from "antd";
import type { ToolCall } from "../tool-call-reducer";
import {
    CheckCircleOutlined,
    ClockCircleOutlined,
    CloseCircleOutlined,
    ExclamationCircleOutlined,
} from '@ant-design/icons';


type ToolCallCardProps = {
    tool: ToolCall;
}

export default function ToolCallCard(props: ToolCallCardProps) {
    const { tool } = props;
    const iconMap = {
        success: <CheckCircleOutlined />,
        running: <ClockCircleOutlined />,
        cancelled: <CloseCircleOutlined />,
        error: <ExclamationCircleOutlined />,
        interrupted: <ExclamationCircleOutlined />,
    };
    const statusColor = {
        running: "processing",
        success: "success",
        error: "error",
        cancelled: "default",
        interrupted: "warning"
    } as const; 

    return (
        <Card>
            <Flex justify="space-between" align="center">
                <Typography.Title level={5} style={{ margin: 0 }}>{tool.name}</Typography.Title>
                <Tag color={statusColor[tool.status]} icon={iconMap[tool.status]}>执行状态： {tool.status}</Tag>
            </Flex>
            <Typography.Title level={5}>调用参数：</Typography.Title>
            <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                        {JSON.stringify(tool.args, null, 2)}
                    </pre>

            {tool.status === 'success' && (
                <>
                    <Typography.Title level={5}>工具调用结果：</Typography.Title>
                    <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                        {JSON.stringify(tool.result, null, 2)}
                    </pre>
                </>
                )}
            {tool.status === "error" && (
                <Typography.Text type="danger">{tool.error}</Typography.Text>
            )}
            {tool.status === "cancelled" && (
                <Typography.Text type="warning">工具执行已取消</Typography.Text>
            )}
            {tool.status === "interrupted" && (
                <Typography.Text type="warning">请求已中断，工具执行结果未确认</Typography.Text>
            )}
        </Card>
    )
}