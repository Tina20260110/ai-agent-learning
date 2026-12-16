import { Controller, Get, Post, Body, Patch, Param, Delete, ParseUUIDPipe, HttpCode, HttpStatus, UseGuards, Req } from '@nestjs/common';
import { SessionsService } from './sessions.service.js';
import { CreateSessionDto } from './dto/create-session.dto.js';
import { UpdateSessionDto } from './dto/update-session.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { Request } from 'express';
type AuthenticatedRequest = Request & {
	user: {
		id: string;
	};
};

@Controller('sessions')
export class SessionsController {
	constructor(private readonly sessionsService: SessionsService) { }

	@Get()
	@UseGuards(JwtAuthGuard)
	findAll(@Req() request: AuthenticatedRequest) {
		return this.sessionsService.findAll(request.user.id);
	}

	@Get(":sessionId")
	@UseGuards(JwtAuthGuard)
	findById(
		@Param("sessionId", new ParseUUIDPipe()) sessionId: string, 
		@Req() request: AuthenticatedRequest,
	) {
		return this.sessionsService.findById(sessionId, request.user.id);
	}

	@Post()
	@UseGuards(JwtAuthGuard)
	create(@Body() dto: CreateSessionDto, @Req() request: AuthenticatedRequest) {
		return this.sessionsService.create(dto, request.user.id);
	}

	@Patch(":sessionId")
	@UseGuards(JwtAuthGuard)
	update(
		@Param("sessionId", new ParseUUIDPipe()) sessionId: string,
		@Body() dto: UpdateSessionDto,
		@Req() request: AuthenticatedRequest,
	) {
		return this.sessionsService.update(sessionId, dto, request.user.id);
	}

	@Delete(":sessionId")
	@HttpCode(HttpStatus.NO_CONTENT) // 删除成功后，不需要再返回被删除的 Session 数据。HTTP 204 的含义是 No Content，响应不应包含 Body。
	@UseGuards(JwtAuthGuard)
	remove(
		@Param("sessionId", new ParseUUIDPipe()) sessionId: string, 
		@Req() request: AuthenticatedRequest,
			) {
		return this.sessionsService.remove(sessionId, request.user.id);
	}

}
