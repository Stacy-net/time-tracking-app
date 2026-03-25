export type FilterState = {
  employees: string[];
  projects: string[];
  pms: string[];
};

export const EMPTY_FILTERS: FilterState = {
  employees: [],
  projects: [],
  pms: [],
};
