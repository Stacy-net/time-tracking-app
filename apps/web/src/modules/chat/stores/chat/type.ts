import type { Message, StreamingMessage } from '../../types/core';

export interface ChatStore {
  currentChatId: string | null;
  currentMessages: Message[];
  loading: boolean;
  error: string | null;

  sendMessage: (chatId: string, message: string) => Promise<void>;
  handleStreamingMessage: (data: StreamingMessage) => void;
  setCurrentMessages: (messages: Message[]) => void;
  setCurrentChatId: (chatId: string | null) => Promise<void>;
  subscribeToChat: (chatId: string) => Promise<void>;
}
