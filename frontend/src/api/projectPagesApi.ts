import api, { expectArray } from './index';

export interface ProjectPage {
  _id: string;
  projectId: string;
  title: string;
  body: string;
  scope: string;
  outOfScope: string;
  position: number;
  updatedAt: string;
}

export interface ProjectPageInput {
  title: string;
  body: string;
  scope: string;
  outOfScope: string;
}

export const projectPagesApi = {
  list: (projectId: string) => api.get<ProjectPage[]>(`/projects/${projectId}/pages`).then((response) => expectArray<ProjectPage>(response.data)),
  create: (projectId: string, input: ProjectPageInput) => api.post<ProjectPage>(`/projects/${projectId}/pages`, input).then((response) => response.data),
  update: (projectId: string, pageId: string, input: ProjectPageInput) => api.patch<ProjectPage>(`/projects/${projectId}/pages/${pageId}`, input).then((response) => response.data),
  reorder: (projectId: string, ids: string[]) => api.patch<ProjectPage[]>(`/projects/${projectId}/pages/order`, { ids }).then((response) => expectArray<ProjectPage>(response.data)),
  remove: (projectId: string, pageId: string) => api.delete(`/projects/${projectId}/pages/${pageId}`),
};
