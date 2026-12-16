import { Module } from '@nestjs/common';
import { createObserveModule } from '@nestjs/observe';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { HealthModule } from './health/health.module.js';
import { RunsModule } from './runs/runs.module.js';
import { SessionsModule } from './sessions/sessions.module.js';
import { MessagesModule } from './messages/messages.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from "./config/validate-env.js";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { APP_GUARD } from "@nestjs/core";

export const { ObserveModule, ObserveInstrument } = createObserveModule();

@Module({
  imports: [
    // 配置 ThrottlerModule，限制每个 IP 地址每 60 秒最多 100 个请求
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60_000, // 60 seconds
          limit: 100,
        },
      ],
    }),
    ConfigModule.forRoot({
      isGlobal: true, // 表示 ConfigService 可以被其他模块注入使用，无需在每个功能模块中重复导入 ConfigModule
      validate: validateEnv, // 注册环境变量验证函数
    }),
    // Distributed tracing, auto-correlated logs, request/job metrics, error
    // telemetry, alarms, and more — out of the box. Sign up at https://observe.nestjs.com,
    // then run `npx @nestjs/observe link` to write your key pair into .env.
    ObserveModule.forRoot({
      appKey: process.env.OBSERVE_APP_KEY ?? 'YOUR_APP_KEY',
      appSecret: process.env.OBSERVE_APP_SECRET ?? 'YOUR_APP_SECRET',
      serviceId: 'agent-workbench-api',
    }),
    HealthModule,
    RunsModule,
    SessionsModule,
    MessagesModule,
    AuthModule,

  ],
  controllers: [AppController],
  providers: [AppService, {
    provide: APP_GUARD, //将 ThrottlerGuard 应用于所有 HTTP 路由，包括以后新增的接口。
    useClass: ThrottlerGuard,
  },],
})
export class AppModule { }
