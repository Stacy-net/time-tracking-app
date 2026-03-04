import { Body, Controller, Get, Param, Post, Delete } from '@nestjs/common';
import { CreateMessageDto } from './dto/create-message.dto';
import { ChatService } from './chat.service';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('send')
  async createMessage(@Body() dto: CreateMessageDto) {
    return this.chatService.createMessage(dto);
  }

  @Post('create')
  async createChat(@Body('userId') userId: string) {
    return this.chatService.createChat(userId);
  }

  @Get('list')
  async getChats() {
    return this.chatService.getChats();
  }

  @Get('messages/:id')
  async getChatMessages(@Param('id') id: string) {
    return this.chatService.getChatMessages(id);
  }

  @Delete(':id')
  async deleteChat(@Param('id') id: string) {
    return this.chatService.deleteChat(id);
  }
}
