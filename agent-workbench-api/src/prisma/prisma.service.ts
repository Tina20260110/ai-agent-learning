import "dotenv/config";

import {
    Injectable,
    OnModuleInit,
    OnModuleDestroy,
} from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../generated/prisma/client.js";

@Injectable()
export class PrismaService extends PrismaClient // 继承 Prisma 的数据库查询 API
    implements OnModuleInit, OnModuleDestroy {
    constructor() {
        const connectionString = process.env.DATABASE_URL;

        if (!connectionString) {
            throw new Error("DATABASE_URL is not configured");
        }

        // 配置 PostgreSQL Driver Adapter
        const adapter = new PrismaPg({
            connectionString,
        });

        // 初始化 Prisma Client
        super({ adapter });
    }

    // NestJS 初始化模块时主动连接数据库
    async onModuleInit(): Promise<void> {
        await this.$connect();
    }

    // NestJS 销毁模块时主动断开数据库连接
    async onModuleDestroy(): Promise<void> {
        await this.$disconnect();
    }
}