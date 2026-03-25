import type { WeekInfo } from '@/shared/utils/weeks.utils';
import type {
  RawTimeFrame,
  EmployeeRow,
  ProjectRow,
  RawPtoEntry,
} from '../types/time-tracking-types';

const COLORS = [
  '#6366f1',
  '#f59e0b',
  '#10b981',
  '#ec4899',
  '#06b6d4',
  '#ef4444',
  '#8b5cf6',
  '#14b8a6',
  '#f97316',
  '#3b82f6',
  '#84cc16',
  '#a855f7',
];

function groupPtoByUser(entries: RawPtoEntry[]): Map<string, number> {
  const map = new Map<string, number>();

  for (const pto of entries) {
    map.set(pto.userId, (map.get(pto.userId) ?? 0) + Number(pto.hours));
  }

  return map;
}

function createProjectColorGetter() {
  const projectColorMap = new Map<string, string>();
  let colorIndex = 0;

  return function getColor(projectId: string): string {
    if (!projectColorMap.has(projectId)) {
      const color = COLORS[colorIndex % COLORS.length];
      projectColorMap.set(projectId, color);
      colorIndex++;
    }

    return projectColorMap.get(projectId)!;
  };
}

export function transformTimeFrames(
  rawData: RawTimeFrame[],
  ptoEntries: RawPtoEntry[],
  weeks: WeekInfo[]
): EmployeeRow[] {
  const totalMonthHours = weeks.reduce((sum, w) => sum + w.workingHours, 0);

  const ptoByUser = groupPtoByUser(ptoEntries);

  const getColor = createProjectColorGetter();

  const aggregated = new Map<
    string,
    {
      user: RawTimeFrame['user'];
      projects: Map<
        string,
        {
          project: RawTimeFrame['project'];
          weekHours: Map<number, number>;
        }
      >;
    }
  >();

  for (const frame of rawData) {
    const { userId, projectId, hours, date } = frame;

    const frameDate = new Date(date);
    const weekNum = weeks.findIndex(w => frameDate >= w.start && frameDate <= w.end) + 1;
    if (weekNum === 0) continue;

    let empData = aggregated.get(userId);

    if (!empData) {
      empData = {
        user: frame.user,
        projects: new Map(),
      };

      aggregated.set(userId, empData);
    }

    let projData = empData.projects.get(projectId);

    if (!projData) {
      projData = {
        project: frame.project,
        weekHours: new Map(),
      };

      empData.projects.set(projectId, projData);
    }

    const current = projData.weekHours.get(weekNum) ?? 0;
    projData.weekHours.set(weekNum, current + Number(hours));
  }

  return Array.from(aggregated.values()).map(({ user, projects }) => {
    const projectRows: ProjectRow[] = Array.from(projects.values()).map(
      ({ project, weekHours }) => {
        const perProjectTotal = Array.from(weekHours.values()).reduce(
          (sum, hours) => sum + hours,
          0
        );

        return {
          projectId: project.id,
          projectName: project.name,
          projectEmoji: project.emoji,
          projectColor: getColor(project.id),
          billingType: project.billingType,

          pmId: project.projectManager?.id ?? null,
          pmName: project.projectManager?.realName ?? '—',
          pmAvatar: project.projectManager?.avatarUrl ?? null,

          weekHours: Object.fromEntries(weekHours),
          perProjectTotal,
        };
      }
    );

    const billableHours = projectRows
      .filter(p => p.billingType === 'BILLABLE')
      .reduce((sum, p) => sum + p.perProjectTotal, 0);

    const nonBillableHours = projectRows
      .filter(p => p.billingType === 'NON_BILLABLE')
      .reduce((sum, p) => sum + p.perProjectTotal, 0);

    const total = projectRows.reduce((sum, { perProjectTotal }) => sum + perProjectTotal, 0);

    const employedTimePercent =
      totalMonthHours > 0 ? Math.round((total / totalMonthHours) * 100) : 0;

    return {
      employeeId: user.id,
      employeeName: user.realName ?? 'Unknown',
      employeeAvatar: user.avatarUrl,
      format: user.workFormat === 'FULL_TIME' ? 'Full-time' : 'Part-time',
      projects: projectRows,
      total: Math.round(total),
      employedTimePercent,
      ptoHours: ptoByUser.get(user.id) ?? 0,
      billableHours,
      nonBillableHours,
      totalMonthHours,
    };
  });
}
