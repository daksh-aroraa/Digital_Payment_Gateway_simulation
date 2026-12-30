import { ChevronRight } from 'lucide-react';
import { formatCurrency, formatDateTime } from '../utils/format';
import EmptyState from './EmptyState';
import { MethodBadge, RiskBadge, StatusBadge } from './StatusBadge';

export default function TransactionTable({
  transactions = [],
  onSelectTransaction,
  showCustomer = true,
  showMerchant = true,
  emptyTitle = 'No transactions found',
  emptyDescription = 'Adjust your filters or process a simulated payment to see records here.',
  emptyAction,
}) {
  if (!transactions.length) {
    return (
      <EmptyState
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[680px] border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <th className="px-4 py-3 whitespace-nowrap">Transaction ID</th>
            {showCustomer && <th className="px-3 py-3">Customer</th>}
            {showMerchant && <th className="px-3 py-3">Merchant</th>}
            <th className="px-3 py-3 whitespace-nowrap">Amount</th>
            <th className="px-3 py-3 whitespace-nowrap">Method</th>
            <th className="px-3 py-3 whitespace-nowrap">Status</th>
            <th className="px-3 py-3 whitespace-nowrap">Risk</th>
            <th className="px-3 py-3 whitespace-nowrap">Date</th>
            <th className="px-3 py-3 text-right whitespace-nowrap">View</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {transactions.map((txn) => (
            <tr
              key={txn.transaction_id}
              onClick={() => onSelectTransaction?.(txn)}
              className="group cursor-pointer transition hover:bg-slate-50/90"
            >
              <td className="px-4 py-3 whitespace-nowrap">
                <span className="font-mono text-[11.5px] font-semibold text-navy-900 group-hover:text-brand-600">
                  {txn.transaction_id}
                </span>
              </td>
              {showCustomer && (
                <td className="px-3 py-3">
                  <div className="font-medium text-slate-900 whitespace-nowrap">{txn.customer_name}</div>
                  <div className="text-[11px] text-slate-400 truncate max-w-[150px]">{txn.customer_email}</div>
                </td>
              )}
              {showMerchant && (
                <td className="px-3 py-3">
                  <div className="font-medium text-slate-900 whitespace-nowrap">{txn.merchant_name}</div>
                  <div className="text-[11px] text-slate-400 whitespace-nowrap">{txn.merchant_category}</div>
                </td>
              )}
              <td className="px-3 py-3 font-semibold text-navy-900 tabular-nums whitespace-nowrap">
                {formatCurrency(txn.amount)}
              </td>
              <td className="px-3 py-3">
                <MethodBadge method={txn.payment_method} />
              </td>
              <td className="px-3 py-3">
                <StatusBadge status={txn.status} />
              </td>
              <td className="px-3 py-3">
                <RiskBadge level={txn.risk_level} score={txn.risk_score} />
              </td>
              <td className="px-3 py-3 text-[11px] text-slate-500 whitespace-nowrap">
                {formatDateTime(txn.created_at)}
              </td>
              <td className="px-3 py-3 text-right">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition group-hover:bg-blue-50 group-hover:text-brand-600">
                  <ChevronRight className="h-4 w-4" />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
