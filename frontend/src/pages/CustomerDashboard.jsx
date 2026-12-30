import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  IndianRupee,
  Send,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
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
import TransactionDetailModal from '../components/TransactionDetailModal';
import TransactionTable from '../components/TransactionTable';
import { useAuth } from '../context/AuthContext';
import { formatCurrency } from '../utils/format';

const STATUS_COLORS = {
  SUCCESS: '#059669',
  PENDING: '#D97706',
  FAILED: '#DC2626',
};

export default function CustomerDashboard() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [trend, setTrend] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTxn, setSelectedTxn] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, trendRes, ovRes] = await Promise.all([
        api.get('/dashboard/customer'),
        api.get('/analytics/transactions?days=14'),
        api.get('/analytics/overview'),
      ]);
      setDashboard(dashRes.data);
      setTrend(trendRes.data);
      setOverview(ovRes.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load your dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const statusData = (overview?.status_distribution || []).filter((item) => item.count > 0);

  return (
    <DashboardLayout
      title={`Welcome back, ${user?.name?.split(' ')[0] || 'Customer'}`}
      subtitle="Track your simulated payments, spending activity, and fraud risk checks."
      actions={
        <Link to="/pay" className="fin-btn-accent">
          <Send className="h-4 w-4" />
          Make Payment
        </Link>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading customer dashboard..." />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadData} />
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Transactions"
              value={dashboard.total_transactions}
              subtitle={`${dashboard.pending_transactions} pending verification`}
              icon={CreditCard}
              tone="blue"
            />
            <StatCard
              title="Successful"
              value={dashboard.successful_transactions}
              subtitle={
                dashboard.total_transactions
                  ? `${Math.round(
                      (dashboard.successful_transactions / dashboard.total_transactions) * 100
                    )}% completion rate`
                  : 'No payments yet'
              }
              icon={CheckCircle2}
              tone="emerald"
            />
            <StatCard
              title="Failed"
              value={dashboard.failed_transactions}
              subtitle={
                dashboard.flagged_transactions > 0
                  ? `${dashboard.flagged_transactions} flagged for risk`
                  : 'All risk checks normal'
              }
              icon={XCircle}
              tone="rose"
            />
            <StatCard
              title="Simulated Spend"
              value={formatCurrency(dashboard.total_amount_spent)}
              subtitle="From successful payments"
              icon={IndianRupee}
              tone="navy"
            />
          </div>

          {/* CTA Banner */}
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-gradient-to-r from-navy-900 via-navy-800 to-brand-700 p-6 text-white shadow-card sm:flex-row sm:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                Instant Checkout Simulator
              </p>
              <h2 className="mt-1 text-lg font-bold">Ready to simulate a new payment?</h2>
              <p className="mt-0.5 text-sm text-blue-100/85">
                Pick a merchant, choose UPI, Card, or Wallet, and inspect real-time fraud scoring.
              </p>
            </div>
            <Link
              to="/pay"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-navy-900 transition hover:bg-blue-50"
            >
              Start Payment
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="fin-card p-5 lg:col-span-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-navy-900">Spending Activity (Last 14 Days)</h3>
                  <p className="text-xs text-slate-500">Successful simulated payment volume by day</p>
                </div>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="custSpendGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563EB" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val) => [formatCurrency(val), 'Successful Volume']}
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="volume"
                      stroke="#2563EB"
                      strokeWidth={2.5}
                      fill="url(#custSpendGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="fin-card p-5 lg:col-span-4">
              <h3 className="text-sm font-bold text-navy-900">Payment Status Breakdown</h3>
              <p className="text-xs text-slate-500">Live count of your transactions</p>
              {statusData.length ? (
                <>
                  <div className="mt-2 h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={statusData}
                          dataKey="count"
                          nameKey="status"
                          cx="50%"
                          cy="50%"
                          innerRadius={48}
                          outerRadius={74}
                          paddingAngle={3}
                        >
                          {statusData.map((entry) => (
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
                  <div className="mt-2 space-y-2">
                    {(overview?.status_distribution || []).map((item) => (
                      <div key={item.status} className="flex items-center justify-between text-xs">
                        <span className="inline-flex items-center gap-2 font-medium text-slate-600">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: STATUS_COLORS[item.status] }}
                          />
                          {item.status}
                        </span>
                        <span className="font-bold text-navy-900 tabular-nums">{item.count}</span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="flex h-56 flex-col items-center justify-center text-center text-xs text-slate-400">
                  <ShieldAlert className="mb-2 h-6 w-6 text-slate-300" />
                  Make your first simulated payment to view status analytics.
                </div>
              )}
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="fin-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-sm font-bold text-navy-900">Recent Transactions</h3>
                <p className="text-xs text-slate-500">Click any row to inspect payment details & fraud score</p>
              </div>
              <Link to="/transactions" className="text-xs font-semibold text-brand-600 hover:underline">
                View All History →
              </Link>
            </div>
            <TransactionTable
              transactions={dashboard.recent_transactions}
              onSelectTransaction={setSelectedTxn}
              showCustomer={false}
              emptyAction={
                <Link to="/pay" className="fin-btn-accent">
                  <Send className="h-4 w-4" />
                  Make First Payment
                </Link>
              }
            />
          </div>
        </div>
      )}

      <TransactionDetailModal transaction={selectedTxn} onClose={() => setSelectedTxn(null)} />
    </DashboardLayout>
  );
}
