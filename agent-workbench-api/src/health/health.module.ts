import { Module } from '@nestjs/common';
import { HealthController } from './health.controller.js';
import { HealthService } from './health.service.js';

@Module({
  controllers: [HealthController],
  providers: [HealthService]//声明这个模块提供哪些依赖
  // exports 声明这个模块导出哪些依赖
  // imports 声明这个模块依赖哪些模块
})
export class HealthModule {}
