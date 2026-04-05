import { AlertTriangle, Flame, Clock, FileQuestion } from 'lucide-react';
import { Card, CardContent } from '@/shared/components/ui/card';
import type { Alert } from '../types/dashboard';

const iconMap = {
  overtime: Flame,
  near_capacity: AlertTriangle,
  high_pto: Clock,
  untracked: FileQuestion,
};

const severityStyles = {
  critical: 'bg-red-50 border-red-200 text-red-800',
  warning: 'bg-amber-50 border-amber-200 text-amber-800',
  info: 'bg-blue-50 border-blue-200 text-blue-800',
};

export function AlertsList({ alerts }: { alerts: Alert[] }) {
  return (
    <Card className="border border-border">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold">Alerts</h3>
          {alerts.length > 0 && (
            <span className="text-[10px] sm:text-xs text-muted-foreground">
              {alerts.length} issue{alerts.length > 1 ? 's' : ''}
            </span>
          )}
        </div>

        {alerts.length === 0 ? (
          <p className="text-xs text-muted-foreground py-4 text-center">
            No alerts — everything looks good!
          </p>
        ) : (
          <div className="space-y-2 max-h-[280px] overflow-y-auto">
            {alerts.slice(0, 10).map((alert, i) => {
              const Icon = iconMap[alert.type];
              return (
                <div
                  key={`${alert.employeeId}-${alert.type}-${i}`}
                  className={`flex items-start gap-2 p-2 rounded-lg border text-xs ${severityStyles[alert.severity]}`}
                >
                  <Icon className="size-3.5 flex-shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <span className="font-medium">{alert.employeeName}</span>
                    <span className="mx-1">—</span>
                    <span>{alert.message}</span>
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
