import { Injectable } from '@nestjs/common';
import { PrismaService } from '@time-tracking-app/database';

const FULL_TIME_NORM = 160;
const PART_TIME_NORM = 80;

export type WorkloadEntry = {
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
  perProject: Array<{
    projectId: string;
    projectName: string;
    projectDomain: string | null;
    hours: number;
    billingType: string;
    pm: string | null;
  }>;
};

@Injectable()
export class WorkloadAggregator {
  constructor(private readonly prisma: PrismaService) {}

  async compute(
    userIds: string[],
    workFormatMap: Record<string, string>
  ): Promise<Record<string, WorkloadEntry>> {
    const now = new Date();
    const y = now.getUTCFullYear();
    const m = now.getUTCMonth() + 1;
    const monthStart = new Date(Date.UTC(y, m - 1, 1));
    const nextMonthStart = new Date(Date.UTC(y, m, 1));
    return this.computeForPeriod(userIds, workFormatMap, monthStart, nextMonthStart);
  }

  async computeForPeriod(
    userIds: string[],
    workFormatMap: Record<string, string>,
    monthStart: Date,
    nextMonthStart: Date
  ): Promise<Record<string, WorkloadEntry>> {
    if (userIds.length === 0) return {};

    const [timeFrames, ptoEntries] = await Promise.all([
      this.prisma.timeFrame.findMany({
        where: {
          userId: { in: userIds },
          date: { gte: monthStart, lt: nextMonthStart },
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
      }),
      this.prisma.ptoEntry.findMany({
        where: {
          userId: { in: userIds },
          date: { gte: monthStart, lt: nextMonthStart },
        },
        select: { userId: true, hours: true },
      }),
    ]);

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

    for (const pto of ptoEntries) {
      if (result[pto.userId]) result[pto.userId].ptoHours += Number(pto.hours);
    }

    const projectAccum: Record<
      string,
      Record<
        string,
        {
          hours: number;
          name: string;
          domain: string | null;
          billingType: string;
          pm: string | null;
        }
      >
    > = {};

    for (const tf of timeFrames) {
      const uid = tf.userId;
      if (!result[uid]) continue;

      const hours = Number(tf.hours);
      const billing = tf.project.billingType;

      if (billing === 'BILLABLE') result[uid].billableHours += hours;
      else result[uid].nonBillableHours += hours;

      result[uid].totalLogged += hours;

      if (!projectAccum[uid]) projectAccum[uid] = {};
      if (!projectAccum[uid][tf.projectId]) {
        projectAccum[uid][tf.projectId] = {
          hours: 0,
          name: tf.project.name,
          domain: tf.project.domain ?? null,
          billingType: billing,
          pm: tf.project.projectManager?.realName ?? null,
        };
      }
      projectAccum[uid][tf.projectId].hours += hours;
    }

    for (const uid of userIds) {
      const e = result[uid];
      const ptoPct = Math.round((e.ptoHours / e.norm) * 100);
      e.loadPct = Math.round(((e.totalLogged + e.ptoHours) / e.norm) * 100);
      e.overtimeHours = Math.max(0, e.totalLogged - e.norm);
      e.untrackedHours = Math.max(0, e.norm - e.totalLogged);
      e.billablePct = Math.round((e.billableHours / e.norm) * 100);
      e.nonBillablePct = Math.round((e.nonBillableHours / e.norm) * 100);
      e.untrackedPct = Math.max(0, 100 - e.billablePct - e.nonBillablePct - ptoPct);
      e.perProject = Object.entries(projectAccum[uid] ?? {}).map(([projectId, p]) => ({
        projectId,
        projectName: p.name,
        projectDomain: p.domain,
        hours: p.hours,
        billingType: p.billingType,
        pm: p.pm,
      }));
    }

    return result;
  }
}
