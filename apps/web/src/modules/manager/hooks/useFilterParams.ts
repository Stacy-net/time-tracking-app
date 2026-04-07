import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { FilterState, RangeFilter } from '../types/filters.types';
import { EMPTY_FILTERS } from '../types/filters.types';

const EMPTY_RANGE: RangeFilter = { min: null, max: null };

function parseRange(value: string | null): RangeFilter {
  if (!value) return EMPTY_RANGE;
  const [min, max] = value.split(':');
  return {
    min: min ? Number(min) : null,
    max: max ? Number(max) : null,
  };
}

function serializeRange(range: RangeFilter): string | null {
  if (range.min === null && range.max === null) return null;
  return `${range.min ?? ''}:${range.max ?? ''}`;
}

function parseWeeks(params: URLSearchParams): Record<number, RangeFilter> {
  const result: Record<number, RangeFilter> = {};
  params.forEach((value, key) => {
    const match = key.match(/^week-(\d+)$/);
    if (match) {
      const range = parseRange(value);
      if (range.min !== null || range.max !== null) {
        result[Number(match[1])] = range;
      }
    }
  });
  return result;
}

export const useFilterParams = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const selectedDate = useMemo(() => {
    const raw = searchParams.get('date');
    if (!raw) return new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1));
    const parsed = new Date(raw);
    return isNaN(parsed.getTime())
      ? new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1))
      : parsed;
  }, [searchParams]);

  const year = selectedDate.getUTCFullYear();
  const month = selectedDate.getUTCMonth() + 1;

  const filters = useMemo<FilterState>(
    () => ({
      employees: searchParams.get('employees')?.split(',').filter(Boolean) ?? [],
      projects: searchParams.get('projects')?.split(',').filter(Boolean) ?? [],
      pms: searchParams.get('pms')?.split(',').filter(Boolean) ?? [],
      format: (searchParams.get('format') as FilterState['format']) ?? null,
      total: parseRange(searchParams.get('total')),
      employedTime: parseRange(searchParams.get('employedTime')),
      ptoHours: parseRange(searchParams.get('ptoHours')),
      weeks: parseWeeks(searchParams),
    }),
    [searchParams]
  );

  const setFilters = (newFilters: FilterState) => {
    const params = new URLSearchParams(searchParams);
    ['employees', 'projects', 'pms'].forEach(key => {
      const val = newFilters[key as keyof Pick<FilterState, 'employees' | 'projects' | 'pms'>];
      if (val.length > 0) params.set(key, val.join(','));
      else params.delete(key);
    });
    if (newFilters.format) params.set('format', newFilters.format);
    else params.delete('format');
    (['total', 'employedTime', 'ptoHours'] as const).forEach(key => {
      const s = serializeRange(newFilters[key]);
      if (s) params.set(key, s);
      else params.delete(key);
    });
    params.forEach((_, key) => {
      if (/^week-\d+$/.test(key)) params.delete(key);
    });
    Object.entries(newFilters.weeks).forEach(([week, range]) => {
      const s = serializeRange(range);
      if (s) params.set(`week-${week}`, s);
    });
    setSearchParams(params, { replace: true });
  };

  const setMonthParams = (newYear: number, newMonth: number) => {
    const params = new URLSearchParams(searchParams);
    const utcDate = new Date(Date.UTC(newYear, newMonth - 1, 1));
    params.set('date', utcDate.toISOString().slice(0, 10));
    params.delete('year');
    params.delete('month');
    setSearchParams(params, { replace: true });
  };

  const search = searchParams.get('search') ?? '';

  const setSearch = (value: string) => {
    const params = new URLSearchParams(searchParams);
    if (value) params.set('search', value);
    else params.delete('search');
    setSearchParams(params, { replace: true });
  };

  const clearFilter = (key: keyof FilterState) => {
    if (key === 'weeks') setFilters({ ...filters, weeks: {} });
    else if (key === 'format') setFilters({ ...filters, format: null });
    else if (key === 'employees' || key === 'projects' || key === 'pms')
      setFilters({ ...filters, [key]: [] });
    else setFilters({ ...filters, [key]: EMPTY_RANGE });
  };

  const clearWeek = (weekNum: number) => {
    const updated = { ...filters.weeks };
    delete updated[weekNum];
    setFilters({ ...filters, weeks: updated });
  };

  const clearAllFilters = () => setFilters(EMPTY_FILTERS);

  return {
    filters,
    setFilters,
    clearFilter,
    clearWeek,
    clearAllFilters,
    year,
    month,
    selectedDate,
    setMonthParams,
    search,
    setSearch,
  };
};
