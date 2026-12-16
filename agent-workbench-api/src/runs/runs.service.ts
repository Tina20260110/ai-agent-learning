import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { CreateRunDto } from "./dto/create-run.dto.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { Logger } from "@nestjs/common";

@Injectable()
export class RunsService {
    private readonly logger = new Logger(RunsService.name);
    constructor(private prisma: PrismaService) { }

    async create(dto: CreateRunDto, userId: string) {
        const question = dto.question.trim();
        const run = await this.prisma.agentRun.create({
            data: {
                question,
                session: {
                    create: {
                        title: question.slice(0, 50),
                        user: {
                            connect: {
                                id: userId,
                            },
                        },
                    },

                },
            },
            select: {
                id: true,
                sessionId: true,
                question: true,
                status: true,
            },
        });

        return {
            runId: run.id,
            sessionId: run.sessionId,
            question: run.question,
            status: run.status,
        };
    }

    async findById(runId: string, userId: string) {
        const run = await this.prisma.agentRun.findUnique({
            where: {
                id: runId,
                session: {
                    is: { userId },
                },
            },
            select: {
                id: true,
                sessionId: true,
                question: true,
                status: true,
                createdAt: true,
            },
        });

        if (!run) {
            throw new NotFoundException("AgentRun 不存在");
        }

        return {
            runId: run.id,
            sessionId: run.sessionId,
            question: run.question,
            status: run.status,
            createdAt: run.createdAt,
        };
    }

    async cancel(runId: string, userId: string) {
        const result = await this.prisma.agentRun.updateMany({
            where: {
                id: runId,
                session: {
                    is: { userId },
                },
                status: "pending",// 条件更新, 只更新状态为 pending 的记录,
            },
            data: {
                status: "cancelled",
                endedAt: new Date(),
            },
        });
        //  count 为 0 表示没有更新到任何记录, 说明 runId 不存在或状态不是 pending
        //  count 为 1 表示更新到了 1 条记录
        if (result.count === 0) {
            const existingRun = await this.prisma.agentRun.findUnique({
                where: { id: runId, session: { is: { userId } } },
                select: { status: true },
            });

            if (!existingRun) {
                throw new NotFoundException("AgentRun 不存在");
            }

            throw new ConflictException(
                `当前状态为 ${existingRun.status}，无法取消`,
            );
        }

        this.logger.log(`AgentRun cancelled successfully runId=${runId}`);

        return {
            runId,
            status: "cancelled",
        };
    }

}