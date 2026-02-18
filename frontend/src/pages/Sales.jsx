import { useEffect, useState, useCallback, useMemo, useRef } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import SectionCard from '../components/SectionCard.jsx'
import { fetchSales, createSale, updateSale, deleteSale, fetchSalesStats } from '../store/slices/salesSlice'
import { fetchProducts } from '../store/slices/productsSlice'
import { useTopbar } from '../components/TopbarContext.jsx'

const statusStyles = {
  PENDING: 'bg-blue-100 text-blue-700',
  PROCESSING: 'bg-purple-100 text-purple-700',
  SHIPPED: 'bg-indigo-100 text-indigo-700',
  COMPLETED: 'bg-emerald-100 text-emerald-700',
  CANCELLED: 'bg-rose-100 text-rose-700',
  PAID: 'bg-emerald-100 text-emerald-700',
}

const paymentStyles = {
  CASH: 'bg-emerald-100 text-emerald-700',
  CARD: 'bg-blue-100 text-blue-700',
  CHECK: 'bg-amber-100 text-amber-700',
  BANK_TRANSFER: 'bg-slate-100 text-slate-700',
  PENDING: 'bg-amber-100 text-amber-700',
}

function Sales() {
  const dispatch = useDispatch()
  const { setConfig } = useTopbar()
  const { items: sales, stats, loading } = useSelector((state) => state.sales)
  const { items: products, loading: productsLoading } = useSelector((state) => state.products)
  
  const [showModal, setShowModal] = useState(false)
  const [scanOpen, setScanOpen] = useState(false)
  const [scanError, setScanError] = useState('')
  const [scanStatus, setScanStatus] = useState('')
  const [manualPayload, setManualPayload] = useState('')
  const [filter, setFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [editingSale, setEditingSale] = useState(null)
  const [formData, setFormData] = useState({
    customer_name: '',
    sale_date: new Date().toISOString().split('T')[0],
    delivery_date: '',
    payment_terms: 'Net 30',
    payment_mode: 'CASH',
    status: 'PAID',
    items: [],
    shipping_address: '',
    notes: '',
  })
  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const rafRef = useRef(null)
  const scanActiveRef = useRef(false)

  useEffect(() => {
    dispatch(fetchSales())
    dispatch(fetchSalesStats())
    dispatch(fetchProducts())
  }, [dispatch])

  useEffect(() => {
    // Ensure products are loaded when modal is opened
    if (showModal && products.length === 0) {
      dispatch(fetchProducts())
    }
  }, [showModal, products.length, dispatch])

  const handleOpenModal = useCallback((sale = null) => {
    if (sale) {
      setEditingSale(sale)
      setFormData({
        customer_name: sale.customer_name || '',
        sale_date: sale.sale_date || new Date().toISOString().split('T')[0],
        delivery_date: sale.delivery_date || '',
        payment_terms: sale.payment_terms || 'Net 30',
        payment_mode: sale.payment_mode || 'CASH',
        status: sale.status || 'PAID',
        items: sale.items || [],
        shipping_address: sale.shipping_address || '',
        notes: sale.notes || '',
      })
    } else {
      setEditingSale(null)
      setFormData({
        customer_name: '',
        sale_date: new Date().toISOString().split('T')[0],
        delivery_date: '',
        payment_terms: 'Net 30',
        payment_mode: 'CASH',
        status: 'PAID',
        items: [],
        shipping_address: '',
        notes: '',
      })
    }
    setShowModal(true)
  }, [])

  const handleCloseModal = useCallback(() => {
    setShowModal(false)
    setEditingSale(null)
    setFormData({
      customer_name: '',
      sale_date: new Date().toISOString().split('T')[0],
      delivery_date: '',
      payment_terms: 'Net 30',
      payment_mode: 'CASH',
      items: [],
      shipping_address: '',
      notes: '',
    })
  }, [])

  const applyReceiptPayload = useCallback(
    (payload) => {
      try {
        const data = JSON.parse(payload)
        if (!data || typeof data !== 'object') {
          throw new Error('invalid_payload')
        }

        const items = Array.isArray(data.items)
          ? data.items
              .map((item) => ({
                product_id: item.product_id || '',
                quantity: Number(item.quantity) || 1,
                unit_price: Number(item.unit_price || item.price) || 0,
              }))
              .filter((item) => item.product_id)
          : []

        if (items.length === 0) {
          setScanError('QR code has no sale items.')
          return false
        }

        setFormData((prev) => ({
          ...prev,
          customer_name: data.customer_name || '',
          sale_date: data.sale_date || prev.sale_date,
          delivery_date: data.delivery_date || prev.delivery_date,
          payment_terms: data.payment_terms || prev.payment_terms,
          payment_mode: data.payment_mode || prev.payment_mode,
          shipping_address: data.shipping_address || prev.shipping_address,
          notes: data.notes || prev.notes,
          items,
        }))
        setEditingSale(null)
        setShowModal(true)
        setScanError('')
        return true
      } catch (err) {
        setScanError('Invalid QR payload. Paste valid JSON from the receipt QR.')
        return false
      }
    },
    []
  )

  const startScanLoop = useCallback(
    (detector) => {
      if (!detector || !videoRef.current) return

      const scanLoop = async () => {
        if (!scanActiveRef.current || !videoRef.current) return

        try {
          const barcodes = await detector.detect(videoRef.current)
          if (barcodes.length > 0) {
            const rawValue = barcodes[0].rawValue || ''
            if (applyReceiptPayload(rawValue)) {
              setScanOpen(false)
              return
            }
          }
        } catch (err) {
          setScanError('Unable to read QR code. Try again.')
        }

        rafRef.current = requestAnimationFrame(scanLoop)
      }

      rafRef.current = requestAnimationFrame(scanLoop)
    },
    [applyReceiptPayload]
  )

  const startCamera = useCallback(
    async (detector) => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setScanError('Camera API not available in this browser.')
        return
      }

      if (streamRef.current) {
        startScanLoop(detector)
        return
      }

      setScanStatus('Starting camera...')

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        })

        streamRef.current = stream

        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.setAttribute('playsinline', 'true')
          await videoRef.current.play()
        }

        setScanStatus('Camera ready. Point at the receipt QR code.')
        startScanLoop(detector)
      } catch (err) {
        setScanError('Camera permission denied or unavailable.')
        setScanStatus('')
      }
    },
    [startScanLoop]
  )

  useEffect(() => {
    if (!scanOpen) return

    setScanError('')
    setScanStatus('')
    scanActiveRef.current = true

    const detector = 'BarcodeDetector' in window
      ? new window.BarcodeDetector({ formats: ['qr_code'] })
      : null

    if (!detector) {
      setScanError('QR scanning is not supported in this browser. Use paste instead.')
    }

    startCamera(detector)

    return () => {
      scanActiveRef.current = false
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current)
      }
      if (videoRef.current) {
        videoRef.current.pause()
        videoRef.current.srcObject = null
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
        streamRef.current = null
      }
    }
  }, [scanOpen, startCamera])

  const topbarConfig = useMemo(
    () => ({
      eyebrow: 'Order Management',
      title: 'Sales',
      actions: (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setScanOpen(true)}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-300"
          >
            Scan Receipt
          </button>
          <button
            type="button"
            onClick={() => handleOpenModal()}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800"
          >
            Create Sales Order
          </button>
        </div>
      ),
    }),
    [handleOpenModal]
  )

  useEffect(() => {
    setConfig(topbarConfig)
  }, [setConfig, topbarConfig])

  const handleAddItem = () => {
    setFormData({
      ...formData,
      items: [...formData.items, { product_id: '', quantity: 1, unit_price: 0 }],
    })
  }

  const handleRemoveItem = (index) => {
    setFormData({
      ...formData,
      items: formData.items.filter((_, i) => i !== index),
    })
  }

  const handleItemChange = (index, field, value) => {
    const updatedItems = [...formData.items]
    updatedItems[index] = { ...updatedItems[index], [field]: value }
    
    if (field === 'product_id' && value) {
      const selectedProduct = products.find(p => p.id === parseInt(value))
      if (selectedProduct) {
        updatedItems[index].unit_price = selectedProduct.selling_price || 0
      }
    }
    
    setFormData({ ...formData, items: updatedItems })
  }

  const calculateItemTotal = (quantity, unitPrice) => {
    return (parseFloat(quantity) || 0) * (parseFloat(unitPrice) || 0)
  }

  const calculateTotal = () => {
    return formData.items.reduce((sum, item) => sum + calculateItemTotal(item.quantity, item.unit_price), 0)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!formData.customer_name.trim()) {
      alert('Please enter customer name')
      return
    }
    
    if (formData.items.length === 0) {
      alert('Please add at least one item')
      return
    }

    const submitData = {
      customer_name: formData.customer_name,
      sale_date: formData.sale_date,
      delivery_date: formData.delivery_date,
      payment_terms: formData.payment_terms,
      payment_mode: formData.payment_mode,
      status: formData.status,
      items: formData.items,
      shipping_address: formData.shipping_address,
      notes: formData.notes,
      total_amount: calculateTotal(),
    }

    if (editingSale) {
      dispatch(updateSale({ id: editingSale.id, data: submitData }))
    } else {
      dispatch(createSale(submitData))
    }

    handleCloseModal()
    dispatch(fetchSales())
    dispatch(fetchSalesStats())
  }

  const handleDelete = (id) => {
    if (confirm('Are you sure you want to delete this sale?')) {
      dispatch(deleteSale(id))
      dispatch(fetchSales())
      dispatch(fetchSalesStats())
    }
  }

  const filteredSales = sales.filter((sale) => {
    const matchesFilter = filter === 'all' || sale.status === filter
    const matchesSearch =
      (sale.so_number || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (sale.customer_name || '').toLowerCase().includes(searchTerm.toLowerCase())
    return matchesFilter && matchesSearch
  })

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">This Month</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">
            ${(stats.this_month || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Pending Orders</p>
          <p className="mt-2 text-3xl font-semibold text-blue-600">{stats.pending_orders || 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Total Orders</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{stats.total_orders || 0}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Avg Order Value</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">
            ${(stats.avg_order_value || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}
          </p>
        </div>
      </div>

      <SectionCard title="Sales Orders">
        <div className="mb-4 flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="Search by SO number or customer..."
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
            <option value="PENDING">Pending</option>
            <option value="PROCESSING">Processing</option>
            <option value="SHIPPED">Shipped</option>
            <option value="COMPLETED">Completed</option>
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
                <th className="px-4 py-3">SO Number</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Items</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Payment</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredSales.map((sale) => (
                <tr key={sale.id} className="bg-white">
                  <td className="px-4 py-3 font-semibold text-slate-900">{sale.so_number || `SO-${sale.id}`}</td>
                  <td className="px-4 py-3 text-slate-700">{sale.customer_name}</td>
                  <td className="px-4 py-3 text-slate-600">{sale.sale_date || '-'}</td>
                  <td className="px-4 py-3 text-slate-600">{sale.items?.length || 0}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    ${(sale.total_amount || 0).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                        statusStyles[sale.status] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {sale.status || 'Unknown'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                        paymentStyles[sale.payment_mode] || 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {sale.payment_mode || 'Unknown'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenModal(sale)}
                        className="text-slate-500 hover:text-slate-900"
                      >
                        ✏️
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(sale.id)}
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
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-5 flex items-center justify-between sticky top-0 bg-white z-10">
              <h2 className="text-xl font-semibold text-slate-900">
                {editingSale ? 'Edit Sales Order' : 'Create Sales Order'}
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
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    value={formData.customer_name}
                    onChange={(e) => setFormData({ ...formData, customer_name: e.target.value })}
                    placeholder="Enter customer name"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Order Date
                  </label>
                  <input
                    type="date"
                    value={formData.sale_date}
                    onChange={(e) => setFormData({ ...formData, sale_date: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Delivery Date
                  </label>
                  <input
                    type="date"
                    value={formData.delivery_date}
                    onChange={(e) => setFormData({ ...formData, delivery_date: e.target.value })}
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
                    <option value="Net 30">Net 30</option>
                    <option value="Net 60">Net 60</option>
                    <option value="Due on Receipt">Due on Receipt</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Payment Mode
                </label>
                <select
                  value={formData.payment_mode}
                  onChange={(e) => setFormData({ ...formData, payment_mode: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                >
                  <option value="CASH">Cash</option>
                  <option value="CARD">Card</option>
                  <option value="CHECK">Check</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                >
                  <option value="PAID">Paid</option>
                  <option value="PENDING">Pending</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Order Items *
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
                    <div key={index} className="grid grid-cols-12 gap-2">
                      <select
                        value={item.product_id}
                        onChange={(e) => handleItemChange(index, 'product_id', e.target.value)}
                        className="col-span-5 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm"
                      >
                        <option value="">
                          {productsLoading ? 'Loading products...' : 'Select product'}
                        </option>
                        {Array.isArray(products) && products.map((product) => (
                          <option key={product.id} value={product.id}>
                            {product.name} {product.sku ? `(${product.sku})` : ''}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min="1"
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                        className="col-span-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={item.unit_price}
                        onChange={(e) => handleItemChange(index, 'unit_price', e.target.value)}
                        className="col-span-2 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm"
                      />
                      <div className="col-span-2 flex items-center px-2 text-sm font-semibold text-slate-900">
                        ${calculateItemTotal(item.quantity, item.unit_price).toFixed(2)}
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

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Shipping Address
                  </label>
                  <textarea
                    value={formData.shipping_address}
                    onChange={(e) => setFormData({ ...formData, shipping_address: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                    rows="2"
                    placeholder="Delivery address..."
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-sm font-medium text-slate-700">Notes</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                    rows="2"
                    placeholder="Special instructions..."
                  />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                <div>
                  <p className="text-sm text-slate-500">Total Amount</p>
                  <p className="text-2xl font-semibold text-slate-900">${calculateTotal().toFixed(2)}</p>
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
                    {loading ? 'Saving...' : editingSale ? 'Update Order' : 'Create Order'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {scanOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">Scan Receipt QR</h2>
              <button
                type="button"
                onClick={() => setScanOpen(false)}
                className="text-slate-400 hover:text-slate-900"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3">
                <div className="aspect-video w-full overflow-hidden rounded-xl bg-slate-200">
                  <video ref={videoRef} className="h-full w-full object-cover" muted />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>{scanStatus || 'Allow camera access and point at the receipt QR code.'}</span>
                  <button
                    type="button"
                    onClick={() => startCamera('BarcodeDetector' in window ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700"
                  >
                    Start camera
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <p className="text-sm font-medium text-slate-700">Or paste QR payload</p>
                <textarea
                  value={manualPayload}
                  onChange={(e) => setManualPayload(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  rows="4"
                  placeholder='{"customer_name":"...","items":[{"product_id":1,"quantity":2,"unit_price":10}]}'
                />
                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (applyReceiptPayload(manualPayload)) {
                        setScanOpen(false)
                      }
                    }}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
                  >
                    Use Payload
                  </button>
                </div>
              </div>

              {scanError ? (
                <p className="text-sm text-rose-600">{scanError}</p>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Sales
