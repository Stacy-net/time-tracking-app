import { useQuery } from '@tanstack/react-query';
import { timeframeApi } from '../api/timeframe.api';
import { format } from 'date-fns';

export const useTimeframeEntries = (weekStart: Date, weekEnd: Date) => {
  const from = format(weekStart, 'yyyy-MM-dd');
  const to = format(weekEnd, 'yyyy-MM-dd');

  return useQuery({
    queryKey: ['timeframes', 'week', from, to],
    queryFn: () => timeframeApi.getWeekEntries(from, to),
  });
};
