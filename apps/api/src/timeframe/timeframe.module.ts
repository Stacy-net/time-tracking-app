import { Module } from '@nestjs/common';
import { TimeframeService } from './timeframe.service';
import { TimeframeController } from './timeframe.controller';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [TimeframeController],
  providers: [TimeframeService],
  exports: [TimeframeService],
})
export class TimeframeModule {}
