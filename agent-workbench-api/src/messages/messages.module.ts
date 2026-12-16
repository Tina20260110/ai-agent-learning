import { Module } from '@nestjs/common';
import { MessagesService } from './messages.service.js';
import { MessagesController } from './messages.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { AuthModule } from '../auth/auth.module.js';

@Module({
  controllers: [MessagesController],
  providers: [MessagesService],
  imports: [PrismaModule, AuthModule]
})
export class MessagesModule {}
