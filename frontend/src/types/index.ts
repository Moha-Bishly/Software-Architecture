// Shared type definitions — mirror the backend Pydantic response schemas.

export type Role = 'Admin' | 'PM' | 'TeamMember';

export type TaskStatus = 'ToDo' | 'InProgress' | 'Done';

export type InviteStatus = 'Pending' | 'Accepted' | 'Rejected' | 'Cancelled';

export type ProjectStatus = 'Active' | 'Archived';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  companyId: number | null;
  isActive: boolean;
}

export interface Project {
  id: number;
  name: string;
  description: string | null;
  pmId: number;
  companyId: number;
  status: ProjectStatus;
  createdAt: string;
}

export interface Task {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  projectId: number;
  assigneeId: number | null;
  companyId: number;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Invite {
  id: number;
  fromUserId: number;
  toUserId: number;
  companyId: number;
  projectId: number | null;
  role: Role;
  status: InviteStatus;
  sentAt: string;
  respondedAt: string | null;
}

export interface AuthResponse {
  token: string;
  userId: number;
  email: string;
  role: Role;
  companyId: number | null;
  name: string;
}

export interface UserSearchResponse {
  status: 'not_found' | 'available' | 'in_workspace' | 'unavailable';
  user?: { id: number; name: string; email: string; role?: Role };
}
