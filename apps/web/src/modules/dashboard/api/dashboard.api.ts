import { api } from '@/shared/api/axios';
import type { DashboardResponse } from '../types/dashboard';

export const dashboardApi = {
  getManagerDashboard: () => api.get<DashboardResponse>('/dashboard/manager').then(res => res.data),
};
