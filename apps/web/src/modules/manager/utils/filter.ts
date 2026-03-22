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
        projects = projects.filter(p => filters.pms.includes(p.pmName));
      }

      return { ...employee, projects };
    })

    .filter(employee => employee.projects.length > 0);
}

export function hasActiveFilters(filters: FilterState): boolean {
  return filters.employees.length > 0 || filters.projects.length > 0 || filters.pms.length > 0;
}
