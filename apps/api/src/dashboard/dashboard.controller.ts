import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/strategies/current-user.decorator';
import { DashboardService } from './dashboard.service';

@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('manager')
  getManagerDashboard() {
    return this.dashboardService.getManagerDashboard();
  }

  @Get('employee')
  getEmployeeDashboard(@CurrentUser() user: { id: string }) {
    return this.dashboardService.getEmployeeDashboard(user.id);
  }
}
