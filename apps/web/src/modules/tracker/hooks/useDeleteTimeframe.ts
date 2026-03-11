import { useMutation, useQueryClient } from '@tanstack/react-query';
import { timeframeApi } from '../api/timeframe.api';

export const useDeleteTimeframe = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => timeframeApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['timeframes'],
      });
    },
  });
};
