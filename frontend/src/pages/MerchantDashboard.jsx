import {
  CheckCircle2,
  CreditCard,
  IndianRupee,
  RefreshCw,
  Store,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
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
import { formatCurrency } from '../utils/format';

const METHOD_COLORS = {
  UPI: '#2563EB',
  CARD: '#0B1F3A',
  WALLET: '#059669',
};

export default function MerchantDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [trend, setTrend] = useState([]);
  const [methods, setMethods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTxn, setSelectedTxn] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [dashRes, trendRes, methodRes] = await Promise.all([
        api.get('/dashboard/merchant'),
        api.get('/analytics/transactions?days=14'),
        api.get('/analytics/payment-methods'),
      ]);
      setDashboard(dashRes.data);
      setTrend(trendRes.data);
      setMethods(methodRes.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load merchant dashboard.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <DashboardLayout
      title={dashboard?.business_name || 'Merchant Hub'}
      subtitle={
        dashboard?.category
          ? `${dashboard.category} · Track simulated incoming payments and revenue.`
          : 'Track simulated incoming payments and business revenue.'
      }
      actions={
        <button type="button" onClick={loadData} className="fin-btn-secondary">
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      }
    >
      {loading ? (
        <LoadingSpinner label="Loading merchant dashboard..." />
      ) : error ? (
        <ErrorBanner message={error} onRetry={loadData} />
      ) : (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Payments Received"
              value={dashboard.total_payments_received}
              subtitle={`${dashboard.pending_payments} pending settlement`}
              icon={CreditCard}
              tone="blue"
            />
            <StatCard
              title="Successful Payments"
              value={dashboard.successful_payments}
              subtitle={
                dashboard.total_payments_received
                  ? `${Math.round(
                      (dashboard.successful_payments / dashboard.total_payments_received) * 100
                    )}% approval rate`
                  : 'No payments yet'
              }
              icon={CheckCircle2}
              tone="emerald"
            />
            <StatCard
              title="Failed Payments"
              value={dashboard.failed_payments}
              subtitle="Declined or flagged attempts"
              icon={XCircle}
              tone="rose"
            />
            <StatCard
              title="Simulated Revenue"
              value={formatCurrency(dashboard.total_revenue)}
              subtitle="From successful payments only"
              icon={IndianRupee}
              tone="navy"
            />
          </div>

          {/* Analytics Row */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="fin-card p-5 lg:col-span-8">
              <h3 className="text-sm font-bold text-navy-900">Received Payments Trend (14 Days)</h3>
              <p className="text-xs text-slate-500">Daily successful revenue settled to your account</p>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                    <YAxis
                      tickFormatter={(v) => (v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`)}
                      tick={{ fontSize: 11, fill: '#64748B' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      formatter={(val) => [formatCurrency(val), 'Revenue']}
                      contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                    />
                    <Bar dataKey="volume" fill="#0B1F3A" radius={[6, 6, 0, 0]} maxBarSize={36} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="fin-card p-5 lg:col-span-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-navy-900">Payment Methods</h3>
                  <p className="text-xs text-slate-500">Share of customer payments</p>
                </div>
                <Store className="h-4 w-4 text-slate-400" />
              </div>

              <div className="mt-4 h-44">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={methods} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
                    <XAxis type="number" hide />
                    <YAxis
                      dataKey="payment_method"
                      type="category"
                      tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                      width={58}
                    />
                    <Tooltip
                      formatter={(val) => [`${val} txns`, 'Count']}
                      contentStyle={{ borderRadius: '12px', border: '1px solid #E2E8F0', fontSize: '12px' }}
                    />
                    <Bar dataKey="count" radius={[0, 6, 6, 0]} barSize={22}>
                      {methods.map((m) => (
                        <Cell key={m.payment_method} fill={METHOD_COLORS[m.payment_method] || '#2563EB'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="mt-2 space-y-2 border-t border-slate-100 pt-3">
                {methods.map((m) => (
                  <div key={m.payment_method} className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{m.payment_method}</span>
                    <span className="text-slate-500 tabular-nums">
                      {m.count} txns ({m.percentage}%) · {formatCurrency(m.volume, true)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Received Transactions */}
          <div className="fin-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-sm font-bold text-navy-900">Recent Received Payments</h3>
                <p className="text-xs text-slate-500">Click any row to inspect payment & risk details</p>
              </div>
              <Link to="/transactions" className="text-xs font-semibold text-brand-600 hover:underline">
                View All Received →
              </Link>
            </div>
            <TransactionTable
              transactions={dashboard.recent_transactions}
              onSelectTransaction={setSelectedTxn}
              showMerchant={false}
              emptyTitle="No received payments yet"
              emptyDescription="Payments simulated by customers toward your business will appear here."
            />
          </div>
        </div>
      )}

      <TransactionDetailModal transaction={selectedTxn} onClose={() => setSelectedTxn(null)} />
    </DashboardLayout>
  );
}
