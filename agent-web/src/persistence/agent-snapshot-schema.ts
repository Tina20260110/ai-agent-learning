import { z } from "zod";

export const SnapshotEnvelopeSchema = z.object({
    schemaVersion: z.literal(1),

    savedAt: z.string(),
    //  表示暂时只验证 runs 是数组，还没有验证数组中的AgentRun是否不正确。
    runs: z.array(z.unknown()),

    timeline: z.array(z.unknown()),
});

export type SnapshotEnvelope =
    z.infer<typeof SnapshotEnvelopeSchema>;

export type ParseEnvelopeResult =
    | {
        ok: true;
        data: SnapshotEnvelope;
        }
    | {
        ok: false;
        error: "invalid_json" | "invalid_schema";
    };

export function parseSnapshotEnvelope(
    raw: string
): ParseEnvelopeResult {
    let data;
    try {
        data = JSON.parse(raw) as unknown;
    } catch {
        return {ok: false, error: "invalid_json"}
    }

    const result = SnapshotEnvelopeSchema.safeParse(data);
    if (!result.success) return {ok: false, error: 'invalid_schema'}
    return { ok: true, data:result.data }
}

const TimelineBaseSchema = z.object({
    eventId: z.string().min(1),
    runId: z.string().min(1),
    callId: z.string().min(1),
    sequence: z.number().int().positive(),// int 整数， positive 大于 0
    timestamp: z.string(),
});

export const ToolTimelineEventSchema =
    z.discriminatedUnion("type", [
        TimelineBaseSchema.extend({
        type: z.literal("tool_start"),
        name: z.string().min(1),
        args: z.unknown(),
        }),

        TimelineBaseSchema.extend({
        type: z.literal("tool_result"),
        result: z.unknown(),
        }),

        TimelineBaseSchema.extend({
        type: z.literal("tool_error"),
        message: z.string().min(1),
        }),
    ]);

export const AgentRunStatusSchema = z.enum([
    "pending",
    "running",
    "paused",
    "completed",
    "failed",
    "cancelled",
    "interrupted",
]);

const NonBlankStringSchema = z.string()
    .min(1)
    .refine((value) => value.trim().length > 0);

const AgentRunBaseSchema = z.object({

    runId: NonBlankStringSchema,
    sessionId: NonBlankStringSchema,
    question: NonBlankStringSchema,
    status: AgentRunStatusSchema,

    createdAt: z.string(),
    startedAt: z.string().optional(),
    endedAt: z.string().optional(),

    error: z.string().optional(),
});

export const ToolCallStatusSchema = z.enum([
    "running",
    "success",
    "error",
    "cancelled",
    "interrupted",
]);

export const ToolCallSchema = z.object({
    
    callId: NonBlankStringSchema,

    name: NonBlankStringSchema,

    args: z.unknown(),

    status: ToolCallStatusSchema,

    result: z.unknown().optional(),

    error: z.string().optional(),
});

export const AgentRunSchema =
    AgentRunBaseSchema.extend({
        toolCalls: z.array(ToolCallSchema),
    });

export const PersistedAgentSnapshotV1Schema =
    z.object({
        schemaVersion: z.literal(1),

        savedAt: z.string(),

        runs: z.array(AgentRunSchema),

        timeline: z.array(ToolTimelineEventSchema),
    });

    import type {
    PersistedAgentSnapshotV1
} from "./agent-snapshot";

export type ParseSnapshotResult =
    | {
        ok: true;
        data: PersistedAgentSnapshotV1;
        }
    | {
        ok: false;
        error: "invalid_json" | "invalid_schema";
    };

// JSON 解析与完整 Schema 校验
export function parsePersistedSnapshot(
    raw: string
): ParseSnapshotResult {
    let data: unknown;
    try {
        data = JSON.parse(raw);
    } catch {
        return {ok: false, error: "invalid_json"}
    }

    const result = PersistedAgentSnapshotV1Schema.safeParse(data);
    if (!result.success) return {ok: false, error: 'invalid_schema'}
    return { ok: true, data:result.data }
}

