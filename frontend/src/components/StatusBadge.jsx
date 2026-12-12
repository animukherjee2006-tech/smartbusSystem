const COLOR_MAP = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CONFIRMED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  SUCCESS: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',

  scheduled: 'bg-sky-50 text-sky-700 border-sky-200',
  'in-progress': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'on-trip': 'bg-indigo-50 text-indigo-700 border-indigo-200',

  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  maintenance: 'bg-amber-50 text-amber-700 border-amber-200',

  FAILED: 'bg-rose-50 text-rose-700 border-rose-200',
  CANCELLED: 'bg-slate-100 text-slate-600 border-slate-200',
  cancelled: 'bg-slate-100 text-slate-600 border-slate-200',
  inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  'off-duty': 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function StatusBadge({ status, label }) {
  const cls = COLOR_MAP[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${cls}`}
    >
      {label || String(status || '').replace(/-/g, ' ')}
    </span>
  );
}
