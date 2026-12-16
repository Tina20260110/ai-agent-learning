import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
} from "@nestjs/common";
import type { Request, Response } from "express";

@Catch(HttpException) // 指定此 Filter 处理 HttpException 及其子类
export class HttpExceptionFilter implements ExceptionFilter {

        // ArgumentsHost 提供当前执行上下文，可切换到 HTTP 并获取 Request / Response
    catch(exception: HttpException, host: ArgumentsHost) {
        const ctx = host.switchToHttp();

        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();

        const statusCode = exception.getStatus();
        const errorResponse = exception.getResponse();

        let message: string | string[] = exception.message;

        if (typeof errorResponse === "string") {
            message = errorResponse;
        } else if ("message" in errorResponse) {
            const candidate = errorResponse.message;

            if (
                typeof candidate === "string" ||
                (Array.isArray(candidate) &&
                candidate.every((item) => typeof item === "string"))
            ) {
                message = candidate;
            }
        }

        response.status(statusCode).json({
            statusCode,
            message,
            timestamp: new Date().toISOString(),
            path: request.url,
        });
    }
}