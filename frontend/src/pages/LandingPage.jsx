import {
  Activity,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  CreditCard,
  Database,
  FlaskConical,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Store,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: CreditCard,
    title: 'Multi-Method Payment Simulator',
    description:
      'Simulate UPI, Card, and Wallet payments with configurable SUCCESS, PENDING, and FAILED outcomes — zero real money involved.',
  },
  {
    icon: ShieldAlert,
    title: 'Rule-Based Fraud Engine',
    description:
      'Real-time scoring evaluates high-value transfers, rapid succession, velocity bursts, and repeated failures before settlement.',
  },
  {
    icon: UserCheck,
    title: 'Role-Based Access Control',
    description:
      'Separate, backend-enforced experiences for Customers, Merchants, and Platform Administrators powered by JWT and Argon2.',
  },
  {
    icon: BarChart3,
    title: 'Live PostgreSQL Analytics',
    description:
      'Status distribution, daily volume trends, and payment method breakdowns computed directly from persisted database records.',
  },
];

const PIPELINE = [
  { step: '01', label: 'Validate Request', desc: 'Decimal amount & merchant check' },
  { step: '02', label: 'Fraud Risk Score', desc: '4 deterministic rules (0–100)' },
  { step: '03', label: 'Gateway Simulator', desc: 'SUCCESS / PENDING / FAILED' },
  { step: '04', label: 'PostgreSQL Ledger', desc: 'Unique ID & RBAC audit trail' },
];

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const dashboardPath = user ? getDashboardPathForRole(user.role) : '/login';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/">
            <BrandLogo />
          </Link>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link to={dashboardPath} className="fin-btn-primary">
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link to="/login" className="fin-btn-secondary">
                  Sign In
                </Link>
                <Link to="/register" className="fin-btn-primary">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-slate-50 to-slate-50">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[500px] bg-[radial-gradient(ellipse_at_top,_rgba(37,99,235,0.08),_transparent_65%)]" />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/80 px-3.5 py-1 text-xs font-semibold text-brand-700">
              <FlaskConical className="h-3.5 w-3.5" />
              Academic Payment Gateway Simulation · PostgreSQL + FastAPI
            </div>
            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-navy-900 sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              Modern payment gateway simulation, built for{' '}
              <span className="text-brand-600">real-time risk clarity</span>.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              FINNOVA demonstrates the complete lifecycle of a digital payment gateway — from
              customer checkout and rule-based fraud scoring to merchant revenue tracking and
              platform-wide admin analytics.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link to={isAuthenticated ? dashboardPath : '/register'} className="fin-btn-accent px-6 py-3 text-sm">
                {isAuthenticated ? 'Go to Your Dashboard' : 'Launch Sandbox Account'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="fin-btn-secondary px-6 py-3 text-sm">
                Try Demo Credentials
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-emerald-600" />
                Argon2 + JWT Auth
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-brand-600" />
                SQLAlchemy Decimal Ledger
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-navy-700" />
                Zero Real Banking Credentials
              </span>
            </div>
          </div>

          {/* Interactive-style Preview Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-navy-900 p-6 text-white shadow-2xl ring-1 ring-white/10">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-300">
                    Gateway Processing Engine
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-white">Sample Checkout Flow</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                  <Activity className="h-3 w-3" />
                  Live Engine
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {PIPELINE.map((item) => (
                  <div
                    key={item.step}
                    className="flex items-center gap-3.5 rounded-2xl bg-white/5 px-4 py-3 ring-1 ring-white/10"
                  >
                    <span className="font-mono text-xs font-bold text-blue-300">{item.step}</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-white">{item.label}</p>
                      <p className="text-xs text-slate-300">{item.desc}</p>
                    </div>
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3 text-xs">
                <span className="text-slate-200">Supported channels</span>
                <div className="flex items-center gap-3 font-semibold text-white">
                  <span className="inline-flex items-center gap-1">
                    <Smartphone className="h-3.5 w-3.5 text-blue-300" /> UPI
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CreditCard className="h-3.5 w-3.5 text-blue-300" /> Card
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Wallet className="h-3.5 w-3.5 text-blue-300" /> Wallet
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Grid */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-600">
            Platform Architecture
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-navy-900 sm:text-3xl">
            Everything required for a complete fintech demonstration
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="fin-card p-6 transition hover:-translate-y-0.5 hover:shadow-elevated">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-brand-600">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-navy-900">{feat.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{feat.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Role Cards */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white p-8 shadow-card ring-1 ring-slate-200/80 sm:p-10">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <UserCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-navy-900">Customer Portal</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Browse registered merchants, initiate simulated payments, inspect fraud scores, and
                filter personal transaction history.
              </p>
            </div>
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-brand-600">
                <Store className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-navy-900">Merchant Hub</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Track incoming payments, successful vs. failed counts, total simulated revenue, and
                method preferences in real time.
              </p>
            </div>
            <div>
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900/10 text-navy-900">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-lg font-bold text-navy-900">Admin Console</h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Monitor platform KPIs, registered users, suspicious high-risk flags, and interactive
                Recharts analytics across all records.
              </p>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p className="font-semibold text-navy-900">FINNOVA – Digital Payment Gateway Simulation</p>
          <p>Academic simulation project. Does not process real financial transactions.</p>
        </div>
      </footer>
    </div>
  );
}
