import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateSessionDto } from './dto/create-session.dto.js';
import { UpdateSessionDto } from './dto/update-session.dto.js';
import { Prisma } from "../generated/prisma/client.js";

@Injectable()
export class SessionsService {
    constructor(private readonly prisma: PrismaService) { }

    // 正式上线前必须按用户身份限制可访问的会话，不能直接向所有用户返回全部 Session。
    async findAll(userId: string) {
        const sessions = await this.prisma.session.findMany({
            orderBy: {
                createdAt: "desc",
            },
            where: { // 用户归属过滤
                userId,
            },
            select: {
                id: true,
                title: true,
                createdAt: true,
                _count: {
                    select: {
                        runs: true, // 统计的是该 session 下的 AgentRun 数量
                    },
                },
            },
        });

        return sessions.map((session) => ({
            sessionId: session.id,
            title: session.title,
            createdAt: session.createdAt,
            runCount: session._count.runs,
        }));
    }

    async findById(sessionId: string, userId: string) {
        const session = await this.prisma.session.findUnique({
            where: {
                id: sessionId,
                userId,
            },
            select: {
                id: true,
                title: true,
                _count: {
                    select: {
                        runs: true, // 统计的是该 session 下的 AgentRun 数量
                    },
                },
                runs: {
                    select: {
                        id: true,
                        question: true,
                        status: true,
                    },
                    orderBy: {
                        createdAt: 'desc',
                    },
                },
            },

        });

        if (!session) {
            throw new NotFoundException("Session 不存在");
        }

        return {
            sessionId: session.id,
            title: session.title,
            runCount: session._count.runs,
            runs: session.runs.map((run) => ({
                runId: run.id,
                question: run.question,
                status: run.status,
            })),
        };

    }

    async create(dto: CreateSessionDto, userId: string) {
        const title = dto.title.trim();

        // TODO 1：
        // 使用 prisma.session.create()
        // 创建一条 Session
        const session = await this.prisma.session.create({
            data: {
                title,
                user: {
                    connect: {
                        id: userId,
                    }
                },
            },
            select: {
                id: true,
                title: true,
                createdAt: true,
            },
        });

        return {
            sessionId: session.id,
            title: session.title,
            createdAt: session.createdAt,
            runCount: 0,
        };
    }

    async update(
        sessionId: string,
        dto: UpdateSessionDto,
        userId: string,
    ) {
        const title = dto.title.trim();

        try {
            const session = await this.prisma.session.update({
                where: {
                    id: sessionId,
                    userId,
                },
                data: { title },
                select: {
                    id: true,
                    title: true,
                    _count: {
                        select: { runs: true },
                    },
                },
            });

            return {
                sessionId: session.id,
                title: session.title,
                runCount: session._count.runs,
            };
        } catch (error: unknown) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === "P2025"
            ) {
                throw new NotFoundException("Session 不存在");
            }

            throw error;
        }
    }

    //  先检查后删除，不是严格并发安全的删除方案。
    async remove(sessionId: string, userId: string): Promise<void> {
        const session = await this.prisma.session.findUnique({
            where: {
                id: sessionId,
                userId,
            }
        })
        if (!session) {
            throw new NotFoundException("Session 不存在")
        }

        const activeRun = await this.prisma.agentRun.count({
            where: {
                sessionId,
                status: {
                    in: ["pending", "running", "paused"]
                }
            }
        })

        if (activeRun > 0) {
            throw new ConflictException("存在活跃的 AgentRun")
        }

        try {
            await this.prisma.session.delete({
                where: {
                    id: sessionId,
                    userId,
                }
            })
        } catch (error: unknown) {
            if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
                throw new NotFoundException("Session 不存在")
            }
            throw error
        }
    }

}
