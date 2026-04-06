import { Clock, DollarSign, Coffee, Palmtree } from 'lucide-react';
import { Card, CardContent } from '@/shared/components/ui/card';
import { Progress } from '@/shared/components/ui/progress';
import type { EmployeeWorkload } from '../types/dashboard';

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

function formatWork(wf: string): string {
  return wf === 'PART_TIME' ? 'Part-time' : 'Full-time';
}

export function MyWorkloadCard({ workload }: { workload: EmployeeWorkload | null }) {
  if (!workload) {
    return (
      <Card className="border border-border">
        <CardContent className="p-6 text-center text-sm text-muted-foreground">
          No workload data this month. Start logging hours!
        </CardContent>
      </Card>
    );
  }

  const {
    loadPct,
    totalLogged,
    norm,
    billableHours,
    nonBillableHours,
    ptoHours,
    overtimeHours,
    workFormat,
  } = workload;

  return (
    <Card className="border border-border">
      <CardContent className="p-4 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">This Month</h3>
          <span className="text-xs text-muted-foreground">
            {formatWork(workFormat)} · {norm}h norm
          </span>
        </div>

        {/* Main progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Workload</span>
            <span className={`text-lg font-bold ${loadTextColor(loadPct)}`}>
              {loadPct}%
              {overtimeHours > 0 && <span className="text-xs ml-1">🔥 +{overtimeHours}h</span>}
            </span>
          </div>
          <Progress value={Math.min(loadPct, 100)} className={`h-3 ${loadColor(loadPct)}`} />
          <p className="text-xs text-muted-foreground text-right">
            {totalLogged}h logged of {norm}h
          </p>
        </div>

        {/* Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded bg-emerald-50">
              <DollarSign className="size-3.5 text-emerald-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Billable</p>
              <p className="text-sm font-semibold">{billableHours}h</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded bg-gray-100">
              <Coffee className="size-3.5 text-gray-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Non-billable</p>
              <p className="text-sm font-semibold">{nonBillableHours}h</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded bg-blue-50">
              <Palmtree className="size-3.5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">PTO</p>
              <p className="text-sm font-semibold">{ptoHours}h</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded bg-amber-50">
              <Clock className="size-3.5 text-amber-600" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Untracked</p>
              <p className="text-sm font-semibold">{workload.untrackedHours}h</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
