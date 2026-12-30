import { Filter, RefreshCw, Search, Send, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import ErrorBanner from '../components/ErrorBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import TransactionDetailModal from '../components/TransactionDetailModal';
import TransactionTable from '../components/TransactionTable';
import { useAuth } from '../context/AuthContext';

export default function TransactionsPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [selectedTxn, setSelectedTxn] = useState(null);

  const loadTransactions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { limit: 100 };
      if (search.trim()) params.search = search.trim();
      if (statusFilter) params.status = statusFilter;
      if (methodFilter) params.payment_method = methodFilter;
      if (riskFilter) params.risk_level = riskFilter;

      const res = await api.get('/transactions', { params });
      setTransactions(res.data.items);
      setTotal(res.data.total);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load transactions.'));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, methodFilter, riskFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTransactions();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadTransactions]);

  const hasFilters = Boolean(search || statusFilter || methodFilter || riskFilter);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('');
    setMethodFilter('');
    setRiskFilter('');
  };

  const subtitle =
    user?.role === 'admin'
      ? 'Platform-wide ledger across all customers and merchants.'
      : user?.role === 'merchant'
      ? 'All simulated payments received by your business.'
      : 'Your personal simulated payment history and fraud evaluations.';

  return (
    <DashboardLayout
      title={user?.role === 'merchant' ? 'Received Payments' : 'Transaction History'}
      subtitle={subtitle}
      actions={
        user?.role === 'customer' ? (
          <Link to="/pay" className="fin-btn-accent">
            <Send className="h-4 w-4" />
            New Payment
          </Link>
        ) : (
          <button type="button" onClick={loadTransactions} className="fin-btn-secondary">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        )
      }
    >
      <div className="space-y-5">
        {/* Filter Bar */}
        <div className="fin-card p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-4">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by Transaction ID (e.g. FNV-...)"
                className="fin-input pl-10"
              />
            </div>

            <div className="md:col-span-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="fin-input"
                aria-label="Filter by payment status"
              >
                <option value="">All Statuses</option>
                <option value="SUCCESS">Success</option>
                <option value="PENDING">Pending</option>
                <option value="FAILED">Failed</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="fin-input"
                aria-label="Filter by payment method"
              >
                <option value="">All Methods</option>
                <option value="UPI">UPI</option>
                <option value="CARD">Card</option>
                <option value="WALLET">Wallet</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <select
                value={riskFilter}
                onChange={(e) => setRiskFilter(e.target.value)}
                className="fin-input"
                aria-label="Filter by fraud risk level"
              >
                <option value="">All Risk Levels</option>
                <option value="LOW">Low Risk</option>
                <option value="MEDIUM">Medium Risk</option>
                <option value="HIGH">High Risk</option>
              </select>
            </div>

            <div className="flex items-center justify-end gap-2 md:col-span-2">
              {hasFilters ? (
                <button type="button" onClick={clearFilters} className="fin-btn-secondary w-full">
                  <X className="h-4 w-4" />
                  Clear
                </button>
              ) : (
                <div className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2.5 text-xs font-semibold text-slate-600">
                  <Filter className="h-3.5 w-3.5" />
                  {total} records
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Table Card */}
        <div className="fin-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
            <p className="text-xs font-semibold text-slate-600">
              Showing <span className="font-bold text-navy-900">{transactions.length}</span> of{' '}
              <span className="font-bold text-navy-900">{total}</span> matching transactions
            </p>
            <span className="text-[11px] text-slate-400">Click any row for full receipt</span>
          </div>

          {loading ? (
            <LoadingSpinner label="Fetching transactions..." />
          ) : error ? (
            <div className="p-5">
              <ErrorBanner message={error} onRetry={loadTransactions} />
            </div>
          ) : (
            <TransactionTable
              transactions={transactions}
              onSelectTransaction={setSelectedTxn}
              showCustomer={user?.role !== 'customer'}
              showMerchant={user?.role !== 'merchant'}
            />
          )}
        </div>
      </div>

      <TransactionDetailModal transaction={selectedTxn} onClose={() => setSelectedTxn(null)} />
    </DashboardLayout>
  );
}
