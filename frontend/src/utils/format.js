const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrCompactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function formatCurrency(value, compact = false) {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return '₹0.00';
  return compact ? inrCompactFormatter.format(num) : inrFormatter.format(num);
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatShortDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatPaymentMethodLabel(method) {
  if (method === 'UPI') return 'UPI';
  if (method === 'CARD') return 'Card';
  if (method === 'WALLET') return 'Wallet';
  return method || '—';
}

export function formatRoleLabel(role) {
  if (role === 'admin') return 'Administrator';
  if (role === 'merchant') return 'Merchant';
  return 'Customer';
}
