import { ArrowRight, FlaskConical, Lock, Mail, ShieldCheck, Store, User } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/client';
import BrandLogo from '../components/BrandLogo';
import ErrorBanner from '../components/ErrorBanner';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';

const DEMO_ACCOUNTS = [
  {
    label: 'Customer',
    email: 'customer@finnova.edu',
    password: 'Customer@2026',
    icon: User,
    hint: 'Aarav Sharma',
  },
  {
    label: 'Merchant',
    email: 'merchant@finnova.edu',
    password: 'Merchant@2026',
    icon: Store,
    hint: 'NovaMart Electronics',
  },
  {
    label: 'Admin',
    email: 'admin@finnova.edu',
    password: 'Admin@Finnova2026',
    icon: ShieldCheck,
    hint: 'Ananya Verma',
  },
];

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedInUser = await login(email.trim(), password);
      navigate(getDashboardPathForRole(loggedInUser.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  const applyDemo = (acct) => {
    setEmail(acct.email);
    setPassword(acct.password);
    setError('');
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div className="hidden flex-col justify-between bg-navy-900 p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <Link to="/">
          <BrandLogo dark size="lg" />
        </Link>

        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-500/20 px-3 py-1 text-xs font-semibold text-blue-200">
            <FlaskConical className="h-3.5 w-3.5" />
            Simulated Fintech Sandbox
          </span>
          <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight">
            Secure, role-scoped access to the Finnova gateway.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Test customer checkout flows, real-time rule-based fraud detection, merchant settlements,
            and administrator analytics — backed live by FastAPI and PostgreSQL.
          </p>
        </div>

        <p className="text-xs text-slate-400">
          Passwords are protected with Argon2id hashing. API sessions use signed JWT bearer tokens.
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="flex flex-col justify-center bg-slate-50 px-4 py-12 sm:px-8 lg:col-span-7 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Link to="/">
              <BrandLogo />
            </Link>
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
            Sign in to Finnova
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Enter your account credentials or pick a seeded demo profile below.
          </p>

          <form onSubmit={handleSubmit} className="fin-card mt-7 space-y-5 p-6 sm:p-7">
            <ErrorBanner message={error} />

            <div>
              <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@finnova.edu"
                  className="fin-input pl-10"
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="fin-input pl-10"
                  autoComplete="current-password"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="fin-btn-primary w-full py-3">
              {submitting ? 'Signing in...' : 'Sign In'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>

            <p className="text-center text-xs text-slate-500">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="font-semibold text-brand-600 hover:underline">
                Create one now
              </Link>
            </p>
          </form>

          {/* One-click Demo Autofill */}
          <div className="mt-6">
            <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Quick Demo Credentials (Click to autofill)
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {DEMO_ACCOUNTS.map((acct) => {
                const Icon = acct.icon;
                return (
                  <button
                    key={acct.label}
                    type="button"
                    onClick={() => applyDemo(acct)}
                    className="flex flex-col items-start rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-left transition hover:border-brand-500 hover:bg-blue-50/40"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-navy-900">
                      <Icon className="h-3.5 w-3.5 text-brand-600" />
                      {acct.label}
                    </span>
                    <span className="mt-0.5 truncate text-[11px] text-slate-500 w-full">
                      {acct.hint}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
