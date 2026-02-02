import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import ActivityList from '../components/ActivityList.jsx'
import ChartCard from '../components/ChartCard.jsx'
import InventoryTable from '../components/InventoryTable.jsx'
import LowStockList from '../components/LowStockList.jsx'
import QuickActions from '../components/QuickActions.jsx'
import SectionCard from '../components/SectionCard.jsx'
import StatCard from '../components/StatCard.jsx'
import {
  fetchDashboardStats,
  fetchInventoryValue,
  fetchInventoryStatus,
  fetchRecentActivity,
  fetchLowStockAlerts,
} from '../store/slices/dashboardSlice'

function Dashboard() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { stats, inventoryValue, inventoryStatus, recentActivity, lowStockAlerts, loading } =
    useSelector((state) => state.dashboard)

  useEffect(() => {
    dispatch(fetchDashboardStats())
    dispatch(fetchInventoryValue())
    dispatch(fetchInventoryStatus())
    dispatch(fetchRecentActivity())
    dispatch(fetchLowStockAlerts())
  }, [dispatch])

  const handleQuickActions = {
    addProduct: () => navigate('/products'),
    receivePurchase: () => navigate('/purchases'),
    createSales: () => navigate('/sales'),
  }

  const quickActionsWithHandlers = [
    {
      title: 'Add new product',
      description: 'Create product profiles with SKU, pricing, and images.',
      icon: '➕',
      onClick: handleQuickActions.addProduct,
    },
    {
      title: 'Receive purchase',
      description: 'Log incoming stock and update warehouses instantly.',
      icon: '📥',
      onClick: handleQuickActions.receivePurchase,
    },
    {
      title: 'Create sales order',
      description: 'Reserve inventory and generate invoices quickly.',
      icon: '🧾',
      onClick: handleQuickActions.createSales,
    },
  ]

  const formatCurrency = (value) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(value || 0)
  }

  // Format stats for display
  const displayStats = Array.isArray(stats)
    ? stats.map((stat) => ({
        ...stat,
        value:
          typeof stat.value === 'number' && stat.title.includes('$')
            ? formatCurrency(stat.value)
            : stat.value,
      }))
    : []

  // Format inventory status rows for InventoryTable
  const inventoryRows = Array.isArray(inventoryStatus)
    ? inventoryStatus.map((item) => ({
        sku: item.sku,
        name: item.name,
        brand: item.brand || '-',
        category: item.category || '-',
        stock: item.stock || 0,
        reorder: item.reorder_level || 0,
        status: item.status || 'InStock',
      }))
    : []

  // Format recent activity
  const activities = Array.isArray(recentActivity)
    ? recentActivity.map((activity) => ({
        id: activity.id,
        icon: activity.icon || '📋',
        title: activity.title,
        subtitle: activity.subtitle || '',
        time: activity.time || 'Recently',
      }))
    : []

  // Format low stock items
  const lowStock = Array.isArray(lowStockAlerts)
    ? lowStockAlerts.map((item) => ({
        sku: item.sku,
        name: item.name,
        stock: item.stock,
        reorder: item.reorder_level,
      }))
    : []

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
            Inventory Overview
          </p>
          <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
        </div>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {displayStats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ChartCard
            title="Inventory Value"
            subtitle={formatCurrency(inventoryValue.total || 0)}
          />
        </div>
        <SectionCard title="Recent Activity" action="View all">
          <ActivityList items={activities} />
        </SectionCard>
      </section>

      <section className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <SectionCard title="Inventory Status" action="Manage inventory">
            <InventoryTable rows={inventoryRows} />
          </SectionCard>
        </div>
        <div className="space-y-6">
          <SectionCard title="Low Stock Alerts" action="Restock">
            <LowStockList items={lowStock} />
          </SectionCard>
          <SectionCard title="Quick Actions">
            <QuickActions actions={quickActionsWithHandlers} />
          </SectionCard>
        </div>
      </section>
    </div>
  )
}

export default Dashboard
