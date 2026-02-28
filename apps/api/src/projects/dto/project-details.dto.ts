import { UserProjectPositionDto, ProjectStatusDto } from './my-projects.dto';

export class ProjectDetailsDto {
  id: string;
  name: string;
  emoji?: string | null;
  avatarUrl?: string | null;
  status: ProjectStatusDto;
  startDate?: string | null;
  endDate?: string | null;
  description?: string | null;
  domain?: string | null;

  projectManager?: {
    id: string;
    realName: string | null;
    avatarUrl: string | null;
  };

  users: {
    user: {
      id: string;
      realName: string | null;
      avatarUrl: string | null;
      role: string;
    };
    position: UserProjectPositionDto;
  }[];
}
