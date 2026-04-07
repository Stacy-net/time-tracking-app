import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { projectsApi } from '@/shared/api/projects';
import { Skeleton } from '@/shared/components/ui/skeleton';
import ProjectCard from '../components/ProjectCard';
import type { Project } from '../types/projects.type';

const MyProjectsPage = () => {
  const navigate = useNavigate();

  const {
    data: projects,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['my-projects'],
    queryFn: projectsApi.getMyProjects,
  });

  if (isLoading) {
    return (
      <div className="p-6">
        <Skeleton className="h-8 w-48 mb-6" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-48 rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-gray-500">Failed to load projects. Try again</p>
        <button
          onClick={() => refetch()}
          className="px-6 py-2 bg-green-50 text-green-700 rounded-md hover:bg-green-100 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!projects?.length) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">No projects yet</p>
      </div>
    );
  }

  return (
    <div className="px-6 pt-13 mx-auto max-w-[1250px] w-full">
      <h1 className="text-2xl font-bold mb-6">My projects</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {projects.map((project: Project) => (
          <ProjectCard
            key={project.id}
            project={project}
            onClick={() => navigate(`/projects/${project.id}`)}
          />
        ))}
      </div>
    </div>
  );
};

export default MyProjectsPage;
