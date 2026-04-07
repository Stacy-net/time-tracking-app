import { api } from '@/shared/api/axios';
import { API_ROUTES } from '@/shared/config/api-routes';
import type { RawTimeFrame, RawPtoEntry } from '../types/time-tracking-types';

export type ManagerAnalyticsResponse = {
  timeFrames: RawTimeFrame[];
  ptoEntries: RawPtoEntry[];
  total: number;
  page: number;
  limit: number;
};

export const timeTrackingApi = {
  getManagerAnalytics: async (
    year: number,
    month: number,
    page: number = 1,
    limit: number = 15
  ): Promise<ManagerAnalyticsResponse> => {
    const { data } = await api.get(API_ROUTES.TIMEFRAMES.MANAGER_ANALYTICS, {
      params: { year, month, page, limit },
    });
    return data;
  },
};
