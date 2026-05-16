import { Link } from 'react-router-dom';
import { ShieldCheck, User as UserIcon, ArrowRight } from 'lucide-react';
import { LogoMark, Wordmark } from '@/components/Logo';

export function LoginSplit() {
  return (
    <div className="flex min-h-screen animate-fade-in">
      {/* ────── Left brand panel ───────────────────────── */}
      <div className="relative hidden flex-col items-center justify-center overflow-hidden p-14 text-white md:flex md:w-[56%]">
        {/* Gradient base */}
        <div
          aria-hidden
          className="absolute inset-0 -z-10"
          style={{
            background:
              'linear-gradient(155deg, #2a1f78 0%, #1a134f 60%, #0f0b35 100%)',
          }}
        />
        {/* Mesh blobs */}
        <div
          aria-hidden
          className="absolute -left-32 -top-24 h-[480px] w-[480px] rounded-full opacity-90 mix-blend-screen animate-orbit1"
          style={{
            filter: 'blur(60px)',
            background: 'radial-gradient(circle, #8e7dff 0%, transparent 70%)',
          }}
        />
        <div
          aria-hidden
          className="absolute -bottom-32 -right-36 h-[460px] w-[460px] rounded-full opacity-90 mix-blend-screen animate-orbit2"
          style={{
            filter: 'blur(60px)',
            background: 'radial-gradient(circle, #c074ff 0%, transparent 70%)',
          }}
        />
        <div
          aria-hidden
          className="absolute left-[30%] top-[40%] h-[340px] w-[340px] rounded-full opacity-70 mix-blend-screen animate-orbit3"
          style={{
            filter: 'blur(60px)',
            background: 'radial-gradient(circle, #6ab7ff 0%, transparent 70%)',
          }}
        />
        {/* Subtle grid */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[.07]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255,255,255,.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.5) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
            maskImage: 'radial-gradient(ellipse at 30% 30%, #000 30%, transparent 75%)',
          }}
        />

        {/* Hero */}
        <div className="relative max-w-[520px] animate-slide-up text-center">
          {/* Logo */}
          <div className="mb-8 flex items-center justify-center gap-3">
            <LogoMark size={36} />
            <Wordmark size={17} className="text-white" />
          </div>
          <h1 className="mb-4 text-[56px] font-semibold leading-[1.02] tracking-[-0.03em] text-white">
            Where{' '}
            <span className="font-serif italic font-normal">real work</span>
            <br />
            moves between people.
          </h1>
          <p className="mx-auto max-w-[460px] text-[17px] leading-[1.5] text-white/70">
            A multi-tenant workspace for product teams. Role-aware dashboards, kanban
            boards that stay in sync, and a chat that lives next to the work.
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-4">
            {[
              ['Role-aware', 'Admins, PMs, members'],
              ['Multi-tenant', 'Isolated workspaces'],
              ['Sub-100ms', 'Realtime updates'],
            ].map(([t, d], i) => (
              <div
                key={t}
                className="min-w-[130px] rounded-xl border border-white/10 bg-white/[.04] p-3 backdrop-blur animate-slide-up"
                style={{ animationDelay: `${0.15 + i * 0.08}s` }}
              >
                <div className="text-[12px] font-semibold">{t}</div>
                <div className="mt-0.5 text-[11px] text-white/55">{d}</div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* ────── Right login chooser ──────────────────── */}
      <div className="flex flex-1 items-center justify-center bg-surface-50 px-8 py-14">
        {/* Mobile logo */}
        <div className="absolute top-6 left-6 flex items-center gap-2 md:hidden">
          <LogoMark size={28} />
          <Wordmark size={14} className="text-ink-1" />
        </div>

        <div className="w-full max-w-sm animate-fade-in">
          <h2 className="text-[28px] font-semibold tracking-[-0.02em] text-ink-1">Welcome back.</h2>
          <p className="mt-1.5 text-[14px] text-ink-3">Choose how you'd like to sign in.</p>

          <div className="mt-6 flex flex-col gap-2.5">
            <RoleCard
              icon={ShieldCheck}
              title="Continue as Admin"
              description="Manage your workspace, members, and projects."
              to="/login/admin"
              accent
            />
            <RoleCard
              icon={UserIcon}
              title="Continue as User"
              description="Project Managers and Team Members."
              to="/login/user"
            />
          </div>

          <div className="mt-7 space-y-2 text-center text-[13px] text-ink-3">
            <p>
              Don't have an account?{' '}
              <Link to="/register" className="font-medium text-brand-700 hover:underline">
                Register as User
              </Link>
            </p>
            <p>
              Setting up a new company?{' '}
              <Link to="/register/admin" className="font-medium text-brand-700 hover:underline">
                Create Admin account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

interface RoleCardProps {
  icon: typeof ShieldCheck;
  title: string;
  description: string;
  to: string;
  accent?: boolean;
}

function RoleCard({ icon: Icon, title, description, to, accent }: RoleCardProps) {
  return (
    <Link
      to={to}
      className={`group flex items-center gap-3.5 rounded-xl border p-3.5 transition-all duration-200 ease-out-expo hover:-translate-y-0.5 hover:shadow-card-hover ${
        accent
          ? 'border-brand-200 bg-brand-50 hover:border-brand-300'
          : 'border-surface-200 bg-white hover:border-ink-4/30'
      }`}
    >
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] ${
          accent ? 'bg-brand-600 text-white shadow-glow-brand' : 'bg-surface-100 text-ink-2'
        }`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className={`text-[13.5px] font-semibold ${accent ? 'text-brand-900' : 'text-ink-1'}`}>{title}</p>
        <p className="mt-0.5 text-[12px] text-ink-3">{description}</p>
      </div>
      <ArrowRight
        className={`h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${
          accent ? 'text-brand-700' : 'text-ink-4'
        }`}
      />
    </Link>
  );
}
