import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  CheckCircle2,
  Clock,
  IndianRupee,
  RefreshCw,
  Search,
  ShieldAlert,
  Store,
  UserCheck,
  Users,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api, { getErrorMessage } from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import ErrorBanner from '../components/ErrorBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import StatCard from '../components/StatCard';
import { RiskBadge, StatusBadge } from '../components/StatusBadge';
import TransactionDetailModal from '../components/TransactionDetailModal';
import TransactionTable from '../components/TransactionTable';
import { formatCurrency, formatRoleLabel, formatShortDate } from '../utils/format';

const STATUS_COLORS = {
  SUCCESS: '#059669',
  PENDING: '#D97706',
  FAILED: '#DC2626',
};

const METHOD_COLORS = {
  UPI: '#2563EB',
  CARD: '#0B1F3A',
  WALLET: '#059669',
};

export default function AdminDashboard() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'overview';
  const [activeTab, setActiveTab] = useState(initialTab);

  const [dashboard, setDashboard] = useState(null);
  const [overview, setOverview] = useState(null);
  const [trend, setTrend] = useState([]);
  const [methods, setMethods] = useState([]);
  const [users, setUsers] = useState([]);
  const [allTxns, setAllTxns] = useState([]);

  const [userRoleFilter, setUserRoleFilter] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [txnStatusFilter, setTxnStatusFilter] = useState('');
  const [txnRiskFilter, setTxnRiskFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTxn, setSelectedTxn] = useState(null);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab && ['overview', 'users', 'transactions'].includes(paramTab)) {
      setActiveTab(paramTab);
    } else if (!paramTab) {
      setActiveTab('overview');
    }
  }, [searchParams]);

  const switchTab = (tab) => {
    setActiveTab(tab);
    if (tab === 'overview') {
      setSearchParams({});
    } else {
      setSearchParams({ tab });
    }
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, ovRes, trendRes, methodRes, usersRes, txnsRes] = await Promise.all([
        api.get('/dashboard/admin'),
        api.get('/analytics/overview'),
        api.get('/analytics/transactions?days=14'),
        api.get('/analytics/payment-methods'),
        api.get('/users'),
        api.get('/transactions', { params: { limit: 100 } }),
      ]);
      setDashboard(dashRes.data);
      setOverview(ovRes.data);
      setTrend(trendRes.data);
      setMethods(methodRes.data);
      setUsers(usersRes.data);
      setAllTxns(txnsRes.data.items);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load administrator dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const filteredUsers = users.filter((u) => {
    if (userRoleFilter && u.role !== userRoleFilter) return false;
    if (userSearch.trim()) {
      const q = userSearch.trim().toLowerCase();
      const matchName = u.name.toLowerCase().includes(q);
      const matchEmail = u.email.toLowerCase().includes(q);
      const matchBiz = (u.merchant_profile?.business_name || '').toLowerCase().includes(q);
      return matchName || matchEmail || matchBiz;
    }
    return true;
  });

  const filteredTxns = allTxns.filter((t) => {
    if (txnStatusFilter && t.status !== txnStatusFilter) return false;
    if (txnRiskFilter && t.risk_level !== txnRiskFilter) return false;
    return true;
  });

  return (
    <DashboardLayout
      title="Administrator Console"
      subtitle="Platform-wide monitoring, fraud surveillance, user registry, and live analytics."
      actions={
        <button type="button" onClick={loadAll} className="fin-btn-secondary">
          <RefreshCw className="h-4 w-4" />
          Refresh Data
        </button>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading platform telemetry..." />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadAll} />
      ) : (
        <div className="space-y-6">
          {/* Sub-navigation Tabs */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
            {[
              { id: 'overview', label: 'Overview & Analytics', icon: Activity },
              { id: 'users', label: `Users (${users.length})`, icon: Users },
              { id: 'transactions', label: `Transactions (${allTxns.length})`, icon: ArrowLeftRight },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
                    active
                      ? 'bg-navy-900 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-navy-900'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {activeTab === 'overview' && (
            <>
              {/* 8 Platform KPIs */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  title="Registered Users"
                  value={dashboard.total_users}
                  subtitle={`${dashboard.total_customers} customers · ${dashboard.total_merchants} merchants`}
                  icon={Users}
                  tone="navy"
                />
                <StatCard
                  title="Total Customers"
                  value={dashboard.total_customers}
                  subtitle="Active buyer accounts"
                  icon={UserCheck}
                  tone="blue"
                />
                <StatCard
                  title="Total Merchants"
                  value={dashboard.total_merchants}
                  subtitle="Registered businesses"
                  icon={Store}
                  tone="blue"
                />
                <StatCard
                  title="Simulated Value"
                  value={formatCurrency(dashboard.total_transaction_value)}
                  subtitle={`Avg ${formatCurrency(overview?.average_transaction_value || 0)} / txn`}
                  icon={IndianRupee}
                  tone="emerald"
                />
                <StatCard
                  title="Total Transactions"
                  value={dashboard.total_transactions}
                  subtitle={`${dashboard.high_risk_transactions} high · ${dashboard.medium_risk_transactions} medium risk`}
                  icon={ArrowLeftRight}
                  tone="navy"
                />
                <StatCard
                  title="Successful"
                  value={dashboard.successful_transactions}
                  subtitle={`${overview?.success_rate || 0}% overall success rate`}
                  icon={CheckCircle2}
                  tone="emerald"
                />
                <StatCard
                  title="Pending"
                  value={dashboard.pending_transactions}
                  subtitle="Awaiting confirmation"
                  icon={Clock}
                  tone="amber"
                />
                <StatCard
                  title="Failed"
                  value={dashboard.failed_transactions}
                  subtitle="Declined simulated attempts"
                  icon={XCircle}
                  tone="rose"
                />
              </div>

              {/* 3 Recharts Visualizations */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                {/* Chart 1: Transactions Over Time */}
                <div className="fin-card p-5 lg:col-span-12">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-navy-900">Transactions Over Time (14 Days)</h3>
                      <p className="text-xs text-slate-500">
                        Live daily breakdown of successful, pending, and failed payments
                      </p>
                    </div>
                  </div>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={trend} margin={{ top: 8, right: 20, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Line type="monotone" dataKey="successful_count" name="Successful" stroke="#059669" strokeWidth={2.5} dot={{ r: 3 }} />
                        <Line type="monotone" dataKey="pending_count" name="Pending" stroke="#D97706" strokeWidth={2} dot={{ r: 2.5 }} />
                        <Line type="monotone" dataKey="failed_count" name="Failed" stroke="#DC2626" strokeWidth={2} dot={{ r: 2.5 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart 2: Status Distribution */}
                <div className="fin-card p-5 lg:col-span-6">
                  <h3 className="text-sm font-bold text-navy-900">Transaction Status Distribution</h3>
                  <p className="text-xs text-slate-500">Database-backed count across all payment states</p>
                  <div className="mt-4 grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={overview?.status_distribution || []}
                            dataKey="count"
                            nameKey="status"
                            cx="50%"
                            cy="50%"
                            innerRadius={52}
                            outerRadius={82}
                            paddingAngle={3}
                          >
                            {(overview?.status_distribution || []).map((entry) => (
                              <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(val, name) => [`${val} txns`, name]}
                            contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-3">
                      {(overview?.status_distribution || []).map((item) => (
                        <div key={item.status} className="rounded-xl bg-slate-50 p-3">
                          <div className="flex items-center justify-between text-xs font-semibold">
                            <span className="inline-flex items-center gap-2 text-slate-700">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: STATUS_COLORS[item.status] }}
                              />
                              {item.status}
                            </span>
                            <span className="font-bold text-navy-900 tabular-nums">{item.count}</span>
                          </div>
                          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                            Volume: {formatCurrency(item.amount)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Chart 3: Payment Method Distribution */}
                <div className="fin-card p-5 lg:col-span-6">
                  <h3 className="text-sm font-bold text-navy-900">Payment Method Distribution</h3>
                  <p className="text-xs text-slate-500">Transaction count and volume by channel</p>
                  <div className="mt-4 h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={methods} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="payment_method" tick={{ fontSize: 12, fill: '#334155', fontWeight: 600 }} axisLine={false} tickLine={false} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          formatter={(val, _n, props) => [
                            `${val} txns (${props.payload.percentage}%) · ${formatCurrency(props.payload.volume)}`,
                            'Usage',
                          ]}
                          contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                        />
                        <Bar dataKey="count" radius={[8, 8, 0, 0]} maxBarSize={64}>
                          {methods.map((m) => (
                            <Cell key={m.payment_method} fill={METHOD_COLORS[m.payment_method] || '#2563EB'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Flagged Suspicious Transactions Monitor */}
              <div className="fin-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rose-100 bg-rose-50/40 px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
                      <ShieldAlert className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-navy-900">
                        Suspicious & Flagged Transactions
                      </h3>
                      <p className="text-xs text-slate-600">
                        Medium and High Risk transactions sorted by fraud score
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTxnRiskFilter('HIGH');
                      switchTab('transactions');
                    }}
                    className="text-xs font-semibold text-rose-700 hover:underline"
                  >
                    Filter High Risk →
                  </button>
                </div>

                {dashboard.flagged_transactions.length ? (
                  <div className="divide-y divide-slate-100">
                    {dashboard.flagged_transactions.map((txn) => (
                      <div
                        key={txn.transaction_id}
                        onClick={() => setSelectedTxn(txn)}
                        className="flex cursor-pointer flex-col gap-3 px-5 py-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-navy-900">
                              {txn.transaction_id}
                            </span>
                            <RiskBadge level={txn.risk_level} score={txn.risk_score} />
                            <StatusBadge status={txn.status} />
                          </div>
                          <p className="text-xs text-slate-600">
                            <span className="font-semibold text-slate-800">{txn.customer_name}</span>{' '}
                            → <span className="font-semibold text-slate-800">{txn.merchant_name}</span>
                          </p>
                          <p className="flex items-start gap-1.5 text-xs text-rose-700/90">
                            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>{txn.risk_reason}</span>
                          </p>
                        </div>
                        <div className="shrink-0 text-left sm:text-right">
                          <p className="text-base font-extrabold text-navy-900 tabular-nums">
                            {formatCurrency(txn.amount)}
                          </p>
                          <p className="text-[11px] text-slate-400">Click to inspect</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="px-5 py-10 text-center text-xs text-slate-500">
                    No medium or high risk transactions flagged at the moment.
                  </p>
                )}
              </div>

              {/* Recent Platform Transactions */}
              <div className="fin-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div>
                    <h3 className="text-sm font-bold text-navy-900">Recent Platform Transactions</h3>
                    <p className="text-xs text-slate-500">Latest 10 transactions across Finnova</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => switchTab('transactions')}
                    className="text-xs font-semibold text-brand-600 hover:underline"
                  >
                    Manage All →
                  </button>
                </div>
                <TransactionTable
                  transactions={dashboard.recent_transactions}
                  onSelectTransaction={setSelectedTxn}
                />
              </div>
            </>
          )}

          {activeTab === 'users' && (
            <div className="fin-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                <div>
                  <h3 className="text-sm font-bold text-navy-900">Registered Users Directory</h3>
                  <p className="text-xs text-slate-500">Customers, merchants, and administrators</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      placeholder="Search name, email, business..."
                      className="fin-input py-2 pl-9 text-xs sm:w-60"
                    />
                  </div>
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="fin-input w-auto py-2 text-xs"
                  >
                    <option value="">All Roles</option>
                    <option value="customer">Customer</option>
                    <option value="merchant">Merchant</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-5 py-3">Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Merchant Business</th>
                      <th className="px-4 py-3">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-semibold text-navy-900">{u.name}</td>
                        <td className="px-4 py-3.5 text-slate-600">{u.email}</td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              u.role === 'admin'
                                ? 'bg-navy-900 text-white'
                                : u.role === 'merchant'
                                ? 'bg-blue-50 text-brand-700 ring-1 ring-inset ring-brand-600/20'
                                : 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20'
                            }`}
                          >
                            {formatRoleLabel(u.role)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-600">
                          {u.merchant_profile ? (
                            <span>
                              <strong className="text-slate-800">
                                {u.merchant_profile.business_name}
                              </strong>{' '}
                              · {u.merchant_profile.category}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-slate-500">
                          {formatShortDate(u.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'transactions' && (
            <div className="fin-card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
                <div>
                  <h3 className="text-sm font-bold text-navy-900">All Platform Transactions</h3>
                  <p className="text-xs text-slate-500">
                    Showing {filteredTxns.length} of {allTxns.length} transactions
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    value={txnStatusFilter}
                    onChange={(e) => setTxnStatusFilter(e.target.value)}
                    className="fin-input w-auto py-2 text-xs"
                  >
                    <option value="">All Statuses</option>
                    <option value="SUCCESS">Success</option>
                    <option value="PENDING">Pending</option>
                    <option value="FAILED">Failed</option>
                  </select>
                  <select
                    value={txnRiskFilter}
                    onChange={(e) => setTxnRiskFilter(e.target.value)}
                    className="fin-input w-auto py-2 text-xs"
                  >
                    <option value="">All Risk Levels</option>
                    <option value="LOW">Low Risk</option>
                    <option value="MEDIUM">Medium Risk</option>
                    <option value="HIGH">High Risk</option>
                  </select>
                </div>
              </div>
              <TransactionTable
                transactions={filteredTxns}
                onSelectTransaction={setSelectedTxn}
              />
            </div>
          )}
        </div>
      )}

      <TransactionDetailModal transaction={selectedTxn} onClose={() => setSelectedTxn(null)} />
    </DashboardLayout>
  );
}
