import { Card, CardContent } from '@/shared/components/ui/card';
import type { TeamOverview } from '../types/dashboard';

const segments = [
  { key: 'available', label: 'Available', color: 'bg-brand', textColor: 'text-brand' },
  {
    key: 'nearCapacity',
    label: 'Near capacity',
    color: 'bg-amber-500',
    textColor: 'text-amber-600',
  },
  { key: 'busy', label: 'Busy', color: 'bg-orange-500', textColor: 'text-orange-600' },
  { key: 'overloaded', label: 'Overloaded', color: 'bg-red-500', textColor: 'text-red-600' },
  { key: 'noData', label: 'No data', color: 'bg-gray-300', textColor: 'text-gray-500' },
] as const;

export function TeamOverviewCard({ overview }: { overview: TeamOverview }) {
  const total = Object.values(overview).reduce((s, v) => s + v, 0);

  return (
    <Card className="border border-border">
      <CardContent className="p-4 space-y-4">
        <h3 className="text-sm font-semibold">Team Overview</h3>

        {/* Stacked bar */}
        <div className="flex h-3 rounded-full overflow-hidden bg-gray-100">
          {segments.map(seg => {
            const value = overview[seg.key];
            if (value === 0) return null;
            const pct = (value / total) * 100;
            return (
              <div
                key={seg.key}
                className={`${seg.color} transition-all`}
                style={{ width: `${pct}%` }}
              />
            );
          })}
        </div>

        {/* Legend */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {segments.map(seg => {
            const value = overview[seg.key];
            return (
              <div key={seg.key} className="flex items-center gap-2">
                <div className={`size-2.5 rounded-full ${seg.color}`} />
                <span className="text-xs text-muted-foreground">{seg.label}</span>
                <span className={`text-xs font-semibold ${seg.textColor}`}>{value}</span>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
