import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckSquare, FolderKanban, Mail, Plus, TrendingUp } from 'lucide-react';
import { adminApi } from '@/api/admin';
import { pmApi } from '@/api/pm';
import { useAuth } from '@/auth/AuthContext';
import { Avatar, hueForName } from '@/components/Avatar';
import { CompletionRing } from '@/components/CompletionRing';
import { CountUp } from '@/components/CountUp';
import { ErrorBanner } from '@/components/ErrorBanner';
import { SkeletonCard } from '@/components/Skeleton';
import { StatCard } from '@/components/StatCard';
import { UserManagement } from './UserManagement';
import { ProjectManagement } from './ProjectManagement';
import { InvitesPanel } from './InvitesPanel';
import type { Project } from '@/types';

type Tab = 'overview' | 'users' | 'projects' | 'invites';

type ActivityEvent = {
  type: string;
  actor: string;
  subject: string;
  detail: string;
  timeAgo: string;
};

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'morning' : h < 18 ? 'afternoon' : 'evening';
}

function activityText(e: ActivityEvent): { action: string; object: string } {
  switch (e.type) {
    case 'invite_sent':     return { action: 'invited',   object: `${e.subject} as ${e.detail}` };
    case 'invite_accepted': return { action: 'accepted',  object: `${e.subject} role` };
    case 'invite_rejected': return { action: 'declined',  object: `${e.subject} role` };
    case 'task_done':       return { action: 'completed', object: `${e.subject} · ${e.detail}` };
    case 'project_created': return { action: 'created project', object: e.subject };
    default:                return { action: e.type, object: e.subject };
  }
}

export function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = (searchParams.get('tab') ?? 'overview') as Tab;
  const { user } = useAuth();

  const [report, setReport] = useState<{
    activeProjects: number;
    openTasks: number;
    doneThisWeek: number;
    pendingInvites: number;
    doneTasks: number;
    tasks: number;
    completionRate: number;
  } | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectProgress, setProjectProgress] = useState<Record<number, { done: number; total: number }>>({});
  const [activity, setActivity] = useState<ActivityEvent[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [r, ps, act] = await Promise.all([
        adminApi.reports(),
        adminApi.listProjects(),
        adminApi.activity(),
      ]);
      setReport(r as typeof report);
      setProjects(ps);
      setActivity(act);
      const active = ps.filter((p) => p.status === 'Active');
      const progresses = await Promise.all(active.map((p) => pmApi.progress(p.id).catch(() => null)));
      const map: Record<number, { done: number; total: number }> = {};
      active.forEach((p, i) => {
        const pr = progresses[i];
        if (pr) map[p.id] = { done: pr.done, total: pr.total };
      });
      setProjectProgress(map);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load report');
    }
  }, []);

  useEffect(() => {
    if (tab === 'overview') void load();
  }, [tab, load]);

  const active = projects.filter((p) => p.status === 'Active');
  const overallDone = Object.values(projectProgress).reduce((s, v) => s + v.done, 0);
  const overallTotal = Object.values(projectProgress).reduce((s, v) => s + v.total, 0);
  const overallPct = overallTotal > 0 ? Math.round((overallDone / overallTotal) * 100) : 0;

  return (
    <div className="flex flex-col gap-6 animate-fade-in">
      <ErrorBanner message={err} />

      {tab === 'overview' && (
        <>
          <header className="flex items-end justify-between gap-4">
            <div>
              {user && (
                <div className="mb-1 text-[12px] text-ink-3">
                  Good {greeting()}, {(user.name || user.email).split(' ')[0]}
                </div>
              )}
              <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.025em] text-ink-1">
                {report === null ? 'Loading…' :
                  report.activeProjects === 0 ? 'No active projects yet.' :
                  report.activeProjects === 1 ? 'One project in motion.' :
                  `${report.activeProjects === 5 ? 'Five' : report.activeProjects} projects in motion.`}
              </h1>
              <p className="mt-1 text-[14px] text-ink-3">
                Here&apos;s what&apos;s moving today across your workspaces.
              </p>
            </div>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setSearchParams({ tab: 'projects' })}
            >
              <Plus className="h-4 w-4" /> New project
            </button>
          </header>

          {report === null ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[0,1,2,3].map((i) => <SkeletonCard key={i} />)}
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label="Active projects"
                  value={report.activeProjects}
                  icon={FolderKanban}
                  tint="brand"
                  trend="+1 this week"
                  trendUp
                  spark={fakeSpark(report.activeProjects, 15)}
                />
                <StatCard
                  label="Open tasks"
                  value={report.openTasks}
                  icon={CheckSquare}
                  tint="violet"
                  trend="-4 today"
                  trendUp={false}
                  spark={fakeSpark(report.openTasks, 15)}
                />
                <StatCard
                  label="Done this week"
                  value={report.doneThisWeek}
                  icon={TrendingUp}
                  tint="emerald"
                  trend="+62%"
                  trendUp
                  spark={fakeSpark(report.doneThisWeek, 15)}
                />
                <StatCard
                  label="Pending invites"
                  value={report.pendingInvites}
                  icon={Mail}
                  tint="brand"
                  trend="awaiting"
                  trendUp={false}
                  spark={fakeSpark(report.pendingInvites, 15)}
                />
              </div>

              <div className="grid gap-5 lg:grid-cols-[1fr,320px]">
                <div className="card animate-fade-in">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-[15px] font-semibold text-ink-1">Active projects</h2>
                      <p className="mt-0.5 text-[12px] text-ink-3">Click any to open the board.</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <CompletionRing percent={overallPct} size={56} strokeWidth={6} label={`${overallPct}%`} />
                      <div>
                        <div className="text-[10.5px] font-medium uppercase tracking-[0.06em] text-ink-3">Overall</div>
                        <div className="text-[13px] font-semibold text-ink-1">
                          <CountUp value={overallDone} /> / {overallTotal} tasks done
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col gap-2">
                    {active.length === 0 && (
                      <p className="py-6 text-center text-[13px] text-ink-4">No active projects.</p>
                    )}
                    {active.map((p) => {
                      const prog = projectProgress[p.id];
                      const done = prog?.done ?? 0;
                      const total = prog?.total ?? 0;
                      const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                      const h = hueForName(p.name) % 360;
                      return (
                        <Link
                          key={p.id}
                          to={`/pm/projects/${p.id}`}
                          className="flex items-center gap-4 rounded-xl border border-surface-100 bg-surface-50 px-4 py-3 transition-colors hover:bg-white hover:border-surface-200"
                        >
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[12px] font-bold text-white"
                            style={{ background: `linear-gradient(135deg, hsl(${h} 65% 55%), hsl(${(h+50)%360} 70% 45%))` }}
                          >
                            {p.name[0]?.toUpperCase()}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[13.5px] font-semibold text-ink-1 truncate">{p.name}</span>
                              <span className="chip-done badge-dot shrink-0">Active</span>
                            </div>
                            <p className="mt-0.5 text-[11.5px] text-ink-3 truncate">{p.description || 'No description.'}</p>
                            <div className="mt-2 flex items-center gap-3">
                              <div className="h-1.5 flex-1 rounded-full bg-surface-200">
                                <div className="h-full rounded-full bg-brand-500 transition-all" style={{ width: `${pct}%` }} />
                              </div>
                              <span className="text-[11px] font-medium text-ink-3 shrink-0">{pct}%</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0 ml-2">
                            <span className="text-[12px] font-medium text-ink-3">{done}/{total}</span>
                          </div>
                          <span className="text-ink-4">›</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>

                <div className="card animate-fade-in">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-[15px] font-semibold text-ink-1">Activity</h2>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Live
                    </span>
                  </div>
                  {activity.length === 0 ? (
                    <p className="py-6 text-center text-[13px] text-ink-4">No recent activity.</p>
                  ) : (
                    <ul className="flex flex-col gap-4">
                      {activity.map((a, i) => {
                        const { action, object } = activityText(a);
                        return (
                          <li key={i} className="flex gap-3 text-[12.5px]">
                            <Avatar name={a.actor || a.subject} size={28} className="shrink-0" />
                            <div className="min-w-0">
                              <p className="text-ink-2 leading-snug">
                                {a.actor && (
                                  <span className="font-semibold text-ink-1">{a.actor} </span>
                                )}
                                <span>{action} </span>
                                <span className="font-medium text-ink-1">{object}</span>
                              </p>
                              <p className="mt-0.5 text-[11px] text-ink-4">{a.timeAgo}</p>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {tab === 'users' && (
        <>
          <header className="flex items-end justify-between gap-4">
            <div>
              <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-ink-1">Members</h1>
              <p className="mt-1 text-[14px] text-ink-3">Everyone in your workspace.</p>
            </div>
            <button
              type="button"
              className="btn-primary"
              onClick={() => setSearchParams({ tab: 'invites' })}
            >
              <Plus className="h-4 w-4" /> Invite
            </button>
          </header>
          <UserManagement />
        </>
      )}

      {tab === 'projects' && (
        <>
          <header className="flex items-end justify-between gap-4">
            <div>
              <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-ink-1">Projects</h1>
              <p className="mt-1 text-[14px] text-ink-3">Every project across your workspace.</p>
            </div>
          </header>
          <ProjectManagement />
        </>
      )}

      {tab === 'invites' && (
        <>
          <header className="flex items-end justify-between gap-4">
            <div>
              <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-ink-1">Invites</h1>
              <p className="mt-1 text-[14px] text-ink-3">Track all pending and past invitations.</p>
            </div>
          </header>
          <InvitesPanel />
        </>
      )}
    </div>
  );
}

function fakeSpark(end: number, n: number): number[] {
  if (end <= 0) return Array(n).fill(0);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const wobble = Math.sin(i * 1.3) * 0.08;
    out.push(Math.max(0, end * (t * 0.9 + 0.1) + wobble * end));
  }
  return out;
}
