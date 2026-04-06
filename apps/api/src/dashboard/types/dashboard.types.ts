// ─── Manager dashboard ────────────────────────────────────────────────────────

export interface ManagerDashboardResponse {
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

// ─── Employee dashboard ──────────────────────────────────────────────────────

export interface EmployeeDashboardResponse {
  workload: EmployeeWorkload | null;
  projects: EmployeeProject[];
  recentDays: RecentDay[];
}

export interface EmployeeWorkload {
  loadPct: number;
  totalLogged: number;
  norm: number;
  billableHours: number;
  nonBillableHours: number;
  ptoHours: number;
  overtimeHours: number;
  untrackedHours: number;
  billablePct: number;
  nonBillablePct: number;
  untrackedPct: number;
  workFormat: string;
}

export interface EmployeeProject {
  id: string;
  name: string;
  domain: string | null;
  billingType: string;
  status: string;
  position: string;
  hoursThisMonth: number;
}

export interface RecentDay {
  date: string;
  hours: number;
  isWeekend: boolean;
}
