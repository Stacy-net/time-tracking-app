import { useReactTable, getCoreRowModel, flexRender } from '@tanstack/react-table';
import { cn } from '@lib/utils';
import React, { useMemo } from 'react';
import type { WeekInfo } from '@/shared/utils/weeks.utils';
import type { EmployeeRow } from '../types/time-tracking-types';
import { flattenEmployees, type FlatRow } from '../utils/flatten';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { createColumns } from './columns';

type Props = {
  employees: EmployeeRow[];
  weeks: WeekInfo[];
  isLoading?: boolean;
};

export const TimeTrackingTable = React.memo(({ employees, weeks, isLoading }: Props) => {
  const flatData = useMemo(() => flattenEmployees(employees), [employees]);

  const tableData = useMemo(
    () => (isLoading ? Array(8).fill({} as FlatRow) : flatData),
    [isLoading, flatData]
  );

  const columns = useMemo(() => {
    const cols = createColumns(weeks);
    if (!isLoading) return cols;

    return cols.map(col => ({
      ...col,
      cell: () => <Skeleton className="h-4 w-full" />,
    }));
  }, [weeks, isLoading]);

  const table = useReactTable({
    data: tableData,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-200 max-h-[calc(100vh-100px)] relative">
      <table className="w-full text-sm border-collapse">
        <thead className="sticky top-0 z-20">
          {table.getHeaderGroups().map(headerGroup => (
            <tr key={headerGroup.id} className="bg-gray-50 border-b border-gray-200">
              {headerGroup.headers.map((header, index) => (
                <th
                  key={header.id}
                  className={`text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap bg-gray-50 border-r border-gray-200 ${
                    index === 0 ? 'sticky left-0 z-20' : ''
                  }`}
                >
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className="bg-white">
          {table.getRowModel().rows.map((row, rowIndex) => {
            const { isFirstInGroup, groupSize, employeeId, rowType } = row.original;
            const rows = table.getRowModel().rows;
            const isLastInGroup =
              rowIndex === rows.length - 1 || rows[rowIndex + 1].original.employeeId !== employeeId;

            const isWeekTotalRow = rowType === 'weekTotal';

            return (
              <tr
                key={row.id}
                className={cn(
                  isLastInGroup ? 'border-b border-gray-300' : '',
                  isWeekTotalRow ? 'bg-gray-50' : ''
                )}
              >
                {row.getVisibleCells().map(cell => {
                  const columnId = cell.column.id;
                  const isMergedColumn = [
                    'employee',
                    'total',
                    'employedTime',
                    'ptoHours',
                    'format',
                  ].includes(columnId);

                  if (isMergedColumn && !isFirstInGroup) {
                    return null;
                  }

                  if (isWeekTotalRow && !columnId.startsWith('week-') && columnId !== 'project') {
                    return null;
                  }

                  if (isWeekTotalRow && columnId === 'project') {
                    return (
                      <td
                        key={cell.id}
                        className="px-4 py-2 border-r border-gray-200 text-xs text-gray-400 font-medium"
                      >
                        Weekly total
                      </td>
                    );
                  }

                  return (
                    <td
                      key={cell.id}
                      rowSpan={isMergedColumn && isFirstInGroup ? groupSize : 1}
                      className={`px-4 py-3 align-top border-r border-gray-200 ${
                        columnId === 'employee' ? 'sticky left-0 z-10' : ''
                      }`}
                      style={columnId === 'employee' ? { backgroundColor: '#fff' } : undefined}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
});
