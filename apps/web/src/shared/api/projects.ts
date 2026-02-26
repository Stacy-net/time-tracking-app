import { api } from './axios';
import { ROUTES } from '@/shared/config/routes';
import { API_ROUTES } from '@/shared/config/api-routes';

export const projectsApi = {
  getMyProjects: async () => {
    const { data } = await api.get(API_ROUTES.PROJECTS.MY);
    return data;
  },

  getProjectById: async (id: string) => {
    const { data } = await api.get(`${ROUTES.PROJECTS}/${id}`);
    return data;
  },
};
