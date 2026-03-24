export type FilterState = {
  employees: string[];
  projects: string[];
  pms: string[];
  format: 'Full-time' | 'Part-time' | null;
  weeks: Record<number, RangeFilter>; // { 1: { min: 10, max: 40 }, ... }
  total: RangeFilter;
  employedTime: RangeFilter;
  ptoHours: RangeFilter;
};

const EMPTY_RANGE: RangeFilter = { min: null, max: null };

export const EMPTY_FILTERS: FilterState = {
  employees: [],
  projects: [],
  pms: [],
  format: null,
  weeks: {},
  total: EMPTY_RANGE,
  employedTime: EMPTY_RANGE,
  ptoHours: EMPTY_RANGE,
};

export type RangeFilter = {
  min: number | null;
  max: number | null;
};
