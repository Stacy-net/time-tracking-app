import { io, Socket } from 'socket.io-client';
import type { StreamingMessage } from '../types/core';

class SocketService {
  private socket: Socket | null = null;
  private messageCallbacks: Map<string, (message: StreamingMessage) => void> = new Map();

  connect() {
    if (this.socket?.connected) return;

    const backendUrl = import.meta.env.VITE_PUBLIC_API_URL;

    this.socket = io(`${backendUrl}/chat`, {
      transports: ['websocket', 'polling'],
    });

    this.socket.on('connect', () => console.log('🔌 Socket connected:', this.socket?.id));
    this.socket.on('disconnect', () => console.log('🔌 Socket disconnected'));

    this.socket.on('message', (message: StreamingMessage) => {
      const callback = this.messageCallbacks.get(message.chatId);
      callback?.(message);
    });
  }

  subscribeToChatUpdates(chatId: string, callback: (message: StreamingMessage) => void) {
    if (!this.socket) this.connect();

    this.messageCallbacks.set(chatId, callback);

    this.socket?.emit('subscribe', chatId);
  }

  unsubscribeFromChat(chatId: string) {
    this.messageCallbacks.delete(chatId);
    this.socket?.emit('unsubscribe', chatId);
  }

  disconnect() {
    this.socket?.disconnect();
    this.socket = null;
    this.messageCallbacks.clear();
  }
}

export const socketService = new SocketService();
