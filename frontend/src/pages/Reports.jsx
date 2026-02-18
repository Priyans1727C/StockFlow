import { useEffect, useState, useCallback, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import SectionCard from '../components/SectionCard.jsx'
import ChartCard from '../components/ChartCard.jsx'
import { useTopbar } from '../components/TopbarContext.jsx'
import {
  fetchDashboard,
  fetchRevenueTrend,
  fetchPurchaseTrend,
  fetchTopProducts,
  fetchTopSuppliers,
  setTimeframe,
} from '../store/slices/reportsSlice'

function Reports() {
  const dispatch = useDispatch()
  const { setConfig } = useTopbar()
  const {
    dashboard,
    revenueTrend,
    purchaseTrend,
    topProducts,
    topSuppliers,
    timeframe,
    loading,
  } = useSelector((state) => state.reports)

  const [selectedTimeframe, setSelectedTimeframe] = useState('last_30_days')

  useEffect(() => {
    dispatch(fetchDashboard({ timeframe: selectedTimeframe }))
    dispatch(fetchRevenueTrend({ timeframe: selectedTimeframe }))
    dispatch(fetchPurchaseTrend({ timeframe: selectedTimeframe }))
    dispatch(fetchTopProducts({ timeframe: selectedTimeframe }))
    dispatch(fetchTopSuppliers({ timeframe: selectedTimeframe }))
  }, [dispatch, selectedTimeframe])

  const handleTimeframeChange = useCallback(
    (e) => {
      setSelectedTimeframe(e.target.value)
      dispatch(setTimeframe(e.target.value))
    },
    [dispatch]
  )

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(value || 0)
  }

  const topbarConfig = useMemo(
    () => ({
      eyebrow: 'Analytics & Insights',
      title: 'Reports',
      actions: (
        <div className="flex gap-3">
          <select
            value={selectedTimeframe}
            onChange={handleTimeframeChange}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700"
          >
            <option value="last_7_days">Last 7 Days</option>
            <option value="last_30_days">Last 30 Days</option>
            <option value="last_90_days">Last 90 Days</option>
            <option value="this_year">This Year</option>
          </select>
          <button
            type="button"
            disabled={loading}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Generate Report'}
          </button>
        </div>
      ),
    }),
    [handleTimeframeChange, loading, selectedTimeframe]
  )

  useEffect(() => {
    setConfig(topbarConfig)
  }, [setConfig, topbarConfig])

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Revenue (MTD)</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">
            {formatCurrency(dashboard.revenue_mtd)}
          </p>
          <p
            className={`mt-1 text-sm ${
              dashboard.revenue_change >= 0 ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {dashboard.revenue_change >= 0 ? '+' : ''}
            {dashboard.revenue_change?.toFixed(1) || 0}% from last month
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Expenses (MTD)</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">
            {formatCurrency(dashboard.expenses_mtd)}
          </p>
          <p
            className={`mt-1 text-sm ${
              dashboard.expenses_change >= 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {dashboard.expenses_change >= 0 ? '+' : ''}
            {dashboard.expenses_change?.toFixed(1) || 0}% from last month
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Profit Margin</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">
            {dashboard.profit_margin?.toFixed(1) || 0}%
          </p>
          <p className="mt-1 text-sm text-emerald-600">
            +{dashboard.profit_margin_change?.toFixed(1) || 0}% from last month
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Inventory Turnover</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">
            {dashboard.inventory_turnover?.toFixed(1) || 0}x
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Industry avg: {dashboard.industry_avg?.toFixed(1) || 0}x
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Sales Revenue" subtitle="Monthly Trend" data={revenueTrend} />
        <ChartCard title="Purchase Spending" subtitle="Monthly Trend" data={purchaseTrend} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Top Selling Products">
          <div className="space-y-3">
            {Array.isArray(topProducts) && topProducts.length > 0 ? (
              topProducts.map((product, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{product.name}</p>
                    <p className="text-xs text-slate-500">
                      {product.units_sold || 0} units sold
                    </p>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatCurrency(product.total_revenue)}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">No data available</p>
            )}
          </div>
        </SectionCard>

        <SectionCard title="Top Suppliers by Volume">
          <div className="space-y-3">
            {Array.isArray(topSuppliers) && topSuppliers.length > 0 ? (
              topSuppliers.map((supplier, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{supplier.name}</p>
                    <p className="text-xs text-slate-500">{supplier.total_orders} orders</p>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">
                    {formatCurrency(supplier.total_spent)}
                  </p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-500">No data available</p>
            )}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Available Reports">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              title: 'Inventory Valuation',
              description: 'Current stock value by category',
              icon: '📊',
            },
            {
              title: 'Stock Movement',
              description: 'Incoming and outgoing stock trends',
              icon: '📦',
            },
            {
              title: 'Low Stock Alert',
              description: 'Products below reorder level',
              icon: '⚠️',
            },
            {
              title: 'Sales Performance',
              description: 'Revenue and profit analysis',
              icon: '💰',
            },
            {
              title: 'Purchase History',
              description: 'Supplier purchase trends',
              icon: '🧾',
            },
            {
              title: 'Customer Analytics',
              description: 'Top customers and order patterns',
              icon: '👥',
            },
          ].map((report, i) => (
            <button
              key={i}
              type="button"
              className="flex flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-slate-300"
            >
              <span className="text-2xl">{report.icon}</span>
              <p className="text-sm font-semibold text-slate-900">{report.title}</p>
              <p className="text-xs text-slate-500">{report.description}</p>
              <span className="mt-2 text-xs font-medium text-slate-900">Generate →</span>
            </button>
          ))}
        </div>
      </SectionCard>
    </div>
  )
}

export default Reports
