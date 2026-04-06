import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { ManagerDashboardService } from './manager-dashboard.service';
import { EmployeeDashboardService } from './employee-dashboard.service';
import { WorkloadModule } from '../workload/workload.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [WorkloadModule, AuthModule],
  controllers: [DashboardController],
  providers: [DashboardService, ManagerDashboardService, EmployeeDashboardService],
})
export class DashboardModule {}
