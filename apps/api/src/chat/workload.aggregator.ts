import { Injectable } from '@nestjs/common';
import { PrismaService } from '@time-tracking-app/database';

const FULL_TIME_NORM = 160;
const PART_TIME_NORM = 80;

export interface ProjectHours {
  projectId: string;
  projectName: string;
  projectDomain: string | null;
  hours: number;
  billingType: string;
  pm: string | null;
}

export interface WorkloadEntry {
  billableHours: number;
  nonBillableHours: number;
  ptoHours: number;
  totalLogged: number;
  norm: number;
  loadPct: number;
  overtimeHours: number;
  untrackedHours: number;
  billablePct: number;
  nonBillablePct: number;
  untrackedPct: number;
  perProject: ProjectHours[];
}

type ProjectAccumulator = Record<string, Record<string, Omit<ProjectHours, 'projectId'>>>;

interface LoadSummary {
  userId: string;
  totalHours: number;
  ptoHours: number;
  norm: number;
  loadPct: number;
}

@Injectable()
export class WorkloadAggregator {
  constructor(private readonly prisma: PrismaService) {}

  async compute(
    userIds: string[],
    workFormatMap: Record<string, string>,
    year?: number,
    month?: number
  ): Promise<Record<string, WorkloadEntry>> {
    const now = new Date();
    const y = year ?? now.getUTCFullYear();
    const m = month ?? now.getUTCMonth() + 1;

    return this.computeForPeriod(
      userIds,
      workFormatMap,
      new Date(Date.UTC(y, m - 1, 1)),
      new Date(Date.UTC(y, m, 1))
    );
  }

  async preFilterByLoad(
    userIds: string[],
    workFormatMap: Record<string, string>,
    periodStart: Date,
    periodEnd: Date,
    filter: 'available' | 'overloaded'
  ): Promise<string[]> {
    if (userIds.length === 0) return [];

    const summaries = await this.fetchLoadSummaries(userIds, workFormatMap, periodStart, periodEnd);

    return summaries
      .filter(s => (filter === 'available' ? s.loadPct < 100 : s.loadPct > 100))
      .map(s => s.userId);
  }

  private async fetchLoadSummaries(
    userIds: string[],
    workFormatMap: Record<string, string>,
    periodStart: Date,
    periodEnd: Date
  ): Promise<LoadSummary[]> {
    const [timeframeSums, ptoSums] = await Promise.all([
      this.prisma.timeFrame.groupBy({
        by: ['userId'],
        where: {
          userId: { in: userIds },
          date: { gte: periodStart, lt: periodEnd },
        },
        _sum: { hours: true },
      }),
      this.prisma.ptoEntry.groupBy({
        by: ['userId'],
        where: {
          userId: { in: userIds },
          date: { gte: periodStart, lt: periodEnd },
        },
        _sum: { hours: true },
      }),
    ]);

    const tfMap = new Map(timeframeSums.map(r => [r.userId, Number(r._sum.hours ?? 0)]));
    const ptoMap = new Map(ptoSums.map(r => [r.userId, Number(r._sum.hours ?? 0)]));

    return userIds.map(uid => {
      const totalHours = tfMap.get(uid) ?? 0;
      const ptoHours = ptoMap.get(uid) ?? 0;
      const norm = workFormatMap[uid] === 'PART_TIME' ? PART_TIME_NORM : FULL_TIME_NORM;
      const loadPct = Math.round(((totalHours + ptoHours) / norm) * 100);

      return { userId: uid, totalHours, ptoHours, norm, loadPct };
    });
  }

  async computeForPeriod(
    userIds: string[],
    workFormatMap: Record<string, string>,
    periodStart: Date,
    periodEnd: Date
  ): Promise<Record<string, WorkloadEntry>> {
    if (userIds.length === 0) return {};

    const [timeFrames, ptoEntries] = await Promise.all([
      this.fetchTimeFrames(userIds, periodStart, periodEnd),
      this.fetchPtoEntries(userIds, periodStart, periodEnd),
    ]);

    const result = this.initEntries(userIds, workFormatMap);

    this.applyPto(result, ptoEntries);
    const projectAccum = this.applyTimeFrames(result, timeFrames);
    this.computeDerivedFields(result, userIds, projectAccum);

    return result;
  }

  private fetchTimeFrames(userIds: string[], start: Date, end: Date) {
    return this.prisma.timeFrame.findMany({
      where: {
        userId: { in: userIds },
        date: { gte: start, lt: end },
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
            billingType: true,
            domain: true,
            projectManager: { select: { realName: true } },
          },
        },
      },
    });
  }

  private fetchPtoEntries(userIds: string[], start: Date, end: Date) {
    return this.prisma.ptoEntry.findMany({
      where: {
        userId: { in: userIds },
        date: { gte: start, lt: end },
      },
      select: { userId: true, hours: true },
    });
  }

  private initEntries(
    userIds: string[],
    workFormatMap: Record<string, string>
  ): Record<string, WorkloadEntry> {
    const result: Record<string, WorkloadEntry> = {};

    for (const uid of userIds) {
      result[uid] = {
        billableHours: 0,
        nonBillableHours: 0,
        ptoHours: 0,
        totalLogged: 0,
        norm: workFormatMap[uid] === 'PART_TIME' ? PART_TIME_NORM : FULL_TIME_NORM,
        loadPct: 0,
        overtimeHours: 0,
        untrackedHours: 0,
        billablePct: 0,
        nonBillablePct: 0,
        untrackedPct: 0,
        perProject: [],
      };
    }
    return result;
  }

  private applyPto(
    result: Record<string, WorkloadEntry>,
    ptoEntries: Array<{ userId: string; hours: unknown }>
  ): void {
    for (const pto of ptoEntries) {
      if (result[pto.userId]) {
        result[pto.userId].ptoHours += Number(pto.hours);
      }
    }
  }

  private applyTimeFrames(
    result: Record<string, WorkloadEntry>,
    timeFrames: Awaited<ReturnType<typeof this.fetchTimeFrames>>
  ): ProjectAccumulator {
    const accum: ProjectAccumulator = {};

    for (const tf of timeFrames) {
      const entry = result[tf.userId];
      if (!entry) continue;

      const hours = Number(tf.hours);
      const billing = tf.project.billingType;

      if (billing === 'BILLABLE') {
        entry.billableHours += hours;
      } else {
        entry.nonBillableHours += hours;
      }
      entry.totalLogged += hours;

      accum[tf.userId] ??= {};
      accum[tf.userId][tf.projectId] ??= {
        projectName: tf.project.name,
        projectDomain: tf.project.domain ?? null,
        hours: 0,
        billingType: billing,
        pm: tf.project.projectManager?.realName ?? null,
      };
      accum[tf.userId][tf.projectId].hours += hours;
    }
    return accum;
  }

  private computeDerivedFields(
    result: Record<string, WorkloadEntry>,
    userIds: string[],
    projectAccum: ProjectAccumulator
  ): void {
    for (const uid of userIds) {
      const e = result[uid];
      const totalEngaged = e.totalLogged + e.ptoHours;
      const ptoPct = Math.round((e.ptoHours / e.norm) * 100);

      e.loadPct = Math.round((totalEngaged / e.norm) * 100);
      e.overtimeHours = Math.max(0, totalEngaged - e.norm);
      e.untrackedHours = Math.max(0, e.norm - totalEngaged);
      e.billablePct = Math.round((e.billableHours / e.norm) * 100);
      e.nonBillablePct = Math.round((e.nonBillableHours / e.norm) * 100);
      e.untrackedPct = Math.max(0, 100 - e.billablePct - e.nonBillablePct - ptoPct);

      e.perProject = Object.entries(projectAccum[uid] ?? {}).map(([projectId, p]) => ({
        projectId,
        ...p,
      }));
    }
  }
}
