import { Briefcase } from 'lucide-react';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Progress } from '@/shared/components/ui/progress';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/shared/components/ui/tooltip';

export interface AiEmployeeData {
  name: string;
  position?: string;
  format?: string;
  skills?: string;
  loadPct?: number;
  totalLogged?: number;
  norm?: number;
  billablePct?: number;
  nonBillablePct?: number;
  untrackedPct?: number;
  ptoHours?: number;
  overtimeHours?: number;
  projects?: string;
  status?: 'available' | 'near-capacity' | 'busy' | 'overloaded';
}

const statusConfig = {
  available: {
    label: 'Available',
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  'near-capacity': {
    label: 'Near capacity',
    cls: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  busy: {
    label: 'Busy',
    cls: 'bg-red-50 text-red-700 border-red-200',
  },
  overloaded: {
    label: 'Overloaded',
    cls: 'bg-red-50 text-red-700 border-red-200',
  },
};

function getStatus(loadPct?: number): AiEmployeeData['status'] | undefined {
  if (loadPct === undefined) return undefined;
  if (loadPct > 100) return 'overloaded';
  if (loadPct === 100) return 'busy';
  if (loadPct >= 90) return 'near-capacity';
  return 'available';
}

function loadProgressColor(loadPct: number): string {
  if (loadPct > 100) return '[&>div]:bg-red-500';
  if (loadPct >= 90) return '[&>div]:bg-amber-500';
  return '[&>div]:bg-brand';
}

function loadTextColor(loadPct: number): string {
  if (loadPct > 100) return 'text-red-600';
  if (loadPct >= 90) return 'text-amber-600';
  return 'text-muted-foreground';
}

export function EmployeeAiCard({ employee }: { employee: AiEmployeeData }) {
  const status = employee.status ?? getStatus(employee.loadPct);
  const statusCfg = status ? statusConfig[status] : null;
  const posLabel = employee.position ?? '';
  const fmtLabel = employee.format ?? '';
  const subtitle = [posLabel, fmtLabel].filter(Boolean).join(' · ');

  return (
    <Card className="border border-border shadow-sm hover:shadow-md transition-shadow">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-sm leading-tight break-words">{employee.name}</h3>
              {subtitle && (
                <p className="text-xs text-muted-foreground leading-tight mt-0.5">{subtitle}</p>
              )}
            </div>
          </div>
          {statusCfg && (
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border flex-shrink-0 ${statusCfg.cls}`}
            >
              {statusCfg.label}
            </span>
          )}
        </div>

        {/* Load */}
        {employee.loadPct !== undefined && (
          <div className="flex items-center gap-2 text-xs flex-wrap">
            <span className="text-muted-foreground">Load:</span>
            <div className="flex-1 min-w-[60px] max-w-[100px]">
              <Progress
                value={Math.min(employee.loadPct, 100)}
                className={`h-2 ${loadProgressColor(employee.loadPct)}`}
              />
            </div>
            <span className={`font-medium ${loadTextColor(employee.loadPct)}`}>
              {employee.loadPct}%{employee.loadPct > 100 && ' 🔥'}
            </span>
            {employee.totalLogged !== undefined && employee.norm !== undefined && (
              <span className="text-muted-foreground">
                ({employee.totalLogged}h / {employee.norm}h)
              </span>
            )}
          </div>
        )}

        {/* Skills */}
        {employee.skills && (
          <div className="flex flex-wrap gap-1">
            {employee.skills.split(',').map(skill => (
              <span
                key={skill.trim()}
                className="px-2 py-0.5 rounded text-xs border bg-gray-50 text-gray-600 border-gray-200"
              >
                {skill.trim()}
              </span>
            ))}
          </div>
        )}

        {/* Billable / PTO */}
        {(employee.billablePct !== undefined || employee.ptoHours !== undefined) && (
          <div className="flex flex-col gap-1 text-xs text-muted-foreground">
            {employee.billablePct !== undefined && (
              <span>💰 Billable: {employee.billablePct}%</span>
            )}
            {employee.nonBillablePct !== undefined && (
              <span>📋 Non-bill: {employee.nonBillablePct}%</span>
            )}
            {employee.untrackedPct !== undefined && employee.untrackedPct > 0 && (
              <TooltipProvider delayDuration={200}>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="cursor-default">❓ Untracked: {employee.untrackedPct}%</span>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs text-xs">
                    Actual workload may be higher than reported
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            )}
            {employee.ptoHours !== undefined && employee.ptoHours > 0 && (
              <span>🏖 PTO: {employee.ptoHours}h</span>
            )}
            {employee.overtimeHours !== undefined && employee.overtimeHours > 0 && (
              <span className="text-red-500">🔥 OT: {employee.overtimeHours}h</span>
            )}
          </div>
        )}

        {/* Projects */}
        {employee.projects && (
          <div className="flex items-start gap-1.5 text-xs text-muted-foreground">
            <Briefcase className="size-3.5 flex-shrink-0 mt-0.5" />
            <span className="break-words" title={employee.projects}>
              {employee.projects}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
export function EmployeeCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-2">
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} className="border border-border shadow-sm">
          <CardContent className="p-3 sm:p-4 space-y-2.5 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-muted" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3.5 bg-muted rounded w-28" />
                <div className="h-2.5 bg-muted rounded w-20" />
              </div>
              <div className="h-5 bg-muted rounded-full w-16" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2.5 bg-muted rounded w-8" />
              <div className="h-1.5 bg-muted rounded flex-1 max-w-[120px]" />
              <div className="h-2.5 bg-muted rounded w-6" />
            </div>
            <div className="flex gap-1">
              <div className="h-5 bg-muted rounded w-14" />
              <div className="h-5 bg-muted rounded w-12" />
              <div className="h-5 bg-muted rounded w-16" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
