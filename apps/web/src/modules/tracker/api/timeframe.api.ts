import { api } from '@/shared/api/axios';
import { API_ROUTES } from '@/shared/config/api-routes';
import type {
  TimeframeEntry,
  CreateTimeframeDto,
  UpdateTimeframeDto,
} from '../types/timeframe.types';

export const timeframeApi = {
  getWeekEntries: async (
    from: string,
    to: string,
    projectId?: string
  ): Promise<TimeframeEntry[]> => {
    const { data } = await api.get(API_ROUTES.TIMEFRAMES.BASE, {
      params: { from, to, ...(projectId && { projectId }) },
    });
    return data;
  },

  create: async (dto: CreateTimeframeDto): Promise<TimeframeEntry> => {
    const { data } = await api.post(API_ROUTES.TIMEFRAMES.BASE, dto);
    return data;
  },

  update: async (id: string, dto: UpdateTimeframeDto): Promise<TimeframeEntry> => {
    const { data } = await api.patch(API_ROUTES.TIMEFRAMES.BY_ID(id), dto);
    return data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(API_ROUTES.TIMEFRAMES.BY_ID(id));
  },
};
