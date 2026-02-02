function LowStockList({ items }) {
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div
          key={item.sku}
          className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3"
        >
          <div>
            <p className="text-sm font-semibold text-slate-900">{item.name}</p>
            <p className="text-xs text-slate-500">{item.sku}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold text-rose-600">{item.stock} left</p>
            <p className="text-xs text-slate-400">Reorder: {item.reorder}</p>
          </div>
        </div>
      ))}
    </div>
  )
}

export default LowStockList
