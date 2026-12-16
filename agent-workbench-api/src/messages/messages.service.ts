import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class MessagesService {
    constructor(private readonly prisma: PrismaService) { }
    async create(
        sessionId: string,
        dto: CreateMessageDto,
        userId: string,
    ) {
        const session = await this.prisma.session.findUnique({
            where: {
                id: sessionId,
                userId,
            },
            
        })
        if (!session) throw new NotFoundException("Session 不存在")

        const role = dto.role;
        const content = dto.content;
        const message = await this.prisma.message.create({
            data: {
                role,
                content,
                sessionId
            },
            select: {
                id: true,
                sessionId: true,
                role: true,
                content: true,
                createdAt: true,
            }
        })

        return {
            messageId: message.id,
            sessionId: message.sessionId,
            role: message.role,
            content: message.content,
            createdAt: message.createdAt
        }
    }

    async findAll(sessionId: string, userId: string) {
        // TODO 1：
        // 检查 Session 是否存在
        // 不存在 -> NotFoundException
        const session = await this.prisma.session.findUnique({
            where: {
                id: sessionId,
                userId,
            }
        })
        if(!session) throw new NotFoundException("Session 不存在");

        const messages = await this.prisma.message.findMany({
            where: {
                sessionId,
                
            },
            orderBy: [
                { createdAt: "asc" },
                { id: "asc" },
            ],
            select: {
                id: true,
                sessionId: true,
                role: true,
                content: true,
                createdAt: true,
            },
        });

        return messages.map(message => ({
            messageId: message.id,
            sessionId: message.sessionId,
            role: message.role,
            content: message.content,
            createdAt: message.createdAt
        }))
    }
}
