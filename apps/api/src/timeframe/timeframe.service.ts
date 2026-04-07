import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '@time-tracking-app/database';
import { CreateTimeframeDto } from './dto/create-timeframe.dto';
import { UpdateTimeframeDto } from './dto/update-timeframe.dto';
import { GetTimeframesDto } from './dto/get-timeframe.dto';

const MAX_HOURS_PER_DAY = 24;

@Injectable()
export class TimeframeService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateTimeframeDto) {
    const { projectId, date, hours, description } = dto;

    const userProject = await this.prisma.userProject.findFirst({
      where: { userId, projectId, status: 'ACTIVE' },
    });
    if (!userProject) throw new ForbiddenException('You are not assigned to this project');

    const inputDate = new Date(dto.date);
    inputDate.setHours(0, 0, 0, 0);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (inputDate > today) {
      throw new BadRequestException('Cannot track hours for future dates');
    }

    const existing = await this.prisma.timeFrame.findUnique({
      where: { userId_projectId_date: { userId, projectId, date: new Date(date) } },
    });

    await this.validateDailyLimit(userId, date, hours, existing?.id);

    return this.prisma.timeFrame.upsert({
      where: {
        id: existing?.id ?? '',
      },
      update: {
        hours,
        description,
      },
      create: {
        userId,
        projectId,
        date: new Date(date),
        hours,
        description,
      },
      include: {
        project: { select: { name: true, emoji: true } },
      },
    });
  }

  async findAll(userId: string, filters: GetTimeframesDto) {
    return this.prisma.timeFrame.findMany({
      where: {
        userId,
        ...(filters.projectId && { projectId: filters.projectId }),
        ...(filters.from || filters.to
          ? {
              date: {
                ...(filters.from && { gte: new Date(filters.from) }),
                ...(filters.to && { lte: new Date(filters.to) }),
              },
            }
          : {}),
      },
      include: {
        project: { select: { name: true, emoji: true } },
      },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findOne(userId: string, id: string) {
    const timeframe = await this.prisma.timeFrame.findUnique({ where: { id } });
    if (!timeframe) throw new NotFoundException('Timeframe not found');
    if (timeframe.userId !== userId) throw new ForbiddenException('Access denied');
    return timeframe;
  }

  async getDailySummary(userId: string, date: string) {
    const entries = await this.prisma.timeFrame.findMany({
      where: { userId, date: new Date(date) },
      include: { project: { select: { name: true, emoji: true } } },
      orderBy: { createdAt: 'asc' },
    });

    const totalHours = entries.reduce((sum, e) => sum + Number(e.hours), 0);

    return {
      date,
      entries,
      totalHours,
      remainingHours: MAX_HOURS_PER_DAY - totalHours,
    };
  }

  async findByUser(managerId: string, targetUserId: string, filters: GetTimeframesDto) {
    await this.assertManager(managerId);
    return this.findAll(targetUserId, filters);
  }

  async getMissingDays(managerId: string, targetUserId: string, from: string, to: string) {
    await this.assertManager(managerId);

    const entries = await this.prisma.timeFrame.findMany({
      where: {
        userId: targetUserId,
        date: { gte: new Date(from), lte: new Date(to) },
      },
      select: { date: true },
    });

    const loggedDates = new Set(entries.map(e => e.date.toISOString().split('T')[0]));

    const missingDays: string[] = [];
    const current = new Date(from);
    const end = new Date(to);

    while (current <= end) {
      const dayOfWeek = current.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
      const dateStr = current.toISOString().split('T')[0];

      if (!isWeekend && !loggedDates.has(dateStr)) {
        missingDays.push(dateStr);
      }

      current.setDate(current.getDate() + 1);
    }

    return { missingDays, totalMissing: missingDays.length };
  }

  async update(userId: string, id: string, dto: UpdateTimeframeDto) {
    const timeframe = await this.prisma.timeFrame.findUnique({ where: { id } });
    if (!timeframe) throw new NotFoundException('Timeframe not found');
    if (timeframe.userId !== userId) throw new ForbiddenException('Access denied');

    if (dto.projectId !== undefined) {
      const userProject = await this.prisma.userProject.findFirst({
        where: { userId, projectId: dto.projectId, status: 'ACTIVE' },
      });
      if (!userProject) throw new ForbiddenException('You are not assigned to this project');
    }

    if (dto.hours !== undefined) {
      const dateStr = timeframe.date.toISOString().split('T')[0];
      await this.validateDailyLimit(userId, dateStr, dto.hours, id);
    }

    return this.prisma.timeFrame.update({
      where: { id },
      data: {
        ...(dto.projectId !== undefined && { projectId: dto.projectId }),
        ...(dto.hours !== undefined && { hours: dto.hours }),
        ...(dto.description !== undefined && { description: dto.description }),
      },
      include: { project: { select: { name: true, emoji: true } } },
    });
  }

  async remove(userId: string, id: string) {
    const timeframe = await this.prisma.timeFrame.findUnique({ where: { id } });
    if (!timeframe) throw new NotFoundException('Timeframe not found');
    if (timeframe.userId !== userId) throw new ForbiddenException('Access denied');

    await this.prisma.timeFrame.delete({ where: { id } });
  }

  async getManagerAnalytics(
    managerId: string,
    year: number,
    month: number,
    page: number = 1,
    limit: number = 15
  ) {
    await this.assertManager(managerId);

    const monthStart = new Date(year, month - 1, 1);
    const monthEnd = new Date(year, month, 0);

    const [totalUsers, pagedUsers] = await Promise.all([
      this.prisma.timeFrame.groupBy({
        by: ['userId'],
        where: { date: { gte: monthStart, lte: monthEnd } },
      }),
      this.prisma.timeFrame.groupBy({
        by: ['userId'],
        where: { date: { gte: monthStart, lte: monthEnd } },
        orderBy: { userId: 'asc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    const userIds = pagedUsers.map(u => u.userId);

    const [timeFrames, ptoEntries] = await Promise.all([
      this.prisma.timeFrame.findMany({
        where: {
          userId: { in: userIds },
          date: {
            gte: monthStart,
            lte: monthEnd,
          },
        },
        include: {
          user: {
            select: {
              id: true,
              realName: true,
              avatarUrl: true,
              workFormat: true,
            },
          },
          project: {
            select: {
              id: true,
              name: true,
              emoji: true,
              billingType: true,
              projectManager: {
                select: {
                  id: true,
                  realName: true,
                  avatarUrl: true,
                },
              },
            },
          },
        },
      }),
      this.prisma.ptoEntry.findMany({
        where: {
          userId: { in: userIds },
          date: { gte: monthStart, lte: monthEnd },
        },
        select: {
          userId: true,
          hours: true,
        },
      }),
    ]);

    return { timeFrames, ptoEntries, total: totalUsers.length, page, limit };
  }

  private async validateDailyLimit(
    userId: string,
    date: string,
    newHours: number,
    excludeId?: string
  ) {
    const existing = await this.prisma.timeFrame.aggregate({
      where: {
        userId,
        date: new Date(date),
        ...(excludeId && { id: { not: excludeId } }),
      },
      _sum: { hours: true },
    });

    const currentTotal = Number(existing._sum.hours ?? 0);
    if (currentTotal + newHours > MAX_HOURS_PER_DAY) {
      throw new BadRequestException(
        `Cannot log ${newHours}h — would exceed 24h limit for ${date}. Already logged: ${currentTotal}h`
      );
    }
  }

  private async assertManager(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || !['MANAGER', 'ADMIN'].includes(user.role)) {
      throw new ForbiddenException('Only managers can access this resource');
    }
  }
}
