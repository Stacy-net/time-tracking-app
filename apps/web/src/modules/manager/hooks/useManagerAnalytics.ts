import { useMemo } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { timeTrackingApi } from '../api/time-tracking.api';
import { transformTimeFrames } from '../utils/transform';
import { getMonthWeeks } from '@/shared/utils/weeks.utils';

const LIMIT = 15;

export const useManagerAnalytics = (year: number, month: number) => {
  const weeks = useMemo(() => getMonthWeeks(year, month), [year, month]);

  const query = useInfiniteQuery({
    queryKey: ['manager-analytics', year, month],
    queryFn: ({ pageParam = 1 }) =>
      timeTrackingApi.getManagerAnalytics(year, month, pageParam, LIMIT),
    getNextPageParam: lastPage => {
      const totalPages = Math.ceil(lastPage.total / LIMIT);
      return lastPage.page < totalPages ? lastPage.page + 1 : undefined;
    },
    initialPageParam: 1,
  });

  const employees = useMemo(() => {
    const allFrames = query.data?.pages.flatMap(p => p.timeFrames) ?? [];
    const allPto = query.data?.pages.flatMap(p => p.ptoEntries) ?? [];
    return transformTimeFrames(allFrames, allPto, weeks);
  }, [query.data, weeks]);

  return {
    employees,
    weeks,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    fetchNextPage: query.fetchNextPage,
    hasNextPage: query.hasNextPage,
    isFetchingNextPage: query.isFetchingNextPage,
  };
};
