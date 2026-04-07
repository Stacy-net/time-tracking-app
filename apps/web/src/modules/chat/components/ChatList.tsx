import { LoaderCircle, Trash2 } from 'lucide-react';
import { Separator } from '@/shared/components/ui/separator';
import { Button } from '@/shared/components/ui/button';
import { useChatListQuery } from '../hooks/useChatListQuery';
import { useCreateChat } from '../hooks/useCreateChat';
import { useDeleteChat } from '../hooks/useDeleteChat';
import { useSetCurrentChatSelector } from '../stores/chat/selectors';
import type { Chat } from '../types/core';

interface ChatListProps {
  onSelect?: () => void;
}

export const ChatList = ({ onSelect }: ChatListProps) => {
  const { data, isLoading } = useChatListQuery();
  const setCurrentChat = useSetCurrentChatSelector();
  const createChat = useCreateChat();
  const deleteChat = useDeleteChat();

  const handleSelectChat = (chat: Chat) => {
    setCurrentChat(chat.id);
    onSelect?.();
  };

  const handleCreateChat = async () => {
    const chatId = await createChat.mutateAsync();
    setCurrentChat(chatId);
    onSelect?.();
  };

  const handleDeleteChat = (chatId: string) => {
    deleteChat.mutate(chatId);
  };

  return (
    <aside className="w-[230px] shrink-0 border p-4 flex flex-col gap-3 bg-white h-full">
      <div className="flex items-center justify-between py-2">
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
            <div
              key={chat.id}
              className="relative flex justify-between items-center group hover:bg-gray-100 rounded-sm"
            >
              <button
                onClick={() => handleSelectChat(chat)}
                className="text-left text-sm truncate flex-1 cursor-pointer px-2 py-2 pr-7 rounded-sm"
                title={chat.title}
              >
                {chat.title || 'New Chat'}
              </button>

              <Trash2
                onClick={() => handleDeleteChat(chat.id)}
                size={16}
                className="absolute right-2 top-1/2 transform -translate-y-1/2 text-gray-500 opacity-0 group-hover:opacity-100 cursor-pointer hover:text-gray-700 transition-opacity"
              />
            </div>
          ))}
        </div>
      )}
    </aside>
  );
};
