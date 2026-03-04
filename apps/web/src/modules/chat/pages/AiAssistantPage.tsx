import { useState } from 'react';
import { Bot } from 'lucide-react';
import { useEffect } from 'react';
import { useToast } from '@/shared/hooks/use-toast';
import { TOAST_MESSAGES } from '@/shared/config/toast-messages';
import { ChatList } from '../components/ChatList';
import { MessagesList } from '../components/MessagesList';
import { ChatInput } from '../components/ChatInput';
import { cn } from '@/shared/lib/utils';
import {
  useCurrentChatSelector,
  useSendMessageSelector,
  useErrorSelector,
} from '../stores/chat/selectors';

export const AiAssistantPage = () => {
  const { toast } = useToast();
  const currentChat = useCurrentChatSelector();
  const sendMessage = useSendMessageSelector();
  const error = useErrorSelector();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    if (!error) return;
    toast({ variant: 'destructive', ...TOAST_MESSAGES.CHAT.SEND_FAILED });
  }, [error, toast]);

  const handleSend = (input: string) => {
    if (!currentChat) return;
    sendMessage(currentChat, input);
  };

  return (
    <div className="h-screen max-w-[1200px] mx-auto p-6 flex flex-row gap-4 relative">
      {!sidebarOpen && (
        <button
          className="fixed bottom-26 left-2 z-30 lg:hidden bg-white border rounded-full p-1.5 "
          onClick={() => setSidebarOpen(true)}
        >
          <Bot className="w-5 h-5 text-gray-600" />
        </button>
      )}

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/40  z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <div
        className={cn(
          'fixed top-0 left-0  z-50 transition-transform duration-300 lg:static h-full lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        <ChatList onSelect={() => setSidebarOpen(false)} />
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <MessagesList onSend={handleSend} />
        </div>
        <ChatInput disabled={!currentChat} onSend={handleSend} />
      </div>
    </div>
  );
};
