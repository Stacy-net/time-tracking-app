import { Card, CardContent } from '@/shared/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/components/ui/avatar';
import { Clock } from 'lucide-react';
import type { Project } from '../types/projects.type';
import ProjectStatusBadge from './ProjectStatusBadge';

interface ProjectCardProps {
  project: Project;
  onClick: () => void;
}

const MAX_AVATARS = 5;

const getInitial = (name?: string | null) => name?.[0]?.toUpperCase() ?? '?';

const ProjectCard = ({ project, onClick }: ProjectCardProps) => {
  const users = project.users ?? [];
  const visibleUsers = users.slice(0, MAX_AVATARS);
  const remainingCount = users.length - MAX_AVATARS;

  return (
    <Card onClick={onClick} className="cursor-pointer hover:shadow-md transition-shadow">
      <CardContent className="p-4 flex flex-col gap-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl border border-black-100 flex items-center justify-center text-2xl shrink-0">
            {project.avatarUrl ? (
              <img
                src={project.avatarUrl}
                alt={project.name}
                className="w-full h-full rounded-xl object-cover"
              />
            ) : (
              <span>{project.emoji ?? '📁'}</span>
            )}
          </div>

          <div className="flex flex-col gap-2 min-w-0">
            <h3 className="font-bold text-gray-900 text-md leading-tight truncate">
              {project.name}
            </h3>
            <ProjectStatusBadge status={project.status} />
          </div>
        </div>

        <div className="border-t border-gray-100" />

        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <div className="flex -space-x-2">
              {visibleUsers.map(({ user }) => (
                <Avatar key={user.id} className="w-8 h-8 border-2 border-white">
                  <AvatarImage src={user.avatarUrl ?? undefined} />
                  <AvatarFallback className="text-xs bg-gray-100 text-gray-800">
                    {getInitial(user.realName)}
                  </AvatarFallback>
                </Avatar>
              ))}
            </div>
            {remainingCount > 0 && (
              <span className="ml-2 text-xs text-gray-500">+{remainingCount}</span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-gray-500">
            <span className="text-sm font-medium text-gray-700">
              {Math.round(project.totalHours)}h
            </span>
            <Clock className="w-4 h-4" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default ProjectCard;
