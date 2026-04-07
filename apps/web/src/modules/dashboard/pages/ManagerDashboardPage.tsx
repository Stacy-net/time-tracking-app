import { LoaderCircle } from 'lucide-react';
import { useDashboard } from '../hooks/useDashboard';
import { QuickStatsCards } from '../components/QuickStatsCard';
import { TeamOverviewCard } from '../components/TeamOverviewCard';
import { AlertsList } from '../components/AlertsList';
import { ProjectsHealthTable } from '../components/ProjectsHealthTable';

const ManagerDashboardPage = () => {
  const { data, isLoading, error } = useDashboard();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoaderCircle className="animate-spin size-8 text-muted-foreground" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        Failed to load dashboard. Please try again.
      </div>
    );
  }

  return (
    <div className="p-4 pt-12 sm:p-6 sm:pt-12 space-y-6 mx-auto max-w-[1250px] w-full">
      <h1 className="text-xl sm:text-2xl font-semibold">Manager Dashboard</h1>

      <QuickStatsCards stats={data.quickStats} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <TeamOverviewCard overview={data.teamOverview} />
        <AlertsList alerts={data.alerts} />
      </div>

      <ProjectsHealthTable projects={data.projectsHealth} />
    </div>
  );
};

export default ManagerDashboardPage;
