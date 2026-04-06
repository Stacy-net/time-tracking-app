import { Card, CardContent } from '@/shared/components/ui/card';
import { Progress } from '@/shared/components/ui/progress';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table';
import type { ProjectHealth } from '../types/dashboard';

function loadColor(pct: number): string {
  if (pct > 100) return '[&>div]:bg-red-500';
  if (pct >= 90) return '[&>div]:bg-amber-500';
  return '[&>div]:bg-brand';
}

function loadTextColor(pct: number): string {
  if (pct > 100) return 'text-red-600';
  if (pct >= 90) return 'text-amber-600';
  return 'text-brand';
}

const statusConfig: Record<string, { label: string; dot: string }> = {
  IN_PROGRESS: { label: 'In Progress', dot: 'bg-brand' },
  NOT_STARTED: { label: 'Not Started', dot: 'bg-gray-400' },
  PAUSED: { label: 'Paused', dot: 'bg-amber-500' },
  COMPLETED: { label: 'Completed', dot: 'bg-blue-500' },
  CANCELLED: { label: 'Cancelled', dot: 'bg-red-500' },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = statusConfig[status] ?? { label: status, dot: 'bg-gray-400' };
  return (
    <div className="flex items-center gap-1.5">
      <div className={`size-1.5 rounded-full ${cfg.dot}`} />
      <span className="text-xs">{cfg.label}</span>
    </div>
  );
}

export function ProjectsHealthTable({ projects }: { projects: ProjectHealth[] }) {
  if (projects.length === 0) {
    return (
      <Card className="border border-border">
        <CardContent className="p-4 text-center text-xs text-muted-foreground">
          No active projects.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border border-border">
      <CardContent className="p-4 space-y-3">
        <h3 className="text-sm font-semibold">Projects Health</h3>

        {/* Desktop table */}
        <div className="hidden sm:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Project</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Domain</TableHead>
                <TableHead className="text-center">Team</TableHead>
                <TableHead className="w-[160px]">Avg Load</TableHead>
                <TableHead className="text-center w-[80px]">Hours</TableHead>
                <TableHead>PM</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map(project => (
                <TableRow key={project.id}>
                  <TableCell className="font-medium">{project.name}</TableCell>
                  <TableCell>
                    <StatusBadge status={project.status} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">{project.domain ?? '—'}</TableCell>
                  <TableCell className="text-center">{project.teamSize}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress
                        value={Math.min(project.avgLoadPct, 100)}
                        className={`h-1.5 flex-1 ${loadColor(project.avgLoadPct)}`}
                      />
                      <span
                        className={`text-xs font-medium w-8 text-right ${loadTextColor(project.avgLoadPct)}`}
                      >
                        {project.avgLoadPct}%
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">{project.totalHoursThisMonth}h</TableCell>
                  <TableCell className="text-muted-foreground">{project.pm ?? '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Mobile cards */}
        <div className="sm:hidden space-y-2">
          {projects.map(project => (
            <div key={project.id} className="p-3 rounded-lg border border-border space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium">{project.name}</span>
                <StatusBadge status={project.status} />
              </div>
              <div className="flex items-center gap-2">
                <Progress
                  value={Math.min(project.avgLoadPct, 100)}
                  className={`h-1.5 flex-1 ${loadColor(project.avgLoadPct)}`}
                />
                <span className={`text-xs font-medium ${loadTextColor(project.avgLoadPct)}`}>
                  {project.avgLoadPct}%
                </span>
              </div>
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>
                  {project.teamSize} members · {project.domain ?? '—'}
                </span>
                <span>{project.totalHoursThisMonth}h this month</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
