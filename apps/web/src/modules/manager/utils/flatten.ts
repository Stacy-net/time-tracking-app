import type { EmployeeRow, ProjectRow } from '../types/time-tracking-types';

export type FlatRow = ProjectRow & {
  employeeId: string;
  employeeName: string;
  employeeAvatar: string | null;
  format: string;
  total: number;
  employedTimePercent: number;
  ptoHours: number;
  isFirstInGroup: boolean;
  groupSize: number;
  billableHours: number;
  nonBillableHours: number;
  totalMonthHours: number;
  rowType: 'project' | 'weekTotal';
  weekTotals: Record<number, number>;
};

export function flattenEmployees(employees: EmployeeRow[]): FlatRow[] {
  const result: FlatRow[] = [];

  for (const employee of employees) {
    const { projects, weeklyTotalAllProjects, ...employeeFields } = employee;

    // Для кожного проекту рендеримо рядок
    projects.forEach((project, index) => {
      result.push({
        ...project,
        ...employeeFields,
        isFirstInGroup: index === 0,
        groupSize: projects.length + 1,
        rowType: 'project',
        weekTotals: { ...weeklyTotalAllProjects },
      });
    });

    result.push({
      ...projects[0],
      ...employeeFields,
      isFirstInGroup: false,
      groupSize: projects.length + 1,
      rowType: 'weekTotal',
      weekTotals: { ...weeklyTotalAllProjects },
    });
  }

  return result;
}
