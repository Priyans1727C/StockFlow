import { useTopbar } from './TopbarContext.jsx'

function Topbar() {
  const { config } = useTopbar()
  const {
    eyebrow,
    title,
    actions,
    showSearch = true,
    searchPlaceholder,
  } = config || {}

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
          {eyebrow || 'Inventory Overview'}
        </p>
        <h1 className="text-2xl font-semibold text-slate-900">{title || 'Dashboard'}</h1>
      </div>

      <div className="flex flex-1 flex-wrap items-center justify-end gap-3">
        {showSearch ? (
          <div className="flex w-full max-w-md items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-500">
            <span className="text-base">🔍</span>
            <input
              className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
              placeholder={
                searchPlaceholder || 'Search products, suppliers, invoices'
              }
              type="text"
            />
          </div>
        ) : null}
        {actions ? <div className="flex items-center gap-3">{actions}</div> : null}
        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-sm font-semibold text-white">
            AM
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold text-slate-900">Amina Musa</p>
            <p className="text-xs text-slate-500">Inventory Manager</p>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Topbar
