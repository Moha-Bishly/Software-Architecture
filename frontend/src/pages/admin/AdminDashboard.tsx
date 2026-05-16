import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FolderKanban, CheckSquare, TrendingUp, Users } from 'lucide-react';
import { adminApi } from '@/api/admin';
import { ErrorBanner } from '@/components/ErrorBanner';
import { StatCard } from '@/components/StatCard';
import { CompletionRing } from '@/components/CompletionRing';
import { SkeletonCard } from '@/components/Skeleton';
import { UserManagement } from './UserManagement';
import { ProjectManagement } from './ProjectManagement';
import { InvitesPanel } from './InvitesPanel';

type Tab = 'overview' | 'users' | 'projects' | 'invites';

export function AdminDashboard() {
  const [searchParams] = useSearchParams();
  const tab = (searchParams.get('tab') ?? 'overview') as Tab;

  const [report, setReport] = useState<{
    projects: number;
    tasks: number;
    doneTasks: number;
    completionRate: number;
  } | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setReport(await adminApi.reports());
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed to load report');
    }
  }, []);

  useEffect(() => {
    if (tab === 'overview') void load();
  }, [tab, load]);

  const completionPct = report ? Math.round((report.completionRate ?? 0) * 100) : 0;

  return (
    <div className="space-y-6 page-enter">
      <ErrorBanner message={err} />

      {tab === 'overview' && (
        <>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Overview</h1>
            <p className="mt-1 text-sm text-slate-500">Your workspace at a glance.</p>
          </div>

          {report === null ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
            </div>
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label="Total Projects"
                  value={report.projects}
                  icon={FolderKanban}
                  accentColor="border-brand-500"
                  iconBg="bg-brand-50"
                  iconColor="text-brand-600"
                />
                <StatCard
                  label="Total Tasks"
                  value={report.tasks}
                  icon={CheckSquare}
                  accentColor="border-violet-500"
                  iconBg="bg-violet-50"
                  iconColor="text-violet-600"
                />
                <StatCard
                  label="Tasks Done"
                  value={report.doneTasks}
                  icon={TrendingUp}
                  accentColor="border-emerald-500"
                  iconBg="bg-emerald-50"
                  iconColor="text-emerald-600"
                  trend={`${completionPct}% completion rate`}
                  trendUp={completionPct >= 50}
                />
                <div className="card border-l-4 border-amber-500">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Completion</p>
                      <p className="mt-2 text-3xl font-bold text-slate-900">{completionPct}%</p>
                    </div>
                    <CompletionRing percent={completionPct} size={72} strokeWidth={7} />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="card">
                  <div className="flex items-center gap-3 mb-1">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100">
                      <Users className="h-4 w-4 text-slate-600" />
                    </div>
                    <span className="text-sm font-medium text-slate-700">Quick actions</span>
                  </div>
                  <p className="mt-3 text-sm text-slate-500">
                    Use the sidebar to manage users, projects, and invites.
                  </p>
                </div>
                <div className="card col-span-2">
                  <p className="text-sm font-semibold text-slate-700 mb-4">Progress breakdown</p>
                  <div className="space-y-3">
                    <ProgressRow label="Done" count={report.doneTasks} total={report.tasks} colorClass="bg-emerald-500" />
                    <ProgressRow label="Remaining" count={report.tasks - report.doneTasks} total={report.tasks} colorClass="bg-brand-400" />
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}

      {tab === 'users' && (
        <>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Users</h1>
            <p className="mt-1 text-sm text-slate-500">Manage workspace members and send invites.</p>
          </div>
          <UserManagement />
        </>
      )}

      {tab === 'projects' && (
        <>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Projects</h1>
            <p className="mt-1 text-sm text-slate-500">Create and manage company projects.</p>
          </div>
          <ProjectManagement />
        </>
      )}

      {tab === 'invites' && (
        <>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Invites</h1>
            <p className="mt-1 text-sm text-slate-500">Track all pending and past invitations.</p>
          </div>
          <InvitesPanel />
        </>
      )}
    </div>
  );
}

function ProgressRow({
  label, count, total, colorClass,
}: { label: string; count: number; total: number; colorClass: string }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs text-slate-500">
        <span>{label}</span>
        <span className="font-medium">{count} / {total} ({pct}%)</span>
      </div>
      <div className="progress-bar">
        <div className={`progress-fill ${colorClass}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
