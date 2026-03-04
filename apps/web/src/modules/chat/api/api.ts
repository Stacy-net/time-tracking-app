import { api } from '@/shared/api/axios';
import type { Chat, Message, SendMessageRequest } from '../types/core';

export const chatApi = {
  sendMessage: (data: SendMessageRequest) => api.post('/chat/send', data),

  createChat: (): Promise<{ data: string }> => api.post('/chat/create'),

  getChatList: (): Promise<{ data: Chat[] }> => api.get('/chat/list'),

  getChatMessages: (id: string): Promise<{ data: Message[] }> => api.get(`/chat/messages/${id}`),

  deleteChat: (id: string) => api.delete(`/chat/${id}`),
};
