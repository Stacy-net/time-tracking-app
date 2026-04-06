import { Injectable } from '@nestjs/common';
import { PrismaService } from '@time-tracking-app/database';
import { WorkloadAggregator } from '../workload/workload.aggregator';
import type {
  ManagerDashboardResponse,
  QuickStats,
  TeamOverview,
  Alert,
  ProjectHealth,
} from './types/dashboard.types';

@Injectable()
export class ManagerDashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aggregator: WorkloadAggregator
  ) {}

  async getDashboard(): Promise<ManagerDashboardResponse> {
    const { monthStart, monthEnd } = this.getCurrentPeriod();

    const [employees, projects] = await Promise.all([
      this.fetchActiveEmployees(),
      this.fetchActiveProjects(),
    ]);

    const workFormatMap = Object.fromEntries(employees.map(e => [e.id, e.workFormat]));
    const workloadMap = await this.aggregator.computeForPeriod(
      employees.map(e => e.id),
      workFormatMap,
      monthStart,
      monthEnd
    );

    const empNameMap = new Map(employees.map(e => [e.id, e.realName ?? e.username ?? 'Unknown']));

    return {
      quickStats: this.buildQuickStats(workloadMap, employees.length, projects.length),
      teamOverview: this.buildTeamOverview(employees, workloadMap),
      alerts: this.buildAlerts(employees, workloadMap, empNameMap),
      projectsHealth: this.buildProjectsHealth(projects, workloadMap),
    };
  }

  // ─── Data fetching ─────────────────────────────────────────────────────────

  private fetchActiveEmployees() {
    return this.prisma.user.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, realName: true, username: true, workFormat: true },
    });
  }

  private fetchActiveProjects() {
    const activeStatuses = ['IN_PROGRESS', 'NOT_STARTED', 'PAUSED'] as const;
    return this.prisma.project.findMany({
      where: { status: { in: [...activeStatuses] } },
      include: {
        projectManager: { select: { realName: true } },
        users: { where: { status: 'ACTIVE' }, select: { userId: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  // ─── Builders ──────────────────────────────────────────────────────────────

  private buildQuickStats(
    workloadMap: Record<
      string,
      { billableHours: number; nonBillableHours: number; ptoHours: number; loadPct: number }
    >,
    totalEmployees: number,
    activeProjects: number
  ): QuickStats {
    const entries = Object.values(workloadMap);
    const totalBillable = entries.reduce((s, e) => s + e.billableHours, 0);
    const totalNonBillable = entries.reduce((s, e) => s + e.nonBillableHours, 0);
    const totalPto = entries.reduce((s, e) => s + e.ptoHours, 0);
    const totalLogged = totalBillable + totalNonBillable;
    const avgLoad = entries.length
      ? Math.round(entries.reduce((s, e) => s + e.loadPct, 0) / entries.length)
      : 0;

    return {
      totalEmployees,
      activeProjects,
      avgLoadPct: avgLoad,
      billablePct: totalLogged > 0 ? Math.round((totalBillable / totalLogged) * 100) : 0,
      totalBillableHours: Math.round(totalBillable),
      totalNonBillableHours: Math.round(totalNonBillable),
      totalPtoHours: Math.round(totalPto),
    };
  }

  private buildTeamOverview(
    employees: Array<{ id: string }>,
    workloadMap: Record<string, { loadPct: number; totalLogged: number; ptoHours: number }>
  ): TeamOverview {
    let available = 0,
      nearCapacity = 0,
      busy = 0,
      overloaded = 0,
      noData = 0;

    for (const emp of employees) {
      const wl = workloadMap[emp.id];
      if (!wl || (wl.totalLogged === 0 && wl.ptoHours === 0)) noData++;
      else if (wl.loadPct > 100) overloaded++;
      else if (wl.loadPct === 100) busy++;
      else if (wl.loadPct >= 90) nearCapacity++;
      else available++;
    }

    return { available, nearCapacity, busy, overloaded, noData };
  }

  private buildAlerts(
    employees: Array<{ id: string }>,
    workloadMap: Record<
      string,
      {
        loadPct: number;
        overtimeHours: number;
        ptoHours: number;
        untrackedPct: number;
        untrackedHours: number;
      }
    >,
    nameMap: Map<string, string>
  ): Alert[] {
    const alerts: Alert[] = [];

    for (const emp of employees) {
      const wl = workloadMap[emp.id];
      if (!wl) continue;
      const name = nameMap.get(emp.id) ?? 'Unknown';

      if (wl.overtimeHours > 0 && wl.loadPct > 100) {
        alerts.push({
          type: 'overtime',
          severity: 'critical',
          employeeName: name,
          employeeId: emp.id,
          message: `${Math.round(wl.overtimeHours)}h overtime (${wl.loadPct}% load)`,
          value: wl.loadPct,
        });
      }

      if (wl.loadPct >= 90 && wl.loadPct < 100) {
        alerts.push({
          type: 'near_capacity',
          severity: 'warning',
          employeeName: name,
          employeeId: emp.id,
          message: `At ${wl.loadPct}% capacity`,
          value: wl.loadPct,
        });
      }

      if (wl.ptoHours >= 16) {
        alerts.push({
          type: 'high_pto',
          severity: 'info',
          employeeName: name,
          employeeId: emp.id,
          message: `${Math.round(wl.ptoHours)}h PTO this month`,
          value: wl.ptoHours,
        });
      }

      if (wl.untrackedPct >= 30 && wl.loadPct > 0 && wl.untrackedPct < 100) {
        alerts.push({
          type: 'untracked',
          severity: 'warning',
          employeeName: name,
          employeeId: emp.id,
          message: `${wl.untrackedPct}% untracked time (${Math.round(wl.untrackedHours)}h)`,
          value: wl.untrackedPct,
        });
      }
    }

    const order = { critical: 0, warning: 1, info: 2 };
    alerts.sort((a, b) => order[a.severity] - order[b.severity] || b.value - a.value);
    return alerts;
  }

  private buildProjectsHealth(
    projects: Awaited<ReturnType<typeof this.fetchActiveProjects>>,
    workloadMap: Record<
      string,
      { loadPct: number; perProject: Array<{ projectId: string; hours: number }> }
    >
  ): ProjectHealth[] {
    const result = projects.map(project => {
      const memberIds = project.users.map(u => u.userId);
      const memberWorkloads = memberIds.map(id => workloadMap[id]).filter(Boolean);

      const totalHours = memberWorkloads.reduce((s, wl) => {
        const ph = wl.perProject.find(p => p.projectId === project.id);
        return s + (ph?.hours ?? 0);
      }, 0);

      const avgLoad = memberWorkloads.length
        ? Math.round(memberWorkloads.reduce((s, wl) => s + wl.loadPct, 0) / memberWorkloads.length)
        : 0;

      return {
        id: project.id,
        name: project.name,
        domain: project.domain ?? null,
        status: project.status,
        teamSize: memberIds.length,
        avgLoadPct: avgLoad,
        totalHoursThisMonth: Math.round(totalHours * 10) / 10,
        billingType: project.billingType,
        pm: project.projectManager?.realName ?? null,
      };
    });

    result.sort((a, b) => b.totalHoursThisMonth - a.totalHoursThisMonth);
    return result;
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
