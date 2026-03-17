import type { EmployeeRow } from '../types/time-tracking-types';

export type FlatRow = {
  projectId: string;
  projectName: string;
  projectEmoji: string | null;
  projectColor: string;
  pmName: string;
  pmAvatar: string | null;
  weekHours: Record<number, number>;
  perProjectTotal: number;

  employeeId: string;
  employeeName: string;
  employeeAvatar: string | null;
  format: string;
  total: number;
  employedTimePercent: number;
  ptoHours: number;

  isFirstInGroup: boolean;
  groupSize: number;
};

export function flattenEmployees(employees: EmployeeRow[]): FlatRow[] {
  const result: FlatRow[] = [];

  for (const employee of employees) {
    employee.projects.forEach((project, index) => {
      result.push({
        projectId: project.projectId,
        projectName: project.projectName,
        projectEmoji: project.projectEmoji,
        projectColor: project.projectColor,

        pmName: project.pmName,
        pmAvatar: project.pmAvatar,
        weekHours: project.weekHours,
        perProjectTotal: project.perProjectTotal,

        employeeId: employee.employeeId,
        employeeName: employee.employeeName,
        employeeAvatar: employee.employeeAvatar,
        format: employee.format,
        total: employee.total,
        employedTimePercent: employee.employedTimePercent,
        ptoHours: employee.ptoHours,

        isFirstInGroup: index === 0,
        groupSize: employee.projects.length,
      });
    });
  }

  return result;
}
