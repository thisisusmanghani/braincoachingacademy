export default function StatCard({ title, value, subtitle, icon: Icon, color = 'blue' }) {
  const colors = {
    blue:   'bg-slate-50 text-slate-700 border-slate-200',
    green:  'bg-emerald-50 text-emerald-700 border-emerald-100',
    yellow: 'bg-amber-50 text-amber-700 border-amber-100',
    red:    'bg-rose-50 text-rose-700 border-rose-100',
    purple: 'bg-violet-50 text-violet-700 border-violet-100',
  };
  return (
    <div className={`card border ${colors[color]} rounded-xl p-5`}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium opacity-70">{title}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
          {subtitle && <p className="text-xs opacity-60 mt-0.5">{subtitle}</p>}
        </div>
        {Icon && (
          <div className="w-11 h-11 rounded-xl bg-white/70 flex items-center justify-center shadow-sm">
            <Icon size={22} />
          </div>
        )}
      </div>
    </div>
  );
}
