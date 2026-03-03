import { useEffect, useRef } from 'react';
import Markdown from 'react-markdown';
import { LoaderCircle } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { MessageRole } from '../types/core';
import { Button } from '@/shared/components/ui/button';
import { useCreateChat } from '../hooks/useCreateChat';
import { useGetChatMessages } from '../hooks/useGetChatMessages';
import {
  useCurrentChatSelector,
  useCurrentMessagesSelector,
  useSetCurrentChatSelector,
  useSetCurrentMessagesSelector,
} from '../stores/chat/selectors';

export const MessagesList = () => {
  const currentChat = useCurrentChatSelector();
  const messages = useCurrentMessagesSelector();
  const setCurrentChat = useSetCurrentChatSelector();
  const setMessages = useSetCurrentMessagesSelector();
  const createChat = useCreateChat();
  const { data } = useGetChatMessages(currentChat);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (data) setMessages(data);
  }, [data, setMessages]);

  const handleCreateChat = async () => {
    const chatId = await createChat.mutateAsync();
    setCurrentChat(chatId);
  };

  if (!currentChat) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-4 text-muted-foreground">
        <p>Choose or create a chat to start</p>
        <Button onClick={handleCreateChat}>Create a new chat</Button>
      </div>
    );
  }

  if (messages.length === 0) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground">
        <p>Start a conversation. For example: "Find React developers"</p>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto flex flex-col gap-4 p-4">
      {messages.map(message => (
        <div
          key={message.id}
          className={cn(
            'max-w-[80%] rounded-lg px-4 py-2',
            message.role === MessageRole.USER
              ? 'ml-auto bg-primary text-primary-foreground'
              : 'mr-auto bg-muted'
          )}
        >
          {message.isStreaming && !message.content && (
            <LoaderCircle className="animate-spin size-4" />
          )}

          {message.role === MessageRole.USER && (
            <p className="whitespace-pre-wrap">{message.content}</p>
          )}

          {message.role === MessageRole.ASSISTANT && <Markdown>{message.content}</Markdown>}
        </div>
      ))}

      <div ref={bottomRef} />
    </div>
  );
};
