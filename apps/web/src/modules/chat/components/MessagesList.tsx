import { useEffect, useRef, useCallback } from 'react';
import { LoaderCircle, RefreshCw } from 'lucide-react';
import { cn } from '@/shared/lib/utils';
import { MessageRole } from '../types/core';
import { Button } from '@/shared/components/ui/button';
import { useCreateChat } from '../hooks/useCreateChat';
import { useGetChatMessages } from '../hooks/useGetChatMessages';
import { parseScoring } from '../utils/parseScoring';
import { parseEmployees } from '../utils/parseEmployees';
import { ScoringCards } from './ScoringCards';
import { ScoringCardsSkeleton } from './ScoringCardsSkeleton';
import { EmployeeAiCard, EmployeeCardsSkeleton } from './EmployeeAiCard';
import type { AiEmployeeData } from './EmployeeAiCard';
import { ChatMarkdown } from '../utils/ChatMarkdown';

/**
 * Рендерить текст відповіді з картками працівників на місці,
 * де був JSON блок (між reasoning і warnings).
 */
function EmployeeMessageContent({
  content,
  employees,
  isJsonStreaming,
}: {
  content: string;
  employees: AiEmployeeData[];
  isJsonStreaming: boolean;
}) {
  if (employees.length === 0 && !isJsonStreaming) {
    return <ChatMarkdown content={content} />;
  }

  const cards =
    employees.length > 0 ? (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-2">
        {employees.map(emp => (
          <EmployeeAiCard key={emp.name} employee={emp} />
        ))}
      </div>
    ) : isJsonStreaming ? (
      <EmployeeCardsSkeleton />
    ) : null;

  // Знаходимо маркер [EMPLOYEE_CARDS]
  const parts = content.split('[EMPLOYEE_CARDS]');

  if (parts.length < 2) {
    return (
      <>
        <ChatMarkdown content={content} />
        {cards}
      </>
    );
  }

  return (
    <>
      {parts[0].trim() && <ChatMarkdown content={parts[0].trim()} />}
      {cards}
      {parts[1].trim() && <ChatMarkdown content={parts[1].trim()} />}
    </>
  );
}
import {
  useCurrentChatSelector,
  useCurrentMessagesSelector,
  useSetCurrentChatSelector,
  useSetCurrentMessagesSelector,
  useSendMessageSelector,
} from '../stores/chat/selectors';

interface MessagesListProps {
  onSend: (msg: string) => void;
}

const ERROR_MESSAGE = 'Unable to retrieve data right now. Please try again.';

export const MessagesList: React.FC<MessagesListProps> = () => {
  const currentChat = useCurrentChatSelector();
  const messages = useCurrentMessagesSelector();
  const setCurrentChat = useSetCurrentChatSelector();
  const setMessages = useSetCurrentMessagesSelector();
  const sendMessage = useSendMessageSelector();
  const createChat = useCreateChat();
  const { data } = useGetChatMessages(currentChat);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userScrolledUpRef = useRef(false);

  const handleScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const isNearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 150;
    userScrolledUpRef.current = !isNearBottom;
  }, []);

  const scrollToBottom = useCallback(() => {
    if (userScrolledUpRef.current) return;
    if (scrollTimerRef.current) return;
    scrollTimerRef.current = setTimeout(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
      scrollTimerRef.current = null;
    }, 150);
  }, []);

  const lastUserMessage = [...messages].reverse().find(m => m.role === MessageRole.USER);

  const handleRetry = () => {
    if (!currentChat || !lastUserMessage) return;
    userScrolledUpRef.current = false;
    sendMessage(currentChat, lastUserMessage.content);
  };

  useEffect(() => {
    if (!currentChat) {
      setMessages([]);
    }
  }, [currentChat, setMessages]);

  useEffect(() => {
    const isStreaming = messages.some(m => m.isStreaming);
    if (isStreaming) {
      scrollToBottom();
    }
  }, [messages, scrollToBottom]);

  useEffect(() => {
    if (data && data.length > 0) {
      setMessages(data);
    }
  }, [data, setMessages]);

  const handleCreateChat = async (suggestion: string) => {
    const chatId = await createChat.mutateAsync();
    setCurrentChat(chatId);
    await new Promise(resolve => setTimeout(resolve, 100));
    sendMessage(chatId, suggestion);
  };

  const suggestions = [
    'Find React developers',
    'Who is available this week?',
    'Find available backend developers',
  ];

  if (!currentChat || messages.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-6 text-center px-6">
        <div className="text-muted-foreground space-y-2">
          <p className="text-lg font-medium">How can I help you today? 🤖</p>
          <p className="text-sm">Try one of the suggested queries below:</p>
        </div>
        <div className="flex justify-center flex-col xlg:flex-row gap-3 w-full max-w-md cursor-pointer">
          {suggestions.map(suggestion => (
            <Button
              key={suggestion}
              variant="outline"
              className="justify-start text-left"
              onClick={() => handleCreateChat(suggestion)}
            >
              {suggestion}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={scrollRef}
      onScroll={handleScroll}
      className="min-h-0 flex-1 overflow-y-auto flex flex-col gap-4 p-4"
    >
      {messages.map(message => {
        // Parse employees first (json:employees block), then scoring
        const {
          text: afterEmployees,
          employees,
          isJsonStreaming,
        } = message.role === MessageRole.ASSISTANT
          ? parseEmployees(message.content)
          : { text: message.content, employees: [], isJsonStreaming: false };

        const { text: cleanContent, scoring } =
          message.role === MessageRole.ASSISTANT
            ? parseScoring(afterEmployees)
            : { text: afterEmployees, scoring: null };

        return (
          <div
            key={message.id}
            className={cn(
              'max-w-[80%] rounded-lg px-4 py-2',
              message.role === MessageRole.USER
                ? 'ml-auto bg-primary text-primary-foreground'
                : 'mr-auto bg-gray-100 text-gray-900'
            )}
          >
            {message.isStreaming && !message.content && (
              <LoaderCircle className="animate-spin size-4" />
            )}

            {message.role === MessageRole.USER && (
              <p className="whitespace-pre-wrap">{message.content}</p>
            )}

            {message.role === MessageRole.ASSISTANT && (
              <div className="flex flex-col gap-2">
                {cleanContent === ERROR_MESSAGE ? (
                  <div className="flex items-center gap-2 p-2 cursor-pointer" onClick={handleRetry}>
                    <span>{cleanContent}</span>
                    <RefreshCw className="size-4 text-gray-500" />
                  </div>
                ) : (
                  <EmployeeMessageContent
                    content={cleanContent}
                    employees={employees}
                    isJsonStreaming={isJsonStreaming}
                  />
                )}

                {scoring && <ScoringCards scoring={scoring} />}
                {!scoring &&
                  message.isStreaming &&
                  message.content.includes('<!-- SCORING_DATA:') && <ScoringCardsSkeleton />}
              </div>
            )}
          </div>
        );
      })}

      <div ref={bottomRef} />
    </div>
  );
};
