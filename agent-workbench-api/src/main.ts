import { NestFactory } from '@nestjs/core';
import { AppModule, ObserveInstrument } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { Logger } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type { Request, Response, NextFunction } from "express";
import { ConfigService } from "@nestjs/config";

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
  });
  // 配置 Validation Pipe.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // 只允许 DTO 中定义的属性
      forbidNonWhitelisted: true, // 禁止传递未定义的属性,返回 400 错误
    }),
  );
  // 配置 Http Exception Filter.
  app.useGlobalFilters(
    new AllExceptionsFilter(),
  );
  const httpLogger = new Logger("HTTP");

  app.use( // 中间件 Middleware, 记录 HTTP 请求日志
    (req: Request, res: Response, next: NextFunction) => {
      const requestId = randomUUID();
      const start = performance.now();

      res.setHeader("X-Request-Id", requestId);

      res.once("finish", () => {
        const duration = (performance.now() - start).toFixed(1);

        const message =
          `${req.method} ${req.path} ${res.statusCode} ` +
          `${duration}ms requestId=${requestId}`;

        if (res.statusCode >= 500) {
          httpLogger.error(message);
        } else if (res.statusCode >= 400) {
          httpLogger.warn(message);
        } else {
          httpLogger.log(message);
        }
      });

      next();
    },
  );
  // 配置 CORS.
  app.enableCors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false, // 使用 Bearer Token，不使用跨域 Cookie，所以当前无需开启 credentials: true
  });

  const configService = app.get(ConfigService);
  const port = configService.getOrThrow<number>("PORT");

  await app.listen(port);
}
await bootstrap();
