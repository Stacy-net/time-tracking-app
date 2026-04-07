import { create } from 'zustand';
import type { ChatStore } from './type';
import { chatApi } from '../../api/api';
import { socketService } from '../../utils/socket';
import type { Message } from '../../types/core';

export const useChatStore = create<ChatStore>((set, get) => ({
  currentChatId: null,
  currentMessages: [],
  loading: false,
  error: null,

  sendMessage: async (chatId, message) => {
    set({ loading: true, error: null });

    await get().subscribeToChat(chatId);

    const userMessage: Message = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: message,
      timestamp: new Date(),
    };
    set(state => ({ currentMessages: [...state.currentMessages, userMessage] }));

    try {
      await chatApi.sendMessage({ userMessage: message, chatId });
    } catch {
      set({ error: 'Не вдалося надіслати повідомлення. Спробуйте ще раз.' });
    } finally {
      set({ loading: false });
    }
  },

  handleStreamingMessage: data => {
    set(state => {
      const { id, role, content, isComplete } = data;
      const existingIndex = state.currentMessages.findIndex(m => m.id === id);

      let updatedMessages;

      if (existingIndex >= 0) {
        updatedMessages = [...state.currentMessages];
        updatedMessages[existingIndex] = {
          ...updatedMessages[existingIndex],
          content,
          isStreaming: !isComplete,
        };
      } else {
        updatedMessages = [
          ...state.currentMessages,
          { id, role, content, timestamp: new Date(), isStreaming: !isComplete },
        ];
      }

      return { currentMessages: updatedMessages };
    });
  },

  setCurrentMessages: messages => set({ currentMessages: messages }),

  setCurrentChatId: async chatId => {
    const prev = get().currentChatId;
    if (prev && prev !== chatId) {
      socketService.unsubscribeFromChat(prev);
    }

    set({ currentChatId: chatId, currentMessages: [] });

    if (chatId) {
      try {
        const res = await chatApi.getChatMessages(chatId);
        set({ currentMessages: res.data });
      } catch {
        set({ error: 'Failed to load messages. Please try again.' });
      }
      get().subscribeToChat(chatId);
    }
  },

  subscribeToChat: async (chatId: string) => {
    socketService.connect();
    await socketService.subscribeToChatUpdates(chatId, msg => {
      get().handleStreamingMessage(msg);
    });
    socketService.onReconnect = () => {
      chatApi.getChatMessages(chatId).then(res => {
        get().setCurrentMessages(res.data);
      });
    };
  },
}));
