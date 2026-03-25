export class MyProjectDto {
  id: string;
  name: string;
  emoji?: string | null;
  avatarUrl?: string | null;
  status: ProjectStatusDto;

  myPosition: UserProjectPositionDto;
  membersCount: number;
  totalHours: number;

  projectManager?: {
    id: string;
    realName: string | null;
    avatarUrl: string | null;
  };
}

export enum ProjectStatusDto {
  NOT_STARTED = 'NOT_STARTED',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  PAUSED = 'PAUSED',
  CANCELLED = 'CANCELLED',
}

export enum UserProjectPositionDto {
  DEVELOPER = 'DEVELOPER',
  DESIGNER = 'DESIGNER',
  PROJECT_MANAGER = 'PROJECT MANAGER',
  QA = 'QA',
  TEAM_LEAD = 'TEAM LEAD',
  TECH_LEAD = 'TECH LEAD',
  HELPER = 'HELPER',
  OTHER = 'OTHER',
}
