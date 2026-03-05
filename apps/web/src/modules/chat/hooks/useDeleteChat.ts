import { useMutation, useQueryClient } from '@tanstack/react-query';
import { chatApi } from '../api/api';
import { useChatStore } from '../stores/chat/store';

export const useDeleteChat = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (chatId: string) => {
      await chatApi.deleteChat(chatId);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-chat', 'list'] });
      useChatStore.setState({
        currentChatId: null,
        currentMessages: [],
      });
    },
  });
};
