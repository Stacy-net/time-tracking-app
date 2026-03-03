import { LoaderCircle } from 'lucide-react';
import { Separator } from '@/shared/components/ui/separator';
import { Button } from '@/shared/components/ui/button';
import { useChatListQuery } from '../hooks/useChatListQuery';
import { useCreateChat } from '../hooks/useCreateChat';
import { useSetCurrentChatSelector } from '../stores/chat/selectors';
import type { Chat } from '../types/core';

export const ChatList = () => {
  const { data, isLoading } = useChatListQuery();
  const setCurrentChat = useSetCurrentChatSelector();
  const createChat = useCreateChat();

  const handleSelectChat = (chat: Chat) => setCurrentChat(chat.id);

  const handleCreateChat = async () => {
    const chatId = await createChat.mutateAsync();
    setCurrentChat(chatId);
  };

  return (
    <aside className="min-w-[280px] max-w-[280px] border rounded-md p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Chats</h2>
        <Button
          className="cursor-pointer"
          size="sm"
          onClick={handleCreateChat}
          disabled={createChat.isPending}
        >
          + New
        </Button>
      </div>

      <Separator />

      {isLoading ? (
        <div className="flex justify-center items-center flex-1">
          <LoaderCircle className="animate-spin" />
        </div>
      ) : (
        <div className="flex flex-col gap-1 overflow-y-auto">
          {data?.map(chat => (
            <button
              onClick={() => handleSelectChat(chat)}
              className="text-left text-sm truncate flex-1 cursor-pointer hover:bg-gray-100 px-2 py-2 rounded-sm"
            >
              {chat.title || 'New Chat'}
            </button>
          ))}
        </div>
      )}
    </aside>
  );
};
