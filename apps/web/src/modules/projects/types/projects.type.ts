export type ProjectStatus = 'IN_PROGRESS' | 'COMPLETED' | 'NOT_STARTED' | 'PAUSED' | 'CANCELLED';

export interface ProjectUser {
  id: string;
  userId: string;
  projectId: string;
  status: string;
  position: string;
  user: {
    id: string;
    realName: string | null;
    avatarUrl: string | null;
    role: string;
  };
}

export interface Project {
  id: string;
  name: string;
  emoji: string | null;
  status: ProjectStatus;
  startDate: string | null;
  endDate: string | null;
  avatarUrl: string | null;
  projectManagerId: string | null;
  myPosition: string;
  membersCount: number;
  description: string | null;
  domain: string | null;
  totalHours: number;
  projectManager: {
    id: string;
    realName: string | null;
    email: string;
    avatarUrl: string | null;
  } | null;
  users: ProjectUser[];
}
