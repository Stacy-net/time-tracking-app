import { Module } from '@nestjs/common';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { WorkloadModule } from '../workload/workload.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [WorkloadModule, AuthModule],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
