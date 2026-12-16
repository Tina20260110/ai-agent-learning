import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service.js';

@Controller('health') // 定义路由前缀 /health
export class HealthController {
    // 通过NestJS依赖注入获取Service实例。
    constructor(private readonly healthService: HealthService) {}

    @Get() //将方法映射到HTTP Get请求。
    getHealth() {
        return this.healthService.getHealth();
    }
}
