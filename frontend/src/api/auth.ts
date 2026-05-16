import { request } from './client';
import type { AuthResponse } from '@/types';

export const authApi = {
  login: (email: string, password: string) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: { email, password } }),
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>('/auth/register', {
      method: 'POST',
      body: { name, email, password },
    }),
  registerAdmin: (name: string, email: string, password: string, companyName: string) =>
    request<AuthResponse>('/auth/register-admin', {
      method: 'POST',
      body: { name, email, password, companyName },
    }),
  logout: () => request<void>('/auth/logout', { method: 'POST' }),
  me: () => request<AuthResponse>('/auth/me'),
};
