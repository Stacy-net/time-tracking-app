import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '@time-tracking-app/database';

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name);

  private isRunning = false;

  constructor(private readonly prisma: PrismaService) {}

  @Cron('30 17 * * 5')
  async sendWeeklyReminders(): Promise<void> {
    if (this.isRunning) {
      this.logger.warn('Weekly reminder job is already running. Skipping...');
      return;
    }

    this.isRunning = true;
    const startTime = Date.now();

    try {
      const activeUsers = await this.prisma.user.findMany({
        where: { isActive: true },
        select: { id: true, realName: true, email: true },
      });

      if (activeUsers.length === 0) {
        const duration = ((Date.now() - startTime) / 1000).toFixed(1);
        this.logger.log(
          `Weekly reminder job completed. No active users found. Duration: ${duration}s`
        );
        return;
      }

      let successCount = 0;

      for (const user of activeUsers) {
        try {
          await this.sendReminderToUser(user);
          successCount++;
        } catch (error) {
          this.logger.error(
            `Failed to send reminder to user_id=${user.id}. Reason: ${error instanceof Error ? error.message : 'unknown error'}`
          );
        }
      }

      const duration = ((Date.now() - startTime) / 1000).toFixed(1);
      this.logger.log(`Weekly reminder sent to ${successCount} users. Duration: ${duration}s`);
    } finally {
      this.isRunning = false;
    }
  }

  private async sendReminderToUser(user: {
    id: string;
    realName: string | null;
    email: string | null;
  }): Promise<void> {
    const name = user.realName ?? user.email ?? 'Unknown';

    if (!user.email) {
      throw new Error('invalid email');
    }

    this.logger.log(`Нагадування було відправлено на пошту працівнику "${name}" [id: ${user.id}]`);
    // await this.mailService.sendReminder(user.email, name);
  }
}
