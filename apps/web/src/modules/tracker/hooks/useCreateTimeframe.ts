import { useMutation, useQueryClient } from '@tanstack/react-query';
import { timeframeApi } from '../api/timeframe.api';
import type { CreateTimeframeDto } from '../types/timeframe.types';

export const useCreateTimeframe = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (dto: CreateTimeframeDto) => timeframeApi.create(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['timeframes'],
      });
    },
  });
};
