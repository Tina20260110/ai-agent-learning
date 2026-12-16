import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
    HttpStatus,
    Logger,
} from "@nestjs/common";

import type { Request, Response } from "express";
import { isDatabaseUnavailable } from "./database-error.util.js";

@Catch()// 不再限定异常类型，成为全局兜底 Filter
export class AllExceptionsFilter implements ExceptionFilter {
    private readonly logger = new Logger(
        AllExceptionsFilter.name,
    );

    catch(exception: unknown, host: ArgumentsHost): void {
        const ctx = host.switchToHttp();

        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();

        let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
        let message: string | string[] = "Internal server error";

        if (exception instanceof HttpException) {
            statusCode = exception.getStatus();

            const errorResponse = exception.getResponse();
            message = exception.message;

            if (typeof errorResponse === "string") {
                message = errorResponse;
            } else if ("message" in errorResponse) {
                const candidate = errorResponse.message;

                if (
                typeof candidate === "string" ||
                (Array.isArray(candidate) &&
                    candidate.every(
                    (item) => typeof item === "string",
                    ))
                ) {
                message = candidate;
                }
            }
        } else {
            // 明确识别数据库不可用
            if (isDatabaseUnavailable(exception)) {
                statusCode = HttpStatus.SERVICE_UNAVAILABLE;
                message = "Service temporarily unavailable";
            }
            // 仅在服务端记录内部异常，不发送给客户端。
            this.logger.error(
                "Unhandled exception",
                exception instanceof Error
                ? exception.stack
                : undefined,
            );
        }

        response.status(statusCode).json({
            statusCode,
            message,
            timestamp: new Date().toISOString(),
            path: request.url,
        });
    }
}