function QuickActions({ actions }) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {actions.map((action) => (
        <button
          key={action.title}
          type="button"
          onClick={action.onClick}
          className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-left transition hover:border-slate-300 hover:bg-slate-50 active:scale-95"
        >
          <span className="text-xl">{action.icon}</span>
          <p className="text-sm font-semibold text-slate-900">{action.title}</p>
          <p className="text-xs text-slate-500">{action.description}</p>
        </button>
      ))}
    </div>
  )
}

export default QuickActions
