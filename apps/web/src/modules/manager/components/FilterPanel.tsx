import { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/shared/components/ui/drawer';
import { Input } from '@/shared/components/ui/input';
import {
  IdCard,
  FileText,
  Calculator,
  Clock3,
  TreePalm,
  CircleUserRound,
  Building2,
  ChevronLeft,
} from 'lucide-react';
import type { WeekInfo } from '@/shared/utils/weeks.utils';
import type { FilterState } from '../types/filters.types';
import type { EmployeeRow } from '../types/time-tracking-types';
import { FilterList } from './FilterList';
import { MinMaxFilter } from './MinMaxFilter';
import { ToggleFilter } from './ToggleFilter';
import { useIsMobile } from '../hooks/useIsMobile';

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
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const isMobile = useIsMobile();

  // On desktop, fall back to 'employees' so the right panel always renders
  const effectiveCategory = !isMobile && activeCategory === null ? 'employees' : activeCategory;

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

  const allPms = Array.from(
    new Map(
      employees
        .flatMap(e => e.projects)
        .filter(p => p.pmId !== null)
        .map(p => [p.pmId, { id: p.pmId!, name: p.pmName, avatar: p.pmAvatar }])
    ).values()
  );

  const toggle = (key: 'employees' | 'projects' | 'pms', value: string) => {
    const current = filters[key];
    const updated = current.includes(value)
      ? current.filter((v: string) => v !== value)
      : [...current, value];
    onFiltersChange({ ...filters, [key]: updated });
  };

  const getWeekValues = (weekNum: number) =>
    Array.from(
      new Set(
        employees.flatMap(e => e.projects.reduce((sum, p) => sum + (p.weekHours[weekNum] ?? 0), 0))
      )
    ).sort((a, b) => a - b);

  const numericValues = (key: 'total' | 'employedTimePercent' | 'ptoHours') =>
    Array.from(new Set(employees.map(e => e[key]))).sort((a, b) => a - b);

  const getFilterCount = (cat: Category) => {
    if (cat.id === 'format') return filters.format ? 1 : 0;
    if (cat.id === 'total') return filters.total.min !== null || filters.total.max !== null ? 1 : 0;
    if (cat.id === 'employedTime')
      return filters.employedTime.min !== null || filters.employedTime.max !== null ? 1 : 0;
    if (cat.id === 'ptoHours')
      return filters.ptoHours.min !== null || filters.ptoHours.max !== null ? 1 : 0;
    if (cat.id.startsWith('week-')) {
      const weekNum = Number(cat.id.replace('week-', ''));
      return filters.weeks[weekNum] ? 1 : 0;
    }
    return (filters[cat.id as keyof FilterState] as string[])?.length ?? 0;
  };

  const handleOpenChange = (isOpen: boolean) => {
    setOpen(isOpen);
    if (!isOpen) {
      setActiveCategory(null);
      setSearch('');
    }
  };

  const categoryList = (
    <div className={isMobile ? 'py-2' : 'w-[180px] border-r border-gray-100 py-2 shrink-0'}>
      {CATEGORIES.map(cat => {
        const count = getFilterCount(cat);
        return (
          <button
            key={cat.id}
            onClick={() => {
              setActiveCategory(cat.id);
              setSearch('');
            }}
            className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-gray-50 ${
              effectiveCategory === cat.id ? 'bg-gray-50 font-medium' : 'text-gray-600'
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
            {count > 0 && (
              <span className="ml-auto text-xs bg-gray-200 rounded-full px-1.5 py-0.5">
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  const filterContent = (
    <div className="flex-1 flex flex-col min-h-[300px] max-h-[480px]">
      {isMobile && effectiveCategory && (
        <button
          onClick={() => {
            setActiveCategory(null);
            setSearch('');
          }}
          className="flex items-center gap-1 px-3 py-2 text-sm text-gray-500 hover:text-gray-700 border-b border-gray-100"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>
      )}

      <div className="p-2 border-b border-gray-100">
        {effectiveCategory &&
          !effectiveCategory.startsWith('week-') &&
          !['total', 'employedTime', 'ptoHours', 'format'].includes(effectiveCategory) && (
            <Input
              placeholder="Search..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="h-8 text-sm"
            />
          )}
      </div>

      <div className="overflow-y-auto flex-1">
        {effectiveCategory === 'employees' && (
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

        {effectiveCategory === 'projects' && (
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

        {effectiveCategory === 'pms' && (
          <FilterList
            items={allPms.map(pm => ({
              id: pm.id,
              label: pm.name,
              avatar: pm.avatar,
            }))}
            selected={filters.pms}
            search={search}
            onToggle={name => toggle('pms', name)}
            emptyText="No results found"
          />
        )}

        {effectiveCategory?.startsWith('week-') &&
          (() => {
            const weekNum = Number(effectiveCategory.replace('week-', ''));
            const range = filters.weeks[weekNum] ?? { min: null, max: null };
            return (
              <MinMaxFilter
                values={getWeekValues(weekNum)}
                min={range.min}
                max={range.max}
                onChange={(min, max) => {
                  const updated = { ...filters.weeks };
                  if (min === null && max === null) delete updated[weekNum];
                  else updated[weekNum] = { min, max };
                  onFiltersChange({ ...filters, weeks: updated });
                }}
              />
            );
          })()}

        {effectiveCategory === 'total' && (
          <MinMaxFilter
            values={numericValues('total')}
            min={filters.total.min}
            max={filters.total.max}
            onChange={(min, max) => onFiltersChange({ ...filters, total: { min, max } })}
          />
        )}

        {effectiveCategory === 'employedTime' && (
          <MinMaxFilter
            values={numericValues('employedTimePercent')}
            min={filters.employedTime.min}
            max={filters.employedTime.max}
            onChange={(min, max) => onFiltersChange({ ...filters, employedTime: { min, max } })}
          />
        )}

        {effectiveCategory === 'ptoHours' && (
          <MinMaxFilter
            values={numericValues('ptoHours')}
            min={filters.ptoHours.min}
            max={filters.ptoHours.max}
            onChange={(min, max) => onFiltersChange({ ...filters, ptoHours: { min, max } })}
          />
        )}

        {effectiveCategory === 'format' && (
          <ToggleFilter
            options={['Full-time', 'Part-time']}
            selected={filters.format}
            onToggle={value =>
              onFiltersChange({ ...filters, format: value as FilterState['format'] })
            }
          />
        )}
      </div>
    </div>
  );

  if (isMobile) {
    return (
      <Drawer open={open} onOpenChange={handleOpenChange}>
        <DrawerTrigger asChild>{children}</DrawerTrigger>
        <DrawerContent className="max-h-[85vh]">
          <DrawerHeader className="border-b border-gray-100">
            <DrawerTitle>Filters</DrawerTitle>
          </DrawerHeader>
          <div className="overflow-y-auto">
            {effectiveCategory === null ? categoryList : filterContent}
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align="start"
        className="max-w-[480px] w-full p-0"
        onOpenAutoFocus={e => e.preventDefault()}
      >
        <div className="flex flex-row">
          {categoryList}
          {filterContent}
        </div>
      </PopoverContent>
    </Popover>
  );
};
