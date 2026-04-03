import { useState } from 'react';
import { Bot } from 'lucide-react';
import { useEffect } from 'react';
import { useToast } from '@/shared/hooks/use-toast';
import { useCreateChat } from '../hooks/useCreateChat';
import { TOAST_MESSAGES } from '@/shared/config/toast-messages';
import { ChatList } from '../components/ChatList';
import { MessagesList } from '../components/MessagesList';
import { ChatInput } from '../components/ChatInput';
import { cn } from '@/shared/lib/utils';
import {
  useCurrentChatSelector,
  useSendMessageSelector,
  useErrorSelector,
  useSetCurrentChatSelector,
  useSetCurrentMessagesSelector,
} from '../stores/chat/selectors';

export const AiAssistantPage = () => {
  const { toast } = useToast();
  const currentChat = useCurrentChatSelector();
  const sendMessage = useSendMessageSelector();
  const setCurrentChat = useSetCurrentChatSelector();
  const setMessages = useSetCurrentMessagesSelector();
  const error = useErrorSelector();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!error) return;
    toast({ variant: 'destructive', ...TOAST_MESSAGES.CHAT.SEND_FAILED });
  }, [error, toast]);

  const createChat = useCreateChat();

  const handleSend = async (input: string) => {
    if (!input.trim()) return;

    let chatId = currentChat;

    if (!chatId) {
      chatId = await createChat.mutateAsync();
      setCurrentChat(chatId);
      setMessages([]);
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    sendMessage(chatId, input);
  };

  return (
    <div className="h-screen flex flex-row relative">
      {/* Mobile chat list toggle */}
      {!sidebarOpen && (
        <button
          className="fixed bottom-26 left-2 z-30 lg:hidden bg-white border rounded-full p-1.5"
          onClick={() => setSidebarOpen(true)}
        >
          <Bot className="w-5 h-5 text-gray-600" />
        </button>
      )}

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Chat list — fixed left, full height */}
      <div
        className={cn(
          'fixed top-0 left-0 z-50 transition-transform duration-300',
          'lg:static lg:translate-x-0 h-full shrink-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <ChatList onSelect={() => setSidebarOpen(false)} />
      </div>

      {/* Chat area — centered, capped width */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 flex flex-col overflow-hidden w-full max-w-[800px] mx-auto px-4">
          <div className="flex-1 overflow-y-auto">
            <MessagesList onSend={handleSend} />
          </div>
          <div className="py-3">
            <ChatInput onSend={handleSend} />
          </div>
        </div>
      </div>
    </div>
  );
};
