import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, CheckSquare, ClipboardList, FolderOpen,
  Layers, Mail, MessageSquare, Sparkles, Zap,
} from 'lucide-react';
import { tmApi } from '@/api/tm';
import { useAuth } from '@/auth/AuthContext';
import { hueForName } from '@/components/Avatar';
import { ChatBox } from '@/components/ChatBox';
import { ErrorBanner } from '@/components/ErrorBanner';
import { StatCard } from '@/components/StatCard';
import { StatusChip } from '@/components/StatusChip';
import type { Invite, Project, Task, TaskPriority, TaskStatus } from '@/types';

const STATUS_CYCLE: Record<TaskStatus, TaskStatus> = {
  ToDo: 'InProgress',
  InProgress: 'Done',
  Done: 'ToDo',
};

const PRIORITY_STYLE: Record<TaskPriority, string> = {
  High:   'bg-rose-100 text-rose-700 border border-rose-200',
  Medium: 'bg-surface-100 text-ink-3 border border-surface-200',
  Low:    'bg-emerald-50 text-emerald-700 border border-emerald-200',
};

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
}

interface ActiveChat {
  projectId: number;
  taskTitle: string;
}

export function MemberDashboard() {
  const { user, refresh } = useAuth();
  const [tasks,    setTasks]    = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [invites,  setInvites]  = useState<Invite[]>([]);
  const [activeChat, setActiveChat] = useState<ActiveChat | null>(null);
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

  function openChat(task: Task) {
    if (activeChat?.projectId === task.projectId && activeChat?.taskTitle === task.title) {
      setActiveChat(null);
    } else {
      setActiveChat({ projectId: task.projectId, taskTitle: task.title });
    }
  }

  const todo       = tasks.filter((t) => t.status === 'ToDo');
  const inProgress = tasks.filter((t) => t.status === 'InProgress');
  const done       = tasks.filter((t) => t.status === 'Done');

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <header className="flex items-end justify-between gap-4">
        <div>
          {user && (
            <div className="mb-1 text-[12px] text-ink-3">
              Good {greeting()}, {(user.name || user.email).split(' ')[0]}
            </div>
          )}
          <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.025em] text-ink-1">
            You have{' '}
            <span className="font-serif italic font-normal">{todo.length + inProgress.length} tasks</span>{' '}
            in motion.
          </h1>
          <p className="mt-2 max-w-[640px] text-[14px] text-ink-3">
            Tap a status chip to advance it · Click the chat icon on any task to message your team.
          </p>
        </div>
      </header>

      <ErrorBanner message={err} />

      {/* Pending invites */}
      {invites.length > 0 && (
        <section
          className="card animate-fade-in"
          style={{
            background: 'linear-gradient(180deg, rgba(254,243,199,.5), white)',
            borderColor: 'rgb(254 215 170)',
          }}
        >
          <div className="mb-3 flex items-center gap-2">
            <Mail className="h-4 w-4 text-amber-600" />
            <h2 className="text-[13.5px] font-semibold text-ink-1">
              Pending invites
              <span className="ml-2 font-mono text-[11.5px] font-normal text-ink-3">· {invites.length}</span>
            </h2>
          </div>
          <div className="flex flex-col gap-2">
            {invites.map((inv, i) => {
              const h = hueForName(String(inv.companyId)) % 360;
              return (
                <div
                  key={inv.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-100 bg-white px-3.5 py-3 animate-slide-right"
                  style={{ animationDelay: `${0.1 + i * 0.07}s` }}
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-[10px] text-[14px] font-bold text-white shadow-inset-soft"
                      style={{
                        background: `linear-gradient(135deg, hsl(${h} 65% 55%), hsl(${(h + 50) % 360} 70% 45%))`,
                      }}
                    >
                      {inv.companyName[0]?.toUpperCase() ?? 'W'}
                    </span>
                    <div>
                      <div className="text-[13.5px] font-semibold text-ink-1">{inv.companyName}</div>
                      <div className="text-[11.5px] text-ink-3">
                        From <span className="font-medium text-ink-2">{inv.fromUserName}</span>
                        {' · '}Invited as{' '}
                        <span className="font-medium text-ink-2">
                          {inv.role === 'PM' ? 'Project Manager' : 'Team Member'}
                        </span>
                        {inv.projectName ? <> · {inv.projectName}</> : null}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => reject(inv.id)} className="btn-ghost px-3 py-1.5 text-xs">
                      Decline
                    </button>
                    <button type="button" onClick={() => accept(inv.id)} className="btn-primary px-3 py-1.5 text-xs">
                      Accept
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Overview stats */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5 animate-fade-in" style={{ animationDelay: '0.04s' }}>
        <StatCard label="Total Tasks"  value={tasks.length}     icon={ClipboardList} tint="brand"   />
        <StatCard label="To Do"        value={todo.length}      icon={Layers}        tint="amber"   />
        <StatCard label="In Progress"  value={inProgress.length} icon={Zap}          tint="blue"    />
        <StatCard label="Done"         value={done.length}      icon={CheckSquare}   tint="emerald" />
        <StatCard label="Projects"     value={projects.length}  icon={FolderOpen}    tint="violet"  />
      </div>

      {/* Assigned Tasks */}
      <section className="card animate-fade-in" style={{ animationDelay: '0.08s' }}>
        <div className="mb-4 flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-brand-500" />
          <h2 className="text-[13.5px] font-semibold text-ink-1">
            My Tasks
            <span className="ml-2 font-mono text-[11.5px] font-normal text-ink-3">· {tasks.length}</span>
          </h2>
        </div>

        {tasks.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <Sparkles className="h-5 w-5 text-brand-400" />
            <p className="text-[13px] font-medium text-ink-2">No tasks assigned yet.</p>
            <p className="text-[12px] text-ink-4">When a Project Manager assigns you a task it will appear here.</p>
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            {tasks.map((task, i) => {
              const project = projects.find((p) => p.id === task.projectId);
              const priority = (task.priority ?? 'Medium') as TaskPriority;
              const isChatOpen =
                activeChat?.projectId === task.projectId && activeChat?.taskTitle === task.title;

              return (
                <div key={task.id} className="animate-slide-up" style={{ animationDelay: `${i * 0.035}s` }}>
                  <div
                    className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 transition-colors ${
                      isChatOpen
                        ? 'border-brand-200 bg-brand-50/40'
                        : 'border-transparent hover:border-surface-200 hover:bg-surface-50'
                    }`}
                  >
                    {/* Title + project */}
                    <div className="min-w-0 flex-1">
                      <div className={`text-[13px] font-medium text-ink-1 ${task.status === 'Done' ? 'line-through opacity-60' : ''}`}>
                        {task.title}
                      </div>
                      {task.description && (
                        <div className="mt-0.5 text-[11.5px] text-ink-3 line-clamp-1">{task.description}</div>
                      )}
                      <div className="mt-0.5 text-[11px] text-ink-4">
                        {project?.name ?? '—'}
                      </div>
                    </div>

                    {/* Priority badge */}
                    <span
                      className={`hidden sm:inline-flex items-center rounded-md px-2 py-0.5 text-[10.5px] font-semibold shrink-0 ${PRIORITY_STYLE[priority]}`}
                    >
                      {priority === 'High' && <span className="mr-1">⚑</span>}
                      {priority}
                    </span>

                    {/* Status chip */}
                    <StatusChip status={task.status} onClick={() => cycleStatus(task.id, task.status)} />

                    {/* Chat button */}
                    <button
                      type="button"
                      title="Open project chat"
                      onClick={() => openChat(task)}
                      className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11.5px] font-medium transition-colors shrink-0 ${
                        isChatOpen
                          ? 'bg-brand-100 text-brand-700'
                          : 'text-ink-3 hover:bg-surface-100 hover:text-ink-1'
                      }`}
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Chat</span>
                    </button>
                  </div>

                  {/* Inline chat panel for this task */}
                  {isChatOpen && (
                    <div className="mt-1.5 mb-2 animate-slide-up">
                      <ChatBox
                        projectId={task.projectId}
                        title={`Chat — ${task.title}`}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Projects strip */}
      <section className="card animate-fade-in" style={{ animationDelay: '0.12s' }}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[13.5px] font-semibold text-ink-1">
            My Projects
            <span className="ml-2 font-mono text-[11.5px] font-normal text-ink-3">· {projects.length}</span>
          </h2>
        </div>
        {projects.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <FolderOpen className="h-6 w-6 text-surface-200" />
            <p className="text-[13px] font-medium text-ink-2">No projects yet</p>
            <p className="text-[12px] text-ink-4 max-w-[300px]">
              When a Project Manager adds you to a project, it will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))' }}>
            {projects.map((p, i) => {
              const h = hueForName(p.name) % 360;
              const projectTasks = tasks.filter((t) => t.projectId === p.id);
              const projectDone  = projectTasks.filter((t) => t.status === 'Done').length;
              return (
                <div
                  key={p.id}
                  className="card-hover flex flex-col gap-2 p-3.5 animate-fade-in"
                  style={{ animationDelay: `${0.15 + i * 0.06}s` }}
                >
                  <div className="flex items-start justify-between">
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-[12px] font-bold text-white shadow-inset-soft"
                      style={{
                        background: `linear-gradient(135deg, hsl(${h} 65% 55%), hsl(${(h + 50) % 360} 70% 45%))`,
                      }}
                    >
                      {p.name[0]?.toUpperCase()}
                    </span>
                    <span className="font-mono text-[10.5px] text-ink-4">#{p.id}</span>
                  </div>
                  <div className="text-[13px] font-semibold text-ink-1 line-clamp-1">{p.name}</div>
                  {projectTasks.length > 0 && (
                    <div className="text-[11px] text-ink-4">
                      {projectDone}/{projectTasks.length} tasks done
                    </div>
                  )}
                  <div className="flex items-center gap-3 mt-auto">
                    <Link
                      to={`/pm/projects/${p.id}`}
                      className="flex items-center gap-1 text-[11px] text-brand-600 hover:text-brand-700 font-medium transition-colors ml-auto"
                    >
                      View board <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
