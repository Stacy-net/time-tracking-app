interface ProjectBadgeProps {
  name: string;
  color: string;
}

function getProjectInitials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word[0]?.toUpperCase() ?? '')
    .join('');
}

export const ProjectBadge = ({ name, color }: ProjectBadgeProps) => (
  <span
    className="flex items-center justify-center w-4 h-4 rounded text-white text-[9px] font-bold shrink-0"
    style={{ backgroundColor: color }}
    title={name}
  >
    {getProjectInitials(name)}
  </span>
);
