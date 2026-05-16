import { request } from './client';

export interface ChatMessage {
  id: number;
  projectId: number;
  senderId: number;
  senderName: string;
  senderSurname: string | null;
  senderAvatar: string | null;
  senderRole: string;
  content: string;
  createdAt: string;
}

export const chatApi = {
  list: (projectId: number, opts?: { limit?: number; beforeId?: number }) => {
    const query: Record<string, string | number | undefined> = {};
    if (opts?.limit) query['limit'] = opts.limit;
    if (opts?.beforeId) query['before_id'] = opts.beforeId;
    return request<ChatMessage[]>(`/projects/${projectId}/chat`, { query });
  },
  send: (projectId: number, content: string) =>
    request<ChatMessage>(`/projects/${projectId}/chat`, {
      method: 'POST',
      body: { content },
    }),
};
