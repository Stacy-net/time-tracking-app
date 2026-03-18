import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/shared/components/ui/tooltip';

type Props = {
  billableHours: number;
  nonBillableHours: number;
  totalMonthHours: number;
  percent: number;
};

export const EmployedTimeBar = ({
  billableHours,
  nonBillableHours,
  totalMonthHours,
  percent,
}: Props) => {
  const billable = totalMonthHours > 0 ? (billableHours / totalMonthHours) * 100 : 0;

  const nonBillable = totalMonthHours > 0 ? (nonBillableHours / totalMonthHours) * 100 : 0;

  const overtime = Math.max(0, percent - 100);
  const scale = percent > 100 ? 100 / percent : 1;
  const billableWidth = billable * scale;
  const nonBillableWidth = nonBillable * scale;
  const overtimeWidth = overtime * scale;
  const untrackedWidth = Math.max(0, 100 - billableWidth - nonBillableWidth - overtimeWidth);

  const untrackedHours = Math.max(0, totalMonthHours - billableHours - nonBillableHours);
  const totalHours = billableHours + nonBillableHours;

  const segments = [
    { width: billableWidth, color: '#4E916B' },
    { width: nonBillableWidth, color: '#1F1F1F' },
    { width: untrackedWidth, color: '#D2D2D2' },
    { width: overtimeWidth, color: '#CE2225' },
  ];

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-2 min-w-[200px] cursor-default">
            <span className="text-sm w-12 shrink-0 tabular-nums">{percent}%</span>
            <div className="flex-1 flex rounded-full overflow-hidden h-2 bg-gray-100">
              {segments.map((segment, i) =>
                segment.width > 0 ? (
                  <div
                    key={i}
                    style={{
                      width: `${segment.width}%`,
                      backgroundColor: segment.color,
                    }}
                  />
                ) : null
              )}
            </div>
          </div>
        </TooltipTrigger>

        <TooltipContent side="bottom" className="p-3 min-w-[220px] border bg-white [&>span]:hidden">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full shrink-0 bg-brand" />
                <span className="text-xs text-gray-600">Billable</span>
              </div>
              <div className="flex gap-2 tabular-nums">
                <span className="text-xs text-brand">{Math.round(billable)}%</span>
                <span className="text-xs text-brand">[{billableHours.toFixed(1)}h]</span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: '#1F1F1F' }}
                />
                <span className="text-xs text-gray-600">Non-billable</span>
              </div>
              <div className="flex gap-2 tabular-nums">
                <span className="text-xs" style={{ color: '#1F1F1F' }}>
                  {Math.round(nonBillable)}%
                </span>
                <span className="text-xs" style={{ color: '#1F1F1F' }}>
                  [{nonBillableHours.toFixed(1)}h]
                </span>
              </div>
            </div>

            {untrackedHours > 0 && (
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full shrink-0 border border-gray-300"
                    style={{ backgroundColor: '#D2D2D2' }}
                  />
                  <span className="text-xs text-gray-600">Untracked</span>
                </div>
                <div className="flex gap-2 tabular-nums">
                  <span className="text-xs" style={{ color: '#D2D2D2' }}>
                    {Math.max(0, Math.round(100 - billable - nonBillable))}%
                  </span>
                  <span className="text-xs" style={{ color: '#D2D2D2' }}>
                    [{untrackedHours.toFixed(1)}h]
                  </span>
                </div>
              </div>
            )}

            {overtime > 0 && (
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: '#CE2225' }}
                  />
                  <span className="text-xs text-gray-600">Overtime</span>
                </div>
                <div className="flex gap-2 tabular-nums">
                  <span className="text-xs" style={{ color: '#CE2225' }}>
                    {Math.round(overtime)}%
                  </span>
                  <span className="text-xs" style={{ color: '#CE2225' }}>
                    [{(totalHours - totalMonthHours).toFixed(1)}h]
                  </span>
                </div>
              </div>
            )}

            <div className="border-t border-gray-200 pt-1.5 mt-1.5">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs font-semibold text-gray-700">Total</span>
                <div className="flex gap-2 tabular-nums">
                  <span className="text-xs font-semibold text-gray-700">{percent}%</span>
                  <span className="text-xs font-semibold text-gray-700">
                    [{totalHours.toFixed(1)}h]
                  </span>
                </div>
              </div>
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
