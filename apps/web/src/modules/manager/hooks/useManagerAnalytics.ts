import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { timeTrackingApi } from '../api/time-tracking.api';
import { transformTimeFrames } from '../utils/transform';
import { getMonthWeeks } from '@/shared/utils/weeks.utils';

export const useManagerAnalytics = (year: number, month: number) => {
  const weeks = useMemo(() => getMonthWeeks(year, month), [year, month]);

  const query = useQuery({
    queryKey: ['manager-analytics', year, month],
    queryFn: () => timeTrackingApi.getManagerAnalytics(year, month),

    select: data => transformTimeFrames(data.timeFrames ?? [], data.ptoEntries ?? [], weeks),
  });

  return {
    employees: query.data ?? [],
    weeks,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
  };
};
