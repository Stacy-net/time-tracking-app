export type ProjectRow = {
  projectId: string;
  projectName: string;
  projectEmoji: string | null;
  billingType: 'BILLABLE' | 'NON_BILLABLE';
  pmId: string | null;
  pmName: string;
  pmAvatar: string | null;
  weekHours: Record<number, number>;
  perProjectTotal: number;
  projectColor: string;
};

export type EmployeeRow = {
  employeeId: string;
  employeeName: string;
  employeeAvatar: string | null;
  format: 'Full-time' | 'Part-time';
  projects: ProjectRow[];
  total: number;
  employedTimePercent: number;
  ptoHours: number;
  billableHours: number;
  nonBillableHours: number;
  totalMonthHours: number;
  weeklyTotalAllProjects?: Record<number, number>;
};

export type RawTimeFrame = {
  id: string;
  userId: string;
  projectId: string;
  date: string;
  hours: number;
  user: {
    id: string;
    realName: string | null;
    avatarUrl: string | null;
    workFormat: 'FULL_TIME' | 'PART_TIME';
  };
  project: {
    id: string;
    name: string;
    emoji: string | null;
    billingType: 'BILLABLE' | 'NON_BILLABLE';
    projectManager: {
      id: string;
      realName: string | null;
      avatarUrl: string | null;
    } | null;
  };
};

export type RawPtoEntry = {
  userId: string;
  hours: number;
};
