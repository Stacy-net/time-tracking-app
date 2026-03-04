import { Body, Controller, Get, Param, Post, Delete, UseGuards } from '@nestjs/common';
import { CreateMessageDto } from './dto/create-message.dto';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/strategies/current-user.decorator';

@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('send')
  async createMessage(@Body() dto: CreateMessageDto, @CurrentUser() user: { id: string }) {
    return this.chatService.createMessage(dto, user.id);
  }

  @Post('create')
  async createChat(@CurrentUser() user: { id: string }) {
    return this.chatService.createChat(user.id);
  }

  @Get('list')
  async getChats(@CurrentUser() user: { id: string }) {
    return this.chatService.getChats(user.id);
  }

  @Get('messages/:id')
  async getChatMessages(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.chatService.getChatMessages(id, user.id);
  }

  @Delete(':id')
  async deleteChat(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.chatService.deleteChat(id, user.id);
  }
}
