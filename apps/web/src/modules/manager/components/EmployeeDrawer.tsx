import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/shared/components/ui/drawer';
import type { EmployeeRow } from '../types/time-tracking-types';
import type { WeekInfo } from '@/shared/utils/weeks.utils';
import UserAvatar from '@/shared/components/UserAvatar';
import { ProjectBadge } from './ProjectBadge';

type Props = {
  employee: EmployeeRow | null;
  weeks: WeekInfo[];
  open: boolean;
  onClose: () => void;
};

export const EmployeeDrawer = ({ employee, weeks, open, onClose }: Props) => {
  if (!employee) return null;

  return (
    <Drawer open={open} onClose={onClose}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>
            <div className="flex items-center gap-3">
              <UserAvatar
                avatarUrl={employee.employeeAvatar}
                name={employee.employeeName}
                size={10}
              />
              <div className="text-left">
                <p className="font-semibold text-gray-900">{employee.employeeName}</p>
                <p className="text-sm text-gray-400 font-normal">{employee.format}</p>
              </div>
            </div>
          </DrawerTitle>
        </DrawerHeader>

        <div className="px-4 pb-8 space-y-6 overflow-y-auto max-h-[70vh]">
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-gray-50 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-gray-900">{employee.total}</p>
              <p className="text-xs text-gray-400 mt-1">Total Hours</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-emerald-600">{employee.employedTimePercent}%</p>
              <p className="text-xs text-gray-400 mt-1">Employed</p>
            </div>
            <div className="bg-gray-50 rounded-lg p-3 text-center">
              <p className="text-2xl font-bold text-gray-900">{employee.ptoHours}</p>
              <p className="text-xs text-gray-400 mt-1">PTO Hours</p>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs text-gray-400 mb-1">
              <span>Employed Time</span>
              <span>{employee.employedTimePercent}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-emerald-500 h-2 rounded-full"
                style={{ width: `${Math.min(employee.employedTimePercent, 100)}%` }}
              />
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-sm font-semibold text-gray-700">Projects</p>
            {employee.projects.map(project => (
              <div
                key={project.projectId}
                className="border border-gray-100 rounded-lg p-3 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ProjectBadge name={project.projectName} color={project.projectColor} />
                    <span className="text-sm font-medium text-gray-800">{project.projectName}</span>
                  </div>
                  <span className="text-sm font-bold text-gray-900">
                    {project.perProjectTotal.toFixed(2)}h
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <UserAvatar avatarUrl={project.pmAvatar} name={project.pmName} size={5} />
                  <span className="text-xs text-gray-400">{project.pmName}</span>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {weeks.map(week => (
                    <div key={week.weekNumber} className="bg-gray-50 rounded p-2 text-center">
                      <p className="text-xs text-gray-400">Week {week.weekNumber}</p>
                      <p className="text-sm font-medium text-gray-700">
                        {(project.weekHours[week.weekNumber] ?? 0) === 0
                          ? '0'
                          : (project.weekHours[week.weekNumber] ?? 0).toFixed(2)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
};
