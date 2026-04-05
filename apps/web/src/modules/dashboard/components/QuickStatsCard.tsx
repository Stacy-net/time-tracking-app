import { Users, FolderOpen, Activity, DollarSign } from 'lucide-react';
import { Card, CardContent } from '@/shared/components/ui/card';
import type { QuickStats } from '../types/dashboard';

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: React.ReactNode;
  color: string;
}

function StatCard({ label, value, sub, icon, color }: StatCardProps) {
  return (
    <Card className="border border-border">
      <CardContent className="p-4 flex items-center gap-4">
        <div className={`p-2.5 rounded-lg ${color}`}>{icon}</div>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">{label}</p>
          <p className="text-xl sm:text-2xl font-bold">{value}</p>
          {sub && <p className="text-[10px] sm:text-xs text-muted-foreground">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  );
}

export function QuickStatsCards({ stats }: { stats: QuickStats }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      <StatCard
        label="Employees"
        value={stats.totalEmployees}
        icon={<Users className="size-5 text-brand" />}
        color="bg-emerald-50"
      />
      <StatCard
        label="Active Projects"
        value={stats.activeProjects}
        icon={<FolderOpen className="size-5 text-blue-600" />}
        color="bg-blue-50"
      />
      <StatCard
        label="Avg Load"
        value={`${stats.avgLoadPct}%`}
        sub={`${stats.totalBillableHours + stats.totalNonBillableHours}h logged`}
        icon={<Activity className="size-5 text-amber-600" />}
        color="bg-amber-50"
      />
      <StatCard
        label="Billable"
        value={`${stats.billablePct}%`}
        sub={`${stats.totalBillableHours}h / ${stats.totalBillableHours + stats.totalNonBillableHours}h`}
        icon={<DollarSign className="size-5 text-emerald-600" />}
        color="bg-emerald-50"
      />
    </div>
  );
}
