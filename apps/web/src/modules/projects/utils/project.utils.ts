import type { ProjectStatus } from '../types/projects.type';

export const getStatusColor = (status: ProjectStatus) => {
  switch (status) {
    case 'IN_PROGRESS':
      return 'bg-green-100 text-green-700';
    case 'COMPLETED':
      return 'bg-blue-100 text-blue-700';
    case 'NOT_STARTED':
      return 'bg-gray-100 text-gray-700';
    case 'PAUSED':
      return 'bg-orange-100 text-orange-700';
    case 'CANCELLED':
      return 'bg-red-100 text-red-700';
  }
};

export const getStatusLabel = (status: ProjectStatus) => {
  switch (status) {
    case 'IN_PROGRESS':
      return 'In Progress';
    case 'COMPLETED':
      return 'Completed';
    case 'NOT_STARTED':
      return 'Not Started';
    case 'PAUSED':
      return 'Paused';
    case 'CANCELLED':
      return 'Cancelled';
  }
};

export const getStatusDotColor = (status: ProjectStatus) => {
  switch (status) {
    case 'IN_PROGRESS':
      return 'bg-green-500';
    case 'COMPLETED':
      return 'bg-blue-500';
    case 'NOT_STARTED':
      return 'bg-gray-400';
    case 'PAUSED':
      return 'bg-orange-500';
    case 'CANCELLED':
      return 'bg-red-500';
  }
};
