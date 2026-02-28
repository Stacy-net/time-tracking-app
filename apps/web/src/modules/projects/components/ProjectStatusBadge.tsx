import { getStatusColor, getStatusDotColor, getStatusLabel } from '../utils/project.utils';
import type { ProjectStatus } from '../types/projects.type';

interface ProjectStatusBadgeProps {
  status: ProjectStatus;
}

const ProjectStatusBadge = ({ status }: ProjectStatusBadgeProps) => {
  return (
    <span
      className={`flex items-center gap-1.5 text-xs px-3 py-1 rounded-sm w-fit ${getStatusColor(status)}`}
    >
      <span className={`w-2 h-2 rounded-full ${getStatusDotColor(status)}`} />
      {getStatusLabel(status)}
    </span>
  );
};

export default ProjectStatusBadge;
