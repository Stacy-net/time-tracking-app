import { Injectable } from '@nestjs/common';
import { PrismaService } from '@time-tracking-app/database';
import { WorkloadAggregator } from '../workload/workload.aggregator';
import type {
  EmployeeDashboardResponse,
  EmployeeWorkload,
  EmployeeProject,
  RecentDay,
} from './types/dashboard.types';

@Injectable()
export class EmployeeDashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aggregator: WorkloadAggregator
  ) {}

  async getDashboard(userId: string): Promise<EmployeeDashboardResponse> {
    const { monthStart, monthEnd } = this.getCurrentPeriod();

    const user = await this.fetchUser(userId);
    if (!user) {
      return { workload: null, projects: [], recentDays: [] };
    }

    const workloadMap = await this.aggregator.computeForPeriod(
      [userId],
      { [userId]: user.workFormat },
      monthStart,
      monthEnd
    );
    const wl = workloadMap[userId];

    return {
      workload: this.buildWorkload(wl, user.workFormat),
      projects: this.buildProjects(user.projects, wl),
      recentDays: await this.buildRecentDays(userId),
    };
  }

  // ─── Data fetching ─────────────────────────────────────────────────────────

  private fetchUser(userId: string) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        workFormat: true,
        projects: {
          where: { status: 'ACTIVE' },
          select: {
            position: true,
            project: {
              select: {
                id: true,
                name: true,
                domain: true,
                billingType: true,
                status: true,
              },
            },
          },
        },
      },
    });
  }

  // ─── Builders ──────────────────────────────────────────────────────────────

  private buildWorkload(
    wl: Awaited<ReturnType<WorkloadAggregator['computeForPeriod']>>[string] | undefined,
    workFormat: string
  ): EmployeeWorkload | null {
    if (!wl) return null;
    return {
      loadPct: wl.loadPct,
      totalLogged: Math.round(wl.totalLogged * 10) / 10,
      norm: wl.norm,
      billableHours: Math.round(wl.billableHours * 10) / 10,
      nonBillableHours: Math.round(wl.nonBillableHours * 10) / 10,
      ptoHours: Math.round(wl.ptoHours * 10) / 10,
      overtimeHours: Math.round(wl.overtimeHours * 10) / 10,
      untrackedHours: Math.round(wl.untrackedHours * 10) / 10,
      billablePct: wl.billablePct,
      nonBillablePct: wl.nonBillablePct,
      untrackedPct: wl.untrackedPct,
      workFormat,
    };
  }

  private buildProjects(
    userProjects: Array<{
      position: string;
      project: {
        id: string;
        name: string;
        domain: string | null;
        billingType: string;
        status: string;
      };
    }>,
    wl?: { perProject: Array<{ projectId: string; hours: number }> }
  ): EmployeeProject[] {
    const projects = userProjects.map(up => ({
      id: up.project.id,
      name: up.project.name,
      domain: up.project.domain ?? null,
      billingType: up.project.billingType,
      status: up.project.status,
      position: up.position,
      hoursThisMonth:
        Math.round((wl?.perProject.find(p => p.projectId === up.project.id)?.hours ?? 0) * 10) / 10,
    }));

    projects.sort((a, b) => b.hoursThisMonth - a.hoursThisMonth);
    return projects;
  }

  private async buildRecentDays(userId: string): Promise<RecentDay[]> {
    const now = new Date();
    const twoWeeksAgo = new Date(now);
    twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 13);
    twoWeeksAgo.setUTCHours(0, 0, 0, 0);

    const frames = await this.prisma.timeFrame.findMany({
      where: {
        userId,
        date: { gte: twoWeeksAgo, lte: now },
      },
      select: { date: true, hours: true },
      orderBy: { date: 'desc' },
    });

    const dayMap = new Map<string, number>();
    for (const tf of frames) {
      const key = tf.date.toISOString().split('T')[0];
      dayMap.set(key, (dayMap.get(key) ?? 0) + Number(tf.hours));
    }

    const days: RecentDay[] = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split('T')[0];
      const dow = d.getDay();
      days.push({
        date: key,
        hours: Math.round((dayMap.get(key) ?? 0) * 10) / 10,
        isWeekend: dow === 0 || dow === 6,
      });
    }

    return days;
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  private getCurrentPeriod() {
    const now = new Date();
    return {
      monthStart: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)),
      monthEnd: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1)),
    };
  }
}
