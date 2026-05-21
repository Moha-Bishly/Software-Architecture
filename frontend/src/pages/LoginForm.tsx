import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useAuth, defaultRouteForRole } from '@/auth/AuthContext';
import { ErrorBanner } from '@/components/ErrorBanner';
import { LogoMark, Wordmark } from '@/components/Logo';

interface Props {
  title: string;
  subtitle: string;
  expectedRoleHint?: 'Admin' | 'NormalUser';
}

export function LoginForm({ title, subtitle, expectedRoleHint }: Props) {
  const { login, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      const result = await login(email, password);
      if (expectedRoleHint === 'Admin' && result.role !== 'Admin') {
        setErr('This account is not an Admin. Redirecting to the correct dashboard.');
      }
      navigate(defaultRouteForRole(result.role, result.companyId), { replace: true });
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Login failed');
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-surface-50 px-4">
      {/* Subtle backdrop accents */}
      <div
        aria-hidden
        className="pointer-events-none absolute -left-40 top-40 h-[480px] w-[480px] rounded-full opacity-30"
        style={{ filter: 'blur(80px)', background: 'radial-gradient(circle, #c9b8ff, transparent 70%)' }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-40 -bottom-40 h-[480px] w-[480px] rounded-full opacity-30"
        style={{ filter: 'blur(80px)', background: 'radial-gradient(circle, #b3d4ff, transparent 70%)' }}
      />

      <div className="relative w-full max-w-[400px] animate-fade-in">
        {/* Logo lockup */}
        <div className="mb-7 flex items-center gap-2.5">
          <LogoMark size={32} />
          <Wordmark size={15} className="text-ink-1" />
        </div>

        <Link to="/login" className="mb-2 inline-flex items-center gap-1 text-[12px] text-ink-3 hover:text-ink-1 transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" /> Back
        </Link>

        <h1 className="text-[28px] font-semibold tracking-[-0.02em] text-ink-1">{title}</h1>
        <p className="mt-1.5 text-[14px] text-ink-3">{subtitle}</p>

        <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-3.5">
          <div>
            <label className="label" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              className="input"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="label !mb-0" htmlFor="password">Password</label>
              <a href="#" className="text-[11.5px] text-ink-3 hover:text-ink-1">Forgot?</a>
            </div>
            <div className="relative">
              <input
                id="password"
                type={showPw ? 'text' : 'password'}
                autoComplete="current-password"
                required
                className="input pr-10"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="btn-icon absolute right-1 top-1 h-[34px] w-[34px]"
                aria-label={showPw ? 'Hide password' : 'Show password'}
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn-primary mt-1 h-10 w-full" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Signing you in…
              </>
            ) : (
              <>
                Sign in <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {expectedRoleHint !== 'Admin' && (
          <p className="mt-5 text-center text-[13px] text-ink-3">
            Don't have an account?{' '}
            <Link to="/register" className="font-medium text-brand-700 hover:underline">
              Create one free
            </Link>
          </p>
        )}

        <p className="mt-6 text-center text-[11.5px] text-ink-4">
          Protected by reCAPTCHA · <a href="#" className="hover:text-ink-3">Privacy</a> ·{' '}
          <a href="#" className="hover:text-ink-3">Terms</a>
        </p>
      </div>

      <ErrorBanner message={err} />
    </div>
  );
}
