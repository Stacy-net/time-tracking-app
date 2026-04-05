import { Injectable } from '@nestjs/common';
import { ManagerDashboardService } from './manager-dashboard.service';
import { EmployeeDashboardService } from './employee-dashboard.service';
import type { ManagerDashboardResponse, EmployeeDashboardResponse } from './types/dashboard.types';

@Injectable()
export class DashboardService {
  constructor(
    private readonly manager: ManagerDashboardService,
    private readonly employee: EmployeeDashboardService
  ) {}

  getManagerDashboard(): Promise<ManagerDashboardResponse> {
    return this.manager.getDashboard();
  }

  getEmployeeDashboard(userId: string): Promise<EmployeeDashboardResponse> {
    return this.employee.getDashboard(userId);
  }
}
