import { request } from './client';

export interface Profile {
  id: number;
  name: string;
  surname: string | null;
  email: string;
  role: string;
  companyId: number | null;
  avatar: string | null;
  isActive: boolean;
  createdAt: string;
}

export const profileApi = {
  get: () => request<Profile>('/profile'),
  update: (patch: { name?: string; surname?: string; avatar?: string | null }) =>
    request<Profile>('/profile', { method: 'PATCH', body: patch }),
};
