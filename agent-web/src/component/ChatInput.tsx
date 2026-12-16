import { Form, Input, Button } from "antd";

type ChatInputProps = {
    value: string;
    onChange: (value: string) => void;
    onSubmit: () => void;
    disabled: boolean;
};

export default function ChatInput(props: ChatInputProps) {
    const { value, onChange, onSubmit, disabled } = props;

    
    return(
        <Form layout="inline" onFinish={onSubmit}>
            <Form.Item>
                <Input placeholder="输入任务查询问题" style={{ width: 400 }} value={value} onChange={(e) => onChange(e.target.value)} />
            </Form.Item>
            <Form.Item>
                {/* 受控 <input>。类型为 submit 的按钮。空输入时禁用发送。Streaming 期间禁用重复发送。 */}
                <Button htmlType="submit" disabled={disabled || !value.trim()}>
                发送
                </Button>
            </Form.Item>
        </Form>
    )
}
