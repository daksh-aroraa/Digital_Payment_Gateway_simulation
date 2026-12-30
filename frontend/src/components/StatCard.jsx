const TONE_MAP = {
  navy: 'bg-navy-900/5 text-navy-900',
  blue: 'bg-blue-50 text-brand-600',
  emerald: 'bg-emerald-50 text-emerald-600',
  rose: 'bg-rose-50 text-rose-600',
  amber: 'bg-amber-50 text-amber-600',
};

export default function StatCard({ title, value, subtitle, icon: Icon, tone = 'blue' }) {
  const toneClasses = TONE_MAP[tone] || TONE_MAP.blue;

  return (
    <div className="fin-card p-5 transition duration-200 hover:border-slate-300/90 hover:shadow-elevated">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{title}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-navy-900 tabular-nums truncate">
            {value}
          </p>
          {subtitle && <p className="mt-1 text-xs text-slate-500 truncate">{subtitle}</p>}
        </div>
        {Icon && (
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${toneClasses}`}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </div>
  );
}
