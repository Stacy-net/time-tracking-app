import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@time-tracking-app/database';
import { MyProjectDto, ProjectStatusDto, UserProjectPositionDto } from './dto/my-projects.dto';
import { ProjectDetailsDto } from './dto/project-details.dto';

function mapProjectStatus(status: string): ProjectStatusDto {
  switch (status) {
    case 'NOT_STARTED':
      return ProjectStatusDto.NOT_STARTED;
    case 'IN_PROGRESS':
      return ProjectStatusDto.IN_PROGRESS;
    case 'COMPLETED':
      return ProjectStatusDto.COMPLETED;
    case 'PAUSED':
      return ProjectStatusDto.PAUSED;
    case 'CANCELLED':
      return ProjectStatusDto.CANCELLED;
    default:
      throw new Error(`Unknown project status from DB: ${status}`);
  }
}

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  async getMyProjects(userId: string): Promise<MyProjectDto[]> {
    const userProjects = await this.prisma.userProject.findMany({
      where: { userId },
      select: {
        position: true,
        project: {
          select: {
            id: true,
            name: true,
            emoji: true,
            avatarUrl: true,
            status: true,
            projectManager: {
              select: { id: true, realName: true, avatarUrl: true },
            },
            users: {
              select: {
                id: true,
                position: true,
                user: {
                  select: { id: true, realName: true, avatarUrl: true, role: true },
                },
              },
            },
          },
        },
      },
    });

    const projectIds = userProjects.map(up => up.project.id);
    const hoursSums = await this.prisma.timeFrame.groupBy({
      by: ['projectId'],
      where: { projectId: { in: projectIds } },
      _sum: { hours: true },
    });

    const hoursMap = new Map(hoursSums.map(h => [h.projectId, Number(h._sum.hours ?? 0)]));

    return userProjects.map(up => ({
      id: up.project.id,
      name: up.project.name,
      emoji: up.project.emoji,
      avatarUrl: up.project.avatarUrl,
      status: mapProjectStatus(up.project.status),
      myPosition: up.position as UserProjectPositionDto,
      membersCount: up.project.users.length,
      totalHours: hoursMap.get(up.project.id) ?? 0,
      projectManager: up.project.projectManager
        ? {
            id: up.project.projectManager.id,
            realName: up.project.projectManager.realName,
            avatarUrl: up.project.projectManager.avatarUrl,
          }
        : undefined,
      users: up.project.users.map(u => ({
        user: {
          id: u.user.id,
          realName: u.user.realName,
          avatarUrl: u.user.avatarUrl,
          role: u.user.role,
        },
        position: u.position as UserProjectPositionDto,
      })),
    }));
  }

  async getProjectById(projectId: string): Promise<ProjectDetailsDto> {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: {
        id: true,
        name: true,
        emoji: true,
        avatarUrl: true,
        status: true,
        startDate: true,
        endDate: true,
        description: true,
        domain: true,
        projectManager: {
          select: { id: true, realName: true, avatarUrl: true },
        },
        users: {
          select: {
            position: true,
            user: {
              select: { id: true, realName: true, avatarUrl: true, role: true },
            },
          },
        },
      },
    });

    if (!project) {
      throw new NotFoundException(`Project with id ${projectId} not found`);
    }

    return {
      id: project.id,
      name: project.name,
      emoji: project.emoji,
      avatarUrl: project.avatarUrl,
      status: mapProjectStatus(project.status),
      startDate: project.startDate?.toISOString() ?? null,
      endDate: project.endDate?.toISOString() ?? null,
      description: project.description ?? null,
      domain: project.domain ?? null,
      projectManager: project.projectManager
        ? {
            id: project.projectManager.id,
            realName: project.projectManager.realName,
            avatarUrl: project.projectManager.avatarUrl,
          }
        : undefined,
      users: project.users.map(u => ({
        user: {
          id: u.user.id,
          realName: u.user.realName,
          avatarUrl: u.user.avatarUrl,
          role: u.user.role,
        },
        position: u.position as UserProjectPositionDto,
      })),
    };
  }
}
