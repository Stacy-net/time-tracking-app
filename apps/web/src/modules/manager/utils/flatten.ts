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
};

export function flattenEmployees(employees: EmployeeRow[]): FlatRow[] {
  const result: FlatRow[] = [];

  for (const { projects, ...employeeFields } of employees) {
    projects.forEach((project, index) => {
      result.push({
        ...project,
        ...employeeFields,
        isFirstInGroup: index === 0,
        groupSize: projects.length,
      });
    });
  }

  return result;
}
