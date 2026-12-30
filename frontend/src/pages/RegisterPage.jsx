import { ArrowRight, Building2, Lock, Mail, Store, Tag, User } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../api/client';
import BrandLogo from '../components/BrandLogo';
import ErrorBanner from '../components/ErrorBanner';
import { getDashboardPathForRole, useAuth } from '../context/AuthContext';

const MERCHANT_CATEGORIES = [
  'Electronics',
  'Food & Beverage',
  'Education',
  'Travel & Transit',
  'Software & Cloud',
  'General Retail',
];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('customer');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState('General Retail');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (role === 'merchant' && businessName.trim().length < 2) {
      setError('Please enter your business name to register as a merchant.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        email: email.trim(),
        password,
        role,
        ...(role === 'merchant' ? { business_name: businessName.trim(), category } : {}),
      };
      const newUser = await register(payload);
      navigate(getDashboardPathForRole(newUser.role), { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed. Please check your details.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12">
      {/* Left Brand Panel */}
      <div className="hidden flex-col justify-between bg-navy-900 p-10 text-white lg:col-span-5 lg:flex xl:p-14">
        <Link to="/">
          <BrandLogo dark size="lg" />
        </Link>

        <div>
          <h2 className="text-3xl font-extrabold leading-tight tracking-tight">
            Create your Finnova simulation account.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">
            Join as a Customer to send simulated UPI, Card, and Wallet payments — or register as a
            Merchant to receive payments and monitor your business revenue.
          </p>
        </div>

        <p className="text-xs text-slate-400">
          Administrator accounts are provisioned securely by the backend seed script.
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
            Get started
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Choose your account type to explore the payment gateway simulation.
          </p>

          <form onSubmit={handleSubmit} className="fin-card mt-7 space-y-5 p-6 sm:p-7">
            <ErrorBanner message={error} />

            {/* Role Toggle */}
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setRole('customer')}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
                  role === 'customer'
                    ? 'bg-white text-navy-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <User className="h-3.5 w-3.5" />
                Customer
              </button>
              <button
                type="button"
                onClick={() => setRole('merchant')}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition ${
                  role === 'merchant'
                    ? 'bg-white text-navy-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <Store className="h-3.5 w-3.5" />
                Merchant
              </button>
            </div>

            <div>
              <label htmlFor="name" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Full Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your full name"
                  className="fin-input pl-10"
                />
              </div>
            </div>

            {role === 'merchant' && (
              <>
                <div>
                  <label
                    htmlFor="businessName"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Business Name
                  </label>
                  <div className="relative">
                    <Building2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      id="businessName"
                      type="text"
                      required
                      value={businessName}
                      onChange={(e) => setBusinessName(e.target.value)}
                      placeholder="e.g., Campus Electronics Hub"
                      className="fin-input pl-10"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="category"
                    className="mb-1.5 block text-xs font-semibold text-slate-700"
                  >
                    Business Category
                  </label>
                  <div className="relative">
                    <Tag className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <select
                      id="category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="fin-input pl-10"
                    >
                      {MERCHANT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            <div>
              <label htmlFor="regEmail" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="regEmail"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="fin-input pl-10"
                  autoComplete="email"
                />
              </div>
            </div>

            <div>
              <label htmlFor="regPassword" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="regPassword"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="fin-input pl-10"
                  autoComplete="new-password"
                />
              </div>
            </div>

            <button type="submit" disabled={submitting} className="fin-btn-primary w-full py-3">
              {submitting ? 'Creating account...' : `Create ${role === 'merchant' ? 'Merchant' : 'Customer'} Account`}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>

            <p className="text-center text-xs text-slate-500">
              Already registered?{' '}
              <Link to="/login" className="font-semibold text-brand-600 hover:underline">
                Sign in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
