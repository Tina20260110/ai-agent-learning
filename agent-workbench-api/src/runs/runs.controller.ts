import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post, Req, UseGuards } from "@nestjs/common";
import { RunsService } from "./runs.service.js";
import { CreateRunDto } from "./dto/create-run.dto.js";
import { JwtAuthGuard } from "../auth/jwt-auth.guard.js";
import { Request } from "express";
type AuthenticatedRequest = Request & { user: { id: string } };



@Controller("runs")
export class RunsController {
    constructor(
        private readonly runsService: RunsService,
    ) {}

    @Post()
    @UseGuards(JwtAuthGuard)
    create(@Body() dto: CreateRunDto, @Req() req: AuthenticatedRequest) {
        return this.runsService.create(dto, req.user.id)
    }

    @Get(":runId")
    @UseGuards(JwtAuthGuard)
    findById(@Param("runId", new ParseUUIDPipe()) runId: string, @Req() req: AuthenticatedRequest) {
        return this.runsService.findById(runId, req.user.id)
    }

    @Post(":runId/cancel")
    @HttpCode(HttpStatus.OK)
    @UseGuards(JwtAuthGuard)
    cancel(@Param("runId", new ParseUUIDPipe()) runId:string, @Req() req: AuthenticatedRequest)  {
        return this.runsService.cancel(runId, req.user.id)
    }


}