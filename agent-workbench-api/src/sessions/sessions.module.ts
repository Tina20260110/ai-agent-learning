import { Module } from '@nestjs/common';
import { SessionsService } from './sessions.service.js';
import { SessionsController } from './sessions.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  controllers: [SessionsController],
  providers: [SessionsService],
  imports: [PrismaModule, AuthModule],
})
export class SessionsModule {}
