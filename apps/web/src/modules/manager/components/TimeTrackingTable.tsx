import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  createColumnHelper,
} from '@tanstack/react-table';
import {
  FileText,
  IdCard,
  Sigma,
  Calculator,
  Clock3,
  TreePalm,
  CircleUserRound,
  Building2,
} from 'lucide-react';
import { useMemo } from 'react';
import type { WeekInfo } from '@/shared/utils/weeks.utils';
import type { EmployeeRow } from '../types/time-tracking-types';
import { flattenEmployees, type FlatRow } from '../utils/flatten';
import UserAvatar from '@/shared/components/UserAvatar';
import { ProjectBadge } from './ProjectBadge';

type Props = {
  employees: EmployeeRow[];
  weeks: WeekInfo[];
};

const columnHelper = createColumnHelper<FlatRow>();

export const TimeTrackingTable = ({ employees, weeks }: Props) => {
  const flatData = useMemo(() => flattenEmployees(employees), [employees]);

  const columns = useMemo(
    () => [
      columnHelper.display({
        id: 'employee',
        header: () => (
          <div className="flex items-center gap-1.5">
            <IdCard className="w-4 h-4" />
            <span>Employee</span>
          </div>
        ),
        cell: ({ row }) => {
          const { isFirstInGroup, employeeName, employeeAvatar } = row.original;
          if (!isFirstInGroup) return null;
          return (
            <div className="flex items-center gap-2  max-w-[160px]">
              <UserAvatar avatarUrl={employeeAvatar} name={employeeName} />
              <span className="font-medium text-sm truncate" title={employeeName}>
                {employeeName}
              </span>
            </div>
          );
        },
      }),

      columnHelper.display({
        id: 'project',
        header: () => (
          <div className="flex items-center gap-1.5">
            <FileText className="w-4 h-4" />
            <span>Projects</span>
          </div>
        ),

        cell: ({ row }) => {
          const { projectName, projectEmoji } = row.original;
          return (
            <div className="flex items-center gap-2 max-w-[160px]">
              <span className="text-base">{projectEmoji ?? '📁'}</span>
              <span className="text-sm truncate">{projectName}</span>
            </div>
          );
        },
      }),

      ...weeks.map(week =>
        columnHelper.display({
          id: `week-${week.weekNumber}`,
          header: `Week ${week.weekNumber} [${week.workingHours}h]`,
          cell: ({ row }) => {
            const hours = row.original.weekHours[week.weekNumber] ?? 0;
            const { projectName, projectColor } = row.original;
            return (
              <div className="flex gap-2 items-center">
                <ProjectBadge name={projectName} color={projectColor} />
                <span className="text-sm tabular-nums">{hours === 0 ? '0' : hours.toFixed(2)}</span>
              </div>
            );
          },
        })
      ),

      columnHelper.display({
        id: 'perProjectTotal',
        header: () => (
          <div className="flex items-center gap-1.5">
            <Sigma className="w-4 h-4" />
            <span>Per Project Total</span>
          </div>
        ),
        cell: ({ row }) => (
          <span className="text-sm font-medium tabular-nums block text-center">
            {row.original.perProjectTotal.toFixed(2)}
          </span>
        ),
      }),

      columnHelper.display({
        id: 'total',
        header: () => (
          <div className="flex items-center gap-1.5">
            <Calculator className="w-4 h-4" />
            <span>Total</span>
          </div>
        ),
        cell: ({ row }) => {
          if (!row.original.isFirstInGroup) return null;
          return (
            <span className="text-sm font-bold tabular-nums block text-center">
              {row.original.total}
            </span>
          );
        },
      }),

      columnHelper.display({
        id: 'employedTime',
        header: () => (
          <div className="flex items-center gap-1.5">
            <Clock3 className="w-4 h-4" />
            <span>Employed Time %</span>
          </div>
        ),
        cell: ({ row }) => {
          if (!row.original.isFirstInGroup) return null;
          const percent = row.original.employedTimePercent;
          return (
            <div className="flex items-center gap-2 min-w-[160px]">
              <span className="text-sm w-10 shrink-0">{percent}%</span>
              <div className="flex-1 bg-gray-200 rounded-full h-2">
                <div
                  className="bg-brand h-2 rounded-full"
                  style={{ width: `${Math.min(percent, 100)}%` }}
                />
              </div>
            </div>
          );
        },
      }),

      columnHelper.display({
        id: 'ptoHours',
        header: () => (
          <div className="flex items-center gap-1.5">
            <TreePalm className="w-4 h-4" />
            <span>PTO Hours</span>
          </div>
        ),
        cell: ({ row }) => {
          if (!row.original.isFirstInGroup) return null;
          return <span className="text-sm block text-center">{row.original.ptoHours}</span>;
        },
      }),

      columnHelper.display({
        id: 'pm',
        header: () => (
          <div className="flex items-center gap-1.5">
            <CircleUserRound className="w-4 h-4" />
            <span>PM</span>
          </div>
        ),
        cell: ({ row }) => {
          const { pmName, pmAvatar } = row.original;
          return (
            <div className="flex items-center gap-2 max-w-[160px] ">
              <UserAvatar avatarUrl={pmAvatar} name={pmName} size={6} />
              <span className="text-sm truncate" title={pmName}>
                {pmName}
              </span>
            </div>
          );
        },
      }),

      columnHelper.display({
        id: 'format',
        header: () => (
          <div className="flex items-center gap-1.5">
            <Building2 className="w-4 h-4" />
            <span>Format</span>
          </div>
        ),
        cell: ({ row }) => {
          if (!row.original.isFirstInGroup) return null;
          const isFullTime = row.original.format === 'Full-time';
          return (
            <span
              className={`text-xs px-2 py-1 rounded font-medium whitespace-nowrap block text-center ${
                isFullTime ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
              }`}
            >
              {row.original.format}
            </span>
          );
        },
      }),
    ],
    [weeks]
  );

  const table = useReactTable({
    data: flatData,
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
                  className={`text-left px-4 py-3 font-medium text-gray-600 whitespace-nowrap bg-gray-50 ${
                    index === 0 ? 'sticky left-0 z-20' : ''
                  }`}
                >
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row, rowIndex) => {
            const { isFirstInGroup, groupSize, employeeId } = row.original;
            const rows = table.getRowModel().rows;
            const isLastInGroup =
              rowIndex === rows.length - 1 || rows[rowIndex + 1].original.employeeId !== employeeId;

            return (
              <tr
                key={row.id}
                className={
                  isLastInGroup ? 'border-b-2 border-gray-300' : 'border-b border-gray-100'
                }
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

                  return (
                    <td
                      key={cell.id}
                      rowSpan={isMergedColumn && isFirstInGroup ? groupSize : 1}
                      className={`px-4 py-3 align-top ${
                        cell.column.id === 'employee' ? 'sticky left-0 z-10 bg-gray-50 ' : ''
                      }`}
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
};
