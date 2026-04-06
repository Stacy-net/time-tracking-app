import { api } from '@/shared/api/axios';
import type { ManagerDashboardResponse, EmployeeDashboardResponse } from '../types/dashboard';

export const dashboardApi = {
  getManagerDashboard: () =>
    api.get<ManagerDashboardResponse>('/dashboard/manager').then(res => res.data),
  getEmployeeDashboard: () =>
    api.get<EmployeeDashboardResponse>('/dashboard/employee').then(res => res.data),
};
