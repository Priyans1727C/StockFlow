function StatCard({ title, value, change, trend }) {
  const trendStyles = trend === 'up'
    ? 'bg-emerald-100 text-emerald-700'
    : 'bg-rose-100 text-rose-700'

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <span className={`rounded-full px-2 py-1 text-xs font-semibold ${trendStyles}`}>
          {change}
        </span>
      </div>
      <p className="mt-4 text-3xl font-semibold text-slate-900">{value}</p>
    </div>
  )
}

export default StatCard
