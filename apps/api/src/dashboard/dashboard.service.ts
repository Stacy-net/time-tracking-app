import { Injectable } from '@nestjs/common';
import { PrismaService } from '@time-tracking-app/database';
import { WorkloadAggregator } from '../workload/workload.aggregator';

// ─── Response types ──────────────────────────────────────────────────────────

export interface DashboardResponse {
  quickStats: QuickStats;
  teamOverview: TeamOverview;
  alerts: Alert[];
  projectsHealth: ProjectHealth[];
}

export interface QuickStats {
  totalEmployees: number;
  activeProjects: number;
  avgLoadPct: number;
  billablePct: number;
  totalBillableHours: number;
  totalNonBillableHours: number;
  totalPtoHours: number;
}

export interface TeamOverview {
  available: number;
  nearCapacity: number;
  busy: number;
  overloaded: number;
  noData: number;
}

export interface Alert {
  type: 'overtime' | 'near_capacity' | 'high_pto' | 'untracked';
  severity: 'critical' | 'warning' | 'info';
  employeeName: string;
  employeeId: string;
  message: string;
  value: number;
}

export interface ProjectHealth {
  id: string;
  name: string;
  domain: string | null;
  status: string;
  teamSize: number;
  avgLoadPct: number;
  totalHoursThisMonth: number;
  billingType: string;
  pm: string | null;
}

// ─── Service ─────────────────────────────────────────────────────────────────

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly aggregator: WorkloadAggregator
  ) {}

  async getDashboard(): Promise<DashboardResponse> {
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));

    // ── Fetch all active employees ───────────────────────────────
    const employees = await this.prisma.user.findMany({
      where: { status: 'ACTIVE' },
      select: {
        id: true,
        realName: true,
        username: true,
        workFormat: true,
      },
    });

    // ── Fetch active projects with teams ─────────────────────────
    const projects = await this.prisma.project.findMany({
      where: { status: 'IN_PROGRESS' },
      include: {
        projectManager: { select: { realName: true } },
        users: {
          where: { status: 'ACTIVE' },
          select: { userId: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    // ── Compute workload for all employees ───────────────────────
    const workFormatMap = Object.fromEntries(employees.map(e => [e.id, e.workFormat]));
    const workloadMap = await this.aggregator.computeForPeriod(
      employees.map(e => e.id),
      workFormatMap,
      monthStart,
      monthEnd
    );

    // ── Quick stats ──────────────────────────────────────────────
    const entries = Object.values(workloadMap);
    const totalBillable = entries.reduce((s, e) => s + e.billableHours, 0);
    const totalNonBillable = entries.reduce((s, e) => s + e.nonBillableHours, 0);
    const totalPto = entries.reduce((s, e) => s + e.ptoHours, 0);
    const totalLogged = totalBillable + totalNonBillable;
    const avgLoad = entries.length
      ? Math.round(entries.reduce((s, e) => s + e.loadPct, 0) / entries.length)
      : 0;

    const quickStats: QuickStats = {
      totalEmployees: employees.length,
      activeProjects: projects.length,
      avgLoadPct: avgLoad,
      billablePct: totalLogged > 0 ? Math.round((totalBillable / totalLogged) * 100) : 0,
      totalBillableHours: Math.round(totalBillable),
      totalNonBillableHours: Math.round(totalNonBillable),
      totalPtoHours: Math.round(totalPto),
    };

    // ── Team overview ────────────────────────────────────────────
    let available = 0,
      nearCapacity = 0,
      busy = 0,
      overloaded = 0,
      noData = 0;

    for (const emp of employees) {
      const wl = workloadMap[emp.id];
      if (!wl || (wl.totalLogged === 0 && wl.ptoHours === 0)) {
        noData++;
      } else if (wl.loadPct > 100) {
        overloaded++;
      } else if (wl.loadPct === 100) {
        busy++;
      } else if (wl.loadPct >= 90) {
        nearCapacity++;
      } else {
        available++;
      }
    }

    const teamOverview: TeamOverview = { available, nearCapacity, busy, overloaded, noData };

    // ── Alerts ───────────────────────────────────────────────────
    const alerts: Alert[] = [];
    const empNameMap = new Map(employees.map(e => [e.id, e.realName ?? e.username ?? 'Unknown']));

    for (const emp of employees) {
      const wl = workloadMap[emp.id];
      if (!wl) continue;
      const name = empNameMap.get(emp.id) ?? 'Unknown';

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

    // Sort alerts: critical first, then warning, then info
    alerts.sort((a, b) => {
      const order = { critical: 0, warning: 1, info: 2 };
      return order[a.severity] - order[b.severity] || b.value - a.value;
    });

    // ── Projects health ──────────────────────────────────────────
    const projectsHealth: ProjectHealth[] = projects.map(project => {
      const memberIds = project.users.map(u => u.userId);
      const memberWorkloads = memberIds.map(id => workloadMap[id]).filter(Boolean);

      const totalHours = memberWorkloads.reduce((s, wl) => {
        const projectHours = wl.perProject.find(p => p.projectId === project.id);
        return s + (projectHours?.hours ?? 0);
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

    projectsHealth.sort((a, b) => b.totalHoursThisMonth - a.totalHoursThisMonth);

    return { quickStats, teamOverview, alerts, projectsHealth };
  }
}
