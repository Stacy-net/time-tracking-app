import { useMutation, useQueryClient } from '@tanstack/react-query';
import { chatApi } from '../api/api';

export const useCreateChat = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const res = await chatApi.createChat();
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ai-chat', 'list'] });
    },
  });
};
