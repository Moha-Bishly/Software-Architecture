import { useCallback, useEffect, useState } from 'react';
import { CheckSquare, FolderOpen, Mail, MessageSquare } from 'lucide-react';
import { tmApi } from '@/api/tm';
import { ChatBox } from '@/components/ChatBox';
import { ErrorBanner } from '@/components/ErrorBanner';
import type { Invite, Project, Task, TaskStatus } from '@/types';
import { useAuth } from '@/auth/AuthContext';

const STATUS_CYCLE: Record<TaskStatus, TaskStatus> = {
  ToDo: 'InProgress',
  InProgress: 'Done',
  Done: 'ToDo',
};

const STATUS_CLASS: Record<TaskStatus, string> = {
  ToDo: 'status-todo',
  InProgress: 'status-inprogress',
  Done: 'status-done',
};

const STATUS_LABEL: Record<TaskStatus, string> = {
  ToDo: 'To Do',
  InProgress: 'In Progress',
  Done: 'Done',
};

export function MemberDashboard() {
  const { refresh } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [chatProjectId, setChatProjectId] = useState<number | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [t, p, i] = await Promise.all([tmApi.myTasks(), tmApi.myProjects(), tmApi.myInvites()]);
      setTasks(t); setProjects(p); setInvites(i);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load');
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function cycleStatus(taskId: number, current: TaskStatus) {
    try { await tmApi.updateStatus(taskId, STATUS_CYCLE[current]); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Status update failed'); }
  }

  async function accept(id: number) {
    try { await tmApi.acceptInvite(id); await refresh(); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Accept failed'); }
  }

  async function reject(id: number) {
    try { await tmApi.rejectInvite(id); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Reject failed'); }
  }

  return (
    <div className="space-y-6 page-enter">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Work</h1>
        <p className="mt-1 text-sm text-slate-500">Your assigned tasks, projects, and pending invites.</p>
      </div>

      <ErrorBanner message={err} />

      {/* Invites */}
      {invites.length > 0 && (
        <section className="card border-amber-200 bg-amber-50/30 space-y-3 animate-fade-in">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-amber-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Pending invites{' '}
              <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">
                {invites.length}
              </span>
            </h2>
          </div>
          <div className="space-y-2">
            {invites.map((i) => (
              <div key={i.id} className="flex items-center justify-between gap-3 rounded-lg bg-white border border-amber-100 px-4 py-3">
                <div className="text-sm">
                  <p className="font-medium text-slate-900">Workspace #{i.companyId}</p>
                  <p className="text-xs text-slate-500">
                    Role: <span className="font-medium">{i.role}</span>
                    {i.projectId && <> · Project #{i.projectId}</>}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <button className="btn-primary text-xs py-1 px-3" onClick={() => accept(i.id)}>Accept</button>
                  <button className="btn-ghost text-xs py-1 px-3" onClick={() => reject(i.id)}>Reject</button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Projects */}
      <section className="card space-y-3">
        <div className="flex items-center gap-2">
          <FolderOpen className="h-4 w-4 text-brand-500" />
          <h2 className="text-sm font-semibold text-slate-900">My Projects</h2>
        </div>
        {projects.length === 0 ? (
          <div className="py-8 text-center">
            <FolderOpen className="mx-auto h-8 w-8 text-slate-200 mb-2" />
            <p className="text-sm text-slate-400">No projects yet.</p>
          </div>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2">
            {projects.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3 hover:bg-slate-50 transition-colors">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{p.name}</p>
                  <p className="text-xs text-slate-400 truncate">{p.description || '—'}</p>
                </div>
                <button
                  type="button"
                  className={`btn-icon shrink-0 ${chatProjectId === p.id ? 'text-brand-600 bg-brand-50' : ''}`}
                  onClick={() => setChatProjectId(chatProjectId === p.id ? null : p.id)}
                  title="Open chat"
                >
                  <MessageSquare className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {chatProjectId !== null && (
        <ChatBox
          projectId={chatProjectId}
          title={`Chat — ${projects.find((p) => p.id === chatProjectId)?.name ?? `Project #${chatProjectId}`}`}
        />
      )}

      {/* Tasks */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 px-1">
          <CheckSquare className="h-4 w-4 text-emerald-500" />
          <h2 className="text-sm font-semibold text-slate-900">My Tasks</h2>
          <span className="text-xs text-slate-400">· click status chip to advance</span>
        </div>
        {tasks.length === 0 ? (
          <div className="card py-10 text-center">
            <CheckSquare className="mx-auto h-8 w-8 text-slate-200 mb-2" />
            <p className="text-sm text-slate-400">No tasks assigned to you yet.</p>
          </div>
        ) : (
          <div className="card overflow-hidden p-0">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Project</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id}>
                    <td>
                      <p className="font-medium text-slate-900">{t.title}</p>
                      {t.description && <p className="text-xs text-slate-400 mt-0.5">{t.description}</p>}
                    </td>
                    <td className="text-slate-500 text-xs">#{t.projectId}</td>
                    <td>
                      <button
                        type="button"
                        className={`${STATUS_CLASS[t.status]} cursor-pointer hover:opacity-75 transition-opacity`}
                        title="Click to advance status"
                        onClick={() => cycleStatus(t.id, t.status)}
                      >
                        {STATUS_LABEL[t.status]}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
