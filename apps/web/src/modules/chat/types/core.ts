export const MessageRole = {
  USER: 'user',
  ASSISTANT: 'assistant',
} as const;

export type MessageRole = (typeof MessageRole)[keyof typeof MessageRole];

export interface Message {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  isStreaming?: boolean;
}

export interface StreamingMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  chatId: string;
  isComplete: boolean;
}

export interface Chat {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SendMessageRequest {
  userMessage: string;
  chatId: string;
}
