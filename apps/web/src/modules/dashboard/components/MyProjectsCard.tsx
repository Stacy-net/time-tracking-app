import { FolderOpen } from 'lucide-react';
import { Card, CardContent } from '@/shared/components/ui/card';
import type { EmployeeProject } from '../types/dashboard';

const positionMap: Record<string, string> = {
  DEVELOPER: 'Developer',
  TECH_LEAD: 'Tech Lead',
  DESIGNER: 'Designer',
  PROJECT_MANAGER: 'PM',
  QA: 'QA',
  TEAM_LEAD: 'Team Lead',
  HELPER: 'Helper',
  OTHER: 'Other',
};

const statusConfig: Record<string, { label: string; dot: string }> = {
  IN_PROGRESS: { label: 'In Progress', dot: 'bg-brand' },
  NOT_STARTED: { label: 'Not Started', dot: 'bg-gray-400' },
  PAUSED: { label: 'Paused', dot: 'bg-amber-500' },
  COMPLETED: { label: 'Completed', dot: 'bg-blue-500' },
  CANCELLED: { label: 'Cancelled', dot: 'bg-red-500' },
};

export function MyProjectsCard({ projects }: { projects: EmployeeProject[] }) {
  return (
    <Card className="border border-border">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">My Projects</h3>
          <span className="text-xs text-muted-foreground">{projects.length} projects</span>
        </div>

        {projects.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">
            No active projects assigned.
          </p>
        ) : (
          <div className="space-y-2">
            {projects.map(project => {
              const status = statusConfig[project.status] ?? {
                label: project.status,
                dot: 'bg-gray-400',
              };

              return (
                <div
                  key={project.id}
                  className="flex items-center justify-between p-2.5 rounded-lg border border-border hover:bg-gray-50"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FolderOpen className="size-4 text-muted-foreground flex-shrink-0" />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-medium truncate">{project.name}</p>
                        <div className={`size-1.5 rounded-full flex-shrink-0 ${status.dot}`} />
                      </div>
                      <p className="text-[10px] text-muted-foreground">
                        {positionMap[project.position] ?? project.position}
                        {project.domain && ` · ${project.domain}`}
                        {` · ${status.label}`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0 ml-2">
                    <p className="text-sm font-semibold">{project.hoursThisMonth}h</p>
                    <p className="text-[10px] text-muted-foreground">
                      {project.billingType === 'BILLABLE' ? 'Billable' : 'Non-billable'}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
