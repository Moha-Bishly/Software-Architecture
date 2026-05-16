import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, ChevronLeft, Loader2, ShieldCheck } from 'lucide-react';
import { defaultRouteForRole, useAuth } from '@/auth/AuthContext';
import { ErrorBanner } from '@/components/ErrorBanner';
import { LogoMark } from '@/components/Logo';

export function RegisterAdmin() {
  const { registerAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      const r = await registerAdmin(name, email, password, companyName);
      navigate(defaultRouteForRole(r.role, r.companyId), { replace: true });
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Registration failed');
    }
  }

  return (
    <div className="flex min-h-screen animate-fade-in">
      {/* Left brand panel */}
      <div
        className="relative hidden flex-col justify-between overflow-hidden p-14 text-white md:flex md:w-[46%]"
        style={{ background: 'linear-gradient(155deg, #2a1f78 0%, #1a134f 60%, #0f0b35 100%)' }}
      >
        <div
          aria-hidden
          className="absolute -left-32 -top-24 h-[400px] w-[400px] rounded-full opacity-70 mix-blend-screen"
          style={{ filter: 'blur(60px)', background: 'radial-gradient(circle, #8e7dff 0%, transparent 70%)' }}
        />
        <LogoMark size={32} />
        <div>
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10">
            <Building2 className="h-6 w-6 text-white" />
          </div>
          <h2 className="text-[28px] font-semibold leading-tight tracking-[-0.02em]">
            Set up your workspace.
          </h2>
          <p className="mt-3 text-[14px] leading-relaxed text-white/60">
            Create an Admin account and a company workspace in one step. You'll be able to invite
            Project Managers and Team Members right away.
          </p>
          <ul className="mt-6 space-y-2.5 text-[13px] text-white/70">
            {[
              'One Admin per company workspace',
              'Invite users as PM or Team Member',
              'Full project & task oversight',
              'System-wide analytics',
            ].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-brand-400" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-[11.5px] text-white/30">Task Flow · Admin Setup</p>
      </div>

      {/* Right form */}
      <div className="flex flex-1 items-center justify-center bg-surface-50 px-8 py-14">
        <div className="w-full max-w-sm">
          {/* Mobile logo */}
          <div className="mb-8 flex items-center gap-2 md:hidden">
            <LogoMark size={28} />
          </div>

          <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-ink-1">
            Create admin account
          </h2>
          <p className="mt-1.5 text-[14px] text-ink-3">
            You and your company workspace will be ready in seconds.
          </p>

          <ErrorBanner message={err} />

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label className="label" htmlFor="ra-company">Company name</label>
              <input
                id="ra-company"
                type="text"
                required
                className="input"
                placeholder="Acme Corp"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                autoFocus
              />
            </div>

            <div>
              <label className="label" htmlFor="ra-name">Your full name</label>
              <input
                id="ra-name"
                type="text"
                required
                className="input"
                placeholder="Jane Smith"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <label className="label" htmlFor="ra-email">Email address</label>
              <input
                id="ra-email"
                type="email"
                required
                className="input"
                placeholder="admin@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div>
              <label className="label" htmlFor="ra-password">Password</label>
              <input
                id="ra-password"
                type="password"
                required
                minLength={8}
                className="input"
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <button type="submit" className="btn-primary w-full mt-2" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Creating workspace…
                </>
              ) : (
                'Create workspace & sign in'
              )}
            </button>
          </form>

          <div className="mt-6 text-center text-[13px] text-ink-3">
            Already have an account?{' '}
            <Link to="/login/admin" className="font-medium text-brand-700 hover:underline">
              Sign in as Admin
            </Link>
          </div>

          <div className="mt-3 text-center">
            <Link to="/login" className="inline-flex items-center gap-1 text-[12.5px] text-ink-4 hover:text-ink-2 transition-colors">
              <ChevronLeft className="h-3 w-3" />
              Back to login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
