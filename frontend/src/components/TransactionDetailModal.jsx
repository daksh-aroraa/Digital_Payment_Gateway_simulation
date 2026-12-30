import { X, ShieldAlert, ShieldCheck, AlertTriangle, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import { formatCurrency, formatDateTime, formatPaymentMethodLabel } from '../utils/format';
import { MethodBadge, RiskBadge, StatusBadge } from './StatusBadge';

export default function TransactionDetailModal({ transaction, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!transaction) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(transaction.transaction_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const riskBarColor =
    transaction.risk_level === 'HIGH'
      ? 'bg-rose-500'
      : transaction.risk_level === 'MEDIUM'
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  const riskBoxClasses =
    transaction.risk_level === 'HIGH'
      ? 'border-rose-200 bg-rose-50/70'
      : transaction.risk_level === 'MEDIUM'
      ? 'border-amber-200 bg-amber-50/70'
      : 'border-emerald-200 bg-emerald-50/60';

  const RiskIcon =
    transaction.risk_level === 'HIGH'
      ? ShieldAlert
      : transaction.risk_level === 'MEDIUM'
      ? AlertTriangle
      : ShieldCheck;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-100 bg-slate-50/70 px-6 py-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              Simulated Transaction Receipt
            </p>
            <div className="mt-1.5 flex items-center gap-2">
              <span className="font-mono text-sm font-semibold text-navy-900">
                {transaction.transaction_id}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-200/70 hover:text-navy-900"
                title="Copy transaction ID"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
            aria-label="Close transaction details"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/80 px-4 py-4">
            <div>
              <p className="text-xs font-medium text-slate-500">Amount</p>
              <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-navy-900 tabular-nums">
                {formatCurrency(transaction.amount)}
              </p>
            </div>
            <div className="flex flex-col items-end gap-2">
              <StatusBadge status={transaction.status} />
              <MethodBadge method={transaction.payment_method} />
            </div>
          </div>

          <dl className="grid grid-cols-1 gap-x-6 gap-y-3.5 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-slate-500">Customer</dt>
              <dd className="mt-0.5 font-semibold text-navy-900">{transaction.customer_name}</dd>
              <dd className="text-xs text-slate-500">{transaction.customer_email}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Merchant</dt>
              <dd className="mt-0.5 font-semibold text-navy-900">{transaction.merchant_name}</dd>
              <dd className="text-xs text-slate-500">{transaction.merchant_category}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Method & Reference</dt>
              <dd className="mt-0.5 font-medium text-slate-800">
                {formatPaymentMethodLabel(transaction.payment_method)}
                {transaction.payment_reference ? ` · ${transaction.payment_reference}` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Date & Time</dt>
              <dd className="mt-0.5 font-medium text-slate-800">
                {formatDateTime(transaction.created_at)}
              </dd>
            </div>
          </dl>

          <div className={`rounded-xl border p-4 ${riskBoxClasses}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <RiskIcon className="h-4 w-4 text-navy-900" />
                <span className="text-xs font-bold uppercase tracking-wider text-navy-900">
                  Fraud Risk Assessment
                </span>
              </div>
              <RiskBadge level={transaction.risk_level} />
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Rule-based Risk Score</span>
                <span className="tabular-nums">{transaction.risk_score} / 100</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/80">
                <div
                  className={`h-full rounded-full transition-all ${riskBarColor}`}
                  style={{ width: `${Math.max(4, Math.min(100, transaction.risk_score))}%` }}
                />
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-700">{transaction.risk_reason}</p>
          </div>

          <p className="rounded-lg bg-slate-50 px-3 py-2 text-center text-[11px] font-medium text-slate-500">
            Academic simulation only — no real bank account, UPI handle, or card was charged.
          </p>
        </div>

        <div className="flex justify-end border-t border-slate-100 px-6 py-4">
          <button type="button" onClick={onClose} className="fin-btn-secondary">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
