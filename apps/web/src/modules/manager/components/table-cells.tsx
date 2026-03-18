import { type CellContext } from '@tanstack/react-table';
import { type LucideIcon } from 'lucide-react';
import type { FlatRow } from '../utils/flatten';
import UserAvatar from '@/shared/components/UserAvatar';

// ─── Shared Header ────────────────────────────────────────────
export const Header = ({ text, icon: Icon }: { text: string; icon?: LucideIcon }) => (
  <div className="flex items-center gap-1.5">
    {Icon && <Icon className="w-4 h-4" />}
    <span>{text}</span>
  </div>
);

// ─── Cell Components ──────────────────────────────────────────
export const EmployeeCell = ({ row }: CellContext<FlatRow, unknown>) => {
  const { isFirstInGroup, employeeName, employeeAvatar } = row.original;
  if (!isFirstInGroup) return null;
  return (
    <div className="flex items-center gap-2 max-w-[240px]">
      <UserAvatar avatarUrl={employeeAvatar} name={employeeName} />
      <span className="font-medium text-sm truncate" title={employeeName}>
        {employeeName}
      </span>
    </div>
  );
};

export const ProjectCell = ({ row }: CellContext<FlatRow, unknown>) => {
  const { projectName, projectEmoji } = row.original;
  return (
    <div className="flex items-center gap-2 max-w-[160px]">
      <span className="text-base">{projectEmoji ?? '📁'}</span>
      <span className="text-sm truncate">{projectName}</span>
    </div>
  );
};

export const PerProjectTotalCell = ({ row }: CellContext<FlatRow, unknown>) => (
  <span className="text-sm font-medium tabular-nums block text-center">
    {row.original.perProjectTotal.toFixed(2)}
  </span>
);

export const TotalCell = ({ row }: CellContext<FlatRow, unknown>) => {
  if (!row.original.isFirstInGroup) return null;
  return (
    <span className="text-sm font-bold tabular-nums block text-center">{row.original.total}</span>
  );
};

export const EmployedTimeCell = ({ row }: CellContext<FlatRow, unknown>) => {
  if (!row.original.isFirstInGroup) return null;
  const percent = row.original.employedTimePercent;
  return (
    <div className="flex items-center gap-2 min-w-[240px]">
      <span className="text-sm w-10 shrink-0">{percent}%</span>
      <div className="flex-1 bg-gray-200 rounded-full h-2">
        <div
          className="bg-brand h-2 rounded-full"
          style={{ width: `${Math.min(percent, 100)}%` }}
        />
      </div>
    </div>
  );
};

export const PtoHoursCell = ({ row }: CellContext<FlatRow, unknown>) => {
  if (!row.original.isFirstInGroup) return null;
  return <span className="text-sm block text-center">{row.original.ptoHours}</span>;
};

export const PmCell = ({ row }: CellContext<FlatRow, unknown>) => {
  const { pmName, pmAvatar } = row.original;
  return (
    <div className="flex items-center gap-2 max-w-[160px]">
      <UserAvatar avatarUrl={pmAvatar} name={pmName} size={6} />
      <span className="text-sm truncate" title={pmName}>
        {pmName}
      </span>
    </div>
  );
};

export const FormatCell = ({ row }: CellContext<FlatRow, unknown>) => {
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
};
