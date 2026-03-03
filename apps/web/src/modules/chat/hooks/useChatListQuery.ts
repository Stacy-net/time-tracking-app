import { useQuery } from '@tanstack/react-query';
import { chatApi } from '../api/api';

export const useChatListQuery = () =>
  useQuery({
    queryKey: ['ai-chat', 'list'],
    queryFn: async () => {
      const res = await chatApi.getChatList();
      return res.data;
    },
    refetchInterval: 10000,
  });
