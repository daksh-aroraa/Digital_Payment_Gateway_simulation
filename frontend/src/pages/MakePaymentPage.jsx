import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  FlaskConical,
  IndianRupee,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Store,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api/client';
import DashboardLayout from '../components/DashboardLayout';
import ErrorBanner from '../components/ErrorBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import { RiskBadge, StatusBadge } from '../components/StatusBadge';
import { formatCurrency, formatDateTime, formatPaymentMethodLabel } from '../utils/format';

const AMOUNT_PRESETS = [250, 1200, 5500, 30000, 80000];

const METHODS = [
  {
    id: 'UPI',
    label: 'UPI',
    desc: 'Instant demo handle',
    icon: Smartphone,
  },
  {
    id: 'CARD',
    label: 'Card',
    desc: 'Dummy last 4 digits only',
    icon: CreditCard,
  },
  {
    id: 'WALLET',
    label: 'Wallet',
    desc: 'Simulated wallet balance',
    icon: Wallet,
  },
];

export default function MakePaymentPage() {
  const [merchants, setMerchants] = useState([]);
  const [loadingMerchants, setLoadingMerchants] = useState(true);
  const [fetchError, setFetchError] = useState('');

  const [merchantId, setMerchantId] = useState('');
  const [amount, setAmount] = useState('1200');
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [upiHandle, setUpiHandle] = useState('student@finnova');
  const [cardBrand, setCardBrand] = useState('VISA');
  const [cardLast4, setCardLast4] = useState('4242');
  const [walletProvider, setWalletProvider] = useState('Finnova Demo Wallet');

  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [result, setResult] = useState(null);

  const loadMerchants = useCallback(async () => {
    setLoadingMerchants(true);
    setFetchError('');
    try {
      const res = await api.get('/merchants');
      setMerchants(res.data);
      if (res.data.length > 0) {
        setMerchantId((prev) => prev || String(res.data[0].id));
      }
    } catch (err) {
      setFetchError(getErrorMessage(err, 'Could not load registered merchants.'));
    } finally {
      setLoadingMerchants(false);
    }
  }, []);

  useEffect(() => {
    loadMerchants();
  }, [loadMerchants]);

  const selectedMerchant = merchants.find((m) => String(m.id) === String(merchantId));

  const validateBeforeConfirm = () => {
    setSubmitError('');
    if (!merchantId) {
      setSubmitError('Please select a merchant.');
      return false;
    }
    const num = Number(amount);
    if (!amount || Number.isNaN(num) || num <= 0) {
      setSubmitError('Please enter a valid payment amount greater than ₹0.');
      return false;
    }
    if (num > 10000000) {
      setSubmitError('Simulated amount cannot exceed ₹1,00,00,000.');
      return false;
    }
    if (paymentMethod === 'UPI' && upiHandle.trim()) {
      const ok = /^[a-zA-Z0-9._-]{2,40}@[a-zA-Z0-9]{2,20}$/.test(upiHandle.trim());
      if (!ok) {
        setSubmitError('Enter a valid demo UPI ID (for example: name@finnova).');
        return false;
      }
    }
    if (paymentMethod === 'CARD' && cardLast4.trim()) {
      if (!/^\d{4}$/.test(cardLast4.trim())) {
        setSubmitError('Enter only 4 dummy digits (never enter a real card number or CVV).');
        return false;
      }
    }
    return true;
  };

  const handleReview = (e) => {
    e.preventDefault();
    if (validateBeforeConfirm()) {
      setConfirming(true);
    }
  };

  const handleProcessPayment = async () => {
    setSubmitting(true);
    setSubmitError('');
    try {
      const payload = {
        merchant_id: Number(merchantId),
        amount: Number(amount).toFixed(2),
        payment_method: paymentMethod,
      };
      if (paymentMethod === 'UPI' && upiHandle.trim()) {
        payload.upi_handle = upiHandle.trim();
      } else if (paymentMethod === 'CARD') {
        payload.card_brand = cardBrand;
        payload.card_last4 = cardLast4.trim() || '4242';
      } else if (paymentMethod === 'WALLET') {
        payload.wallet_provider = walletProvider;
      }

      const res = await api.post('/transactions/payment', payload);
      setResult(res.data);
      setConfirming(false);
    } catch (err) {
      setSubmitError(getErrorMessage(err, 'Payment simulation failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const resetFlow = () => {
    setResult(null);
    setConfirming(false);
    setSubmitError('');
  };

  const amountNum = Number(amount || 0);
  const amountRiskHint =
    amountNum >= 75000
      ? 'Amount ≥ ₹75,000 will trigger the Very High Amount fraud rule (+45 risk points).'
      : amountNum >= 25000
      ? 'Amount ≥ ₹25,000 will trigger the High Amount fraud rule (+25 risk points).'
      : null;

  return (
    <DashboardLayout
      title="Make a Simulated Payment"
      subtitle="No real money is transferred. Fraud scoring runs automatically before saving to PostgreSQL."
      actions={
        <Link to="/transactions" className="fin-btn-secondary">
          <ArrowLeft className="h-4 w-4" />
          History
        </Link>
      }
    >
      {loadingMerchants ? (
        <LoadingSpinner label="Loading merchants..." />
      ) : fetchError ? (
        <ErrorBanner message={fetchError} onRetry={loadMerchants} />
      ) : result ? (
        /* Result Receipt Screen */
        <div className="mx-auto max-w-2xl">
          <div className="fin-card overflow-hidden">
            <div
              className={`px-6 py-8 text-center text-white ${
                result.status === 'SUCCESS'
                  ? 'bg-gradient-to-br from-emerald-600 to-emerald-700'
                  : result.status === 'FAILED'
                  ? 'bg-gradient-to-br from-rose-600 to-rose-700'
                  : 'bg-gradient-to-br from-amber-500 to-amber-600'
              }`}
            >
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/20">
                {result.status === 'SUCCESS' ? (
                  <CheckCircle2 className="h-8 w-8" />
                ) : result.status === 'FAILED' ? (
                  <XCircle className="h-8 w-8" />
                ) : (
                  <Clock className="h-8 w-8" />
                )}
              </div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-white/85">
                Simulated Payment {result.status}
              </p>
              <p className="mt-1 text-3xl font-extrabold tabular-nums">
                {formatCurrency(result.amount)}
              </p>
              <p className="mt-2 font-mono text-xs text-white/90">{result.transaction_id}</p>
            </div>

            <div className="space-y-5 p-6">
              <div className="grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-xs text-slate-500">Paid To</p>
                  <p className="font-bold text-navy-900">{result.merchant_name}</p>
                  <p className="text-xs text-slate-500">{result.merchant_category}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Payment Method</p>
                  <p className="font-bold text-navy-900">
                    {formatPaymentMethodLabel(result.payment_method)}
                  </p>
                  <p className="text-xs text-slate-500">{result.payment_reference}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Gateway Status</p>
                  <div className="mt-1">
                    <StatusBadge status={result.status} />
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Timestamp</p>
                  <p className="font-medium text-slate-800">{formatDateTime(result.created_at)}</p>
                </div>
              </div>

              <div
                className={`rounded-xl border p-4 ${
                  result.risk_level === 'HIGH'
                    ? 'border-rose-200 bg-rose-50/70'
                    : result.risk_level === 'MEDIUM'
                    ? 'border-amber-200 bg-amber-50/70'
                    : 'border-emerald-200 bg-emerald-50/70'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy-900">
                    {result.risk_level === 'LOW' ? (
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <ShieldAlert className="h-4 w-4 text-rose-600" />
                    )}
                    Fraud Detection Evaluation
                  </span>
                  <RiskBadge level={result.risk_level} score={result.risk_score} />
                </div>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white">
                  <div
                    className={`h-full rounded-full ${
                      result.risk_level === 'HIGH'
                        ? 'bg-rose-500'
                        : result.risk_level === 'MEDIUM'
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                    }`}
                    style={{ width: `${Math.max(4, result.risk_score)}%` }}
                  />
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-700">{result.risk_reason}</p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button type="button" onClick={resetFlow} className="fin-btn-secondary">
                  Make Another Payment
                </button>
                <Link to="/transactions" className="fin-btn-primary">
                  View in Transaction History
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Payment Form */}
          <form onSubmit={handleReview} className="fin-card space-y-6 p-6 lg:col-span-8">
            <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-brand-700">
              <FlaskConical className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                <strong>Simulation Security Notice:</strong> Never enter real UPI PINs, card
                numbers, CVVs, or banking passwords. This academic gateway only uses dummy labels
                and controlled probability outcomes.
              </p>
            </div>

            <ErrorBanner message={submitError} />

            {/* Step 1: Select Merchant */}
            <div>
              <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Select Registered Merchant
              </label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {merchants.map((m) => {
                  const active = String(merchantId) === String(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setMerchantId(String(m.id));
                        setConfirming(false);
                      }}
                      className={`flex items-center gap-3 rounded-xl border p-3.5 text-left transition ${
                        active
                          ? 'border-brand-600 bg-blue-50/60 ring-2 ring-brand-600/15'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          active ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        <Store className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-navy-900">{m.business_name}</p>
                        <p className="truncate text-xs text-slate-500">{m.category}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2: Enter Amount */}
            <div>
              <label
                htmlFor="amount"
                className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500"
              >
                2. Payment Amount (INR)
              </label>
              <div className="relative">
                <IndianRupee className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="amount"
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => {
                    setAmount(e.target.value);
                    setConfirming(false);
                  }}
                  placeholder="0.00"
                  className="fin-input pl-10 text-lg font-bold tabular-nums"
                />
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {AMOUNT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setAmount(String(preset));
                      setConfirming(false);
                    }}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      Number(amount) === preset
                        ? 'bg-navy-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    ₹{preset.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
              {amountRiskHint && (
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
                  <ShieldAlert className="h-3.5 w-3.5" />
                  {amountRiskHint}
                </p>
              )}
            </div>

            {/* Step 3: Payment Method */}
            <div>
              <label className="mb-2.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                3. Select Payment Method
              </label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {METHODS.map((m) => {
                  const Icon = m.icon;
                  const active = paymentMethod === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(m.id);
                        setConfirming(false);
                      }}
                      className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition ${
                        active
                          ? 'border-brand-600 bg-blue-50/60 ring-2 ring-brand-600/15'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <Icon className={`h-5 w-5 ${active ? 'text-brand-600' : 'text-slate-400'}`} />
                      <span className="mt-2 text-sm font-bold text-navy-900">{m.label}</span>
                      <span className="text-[11px] text-slate-500">{m.desc}</span>
                    </button>
                  );
                })}
              </div>

              {/* Strictly non-sensitive dummy details */}
              <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/80 p-4">
                {paymentMethod === 'UPI' && (
                  <div>
                    <label htmlFor="upiHandle" className="mb-1 block text-xs font-semibold text-slate-700">
                      Dummy UPI Handle (Optional — no PIN required)
                    </label>
                    <input
                      id="upiHandle"
                      type="text"
                      value={upiHandle}
                      onChange={(e) => setUpiHandle(e.target.value)}
                      placeholder="yourname@finnova"
                      className="fin-input"
                    />
                  </div>
                )}

                {paymentMethod === 'CARD' && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="cardBrand" className="mb-1 block text-xs font-semibold text-slate-700">
                        Demo Card Network
                      </label>
                      <select
                        id="cardBrand"
                        value={cardBrand}
                        onChange={(e) => setCardBrand(e.target.value)}
                        className="fin-input"
                      >
                        <option value="VISA">VISA (Demo)</option>
                        <option value="MASTERCARD">Mastercard (Demo)</option>
                        <option value="RUPAY">RuPay (Demo)</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="cardLast4" className="mb-1 block text-xs font-semibold text-slate-700">
                        Dummy Last 4 Digits (No CVV/PAN)
                      </label>
                      <input
                        id="cardLast4"
                        type="text"
                        maxLength={4}
                        value={cardLast4}
                        onChange={(e) => setCardLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="4242"
                        className="fin-input font-mono"
                      />
                    </div>
                  </div>
                )}

                {paymentMethod === 'WALLET' && (
                  <div>
                    <label htmlFor="walletProvider" className="mb-1 block text-xs font-semibold text-slate-700">
                      Simulated Wallet Provider
                    </label>
                    <select
                      id="walletProvider"
                      value={walletProvider}
                      onChange={(e) => setWalletProvider(e.target.value)}
                      className="fin-input"
                    >
                      <option value="Finnova Demo Wallet">Finnova Demo Wallet</option>
                      <option value="CampusPay Demo">CampusPay Demo</option>
                      <option value="Sandbox Wallet Lite">Sandbox Wallet Lite</option>
                    </select>
                  </div>
                )}
              </div>
            </div>

            {!confirming && (
              <div className="flex justify-end">
                <button type="submit" className="fin-btn-primary px-6 py-3">
                  Review & Confirm Payment
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </form>

          {/* Right Summary / Confirmation Card */}
          <div className="space-y-4 lg:col-span-4">
            <div className="fin-card p-6">
              <h3 className="text-sm font-bold text-navy-900">Payment Summary</h3>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Merchant</dt>
                  <dd className="text-right font-semibold text-navy-900">
                    {selectedMerchant?.business_name || '—'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Category</dt>
                  <dd className="text-right text-slate-700">{selectedMerchant?.category || '—'}</dd>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <dt className="text-slate-500">Method</dt>
                  <dd className="font-semibold text-navy-900">
                    {formatPaymentMethodLabel(paymentMethod)}
                  </dd>
                </div>
                <div className="border-t border-slate-100 pt-3 flex items-center justify-between">
                  <dt className="font-semibold text-slate-700">Simulated Total</dt>
                  <dd className="text-xl font-extrabold text-navy-900 tabular-nums">
                    {formatCurrency(amountNum > 0 ? amountNum : 0)}
                  </dd>
                </div>
              </dl>

              {confirming ? (
                <div className="mt-5 space-y-2.5 rounded-xl border border-brand-200 bg-blue-50/70 p-3.5">
                  <p className="text-xs font-semibold text-brand-700">
                    Ready to submit? The backend will evaluate fraud rules and generate a simulated
                    outcome.
                  </p>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleProcessPayment}
                    className="fin-btn-accent w-full py-2.5"
                  >
                    {submitting ? 'Processing Simulation...' : 'Confirm Simulated Payment'}
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => setConfirming(false)}
                    className="fin-btn-secondary w-full py-2 text-xs"
                  >
                    Edit Details
                  </button>
                </div>
              ) : (
                <p className="mt-5 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
                  Tip: Try sending two payments quickly or using the ₹80,000 preset to watch the
                  rule-based fraud detector elevate the risk level live.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
