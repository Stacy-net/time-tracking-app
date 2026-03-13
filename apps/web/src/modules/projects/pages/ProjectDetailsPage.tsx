import { useState } from 'react';
import { useToast } from '@hooks/use-toast';
import { useQuery } from '@tanstack/react-query';
import { useParams, useNavigate } from 'react-router-dom';
import { projectsApi } from '@/shared/api/projects';
import { Skeleton } from '@/shared/components/ui/skeleton';
import { ROUTES } from '@/shared/config/routes';
import type { Project } from '../types/projects.type';
import {
  ClipboardList,
  Loader,
  User,
  Calendar,
  Monitor,
  AlignLeft,
  Users,
  ArrowLeft,
} from 'lucide-react';

import ProjectStatusBadge from '../components/ProjectStatusBadge';
import InfoItem from '../components/InfoItem';
import UserAvatar from '../components/UserAvatar';
import TrackHoursButton from '../components/TrackHoursButton';
import ProjectTrackHoursModal from '../../tracker/components/ProjectTrackHoursModal';
import { TOAST_MESSAGES } from '@/shared/config/toast-messages';

const ProjectDetailsPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [trackModalOpen, setTrackModalOpen] = useState(false);

  const {
    data: project,
    isLoading,
    isError,
  } = useQuery<Project>({
    queryKey: ['project', id],
    queryFn: () => projectsApi.getProjectById(id!),
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="p-6 flex flex-col gap-6 ">
        <Skeleton className="h-6 w-32" />
        <div className="flex gap-6">
          <Skeleton className="h-64 w-72 rounded-xl" />
          <Skeleton className="h-64 flex-1 rounded-xl" />
        </div>
      </div>
    );
  }

  if (isError || !project) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-4">
        <p className="text-gray-500">Failed to load project details</p>
        <button
          onClick={() => navigate(ROUTES.PROJECTS)}
          className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700"
        >
          <ArrowLeft className="w-4 h-4" /> Back to projects
        </button>
      </div>
    );
  }

  return (
    <div className="p-6 pt-12 flex flex-col gap-6 max-w-6xl mx-auto max-w-[1250px] w-full">
      <button
        onClick={() => navigate(ROUTES.PROJECTS)}
        className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 transition-colors w-fit cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to projects
      </button>

      <div className="flex flex-col lg:flex-row gap-6 items-start max-w-[1100px]">
        <div className="max-w-[360px] shrink-0 bg-white rounded-xl border border-gray-200 p-5 flex flex-col gap-5">
          <div className="flex items-center gap-2 text-gray-700 font-semibold">
            <ClipboardList className="w-4 h-4" />
            <span>Project details</span>
          </div>

          <InfoItem
            icon={<Loader className="w-4 h-4 text-gray-400" />}
            label="Status"
            value={<ProjectStatusBadge status={project.status} />}
          />

          <InfoItem
            icon={<User className="w-4 h-4 text-gray-400" />}
            label="PM"
            value={
              project.projectManager ? (
                <div className="flex items-center gap-3 text-xs">
                  <UserAvatar
                    avatarUrl={project.projectManager.avatarUrl}
                    name={project.projectManager.realName}
                  />
                  <span className="text-xs sm:text-sm font-medium text-gray-800">
                    {project.projectManager.realName}
                  </span>
                </div>
              ) : (
                '—'
              )
            }
          />

          <InfoItem
            icon={<Calendar className="w-4 h-4 text-gray-400" />}
            label="Start Date"
            value={
              project.startDate
                ? new Date(project.startDate).toLocaleDateString('uk-UA', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })
                : '—'
            }
          />

          <InfoItem
            icon={<Monitor className="w-4 h-4 text-gray-400" />}
            label="Domain"
            value={project.domain ?? '—'}
          />
        </div>

        <div className="flex-1 flex flex-col gap-4">
          <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-gray-900 flex items-center justify-center text-2xl shrink-0">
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
              <div className="flex flex-col gap-1">
                <h1 className="text-sm sm:text-xl font-bold text-gray-900">{project.name}</h1>
                <ProjectStatusBadge status={project.status} />
              </div>
            </div>

            <TrackHoursButton status={project.status} onClick={() => setTrackModalOpen(true)} />
          </div>

          {project.description && (
            <div className="bg-white rounded-xl border border-gray-200 p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-gray-700 font-medium">
                <span>
                  <AlignLeft className="w-4 h-4" />
                </span>
                <span>Project description</span>
              </div>
              <p className="text-sm text-gray-600 leading-relaxed">{project.description}</p>
            </div>
          )}

          <div className="bg-white rounded-xl border border-gray-200 p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-gray-700 font-medium">
              <span>
                <Users className="w-4 h-4" />
              </span>
              <span>Related employees</span>
            </div>
            <div className="flex flex-col gap-3">
              {project.users.map(({ user, position }) => (
                <div key={user.id} className="flex items-center gap-3">
                  <UserAvatar
                    avatarUrl={user.avatarUrl}
                    name={user.realName}
                    size={8}
                    fallbackBg="bg-gray-100"
                    fallbackTextColor="text-gray-600"
                  />
                  <div className="flex flex-col">
                    <p className="text-sm font-medium text-gray-800">{user.realName}</p>
                    <p className="text-xs text-gray-500">{position}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <ProjectTrackHoursModal
        key={String(trackModalOpen)}
        open={trackModalOpen}
        projectId={project.id}
        projectName={project.name}
        onClose={() => setTrackModalOpen(false)}
        onSaveSuccess={() => {
          setTrackModalOpen(false);
          toast(TOAST_MESSAGES.TRACKER.ENTRY_CREATED);
        }}
      />
    </div>
  );
};

export default ProjectDetailsPage;
