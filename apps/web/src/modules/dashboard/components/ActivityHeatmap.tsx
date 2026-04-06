import { Card, CardContent } from '@/shared/components/ui/card';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/shared/components/ui/tooltip';
import type { RecentDay } from '../types/dashboard';

function dayColor(hours: number, isWeekend: boolean): string {
  if (isWeekend && hours === 0) return 'bg-gray-50 border-gray-200';
  if (hours === 0) return 'bg-red-50 border-red-200';
  if (hours < 8) return 'bg-amber-100 border-amber-300';
  if (hours <= 9) return 'bg-emerald-100 border-emerald-300';
  return 'bg-red-100 border-red-300';
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function dayLabel(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'narrow' });
}

export function ActivityHeatmap({ days }: { days: RecentDay[] }) {
  const sorted = [...days].reverse();

  return (
    <Card className="border border-border">
      <CardContent className="p-4 space-y-3">
        <h3 className="text-sm font-semibold">Last 14 Days</h3>

        <TooltipProvider delayDuration={100}>
          <div className="grid grid-cols-7 gap-1.5">
            {sorted.map(day => (
              <Tooltip key={day.date}>
                <TooltipTrigger asChild>
                  <div
                    className={`aspect-square rounded border flex flex-col items-center justify-center cursor-default ${dayColor(day.hours, day.isWeekend)}`}
                  >
                    <span className="text-[9px] text-muted-foreground leading-none">
                      {dayLabel(day.date)}
                    </span>
                    <span className="text-[11px] font-semibold leading-none mt-0.5">
                      {day.hours > 0 ? `${day.hours}h` : '—'}
                    </span>
                  </div>
                </TooltipTrigger>
                <TooltipContent side="top" className="text-xs">
                  {formatDate(day.date)} —{' '}
                  {day.hours > 0
                    ? `${day.hours}h logged`
                    : day.isWeekend
                      ? 'Weekend'
                      : 'No hours logged'}
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
        </TooltipProvider>

        {/* Legend */}
        <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
          <div className="flex items-center gap-1">
            <div className="size-2.5 rounded bg-red-50 border border-red-200" />
            <span>Missing</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="size-2.5 rounded bg-amber-100 border border-amber-300" />
            <span>&lt;8h</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="size-2.5 rounded bg-emerald-100 border border-emerald-300" />
            <span>8-9h</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="size-2.5 rounded bg-red-100 border border-red-300" />
            <span>&gt;9h</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
