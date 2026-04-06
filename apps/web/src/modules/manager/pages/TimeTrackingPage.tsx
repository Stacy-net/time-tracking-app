import { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Funnel,
  IdCard,
  FileText,
  CircleUserRound,
  Building2,
  TreePalm,
  Clock3,
  Calculator,
  X,
} from 'lucide-react';
import debounce from 'lodash.debounce';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { useManagerAnalytics } from '../hooks/useManagerAnalytics';
import { TimeTrackingTable } from '../components/TimeTrackingTable';
import { EmployeeCard } from '../components/EmployeeCard';
import { EmployeeDrawer } from '../components/EmployeeDrawer';
import type { EmployeeRow } from '../types/time-tracking-types';
import {
  filterEmployees,
  searchEmployees,
  hasActiveFilters,
  getValidFilters,
} from '../utils/filter';
import { FilterPanel } from '../components/FilterPanel';
import { FilterChip } from '../components/FilterChip';
import { useFilterParams } from '../hooks/useFilterParams';
import { useToast } from '@hooks/use-toast';
import { TOAST_MESSAGES } from '@/shared/config/toast-messages';
import { formatHours } from '../utils/filter';
import { useIsMobile } from '../hooks/useIsMobile';
import { MonthSelector } from '../components/MonthSelector';

export const TimeTrackingPage = () => {
  const {
    filters,
    setFilters,
    clearFilter,
    clearWeek,
    clearAllFilters,
    year,
    month,
    setMonthParams,
    search,
    setSearch,
  } = useFilterParams();

  const isMobile = useIsMobile();
  const { toast } = useToast();

  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeRow | null>(null);
  const [hasInput, setHasInput] = useState(!!search);
  const inputRef = useRef<HTMLInputElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const debouncedSetSearch = useMemo(
    () => debounce((value: string) => setSearch(value), 300),
    [setSearch]
  );

  useEffect(() => {
    return () => debouncedSetSearch.cancel();
  }, [debouncedSetSearch]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    debouncedSetSearch(e.target.value);
    setHasInput(e.target.value.length > 0);
  };

  const clearSearch = () => {
    setSearch('');
    setHasInput(false);
    debouncedSetSearch.cancel();
    if (inputRef.current) inputRef.current.value = '';
  };

  const { employees, weeks, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useManagerAnalytics(year, month);

  useEffect(() => {
    if (isError) {
      toast({ variant: 'destructive', ...TOAST_MESSAGES.MANAGER.LOAD_FAILED });
    }
  }, [isError, toast]);

  useEffect(() => {
    if (!sentinelRef.current) return;
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0].isIntersecting && hasNextPage && !isFetchingNextPage) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(sentinelRef.current);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const filteredByChips = useMemo(() => filterEmployees(employees, filters), [employees, filters]);

  const filteredEmployees = useMemo(
    () => searchEmployees(filteredByChips, search),
    [filteredByChips, search]
  );

  useEffect(() => {
    if (!employees.length) return;
    const validFilters = getValidFilters(filters, employees);
    const isDifferent =
      validFilters.employees.join(',') !== filters.employees.join(',') ||
      validFilters.projects.join(',') !== filters.projects.join(',') ||
      validFilters.pms.join(',') !== filters.pms.join(',');
    if (isDifferent) setFilters(validFilters);
  }, [employees, filters, setFilters]);

  const formatRange = (min: number | null, max: number | null) => {
    if (min !== null && max !== null) return `${formatHours(min)}–${formatHours(max)}`;
    if (min !== null) return `≥ ${formatHours(min)}`;
    if (max !== null) return `≤ ${formatHours(max)}`;
    return '';
  };

  return (
    <div className="p-6 pt-12 space-y-4 bg-white">
      <div className="border-b border-gray-100 pb-2">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">Employee Time Tracking</h1>
          <MonthSelector year={year} month={month} onChange={setMonthParams} />
        </div>
        <p className="text-gray-500 text-sm mt-1">
          Here you can view employees' worked hours and quickly filter the data by the criteria you
          need.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <FilterPanel
          employees={employees}
          filters={filters}
          onFiltersChange={setFilters}
          weeks={weeks}
        >
          <button className="p-2 border border-gray-200 rounded-sm hover:bg-gray-50 cursor-pointer">
            <Funnel className="w-4 h-4 text-gray-500" />
          </button>
        </FilterPanel>

        <div className="relative">
          <input
            type="text"
            ref={inputRef}
            defaultValue={search}
            onChange={handleInputChange}
            placeholder={isMobile ? 'Search...' : 'Search by employee, project, or PM...'}
            className="pl-3 pr-10 py-2 border border-gray-200 rounded-sm text-sm focus:outline-none focus:ring-1 focus:ring-gray-300 w-[270px] sm:w-[320px] placeholder:truncate"
          />
          {hasInput ? (
            <button onClick={clearSearch} className="absolute right-3 top-1/2 -translate-y-1/2">
              <X className="w-4 h-4 text-gray-400 hover:text-gray-600" />
            </button>
          ) : (
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          )}
        </div>
      </div>

      {hasActiveFilters(filters) && (
        <div className="flex items-center gap-2 flex-wrap">
          {filters.employees.length > 0 && (
            <FilterChip
              icon={<IdCard className="w-3 h-3" />}
              label={`Employee +${filters.employees.length}`}
              onRemove={() => clearFilter('employees')}
            />
          )}
          {filters.projects.length > 0 && (
            <FilterChip
              icon={<FileText className="w-3 h-3" />}
              label={`Projects +${filters.projects.length}`}
              onRemove={() => clearFilter('projects')}
            />
          )}
          {filters.pms.length > 0 && (
            <FilterChip
              icon={<CircleUserRound className="w-3 h-3" />}
              label={`PM +${filters.pms.length}`}
              onRemove={() => clearFilter('pms')}
            />
          )}
          {filters.format && (
            <FilterChip
              icon={<Building2 className="w-3 h-3" />}
              label={`Format: ${filters.format}`}
              onRemove={() => clearFilter('format')}
            />
          )}
          {(filters.total.min !== null || filters.total.max !== null) && (
            <FilterChip
              icon={<Calculator className="w-3 h-3" />}
              label={`Total: ${formatRange(filters.total.min, filters.total.max)}`}
              onRemove={() => clearFilter('total')}
            />
          )}
          {(filters.employedTime.min !== null || filters.employedTime.max !== null) && (
            <FilterChip
              icon={<Clock3 className="w-3 h-3" />}
              label={`Employed: ${formatRange(filters.employedTime.min, filters.employedTime.max)}%`}
              onRemove={() => clearFilter('employedTime')}
            />
          )}
          {(filters.ptoHours.min !== null || filters.ptoHours.max !== null) && (
            <FilterChip
              icon={<TreePalm className="w-3 h-3" />}
              label={`PTO: ${formatRange(filters.ptoHours.min, filters.ptoHours.max)}h`}
              onRemove={() => clearFilter('ptoHours')}
            />
          )}
          {Object.entries(filters.weeks).map(([weekStr, range]) => {
            const weekNum = Number(weekStr);
            return (
              <FilterChip
                key={weekNum}
                label={`Week ${weekNum}: ${formatRange(range.min, range.max)}`}
                onRemove={() => clearWeek(weekNum)}
              />
            );
          })}
          <button
            onClick={clearAllFilters}
            className="text-sm text-gray-400 hover:text-gray-600 underline"
          >
            Clear all
          </button>
        </div>
      )}

      {isError && (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <p className="text-gray-400 text-md">
            Failed to load data. Please try refreshing the page
          </p>
          <button
            onClick={() => window.location.reload()}
            className="text-sm text-gray-500 border border-gray-200 rounded-sm px-4 py-2 hover:bg-gray-100 transition-colors cursor-pointer"
          >
            Refresh page
          </button>
        </div>
      )}

      {!isLoading && !isError && filteredEmployees.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg font-medium">
            {search && !hasActiveFilters(filters)
              ? 'No data for your search query'
              : hasActiveFilters(filters) || search
                ? 'No data for the selected filters'
                : 'No data available for this month'}
          </p>
          <p className="text-sm mt-1">
            {hasActiveFilters(filters) || search ? (
              <button
                onClick={() => {
                  clearAllFilters();
                  clearSearch();
                }}
                className="underline hover:text-gray-600 cursor-pointer"
              >
                Clear all filters
              </button>
            ) : (
              'Try selecting a different month'
            )}
          </p>
        </div>
      )}

      {(!isError && filteredEmployees.length > 0) || isLoading ? (
        <>
          <div className="hidden lg:block">
            <TimeTrackingTable employees={filteredEmployees} weeks={weeks} isLoading={isLoading} />
          </div>
          <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-3">
            {isLoading
              ? Array(4)
                  .fill(null)
                  .map((_, i) => <Skeleton key={i} className="h-36 w-full rounded-lg" />)
              : filteredEmployees.map(employee => (
                  <EmployeeCard
                    key={employee.employeeId}
                    employee={employee}
                    weeks={weeks}
                    onClick={() => setSelectedEmployee(employee)}
                  />
                ))}
          </div>
        </>
      ) : null}

      <EmployeeDrawer
        employee={selectedEmployee}
        weeks={weeks}
        open={selectedEmployee !== null}
        onClose={() => setSelectedEmployee(null)}
      />

      <div ref={sentinelRef} className="h-4" />
      {isFetchingNextPage && (
        <div className="flex justify-center py-4">
          <Skeleton className="h-8 w-full rounded-sm" />
        </div>
      )}
    </div>
  );
};
