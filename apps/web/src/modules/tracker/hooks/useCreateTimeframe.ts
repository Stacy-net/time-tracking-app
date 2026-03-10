import { useMutation, useQueryClient } from '@tanstack/react-query';
import { timeframeApi } from '../api/timeframe.api';
import type { CreateTimeframeDto } from '../types/timeframe.types';

export const useCreateTimeframe = (weekKey: [string, string]) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateTimeframeDto) => timeframeApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['timeframes', 'week', weekKey[0], weekKey[1]],
      });
    },
  });
};
