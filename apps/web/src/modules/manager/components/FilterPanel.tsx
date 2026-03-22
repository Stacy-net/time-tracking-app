import { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover';
import { Input } from '@/shared/components/ui/input';
import {
  IdCard,
  FileText,
  Calculator,
  Clock3,
  TreePalm,
  CircleUserRound,
  Building2,
} from 'lucide-react';
import type { WeekInfo } from '@/shared/utils/weeks.utils';
import type { FilterState } from '../types/filters.types';
import type { EmployeeRow } from '../types/time-tracking-types';
import { FilterList } from './FilterList';

type Category = {
  id: keyof FilterState | string;
  label: string;
  icon?: React.ReactNode;
  dot?: string;
};

type Props = {
  employees: EmployeeRow[];
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  children: React.ReactNode;
  weeks: WeekInfo[];
};

export const FilterPanel = ({ employees, filters, onFiltersChange, children, weeks }: Props) => {
  const [activeCategory, setActiveCategory] = useState<string>('employees');
  const [search, setSearch] = useState('');

  const CATEGORIES: Category[] = [
    { id: 'employees', label: 'Employee', icon: <IdCard className="w-4 h-4" /> },
    { id: 'projects', label: 'Projects', icon: <FileText className="w-4 h-4" /> },
    ...weeks.map(week => ({
      id: `week-${week.weekNumber}`,
      label: `Week ${week.weekNumber}`,
      dot: week.workingHours >= 40 ? 'var(--color-brand)' : 'var(--color-week-partial)',
    })),
    { id: 'total', label: 'Total', icon: <Calculator className="w-4 h-4" /> },
    { id: 'employedTime', label: 'Employed Time %', icon: <Clock3 className="w-4 h-4" /> },
    { id: 'ptoHours', label: 'PTO Hours', icon: <TreePalm className="w-4 h-4" /> },
    { id: 'pms', label: 'PM', icon: <CircleUserRound className="w-4 h-4" /> },
    { id: 'format', label: 'Format', icon: <Building2 className="w-4 h-4" /> },
  ];

  const allProjects = Array.from(
    new Map(employees.flatMap(e => e.projects).map(p => [p.projectId, p])).values()
  );

  const allPms = Array.from(new Set(employees.flatMap(e => e.projects).map(p => p.pmName))).filter(
    pm => pm !== '—'
  );

  const getPmAvatar = (pmName: string) => {
    const project = employees.flatMap(e => e.projects).find(p => p.pmName === pmName);
    return project?.pmAvatar ?? null;
  };

  const toggle = (key: keyof FilterState, value: string) => {
    const current = filters[key];
    const updated = current.includes(value)
      ? current.filter(v => v !== value)
      : [...current, value];
    onFiltersChange({ ...filters, [key]: updated });
  };

  return (
    <Popover>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-[480px] p-0 flex"
        onOpenAutoFocus={e => e.preventDefault()}
      >
        <div className="flex">
          <div className="w-[180px] border-r border-gray-100 py-2 shrink-0">
            {CATEGORIES.map(cat => (
              <button
                key={cat.id}
                onClick={() => {
                  setActiveCategory(cat.id);
                  setSearch('');
                }}
                className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-gray-50 ${
                  activeCategory === cat.id ? 'bg-gray-50 font-medium' : 'text-gray-600'
                }`}
              >
                {cat.dot ? (
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: cat.dot }}
                  />
                ) : cat.icon ? (
                  <span className="text-gray-400">{cat.icon}</span>
                ) : null}
                <span>{cat.label}</span>

                {filters[cat.id as keyof FilterState]?.length > 0 && (
                  <span className="ml-auto text-xs bg-gray-200 rounded-full px-1.5 py-0.5">
                    {filters[cat.id as keyof FilterState].length}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="flex-1 flex flex-col min-h-[300px] max-h-[480px]">
            <div className="p-2 border-b border-gray-100">
              <Input
                placeholder="Search..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="h-8 text-sm"
              />
            </div>

            <div className="overflow-y-auto flex-1 py-1">
              {activeCategory === 'employees' && (
                <FilterList
                  items={employees.map(e => ({
                    id: e.employeeId,
                    label: e.employeeName,
                    avatar: e.employeeAvatar,
                  }))}
                  selected={filters.employees}
                  search={search}
                  onToggle={id => toggle('employees', id)}
                  emptyText="No results found"
                />
              )}

              {activeCategory === 'projects' && (
                <FilterList
                  items={allProjects.map(p => ({
                    id: p.projectId,
                    label: p.projectName,
                    color: p.projectColor,
                  }))}
                  selected={filters.projects}
                  search={search}
                  onToggle={id => toggle('projects', id)}
                />
              )}

              {activeCategory === 'pms' && (
                <FilterList
                  items={allPms.map(pm => ({
                    id: pm,
                    label: pm,
                    avatar: getPmAvatar(pm),
                  }))}
                  selected={filters.pms}
                  search={search}
                  onToggle={name => toggle('pms', name)}
                  emptyText="No results found"
                />
              )}
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};
