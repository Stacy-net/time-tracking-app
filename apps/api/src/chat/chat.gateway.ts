import { UseGuards } from '@nestjs/common';
import { WebSocketGateway, SubscribeMessage, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { EmitMessage } from './types/emit-message.type';
import { WsJwtGuard } from '../auth/guards/ws-jwt.guard';
import { PrismaService } from '@time-tracking-app/database';

@UseGuards(WsJwtGuard)
@WebSocketGateway({ namespace: 'chat', cors: { origin: '*' } })
export class ChatGateway {
  @WebSocketServer()
  server: Server;

  private chatRooms: Map<string, Set<string>> = new Map();

  constructor(private readonly prisma: PrismaService) {}

  handleConnection(client: Socket) {
    const token = client.handshake.auth?.token ?? client.handshake.query?.token;
    if (!token) {
      console.warn(`Client ${client.id} connected without token — disconnecting`);
      client.disconnect();
      return;
    }
    console.log('Client connected:', client.id);
  }

  handleDisconnect(client: Socket) {
    console.log('Client disconnected:', client.id);

    for (const [chatId, clients] of this.chatRooms.entries()) {
      clients.delete(client.id);
      if (clients.size === 0) this.chatRooms.delete(chatId);
    }
  }

  @SubscribeMessage('subscribe')
  async subscribe(client: Socket, chatId: string) {
    const userId = client.data.user?.id;

    if (!userId) {
      client.emit('error', { message: 'Unauthorized' });
      return;
    }

    const chat = await this.prisma.chat.findUnique({ where: { id: chatId } });
    if (!chat || chat.userId !== userId) {
      client.emit('error', { message: 'Access denied' });
      return;
    }

    if (!this.chatRooms.has(chatId)) {
      this.chatRooms.set(chatId, new Set());
    }
    this.chatRooms.get(chatId)!.add(client.id);
    client.join(chatId);
    console.log(`Client ${client.id} subscribed to chat ${chatId}`);
  }

  @SubscribeMessage('unsubscribe')
  unsubscribe(client: Socket, chatId: string) {
    client.leave(chatId);
    const clients = this.chatRooms.get(chatId);
    if (clients) {
      clients.delete(client.id);
      if (clients.size === 0) this.chatRooms.delete(chatId);
    }
    console.log(`Client ${client.id} unsubscribed from chat ${chatId}`);
  }

  emitMessage(chatId: string, message: EmitMessage) {
    this.server.to(chatId).emit('message', message);
  }

  emitChatDeleted(chatId: string) {
    this.server.emit('chatDeleted', { chatId });
  }
}
