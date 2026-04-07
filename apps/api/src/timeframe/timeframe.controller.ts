import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Patch,
  Delete,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TimeframeService } from './timeframe.service';
import { CreateTimeframeDto } from './dto/create-timeframe.dto';
import { UpdateTimeframeDto } from './dto/update-timeframe.dto';
import { GetTimeframesDto } from './dto/get-timeframe.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/strategies/current-user.decorator';
import { GetManagerAnalyticsDto } from './dto/get-manager-analytics.dto';

@UseGuards(JwtAuthGuard)
@Controller('timeframes')
export class TimeframeController {
  constructor(private readonly timeframeService: TimeframeService) {}

  @Post()
  create(@Body() dto: CreateTimeframeDto, @CurrentUser() user: { id: string }) {
    return this.timeframeService.create(user.id, dto);
  }

  @Get()
  findAll(@Query() filters: GetTimeframesDto, @CurrentUser() user: { id: string }) {
    return this.timeframeService.findAll(user.id, filters);
  }

  @Get('daily-summary')
  getDailySummary(@Query('date') date: string, @CurrentUser() user: { id: string }) {
    return this.timeframeService.getDailySummary(user.id, date);
  }

  @Get('manager/analytics')
  getManagerAnalytics(@Query() dto: GetManagerAnalyticsDto, @CurrentUser() user: { id: string }) {
    return this.timeframeService.getManagerAnalytics(
      user.id,
      dto.year,
      dto.month,
      dto.page,
      dto.limit
    );
  }

  @Get('manager/:userId')
  findByUser(
    @Param('userId') targetUserId: string,
    @Query() filters: GetTimeframesDto,
    @CurrentUser() user: { id: string }
  ) {
    return this.timeframeService.findByUser(user.id, targetUserId, filters);
  }

  @Get('manager/:userId/missing-days')
  getMissingDays(
    @Param('userId') targetUserId: string,
    @Query('from') from: string,
    @Query('to') to: string,
    @CurrentUser() user: { id: string }
  ) {
    return this.timeframeService.getMissingDays(user.id, targetUserId, from, to);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.timeframeService.findOne(user.id, id);
  }

  @Patch(':id')
  update(
    @Param('id') id: string,
    @Body() dto: UpdateTimeframeDto,
    @CurrentUser() user: { id: string }
  ) {
    return this.timeframeService.update(user.id, id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @CurrentUser() user: { id: string }) {
    return this.timeframeService.remove(user.id, id);
  }
}
