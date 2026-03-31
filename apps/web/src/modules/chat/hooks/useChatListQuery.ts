import { useQuery } from '@tanstack/react-query';
import { chatApi } from '../api/api';
import { useAuthStore } from '@/shared/store/auth/auth.store';

export const useChatListQuery = () => {
  const accessToken = useAuthStore(s => s.accessToken);

  return useQuery({
    queryKey: ['ai-chat', 'list'],
    queryFn: async () => {
      const res = await chatApi.getChatList();
      return res.data;
    },
    enabled: !!accessToken,
    refetchInterval: 10000,
    retry: false,
  });
};
