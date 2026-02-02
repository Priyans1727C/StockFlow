function ChartCard({ title, subtitle, data }) {
  // Calculate chart dimensions
  const width = 400
  const height = 160
  const padding = 30
  const graphWidth = width - padding * 2
  const graphHeight = height - padding * 2

  // Get values from data
  const values = Array.isArray(data) ? data.map(d => d.revenue || d.spending || 0) : []
  
  if (!values.length) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-white to-slate-50 p-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <p className="text-lg font-semibold text-slate-900">{subtitle}</p>
          </div>
        </div>
        <div className="mt-6 h-40 w-full rounded-2xl border border-dashed border-slate-200 bg-white/60 flex items-center justify-center">
          <p className="text-sm text-slate-400">No data available</p>
        </div>
      </div>
    )
  }

  // Find min and max values
  const minValue = Math.min(...values)
  const maxValue = Math.max(...values)
  const range = maxValue - minValue || 1

  // Create SVG points for line chart
  const points = values.map((value, index) => {
    const x = padding + (index / (values.length - 1)) * graphWidth
    const y = padding + graphHeight - ((value - minValue) / range) * graphHeight
    return `${x},${y}`
  }).join(' ')

  // Format currency
  const formatCurrency = (value) => {
    if (value >= 1000000) {
      return `$${(value / 1000000).toFixed(1)}M`
    }
    if (value >= 1000) {
      return `$${(value / 1000).toFixed(1)}K`
    }
    return `$${value.toFixed(0)}`
  }

  // Get labels (show every nth point to avoid crowding)
  const labelInterval = Math.ceil(values.length / 4)
  const labels = []
  for (let i = 0; i < values.length; i += labelInterval) {
    if (Array.isArray(data) && data[i]) {
      const date = new Date(data[i].date)
      labels.push({
        index: i,
        label: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      })
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-white to-slate-50 p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="text-lg font-semibold text-slate-900">{subtitle}</p>
        </div>
        {maxValue > 0 && (
          <span className="text-xs font-semibold text-emerald-600">
            {formatCurrency(maxValue)}
          </span>
        )}
      </div>
      
      <div className="mt-6 w-full rounded-2xl border border-slate-200 bg-white p-3">
        <svg width="100%" height="180" viewBox={`0 0 ${width} ${height}`}>
          {/* Grid lines */}
          {[0, 1, 2, 3, 4].map((i) => (
            <line
              key={`grid-${i}`}
              x1={padding}
              y1={padding + (i * graphHeight) / 4}
              x2={width - padding}
              y2={padding + (i * graphHeight) / 4}
              stroke="#f1f5f9"
              strokeWidth="1"
            />
          ))}
          
          {/* Line chart */}
          <polyline
            points={points}
            fill="none"
            stroke="#10b981"
            strokeWidth="2"
          />
          
          {/* Data points */}
          {values.map((value, index) => {
            const x = padding + (index / (values.length - 1)) * graphWidth
            const y = padding + graphHeight - ((value - minValue) / range) * graphHeight
            return (
              <circle
                key={`point-${index}`}
                cx={x}
                cy={y}
                r="3"
                fill="#10b981"
                opacity="0.6"
              />
            )
          })}
          
          {/* Axes */}
          <line x1={padding} y1={padding} x2={padding} y2={padding + graphHeight} stroke="#cbd5e1" strokeWidth="1" />
          <line x1={padding} y1={padding + graphHeight} x2={width - padding} y2={padding + graphHeight} stroke="#cbd5e1" strokeWidth="1" />
        </svg>
      </div>

      {/* Date labels */}
      <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
        {labels.length > 0 ? (
          labels.map((label, i) => (
            <span key={i}>{label.label}</span>
          ))
        ) : (
          <>
            <span>Start</span>
            <span>Middle</span>
            <span>End</span>
          </>
        )}
      </div>
    </div>
  )
}

export default ChartCard
