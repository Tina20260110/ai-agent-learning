import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req, UseGuards } from '@nestjs/common';
import { MessagesService } from './messages.service.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { Request } from 'express';
type AuthenticatedRequest = Request & {
  user: {
    id: string;
  };
};

@Controller('sessions')
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) { }

  @Post(":sessionId/messages")
  @UseGuards(JwtAuthGuard)
  create(
    @Param("sessionId", new ParseUUIDPipe()) sessionId: string,
    @Body() dto: CreateMessageDto,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.messagesService.create(sessionId, dto, request.user.id);
  }

  @Get(":sessionId/messages")
  @UseGuards(JwtAuthGuard)
  async findAll(
    @Param("sessionId", new ParseUUIDPipe()) sessionId: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return await this.messagesService.findAll(sessionId, request.user.id);
  }
}
