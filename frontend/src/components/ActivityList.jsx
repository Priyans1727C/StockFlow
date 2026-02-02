function ActivityList({ items }) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div
          key={item.id}
          className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-base">
            {item.icon}
          </div>
          <div>
            <p className="text-sm font-medium text-slate-900">{item.title}</p>
            <p className="text-xs text-slate-500">{item.subtitle}</p>
          </div>
          <span className="ml-auto text-xs text-slate-400">{item.time}</span>
        </div>
      ))}
    </div>
  )
}

export default ActivityList
