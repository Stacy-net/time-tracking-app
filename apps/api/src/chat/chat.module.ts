import { Module } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatGateway } from './chat.gateway';
import { ChatController } from './chat.controller';
import { AI_SDK_SYSTEM_PROMPT } from './constants/promt';
import { AuthModule } from '../auth/auth.module';
import { JwtModule } from '@nestjs/jwt';
import { WsJwtGuard } from '../auth/guards/ws-jwt.guard';

@Module({
  imports: [AuthModule, JwtModule.register({ secret: process.env.JWT_SECRET })],
  controllers: [ChatController],
  providers: [
    ChatService,
    ChatGateway,
    WsJwtGuard,
    {
      provide: 'AI_SDK_SYSTEM_PROMPT',
      useValue: AI_SDK_SYSTEM_PROMPT,
    },
  ],
  exports: [ChatService, ChatGateway],
})
export class ChatModule {}
