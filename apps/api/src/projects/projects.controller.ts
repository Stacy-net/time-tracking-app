import { Controller, Get, Req, Param, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { ProjectsService } from './projects.service';
import { MyProjectDto } from './dto/my-projects.dto';
import { ProjectDetailsDto } from './dto/project-details.dto';

interface AuthenticatedRequest {
  user: { id: string; email?: string; role?: string };
}

@Controller('projects')
@UseGuards(JwtAuthGuard)
export class ProjectsController {
  constructor(private projectService: ProjectsService) {}

  @Get('my')
  getMyProjects(@Req() req: AuthenticatedRequest): Promise<MyProjectDto[]> {
    const userId = (req.user as { id: string }).id;
    return this.projectService.getMyProjects(userId);
  }

  @Get(':id')
  getProjectById(@Param('id') id: string): Promise<ProjectDetailsDto> {
    return this.projectService.getProjectById(id);
  }
}
