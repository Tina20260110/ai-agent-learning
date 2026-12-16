import { Module } from '@nestjs/common';
import { RunsController } from './runs.controller.js';
import { RunsService } from './runs.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  controllers: [RunsController],
  providers: [RunsService],
  imports: [PrismaModule, AuthModule],
})
export class RunsModule {}
