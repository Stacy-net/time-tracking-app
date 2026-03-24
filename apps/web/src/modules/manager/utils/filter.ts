import type { EmployeeRow } from '../types/time-tracking-types';
import type { FilterState } from '../types/filters.types';

export function filterEmployees(employees: EmployeeRow[], filters: FilterState): EmployeeRow[] {
  return employees

    .filter(employee => {
      if (filters.employees.length === 0) return true;
      return filters.employees.includes(employee.employeeId);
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

      return { ...employee, projects, total, billableHours, nonBillableHours, employedTimePercent };
    })

    .filter(employee => employee.projects.length > 0);
}

export function hasActiveFilters(filters: FilterState): boolean {
  return filters.employees.length > 0 || filters.projects.length > 0 || filters.pms.length > 0;
}

export const getValidFilters = (filters: FilterState, employees: EmployeeRow[]): FilterState => {
  return {
    employees: filters.employees.filter(id => employees.some(e => e.employeeId === id)),
    projects: filters.projects.filter(id =>
      employees.flatMap(e => e.projects).some(p => p.projectId === id)
    ),
    pms: filters.pms.filter(id => employees.flatMap(e => e.projects).some(p => p.pmId === id)),
  };
};
