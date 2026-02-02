const statusStyles = {
  InStock: 'bg-emerald-100 text-emerald-700',
  LowStock: 'bg-amber-100 text-amber-700',
  OutOfStock: 'bg-rose-100 text-rose-700',
}

function InventoryTable({ rows }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200">
      <table className="w-full text-left text-sm">
        <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
          <tr>
            <th className="px-4 py-3">SKU</th>
            <th className="px-4 py-3">Product</th>
            <th className="px-4 py-3">Category</th>
            <th className="px-4 py-3">Stock</th>
            <th className="px-4 py-3">Reorder</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {rows.map((row) => (
            <tr key={row.sku} className="bg-white">
              <td className="px-4 py-3 font-semibold text-slate-700">{row.sku}</td>
              <td className="px-4 py-3">
                <p className="font-medium text-slate-900">{row.name}</p>
                <p className="text-xs text-slate-400">{row.brand}</p>
              </td>
              <td className="px-4 py-3 text-slate-600">{row.category}</td>
              <td className="px-4 py-3 text-slate-600">{row.stock}</td>
              <td className="px-4 py-3 text-slate-600">{row.reorder}</td>
              <td className="px-4 py-3">
                <span
                  className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                    statusStyles[row.status] || 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {row.status.replace(/([A-Z])/g, ' $1').trim()}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default InventoryTable
