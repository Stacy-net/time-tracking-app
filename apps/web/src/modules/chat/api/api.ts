import { apiClient } from '@/shared/api/axios';
import type { Chat, Message, SendMessageRequest } from '../types/core';

export const chatApi = {
  sendMessage: (data: SendMessageRequest) => apiClient.post('/chat/send', data),

  createChat: (): Promise<{ data: string }> => apiClient.post('/chat/create'),

  getChatList: (): Promise<{ data: Chat[] }> => apiClient.get('/chat/list'),

  getChatMessages: (id: string): Promise<{ data: Message[] }> =>
    apiClient.get(`/chat/messages/${id}`),
  deleteChat: (id: string): Promise<void> => apiClient.delete(`/chat/${id}`),
};
