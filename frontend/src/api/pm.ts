import { request } from './client';
import type { Invite, Project, Task, User, UserSearchResponse } from '@/types';

export const pmApi = {
  listProjects: () => request<Project[]>('/projects'),
  getProject: (id: number) => request<Project>(`/projects/${id}`),
  createProject: (name: string, description: string | null) =>
    request<Project>('/projects', { method: 'POST', body: { name, description } }),

  listProjectTasks: (projectId: number) =>
    request<Task[]>(`/projects/${projectId}/tasks`),
  createTask: (
    projectId: number,
    title: string,
    description: string | null,
    assigneeId: number | null,
    dueDate: string | null,
    priority: string = 'Medium'
  ) =>
    request<Task>(`/projects/${projectId}/tasks`, {
      method: 'POST',
      body: { title, description, assigneeId, dueDate, priority },
    }),

  updateTask: (
    taskId: number,
    patch: {
      title?: string;
      description?: string | null;
      status?: 'ToDo' | 'InProgress' | 'Done';
      assigneeId?: number | null;
      dueDate?: string | null;
      priority?: string;
    }
  ) => request<Task>(`/tasks/${taskId}`, { method: 'PATCH', body: patch }),

  deleteTask: (taskId: number) =>
    request<void>(`/tasks/${taskId}`, { method: 'DELETE' }),

  listMembers: (projectId: number) =>
    request<User[]>(`/projects/${projectId}/members`),
  listTeamMembers: () => request<User[]>('/users/team-members'),

  removeMember: (projectId: number, userId: number) =>
    request<void>(`/projects/${projectId}/members/${userId}`, { method: 'DELETE' }),

  searchUser: (email: string) =>
    request<UserSearchResponse>('/users/search', { query: { email } }),

  sendInvite: (email: string, projectId: number) =>
    request<Invite>('/pm/invites', { method: 'POST', body: { email, projectId } }),

  cancelInvite: (id: number) =>
    request<Invite>(`/pm/invites/${id}`, { method: 'DELETE' }),

  progress: (projectId: number) =>
    request<{
      projectId: number;
      total: number;
      done: number;
      inProgress: number;
      completion: number;
    }>(`/projects/${projectId}/progress`),
};
