import { request } from './client';
import type { Invite, Project, Task, TaskStatus } from '@/types';

export const tmApi = {
  myTasks: () => request<Task[]>('/my/tasks'),
  myProjects: () => request<Project[]>('/my/projects'),
  myInvites: () => request<Invite[]>('/invites/my'),

  updateStatus: (taskId: number, status: TaskStatus) =>
    request<Task>(`/tasks/${taskId}/status`, { method: 'PATCH', body: { status } }),

  acceptInvite: (id: number) =>
    request<Invite>(`/invites/${id}/accept`, { method: 'PATCH' }),
  rejectInvite: (id: number) =>
    request<Invite>(`/invites/${id}/reject`, { method: 'PATCH' }),
};
