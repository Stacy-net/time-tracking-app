import { Module } from '@nestjs/common';
import { WorkloadAggregator } from './workload.aggregator';

@Module({
  providers: [WorkloadAggregator],
  exports: [WorkloadAggregator],
})
export class WorkloadModule {}
