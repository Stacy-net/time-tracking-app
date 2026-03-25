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
import { createColumnHelper, type CellContext } from '@tanstack/react-table';
import type { WeekInfo } from '@/shared/utils/weeks.utils';
import type { FlatRow } from '../utils/flatten';
import {
  Header,
  EmployeeCell,
  ProjectCell,
  PerProjectTotalCell,
  TotalCell,
  EmployedTimeCell,
  PtoHoursCell,
  PmCell,
  FormatCell,
} from './table-cells';
import { ProjectBadge } from './ProjectBadge';

const columnHelper = createColumnHelper<FlatRow>();

export const createColumns = (weeks: WeekInfo[]) => [
  columnHelper.display({
    id: 'employee',
    header: () => Header({ text: 'Employee', icon: IdCard }),
    cell: EmployeeCell,
  }),
  columnHelper.display({
    id: 'project',
    header: () => Header({ text: 'Projects', icon: FileText }),
    cell: ProjectCell,
  }),
  ...weeks.map(week =>
    columnHelper.display({
      id: `week-${week.weekNumber}`,
      header: () => (
        <div className="flex items-center gap-1.5">
          <span
            className="w-1.5 h-1.5 rounded-full shrink-0"
            style={{
              backgroundColor:
                week.workingHours >= 40 ? 'var(--color-brand)' : 'var(--color-week-partial)',
            }}
          />
          <span>
            Week {week.weekNumber} [{week.workingHours}h]
          </span>
        </div>
      ),
      cell: createWeekCell(week.weekNumber),
    })
  ),
  columnHelper.display({
    id: 'perProjectTotal',
    header: () => Header({ text: 'Per Project Total', icon: Sigma }),
    cell: PerProjectTotalCell,
  }),
  columnHelper.display({
    id: 'total',
    header: () => Header({ text: 'Total', icon: Calculator }),
    cell: TotalCell,
  }),
  columnHelper.display({
    id: 'employedTime',
    header: () => Header({ text: 'Employed Time %', icon: Clock3 }),
    cell: EmployedTimeCell,
  }),
  columnHelper.display({
    id: 'ptoHours',
    header: () => Header({ text: 'PTO Hours', icon: TreePalm }),
    cell: PtoHoursCell,
  }),
  columnHelper.display({
    id: 'pm',
    header: () => Header({ text: 'PM', icon: CircleUserRound }),
    cell: PmCell,
  }),
  columnHelper.display({
    id: 'format',
    header: () => Header({ text: 'Format', icon: Building2 }),
    cell: FormatCell,
  }),
];

export const createWeekCell =
  (weekNumber: number) =>
  ({ row }: CellContext<FlatRow, unknown>) => {
    const { rowType, weekHours, weekTotals, projectName, projectColor } = row.original;

    if (rowType === 'weekTotal') {
      const total = weekTotals[weekNumber] ?? 0;
      return (
        <div className="flex justify-start min-w-[140px]">
          <span className="text-sm tabular-nums font-medium text-gray-700">
            {total === 0 ? '—' : total.toFixed(2)}
          </span>
        </div>
      );
    }

    const hours = weekHours[weekNumber] ?? 0;
    return (
      <div className="flex gap-2 items-center min-w-[140px]">
        <ProjectBadge name={projectName} color={projectColor} />
        <span className="text-sm tabular-nums">{hours === 0 ? '0' : hours.toFixed(2)}</span>
      </div>
    );
  };
