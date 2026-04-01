import { useQuery } from '@tanstack/react-query';
import { chatApi } from '../api/api';

export const useGetChatMessages = (id: string | null | undefined) =>
  useQuery({
    queryKey: ['ai-chat', 'messages', id],
    queryFn: async () => {
      const res = await chatApi.getChatMessages(id!);
      return res.data;
    },
    enabled: !!id, // запит виконується тільки якщо id існує
    retry: false,
  });
