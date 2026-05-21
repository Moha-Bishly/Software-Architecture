import { DragEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ChevronLeft, Columns3, LayoutList, Plus, X,
} from 'lucide-react';
import { pmApi } from '@/api/pm';
import { useAuth } from '@/auth/AuthContext';
import { Avatar } from '@/components/Avatar';
import { ChatBox } from '@/components/ChatBox';
import { CompletionRing } from '@/components/CompletionRing';
import { ErrorBanner } from '@/components/ErrorBanner';
import type { Project, Task, TaskPriority, TaskStatus, User } from '@/types';

const STATUS_ORDER: TaskStatus[] = ['ToDo', 'InProgress', 'Done'];
const STATUS_LABEL: Record<TaskStatus, string> = {
  ToDo: 'TO DO',
  InProgress: 'IN PROGRESS',
  Done: 'DONE',
};
const COL_DOT: Record<TaskStatus, string> = {
  ToDo:       'bg-ink-4',
  InProgress: 'bg-blue-500',
  Done:       'bg-emerald-500',
};
const COL_TINT: Record<TaskStatus, string> = {
  ToDo:       'bg-surface-50',
  InProgress: 'bg-blue-50/50',
  Done:       'bg-emerald-50/50',
};
const PRIORITY_STYLE: Record<TaskPriority, string> = {
  High:   'bg-rose-100 text-rose-700 border border-rose-200',
  Medium: 'bg-surface-100 text-ink-3 border border-surface-200',
  Low:    'bg-emerald-50 text-emerald-700 border border-emerald-200',
};

export function ProjectDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const projectId = Number(id);

  const [project,     setProject]     = useState<Project | null>(null);
  const [tasks,       setTasks]       = useState<Task[]>([]);
  const [members,     setMembers]     = useState<User[]>([]);
  const [allTMs,      setAllTMs]      = useState<User[]>([]);
  const [progress,    setProgress]    = useState<{ completion: number; done: number; total: number } | null>(null);
  const [err,         setErr]         = useState<string | null>(null);
  const [view,        setView]        = useState<'list' | 'board'>('board');

  const [inlineCol,   setInlineCol]   = useState<TaskStatus | null>(null);
  const [dragId,      setDragId]      = useState<number | null>(null);
  const [overCol,     setOverCol]     = useState<TaskStatus | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteMsg,   setInviteMsg]   = useState<string | null>(null);

  // new task quick-add
  const [newTitle,    setNewTitle]    = useState('');
  const [newAssignee, setNewAssignee] = useState('');
  const [newPriority, setNewPriority] = useState<TaskPriority>('Medium');
  const [showNewTask, setShowNewTask] = useState(false);

  const load = useCallback(async () => {
    try {
      const [p, t, m, pr] = await Promise.all([
        pmApi.getProject(projectId),
        pmApi.listProjectTasks(projectId),
        pmApi.listMembers(projectId),
        pmApi.progress(projectId),
      ]);
      setProject(p); setTasks(t); setMembers(m); setProgress(pr);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load project');
      return;
    }

    // Fetch assignable team members separately — a failure here should not
    // block the page. TeamMembers cannot assign tasks so an empty list is safe.
    try {
      const tms = await pmApi.listTeamMembers();
      setAllTMs(tms);
    } catch {
      setAllTMs([]);
    }
  }, [projectId]);

  useEffect(() => { void load(); }, [load]);

  async function setStatus(taskId: number, status: TaskStatus) {
    try { await pmApi.updateTask(taskId, { status }); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Update failed'); }
  }

  async function addInline(status: TaskStatus, title: string) {
    if (!title.trim()) return;
    try {
      await pmApi.createTask(projectId, title.trim(), null, null, null, 'Medium');
      if (status !== 'ToDo') {
        const fresh = await pmApi.listProjectTasks(projectId);
        const newest = fresh.sort((a, b) => b.id - a.id)[0];
        if (newest) await pmApi.updateTask(newest.id, { status });
      }
      setInlineCol(null);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Create failed');
    }
  }

  async function createTask(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      await pmApi.createTask(
        projectId, newTitle, null,
        newAssignee ? Number(newAssignee) : null, null, newPriority
      );
      setNewTitle(''); setNewAssignee(''); setNewPriority('Medium');
      setShowNewTask(false);
      await load();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Task create failed');
    }
  }

  async function assignTask(taskId: number, assigneeId: number | null) {
    try { await pmApi.updateTask(taskId, { assigneeId }); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Assign failed'); }
  }

  async function delTask(taskId: number) {
    if (!confirm('Delete this task?')) return;
    try { await pmApi.deleteTask(taskId); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Delete failed'); }
  }

  async function searchAndInvite(e: FormEvent) {
    e.preventDefault();
    setErr(null); setInviteMsg(null);
    try {
      const r = await pmApi.searchUser(inviteEmail);
      if (r.status === 'available' && r.user) {
        await pmApi.sendInvite(r.user.email, projectId);
        setInviteMsg(`Invite sent to ${r.user.name}.`);
        setInviteEmail('');
        await load();
      } else if (r.status === 'not_found')    setInviteMsg('No user with that email.');
      else if (r.status === 'in_workspace')   setInviteMsg('Already in workspace.');
      else setInviteMsg('User unavailable.');
    } catch (e) { setErr(e instanceof Error ? e.message : 'Invite failed'); }
  }

  async function removeMember(userId: number) {
    if (!confirm('Remove this member?')) return;
    try { await pmApi.removeMember(projectId, userId); await load(); }
    catch (e) { setErr(e instanceof Error ? e.message : 'Remove failed'); }
  }

  const isAdminOrPM = user?.role === 'Admin' || user?.role === 'PM';
  const backTo = user?.role === 'Admin' ? '/admin/dashboard?tab=projects' : '/pm/dashboard';
  // Assignable team members: all company TMs, excluding the current user if they are a PM
  const assignableTMs = allTMs.filter((m) => m.id !== user?.userId);

  if (!project) {
    return (
      <div className="animate-fade-in space-y-4">
        <ErrorBanner message={err} />
        <p className="text-sm text-ink-3">Loading project…</p>
      </div>
    );
  }

  const pct = progress ? Math.round((progress.completion ?? 0) * 100) : 0;

  return (
    <div className="flex flex-col gap-5 animate-fade-in">
      {/* Breadcrumb */}
      <Link to={backTo} className="inline-flex items-center gap-1 text-[12px] text-ink-3 hover:text-ink-1 transition-colors self-start">
        <ChevronLeft className="h-3.5 w-3.5" /> All projects
      </Link>

      {/* Header */}
      <header className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-1.5 flex items-center gap-2.5">
            <span className={project.status === 'Active' ? 'chip-done badge-dot' : 'chip-todo badge-dot'}>
              {project.status}
            </span>
            <span className="font-mono text-[11px] text-ink-4">PROJ-{project.id}</span>
          </div>
          <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.025em] text-ink-1">{project.name}</h1>
          <p className="mt-1.5 max-w-[720px] text-[14px] text-ink-3">{project.description || 'No description.'}</p>
        </div>
        {progress && (
          <div className="flex items-center gap-3 shrink-0">
            <CompletionRing percent={pct} size={68} strokeWidth={7} label={`${pct}%`} />
            <div>
              <div className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-ink-3">Progress</div>
              <div className="text-[14px] font-semibold text-ink-1">{progress.done} / {progress.total} tasks done</div>
            </div>
          </div>
        )}
      </header>

      <ErrorBanner message={err} />

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          {members.slice(0, 5).map((m, i) => (
            <span key={m.id} style={{ marginLeft: i === 0 ? 0 : -10, zIndex: 10 - i }} className="relative">
              <Avatar name={m.name} size={30} className="ring-[2.5px] ring-surface-50" />
            </span>
          ))}
          {members.length > 5 && (
            <span className="relative z-0 flex h-[30px] w-[30px] items-center justify-center rounded-full bg-surface-100 text-[10.5px] font-semibold text-ink-3 ring-[2.5px] ring-surface-50" style={{ marginLeft: -10 }}>
              +{members.length - 5}
            </span>
          )}
          <span className="text-[12.5px] text-ink-3 ml-1">{members.length} members</span>
        </div>
        <div className="flex items-center gap-2">
          <ViewToggle value={view} onChange={setView} />
          {isAdminOrPM && (
            <button type="button" className="btn-primary" onClick={() => setShowNewTask((s) => !s)}>
              <Plus className="h-4 w-4" /> New task
            </button>
          )}
        </div>
      </div>

      {/* Quick-add task form */}
      {showNewTask && (
        <form onSubmit={createTask} className="card animate-slide-up border-brand-200 bg-brand-50/30 flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[200px]">
            <label className="label">Title *</label>
            <input className="input" placeholder="Task title" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} required autoFocus />
          </div>
          <div>
            <label className="label">Assignee</label>
            <select className="input" title="Assign to" value={newAssignee} onChange={(e) => setNewAssignee(e.target.value)}>
              <option value="">Unassigned</option>
              {assignableTMs.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Priority</label>
            <select className="input" title="Priority" value={newPriority} onChange={(e) => setNewPriority(e.target.value as TaskPriority)}>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">Add task</button>
            <button type="button" className="btn-ghost" onClick={() => setShowNewTask(false)}>Cancel</button>
          </div>
        </form>
      )}

      <div className="grid gap-5 lg:grid-cols-[1fr,300px]">
        {/* Board / List */}
        <div>
          {view === 'board' ? (
            <div className="grid grid-cols-3 gap-3.5">
              {STATUS_ORDER.map((status, ci) => {
                const colTasks = tasks.filter((t) => t.status === status);
                const isOver = overCol === status;
                return (
                  <div
                    key={status}
                    className={`rounded-2xl p-1 transition-colors duration-200 ${isOver ? 'bg-brand-50' : 'bg-transparent'}`}
                    style={{ boxShadow: isOver ? 'inset 0 0 0 1px #5346f5' : undefined }}
                    onDragOver={(e: DragEvent<HTMLDivElement>) => { e.preventDefault(); setOverCol(status); }}
                    onDragLeave={() => setOverCol((c) => (c === status ? null : c))}
                    onDrop={(e: DragEvent<HTMLDivElement>) => {
                      e.preventDefault();
                      const tid = Number(e.dataTransfer.getData('text/task-id'));
                      if (tid) void setStatus(tid, status);
                      setOverCol(null); setDragId(null);
                    }}
                  >
                    <div
                      className={`flex flex-col gap-2.5 rounded-xl p-3 min-h-[220px] ${COL_TINT[status]} animate-fade-in`}
                      style={{ animationDelay: `${ci * 0.06}s` }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`h-2 w-2 rounded-full ${COL_DOT[status]}`} />
                          <span className="text-[11px] font-semibold uppercase tracking-[0.07em] text-ink-2">{STATUS_LABEL[status]}</span>
                          <span className="font-mono text-[11px] text-ink-4">{colTasks.length}</span>
                        </div>
                        {isAdminOrPM && (
                          <button type="button" title="Add task" onClick={() => setInlineCol(inlineCol === status ? null : status)} className="btn-icon h-6 w-6">
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {inlineCol === status && (
                        <InlineCreate onAdd={(t) => addInline(status, t)} onCancel={() => setInlineCol(null)} />
                      )}

                      <div className="flex flex-col gap-2">
                        {colTasks.map((t, ti) => (
                          <TaskCard
                            key={t.id}
                            task={t}
                            teamMembers={assignableTMs}
                            dragging={dragId === t.id}
                            canEdit={isAdminOrPM}
                            onDragStart={(e) => { setDragId(t.id); e.dataTransfer.setData('text/task-id', String(t.id)); e.dataTransfer.effectAllowed = 'move'; }}
                            onDragEnd={() => { setDragId(null); setOverCol(null); }}
                            onDelete={() => delTask(t.id)}
                            onAssigneeChange={(id) => assignTask(t.id, id)}
                            delay={0.1 + ti * 0.04}
                          />
                        ))}
                        {colTasks.length === 0 && inlineCol !== status && (
                          <div className="rounded-lg border border-dashed border-surface-200 py-4 text-center text-[11.5px] text-ink-4">
                            Drop tasks here
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <ListView tasks={tasks} teamMembers={assignableTMs} onStatus={setStatus} onDelete={delTask} onAssigneeChange={assignTask} canEdit={isAdminOrPM} />
          )}
        </div>

        {/* Right sidebar */}
        <aside className="flex flex-col gap-4">
          {/* Members panel */}
          <div className="card animate-fade-in">
            <div className="mb-3">
              <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-ink-2">
                Members <span className="font-normal text-ink-4">· {members.length}</span>
              </h3>
            </div>

            {/* Invite input */}
            {isAdminOrPM && (
              <form onSubmit={searchAndInvite} className="mb-3">
                <input
                  type="email"
                  className="input text-[12.5px]"
                  placeholder="Invite by email…"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                />
                {inviteMsg && <p className="mt-1.5 text-[11px] text-ink-3">{inviteMsg}</p>}
              </form>
            )}

            <ul className="flex flex-col gap-0.5">
              {members.map((m) => {
                const isPM = m.id === project.pmId;
                return (
                  <li key={m.id} className="flex items-center gap-2.5 rounded-lg px-2 py-2 transition-colors hover:bg-surface-50">
                    <Avatar name={m.name} size={28} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12.5px] font-medium text-ink-1">{m.name}</div>
                      <div className="text-[10.5px] text-ink-4">{isPM ? 'Project Manager' : 'Team Member'}</div>
                    </div>
                    {isPM ? (
                      <span className="chip-brand text-[10px] px-1.5 py-0.5">PM</span>
                    ) : isAdminOrPM ? (
                      <button type="button" title="Remove member" onClick={() => removeMember(m.id)} className="btn-icon h-5 w-5 opacity-30 hover:opacity-100 hover:bg-rose-50 hover:text-rose-500">
                        <X className="h-3 w-3" />
                      </button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Project chat */}
          <ChatBox projectId={projectId} title="Project chat" />
        </aside>
      </div>
    </div>
  );
}

/* ─── Sub-components ─────────────────────────────────────── */

function ViewToggle({ value, onChange }: { value: 'list' | 'board'; onChange: (v: 'list' | 'board') => void }) {
  return (
    <div className="inline-flex rounded-lg border border-surface-200 bg-surface-50 p-0.5">
      {([['board', 'Board', Columns3], ['list', 'List', LayoutList]] as const).map(([k, label, Icon]) => {
        const active = value === k;
        return (
          <button key={k} type="button" onClick={() => onChange(k)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[12px] font-medium transition-all ${active ? 'bg-white text-ink-1 shadow-card' : 'text-ink-3 hover:text-ink-1'}`}
          >
            <Icon className="h-3.5 w-3.5" />{label}
          </button>
        );
      })}
    </div>
  );
}

function InlineCreate({ onAdd, onCancel }: { onAdd: (t: string) => void; onCancel: () => void }) {
  const [v, setV] = useState('');
  return (
    <form onSubmit={(e) => { e.preventDefault(); onAdd(v); }}
      className="flex flex-col gap-1.5 rounded-lg border border-brand-500 bg-white p-2 animate-slide-up"
      style={{ boxShadow: '0 0 0 4px rgba(83,70,245,.12)' }}
    >
      <input autoFocus value={v} onChange={(e) => setV(e.target.value)} placeholder="What needs doing?" className="border-0 px-2 py-1 text-[12.5px] outline-none placeholder:text-ink-4" />
      <div className="flex justify-end gap-1.5">
        <button type="button" onClick={onCancel} className="btn-ghost px-2.5 py-1 text-[11.5px]">Cancel</button>
        <button type="submit" className="btn-primary px-2.5 py-1 text-[11.5px]">Add</button>
      </div>
    </form>
  );
}

interface CardProps {
  task: Task;
  teamMembers: User[];
  dragging: boolean;
  canEdit: boolean;
  onDragStart: (e: DragEvent<HTMLDivElement>) => void;
  onDragEnd: () => void;
  onDelete: () => void;
  onAssigneeChange: (assigneeId: number | null) => void;
  delay?: number;
}

function TaskCard({ task, teamMembers, dragging, canEdit, onDragStart, onDragEnd, onDelete, onAssigneeChange, delay = 0 }: CardProps) {
  const assignee = task.assigneeId ? teamMembers.find((m) => m.id === task.assigneeId) : null;
  const priority = (task.priority ?? 'Medium') as TaskPriority;

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={`group cursor-grab rounded-xl border border-surface-200 bg-white p-3 shadow-card transition-all duration-200 hover:-translate-y-px hover:shadow-card-hover active:cursor-grabbing animate-slide-up ${dragging ? 'opacity-30 scale-[.97]' : ''}`}
      style={{ animationDelay: `${delay}s` }}
    >
      <div className="flex items-start justify-between gap-2">
        <p className="text-[13px] font-medium leading-snug text-ink-1">{task.title}</p>
        {canEdit && (
          <button
            type="button"
            title="Delete task"
            onClick={onDelete}
            className="btn-icon h-5 w-5 opacity-0 transition-opacity group-hover:opacity-60 hover:!opacity-100 hover:text-rose-500 shrink-0"
          >
            <X className="h-3 w-3" />
          </button>
        )}
      </div>
      {task.description && (
        <p className="mt-1.5 text-[11.5px] leading-snug text-ink-3 line-clamp-2">{task.description}</p>
      )}
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${PRIORITY_STYLE[priority]}`}>
          {priority === 'High' && <span className="mr-1 text-rose-500">⚑</span>}
          {priority}
        </span>
        {canEdit ? (
          <select
            title="Assignee"
            className="max-w-[120px] rounded-lg border border-surface-200 bg-surface-50 px-1.5 py-0.5 text-[11px] text-ink-2 focus:outline-none focus:ring-1 focus:ring-brand-400"
            value={task.assigneeId ?? ''}
            onChange={(e) => onAssigneeChange(e.target.value ? Number(e.target.value) : null)}
            onClick={(e) => e.stopPropagation()}
          >
            <option value="">Unassigned</option>
            {teamMembers.map((m) => (
              <option key={m.id} value={m.id}>{m.name.split(' ')[0]}</option>
            ))}
          </select>
        ) : assignee ? (
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] text-ink-3">{assignee.name.split(' ')[0]}</span>
            <Avatar name={assignee.name} size={20} />
          </div>
        ) : (
          <span className="text-[11px] text-ink-4">Unassigned</span>
        )}
      </div>
    </div>
  );
}

function ListView({ tasks, teamMembers, onStatus, onDelete, onAssigneeChange, canEdit }: {
  tasks: Task[];
  teamMembers: User[];
  onStatus: (id: number, s: TaskStatus) => void;
  onDelete: (id: number) => void;
  onAssigneeChange: (taskId: number, assigneeId: number | null) => void;
  canEdit: boolean;
}) {
  return (
    <div className="card overflow-hidden p-0">
      <table className="table-base">
        <thead>
          <tr>
            <th>Title</th>
            <th>Assignee</th>
            <th>Priority</th>
            <th>Status</th>
            {canEdit && <th className="text-right">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {tasks.length === 0 ? (
            <tr><td colSpan={canEdit ? 5 : 4} className="py-8 text-center text-sm text-ink-4">No tasks yet.</td></tr>
          ) : tasks.map((t, i) => {
            const assignee = t.assigneeId ? teamMembers.find((m) => m.id === t.assigneeId) : null;
            const priority = (t.priority ?? 'Medium') as TaskPriority;
            return (
              <tr key={t.id} className="animate-slide-up" style={{ animationDelay: `${i * 0.03}s` }}>
                <td>
                  <p className="text-[13px] font-medium text-ink-1">{t.title}</p>
                  {t.description && <p className="mt-0.5 text-[11.5px] text-ink-3">{t.description}</p>}
                </td>
                <td>
                  {canEdit ? (
                    <select
                      title="Assignee"
                      className="input w-auto"
                      value={t.assigneeId ?? ''}
                      onChange={(e) => onAssigneeChange(t.id, e.target.value ? Number(e.target.value) : null)}
                    >
                      <option value="">Unassigned</option>
                      {teamMembers.map((m) => (
                        <option key={m.id} value={m.id}>{m.name}</option>
                      ))}
                    </select>
                  ) : assignee ? (
                    <div className="flex items-center gap-2">
                      <Avatar name={assignee.name} size={22} />
                      <span className="text-[12.5px] text-ink-2">{assignee.name}</span>
                    </div>
                  ) : <span className="text-ink-4">—</span>}
                </td>
                <td>
                  <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10.5px] font-semibold ${PRIORITY_STYLE[priority]}`}>
                    {priority}
                  </span>
                </td>
                <td>
                  {canEdit ? (
                    <select title="Task status" className="input w-auto" value={t.status} onChange={(e) => onStatus(t.id, e.target.value as TaskStatus)}>
                      <option value="ToDo">To Do</option>
                      <option value="InProgress">In Progress</option>
                      <option value="Done">Done</option>
                    </select>
                  ) : (
                    <span className="text-[12px] text-ink-2">{t.status}</span>
                  )}
                </td>
                {canEdit && (
                  <td className="text-right">
                    <button type="button" title="Delete task" onClick={() => onDelete(t.id)} className="btn-icon hover:bg-rose-50 hover:text-rose-500">
                      <X className="h-4 w-4" />
                    </button>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
