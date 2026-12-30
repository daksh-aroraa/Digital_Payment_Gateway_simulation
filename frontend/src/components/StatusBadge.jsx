import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Wallet,
  XCircle,
} from 'lucide-react';
import { formatPaymentMethodLabel } from '../utils/format';

export function StatusBadge({ status }) {
  if (status === 'SUCCESS') {
    return (
      <span className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
        Success
      </span>
    );
  }
  if (status === 'FAILED') {
    return (
      <span className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/20">
        <XCircle className="h-3.5 w-3.5 shrink-0" />
        Failed
      </span>
    );
  }
  return (
    <span className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/20">
      <Clock className="h-3.5 w-3.5 shrink-0" />
      Pending
    </span>
  );
}

export function RiskBadge({ level, score }) {
  const showScore = typeof score === 'number';
  if (level === 'HIGH') {
    return (
      <span className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-600/25">
        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
        High{showScore ? ` · ${score}` : ' Risk'}
      </span>
    );
  }
  if (level === 'MEDIUM') {
    return (
      <span className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 ring-1 ring-inset ring-amber-600/25">
        <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
        Medium{showScore ? ` · ${score}` : ' Risk'}
      </span>
    );
  }
  return (
    <span className="inline-flex whitespace-nowrap items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
      Low{showScore ? ` · ${score}` : ' Risk'}
    </span>
  );
}

export function MethodBadge({ method }) {
  const Icon = method === 'CARD' ? CreditCard : method === 'WALLET' ? Wallet : Smartphone;
  return (
    <span className="inline-flex whitespace-nowrap items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
      <Icon className="h-3.5 w-3.5 shrink-0 text-slate-500" />
      {formatPaymentMethodLabel(method)}
    </span>
  );
}
