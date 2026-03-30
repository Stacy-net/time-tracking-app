import type { EmployeeRow } from '../types/time-tracking-types';
import type { FilterState, RangeFilter } from '../types/filters.types';

function inRange(value: number, range: RangeFilter): boolean {
  if (range.min !== null && value < range.min) return false;
  if (range.max !== null && value > range.max) return false;
  return true;
}

export function filterEmployees(employees: EmployeeRow[], filters: FilterState): EmployeeRow[] {
  return employees

    .filter(employee => {
      if (filters.employees.length === 0) return true;
      return filters.employees.includes(employee.employeeId);
    })

    .map(employee => {
      const weeklyTotal: Record<number, number> = {};
      const allWeeks = Object.keys(employee.projects[0]?.weekHours ?? {}).map(Number);

      allWeeks.forEach(weekNum => {
        weeklyTotal[weekNum] = employee.projects.reduce(
          (sum, p) => sum + (p.weekHours[weekNum] ?? 0),
          0
        );
      });

      return {
        ...employee,
        weeklyTotalAllProjects: weeklyTotal,
      };
    })

    .filter(employee => {
      for (const [weekStr, range] of Object.entries(filters.weeks)) {
        const weekNum = Number(weekStr);
        if (!inRange(employee.weeklyTotalAllProjects[weekNum] ?? 0, range)) return false;
      }
      return true;
    })

    .map(employee => {
      let projects = employee.projects;

      if (filters.projects.length > 0) {
        projects = projects.filter(p => filters.projects.includes(p.projectId));
      }

      if (filters.pms.length > 0) {
        projects = projects.filter(p => p.pmId && filters.pms.includes(p.pmId));
      }

      const total = Math.round(projects.reduce((sum, p) => sum + p.perProjectTotal, 0));
      const billableHours = projects
        .filter(p => p.billingType === 'BILLABLE')
        .reduce((sum, p) => sum + p.perProjectTotal, 0);
      const nonBillableHours = projects
        .filter(p => p.billingType === 'NON_BILLABLE')
        .reduce((sum, p) => sum + p.perProjectTotal, 0);
      const employedTimePercent =
        employee.totalMonthHours > 0 ? Math.round((total / employee.totalMonthHours) * 100) : 0;

      return {
        ...employee,
        projects,
        total,
        billableHours,
        nonBillableHours,
        employedTimePercent,

        weeklyTotal: { ...employee.weeklyTotalAllProjects },
      };
    })

    .filter(employee => {
      if (employee.projects.length === 0) return false;
      if (filters.format && employee.format !== filters.format) return false;
      if (!inRange(employee.total, filters.total)) return false;
      if (!inRange(employee.employedTimePercent, filters.employedTime)) return false;
      if (!inRange(employee.ptoHours, filters.ptoHours)) return false;
      return true;
    });
}

export function hasActiveFilters(filters: FilterState): boolean {
  return (
    filters.employees.length > 0 ||
    filters.projects.length > 0 ||
    filters.pms.length > 0 ||
    filters.format !== null ||
    filters.total.min !== null ||
    filters.total.max !== null ||
    filters.employedTime.min !== null ||
    filters.employedTime.max !== null ||
    filters.ptoHours.min !== null ||
    filters.ptoHours.max !== null ||
    Object.keys(filters.weeks).length > 0
  );
}

export const getValidFilters = (filters: FilterState, employees: EmployeeRow[]): FilterState => {
  return {
    ...filters,
    employees: filters.employees.filter(id => employees.some(e => e.employeeId === id)),
    projects: filters.projects.filter(id =>
      employees.flatMap(e => e.projects).some(p => p.projectId === id)
    ),
    pms: filters.pms.filter(id => employees.flatMap(e => e.projects).some(p => p.pmId === id)),
  };
};

export const formatHours = (value: number): string =>
  value.toLocaleString(undefined, { maximumFractionDigits: 2 });

export function searchEmployees(employees: EmployeeRow[], query: string): EmployeeRow[] {
  const q = query.trim().toLowerCase();
  if (!q) return employees;

  return employees
    .map(employee => {
      const matchesEmployee = employee.employeeName.toLowerCase().includes(q);

      const matchedProjects = employee.projects.filter(
        p => p.projectName.toLowerCase().includes(q) || p.pmName.toLowerCase().includes(q)
      );

      if (!matchesEmployee && matchedProjects.length === 0) return null;

      return {
        ...employee,
        projects: matchesEmployee ? employee.projects : matchedProjects,
      };
    })
    .filter(Boolean) as EmployeeRow[];
}
