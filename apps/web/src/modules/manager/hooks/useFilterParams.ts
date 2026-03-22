import { useSearchParams } from 'react-router-dom';
import type { FilterState } from '../types/filters.types';
import { EMPTY_FILTERS } from '../types/filters.types';

export const useFilterParams = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters: FilterState = {
    employees: searchParams.get('employees')?.split(',').filter(Boolean) ?? [],
    projects: searchParams.get('projects')?.split(',').filter(Boolean) ?? [],
    pms: searchParams.get('pms')?.split(',').filter(Boolean) ?? [],
  };

  const setFilters = (newFilters: FilterState) => {
    const params = new URLSearchParams(searchParams);

    if (newFilters.employees.length > 0) {
      params.set('employees', newFilters.employees.join(','));
    } else {
      params.delete('employees');
    }

    if (newFilters.projects.length > 0) {
      params.set('projects', newFilters.projects.join(','));
    } else {
      params.delete('projects');
    }

    if (newFilters.pms.length > 0) {
      params.set('pms', newFilters.pms.join(','));
    } else {
      params.delete('pms');
    }

    setSearchParams(params, { replace: true });
  };

  const clearFilter = (key: keyof FilterState) => {
    setFilters({ ...filters, [key]: [] });
  };

  const clearAllFilters = () => setFilters(EMPTY_FILTERS);

  return { filters, setFilters, clearFilter, clearAllFilters };
};
