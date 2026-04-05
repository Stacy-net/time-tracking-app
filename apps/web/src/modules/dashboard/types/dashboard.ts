export interface DashboardResponse {
  quickStats: QuickStats;
  teamOverview: TeamOverview;
  alerts: Alert[];
  projectsHealth: ProjectHealth[];
}

export interface QuickStats {
  totalEmployees: number;
  activeProjects: number;
  avgLoadPct: number;
  billablePct: number;
  totalBillableHours: number;
  totalNonBillableHours: number;
  totalPtoHours: number;
}

export interface TeamOverview {
  available: number;
  nearCapacity: number;
  busy: number;
  overloaded: number;
  noData: number;
}

export interface Alert {
  type: 'overtime' | 'near_capacity' | 'high_pto' | 'untracked';
  severity: 'critical' | 'warning' | 'info';
  employeeName: string;
  employeeId: string;
  message: string;
  value: number;
}

export interface ProjectHealth {
  id: string;
  name: string;
  domain: string | null;
  status: string;
  teamSize: number;
  avgLoadPct: number;
  totalHoursThisMonth: number;
  billingType: string;
  pm: string | null;
}
