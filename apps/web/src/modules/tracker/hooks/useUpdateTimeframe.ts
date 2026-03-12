import { useMutation, useQueryClient } from '@tanstack/react-query';
import { timeframeApi } from '../api/timeframe.api';
import type { UpdateTimeframeDto } from '../types/timeframe.types';

export const useUpdateTimeframe = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateTimeframeDto }) =>
      timeframeApi.update(id, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['timeframes'],
      });
    },
  });
};
