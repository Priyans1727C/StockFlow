import { useState, useEffect, useCallback, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import SectionCard from '../components/SectionCard.jsx'
import { fetchPurchases, fetchPurchaseStats, createPurchase, updatePurchase, deletePurchase } from '../store/slices/purchasesSlice'
import { fetchSuppliers } from '../store/slices/suppliersSlice'
import { fetchProducts } from '../store/slices/productsSlice'
import { useTopbar } from '../components/TopbarContext.jsx'

const statusStyles = {
  PAID: 'bg-emerald-100 text-emerald-700',
  PENDING: 'bg-amber-100 text-amber-700',
  PARTIAL: 'bg-blue-100 text-blue-700',
  CANCELLED: 'bg-rose-100 text-rose-700',
}

function Purchases() {
  const dispatch = useDispatch()
  const { setConfig } = useTopbar()
  const { items: purchases, stats, loading } = useSelector((state) => state.purchases)
  const { items: suppliers } = useSelector((state) => state.suppliers)
  const { items: products } = useSelector((state) => state.products)

  const [showModal, setShowModal] = useState(false)
  const [filter, setFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState({
    supplier: '',
    purchase_date: new Date().toISOString().split('T')[0],
    expected_delivery_date: '',
    payment_terms: 'Net 30',
    notes: '',
    items: [
      {
        product_id: '',
        quantity: 1,
        unit_cost: 0,
      },
    ],
  })

  useEffect(() => {
    dispatch(fetchPurchases())
    dispatch(fetchPurchaseStats())
    dispatch(fetchSuppliers())
    dispatch(fetchProducts())
  }, [dispatch])

  const handleOpenModal = useCallback((purchase = null) => {
    if (purchase) {
      setEditingId(purchase.id)
      setFormData({
        supplier: purchase.supplier,
        purchase_date: purchase.purchase_date,
        expected_delivery_date: purchase.expected_delivery_date || '',
        payment_terms: purchase.payment_terms || 'Net 30',
        notes: purchase.notes || '',
        items:
          purchase.items?.length > 0
            ? purchase.items.map((item) => ({
                product_id: item.product || '',
                quantity: item.quantity || 1,
                unit_cost: item.unit_cost || 0,
              }))
            : [
                {
                  product_id: '',
                  quantity: 1,
                  unit_cost: 0,
                },
              ],
      })
    } else {
      setEditingId(null)
      setFormData({
        supplier: '',
        purchase_date: new Date().toISOString().split('T')[0],
        expected_delivery_date: '',
        payment_terms: 'Net 30',
        notes: '',
        items: [
          {
            product_id: '',
            quantity: 1,
            unit_cost: 0,
          },
        ],
      })
    }
    setShowModal(true)
  }, [])

  const handleCloseModal = useCallback(() => {
    setShowModal(false)
    setEditingId(null)
    setFormData({
      supplier: '',
      purchase_date: new Date().toISOString().split('T')[0],
      expected_delivery_date: '',
      payment_terms: 'Net 30',
      notes: '',
      items: [
        {
          product_id: '',
          quantity: 1,
          unit_cost: 0,
        },
      ],
    })
  }, [])

  const topbarConfig = useMemo(
    () => ({
      eyebrow: 'Procurement Management',
      title: 'Purchases',
      actions: (
        <button
          type="button"
          onClick={() => handleOpenModal()}
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800"
        >
          Create Purchase Order
        </button>
      ),
    }),
    [handleOpenModal]
  )

  useEffect(() => {
    setConfig(topbarConfig)
  }, [setConfig, topbarConfig])

  const handleAddItem = () => {
    setFormData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          product_id: '',
          quantity: 1,
          unit_cost: 0,
        },
      ],
    }))
  }

  const handleRemoveItem = (index) => {
    setFormData((prev) => {
      const nextItems = prev.items.filter((_, idx) => idx !== index)
      return {
        ...prev,
        items: nextItems.length > 0 ? nextItems : [{ product_id: '', quantity: 1, unit_cost: 0 }],
      }
    })
  }

  const handleItemChange = (index, field, value) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.map((item, idx) =>
        idx === index
          ? {
              ...item,
              [field]: value,
            }
          : item
      ),
    }))
  }

  const totalAmount = formData.items.reduce((sum, item) => {
    const qty = Number(item.quantity) || 0
    const cost = Number(item.unit_cost) || 0
    return sum + qty * cost
  }, 0)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.supplier) return

    try {
      if (editingId) {
        await dispatch(updatePurchase({ id: editingId, data: formData }))
      } else {
        await dispatch(createPurchase(formData))
      }
      dispatch(fetchPurchases())
      dispatch(fetchPurchaseStats())
      handleCloseModal()
    } catch (err) {
      console.error('Error saving purchase:', err)
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this purchase?')) {
      try {
        await dispatch(deletePurchase(id))
        dispatch(fetchPurchases())
        dispatch(fetchPurchaseStats())
      } catch (err) {
        console.error('Error deleting purchase:', err)
      }
    }
  }

  const filteredPurchases = purchases.filter((purchase) => {
    const matchesFilter = filter === 'all' || purchase.status === filter.toUpperCase()
    const matchesSearch =
      (purchase.po_number && purchase.po_number.toLowerCase().includes(searchTerm.toLowerCase())) ||
      (purchase.supplier_name && purchase.supplier_name.toLowerCase().includes(searchTerm.toLowerCase()))
    return matchesFilter && matchesSearch
  })

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">This Month</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">${stats.this_month.toLocaleString()}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Pending Orders</p>
          <p className="mt-2 text-3xl font-semibold text-amber-600">{stats.pending_orders}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Total Orders</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{stats.total_orders.toLocaleString()}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Avg Order Value</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">${stats.avg_order_value.toLocaleString()}</p>
        </div>
      </div>

      <SectionCard title="Purchase Orders">
        <div className="mb-4 flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="Search by PO number or supplier..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-700 outline-none focus:border-slate-300 focus:bg-white"
          />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700"
          >
            <option value="all">All Status</option>
            <option value="PAID">Paid</option>
            <option value="PENDING">Pending</option>
            <option value="PARTIAL">Partial</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <button
            type="button"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700"
          >
            Export
          </button>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">PO Number</th>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Received</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredPurchases.map((purchase) => (
                <tr key={purchase.id} className="bg-white">
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    {purchase.po_number || purchase.invoice_no}
                  </td>
                  <td className="px-4 py-3 text-slate-700">{purchase.supplier_name || 'N/A'}</td>
                  <td className="px-4 py-3 text-slate-600">{purchase.purchase_date}</td>
                  <td className="px-4 py-3 text-slate-600">{purchase.total_items || 0}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    ${(purchase.total_amount || 0).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                        statusStyles[purchase.status] || 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {purchase.status || 'Unknown'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {purchase.received_date || '-'}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenModal(purchase)}
                        className="text-slate-500 hover:text-slate-900"
                      >
                        👁️
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(purchase.id)}
                        className="text-slate-500 hover:text-rose-600"
                      >
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-3xl rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">
                {editingId ? 'Edit Purchase Order' : 'Create Purchase Order'}
              </h2>
              <button
                type="button"
                onClick={handleCloseModal}
                className="text-slate-400 hover:text-slate-900"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Supplier
                  </label>
                  <select
                    value={formData.supplier}
                    onChange={(e) => setFormData({ ...formData, supplier: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                    required
                  >
                    <option>Select supplier</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Order Date
                  </label>
                  <input
                    type="date"
                    value={formData.purchase_date}
                    onChange={(e) => setFormData({ ...formData, purchase_date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Expected Delivery
                  </label>
                  <input
                    type="date"
                    value={formData.expected_delivery_date}
                    onChange={(e) => setFormData({ ...formData, expected_delivery_date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Payment Terms
                  </label>
                  <select
                    value={formData.payment_terms}
                    onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  >
                    <option>Net 30</option>
                    <option>Net 60</option>
                    <option>Due on Receipt</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Order Items
                </label>
                <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  <div className="grid grid-cols-12 gap-2 text-xs font-medium text-slate-500">
                    <div className="col-span-5">Product</div>
                    <div className="col-span-2">Quantity</div>
                    <div className="col-span-2">Unit Price</div>
                    <div className="col-span-2">Subtotal</div>
                    <div className="col-span-1"></div>
                  </div>
                  {formData.items.map((item, index) => (
                    <div key={`${item.product_id}-${index}`} className="grid grid-cols-12 gap-2">
                      <select
                        value={item.product_id}
                        onChange={(e) => handleItemChange(index, 'product_id', e.target.value)}
                        className="col-span-5 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm"
                      >
                        <option value="">Select product</option>
                        {products.map((product) => (
                          <option key={product.id} value={product.id}>
                            {product.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        placeholder="0"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, 'quantity', Number(e.target.value))}
                        className="col-span-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm"
                      />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={item.unit_cost}
                        onChange={(e) => handleItemChange(index, 'unit_cost', Number(e.target.value))}
                        className="col-span-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm"
                      />
                      <div className="col-span-2 flex items-center px-2 text-sm font-semibold text-slate-900">
                        ${(Number(item.quantity || 0) * Number(item.unit_cost || 0)).toFixed(2)}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(index)}
                        className="col-span-1 text-slate-400 hover:text-rose-600"
                      >
                        🗑️
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="mt-2 text-sm font-medium text-slate-600 hover:text-slate-900"
                  >
                    + Add Item
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  rows="2"
                  placeholder="Additional notes or instructions..."
                />
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                <div>
                  <p className="text-sm text-slate-500">Total Amount</p>
                  <p className="text-2xl font-semibold text-slate-900">${totalAmount.toFixed(2)}</p>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="rounded-xl border border-slate-200 px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
                  >
                    {editingId ? 'Update Order' : 'Create Order'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Purchases
