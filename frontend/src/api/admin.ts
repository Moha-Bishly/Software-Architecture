import { request } from './client';
import type { Invite, Project, User, UserSearchResponse, Role } from '@/types';

export const adminApi = {
  listUsers: () => request<User[]>('/admin/users'),
  searchUser: (email: string) =>
    request<UserSearchResponse>('/admin/users/search', { query: { email } }),
  changeRole: (userId: number, role: Role) =>
    request<User>(`/admin/users/${userId}/role`, { method: 'PATCH', body: { role } }),
  deactivateUser: (userId: number) =>
    request<User>(`/admin/users/${userId}/deactivate`, { method: 'PATCH' }),
  removeUser: (userId: number) =>
    request<void>(`/admin/users/${userId}`, { method: 'DELETE' }),

  listProjects: () => request<Project[]>('/admin/projects'),
  createProject: (name: string, description: string | null, pmId: number) =>
    request<Project>('/admin/projects', {
      method: 'POST',
      body: { name, description, pmId },
    }),
  deleteProject: (id: number) =>
    request<void>(`/admin/projects/${id}`, { method: 'DELETE' }),
  archiveProject: (id: number) =>
    request<Project>(`/admin/projects/${id}/archive`, { method: 'PATCH' }),
  reassignProject: (id: number, pmId: number) =>
    request<Project>(`/admin/projects/${id}/reassign`, {
      method: 'PATCH',
      body: { pmId },
    }),

  sendInvite: (email: string, role: Role, projectId: number | null) =>
    request<Invite>('/admin/invites', {
      method: 'POST',
      body: { email, role, projectId },
    }),
  listInvites: () => request<Invite[]>('/admin/invites'),
  cancelInvite: (id: number) =>
    request<Invite>(`/admin/invites/${id}`, { method: 'DELETE' }),

  activity: () =>
    request<Array<{
      type: string;
      actor: string;
      subject: string;
      detail: string;
      timeAgo: string;
    }>>('/admin/activity'),

  reports: () =>
    request<{
      companyId: number;
      activeProjects: number;
      openTasks: number;
      doneThisWeek: number;
      pendingInvites: number;
      doneTasks: number;
      tasks: number;
      completionRate: number;
    }>('/admin/reports'),
};
