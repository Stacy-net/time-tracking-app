import { useState } from 'react';
import { Search, Funnel } from 'lucide-react';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { useManagerAnalytics } from '../hooks/useManagerAnalytics';
import { TimeTrackingTable } from '../components/TimeTrackingTable';
import { EmployeeCard } from '../components/EmployeeCard';
import { EmployeeDrawer } from '../components/EmployeeDrawer';
import type { EmployeeRow } from '../types/time-tracking-types';

export const TimeTrackingPage = () => {
  const year = 2026;
  const month = 3;
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeRow | null>(null);

  const { employees, weeks, isLoading, isError } = useManagerAnalytics(year, month);

  return (
    <div className="p-6 pt-12 space-y-4 bg-white">
      <div className="border-b border-gray-100 pb-2">
        <h1 className="text-xl font-bold text-gray-900">Employee Time Tracking</h1>
        <p className="text-gray-500 text-sm mt-1">
          Here you can view employees’ worked hours and quickly filter the data by the criteria you
          need.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button className="p-2 border border-gray-200 rounded-sm hover:bg-gray-50">
          <Funnel className="w-4 h-4 text-gray-500" />
        </button>
        <div className="relative">
          <input
            type="text"
            placeholder="Search by employee, project, or PM..."
            className="pl-3 pr-10 py-2 border border-gray-200 rounded-sm text-sm w-80 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        </div>
      </div>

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

      {!isLoading && !isError && employees.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-lg font-medium">No data available for this month</p>
          <p className="text-sm mt-1">Try selecting a different month</p>
        </div>
      )}

      {!isError && (
        <>
          <div className="hidden lg:block">
            <TimeTrackingTable employees={employees} weeks={weeks} isLoading={isLoading} />
          </div>

          <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-3">
            {isLoading
              ? Array(4)
                  .fill(null)
                  .map((_, i) => <Skeleton key={i} className="h-36 w-full rounded-lg" />)
              : employees.map(employee => (
                  <EmployeeCard
                    key={employee.employeeId}
                    employee={employee}
                    weeks={weeks}
                    onClick={() => setSelectedEmployee(employee)}
                  />
                ))}
          </div>
        </>
      )}

      <EmployeeDrawer
        employee={selectedEmployee}
        weeks={weeks}
        open={selectedEmployee !== null}
        onClose={() => setSelectedEmployee(null)}
      />
    </div>
  );
};
