import { useEffect } from 'react';
import { useToast } from '@/shared/hooks/use-toast';
import { TOAST_MESSAGES } from '@/shared/config/toast-messages';
import { ChatList } from '../components/ChatList';
import { MessagesList } from '../components/MessagesList';
import { ChatInput } from '../components/ChatInput';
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

  useEffect(() => {
    if (!error) return;
    toast({ variant: 'destructive', ...TOAST_MESSAGES.CHAT.SEND_FAILED });
  }, [error, toast]);

  const handleSend = (input: string) => {
    if (!currentChat) return;
    sendMessage(currentChat, input);
  };

  return (
    <div className="h-screen max-w-[1200px] mx-auto p-4 flex flex-row gap-4">
      <ChatList />

      <div className="flex-1 flex flex-col  overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          <MessagesList onSend={handleSend} />
        </div>
        <ChatInput disabled={!currentChat} onSend={handleSend} />
      </div>
    </div>
  );
};
