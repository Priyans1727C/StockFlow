import { useState, useEffect, useCallback, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import SectionCard from '../components/SectionCard.jsx'
import { fetchSuppliers, createSupplier, updateSupplier, deleteSupplier } from '../store/slices/suppliersSlice'
import { useTopbar } from '../components/TopbarContext.jsx'

function Suppliers() {
  const dispatch = useDispatch()
  const { setConfig } = useTopbar()
  const { items: suppliers, loading } = useSelector((state) => state.suppliers)

  const [showModal, setShowModal] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filter, setFilter] = useState('all')
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState({
    name: '',
    contact_person: '',
    email: '',
    phone: '',
    website: '',
    address: '',
    notes: '',
  })

  useEffect(() => {
    dispatch(fetchSuppliers())
  }, [dispatch])

  const handleOpenModal = useCallback((supplier = null) => {
    if (supplier) {
      setEditingId(supplier.id)
      setFormData({
        name: supplier.name,
        contact_person: supplier.contact_person || '',
        email: supplier.email || '',
        phone: supplier.phone || '',
        website: supplier.website || '',
        address: supplier.address || '',
        notes: supplier.notes || '',
      })
    } else {
      setEditingId(null)
      setFormData({
        name: '',
        contact_person: '',
        email: '',
        phone: '',
        website: '',
        address: '',
        notes: '',
      })
    }
    setShowModal(true)
  }, [])

  const handleCloseModal = useCallback(() => {
    setShowModal(false)
    setEditingId(null)
    setFormData({
      name: '',
      contact_person: '',
      email: '',
      phone: '',
      website: '',
      address: '',
      notes: '',
    })
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!formData.name.trim()) return

    try {
      if (editingId) {
        await dispatch(updateSupplier({ id: editingId, data: formData }))
      } else {
        await dispatch(createSupplier(formData))
      }
      dispatch(fetchSuppliers())
      handleCloseModal()
    } catch (err) {
      console.error('Error saving supplier:', err)
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this supplier?')) {
      try {
        await dispatch(deleteSupplier(id))
        dispatch(fetchSuppliers())
      } catch (err) {
        console.error('Error deleting supplier:', err)
      }
    }
  }

  const filteredSuppliers = suppliers.filter((supplier) => {
    const matchesFilter = filter === 'all' || supplier.is_active === (filter === 'Active')
    const matchesSearch =
      supplier.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (supplier.contact_person && supplier.contact_person.toLowerCase().includes(searchTerm.toLowerCase()))
    return matchesFilter && matchesSearch
  })

  // Calculate stats
  const totalSuppliers = suppliers.length
  const activeSuppliers = suppliers.filter((s) => s.is_active).length
  const totalOrders = suppliers.reduce((sum, s) => sum + (s.total_orders || 0), 0)
  const totalSpent = suppliers.reduce((sum, s) => sum + (s.total_spent || 0), 0)

  const topbarConfig = useMemo(
    () => ({
      eyebrow: 'Vendor Management',
      title: 'Suppliers',
      actions: (
        <button
          type="button"
          onClick={() => handleOpenModal()}
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800"
        >
          Add Supplier
        </button>
      ),
    }),
    [handleOpenModal]
  )

  useEffect(() => {
    setConfig(topbarConfig)
  }, [setConfig, topbarConfig])

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Total Suppliers</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{totalSuppliers}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Active Suppliers</p>
          <p className="mt-2 text-3xl font-semibold text-emerald-600">{activeSuppliers}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Total Orders</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{totalOrders.toLocaleString()}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Total Spent</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">${(totalSpent / 1000000).toFixed(2)}M</p>
        </div>
      </div>

      <SectionCard title="Supplier Directory">
        <div className="mb-4 flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="Search suppliers..."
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
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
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
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Products</th>
                <th className="px-4 py-3">Orders</th>
                <th className="px-4 py-3">Total Value</th>
                <th className="px-4 py-3">Rating</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredSuppliers.map((supplier) => (
                <tr key={supplier.id} className="bg-white">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-slate-900">{supplier.name}</p>
                    <p className="text-xs text-slate-400">{supplier.email || 'N/A'}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-slate-700">{supplier.contact_person || 'N/A'}</p>
                    <p className="text-xs text-slate-400">{supplier.phone || 'N/A'}</p>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{supplier.product_count || 0}</td>
                  <td className="px-4 py-3 text-slate-600">{supplier.total_orders || 0}</td>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    ${((supplier.total_spent || 0) / 1000).toFixed(1)}K
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <span className="text-amber-500">⭐</span>
                      <span className="font-medium text-slate-700">{supplier.rating || 'N/A'}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                        supplier.is_active
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {supplier.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenModal(supplier)}
                        className="text-slate-500 hover:text-slate-900"
                      >
                        ✏️
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(supplier.id)}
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
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">
                {editingId ? 'Edit Supplier' : 'Add New Supplier'}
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
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Company Name
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  placeholder="Enter company name"
                  required
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    value={formData.contact_person}
                    onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                    placeholder="Full name"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                    placeholder="email@example.com"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Phone</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                    placeholder="+1 (555) 000-0000"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Website</label>
                  <input
                    type="url"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                    placeholder="https://example.com"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Address</label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  rows="2"
                  placeholder="Street address, city, state, ZIP"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  rows="2"
                  placeholder="Additional notes or terms..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4">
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
                  {editingId ? 'Update Supplier' : 'Add Supplier'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Suppliers
