import type { EmployeeRow } from '../types/time-tracking-types';
import type { WeekInfo } from '@/shared/utils/weeks.utils';
import UserAvatar from '@/shared/components/UserAvatar';
import { ProjectBadge } from './ProjectBadge';

type Props = {
  employee: EmployeeRow;
  weeks: WeekInfo[];
  onClick: () => void;
};

export const EmployeeCard = ({ employee, onClick }: Props) => {
  return (
    <div
      onClick={onClick}
      className="bg-white border border-gray-200 rounded-lg p-4 space-y-3 cursor-pointer hover:border-gray-300 hover:shadow-sm transition-all"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <UserAvatar avatarUrl={employee.employeeAvatar} name={employee.employeeName} />
          <div>
            <p className="font-medium text-sm text-gray-900">{employee.employeeName}</p>
            <p className="text-xs text-gray-400">{employee.format}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-gray-900">{employee.total}h</p>
          <p className="text-xs text-gray-400">{employee.employedTimePercent}%</p>
        </div>
      </div>

      <div className="w-full bg-gray-200 rounded-full h-1.5">
        <div
          className="bg-brand h-1.5 rounded-full"
          style={{ width: `${Math.min(employee.employedTimePercent, 100)}%` }}
        />
      </div>

      <div className="space-y-1">
        {employee.projects.map(project => (
          <div key={project.projectId} className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ProjectBadge name={project.projectName} color={project.projectColor} />
              <span className="text-xs text-gray-600 truncate max-w-[160px]">
                {project.projectName}
              </span>
            </div>
            <span className="text-xs font-medium text-gray-700">
              {project.perProjectTotal.toFixed(2)}h
            </span>
          </div>
        ))}
      </div>

      {employee.ptoHours > 0 && (
        <div className="text-xs text-gray-400">
          PTO: <span className="font-medium text-gray-600">{employee.ptoHours}h</span>
        </div>
      )}

      <p className="text-xs text-gray-400 text-right">Tap for details →</p>
    </div>
  );
};
