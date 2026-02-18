import { useState, useEffect, useCallback, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import SectionCard from '../components/SectionCard.jsx'
import { useTopbar } from '../components/TopbarContext.jsx'
import {
  fetchProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  setFilters,
} from '../store/slices/productsSlice'
import { fetchCategories } from '../store/slices/categoriesSlice'
import { fetchBrands } from '../store/slices/brandsSlice'
import { fetchUnits } from '../store/slices/unitsSlice'
import { fetchStats } from '../store/slices/statsSlice'

const productsData = [
  {
    id: 1,
    sku: 'PRD-2091',
    name: 'Wireless Barcode Scanner',
    brand: 'CoreSense',
    category: 'Equipment',
    price: 245.0,
    cost: 180.0,
    stock: 128,
    reorder: 40,
    status: 'InStock',
    image: '📦',
  },
  {
    id: 2,
    sku: 'PRD-2098',
    name: 'Thermal Label Roll 4x6',
    brand: 'PaperCo',
    category: 'Packaging',
    price: 12.5,
    cost: 8.0,
    stock: 18,
    reorder: 60,
    status: 'LowStock',
    image: '📄',
  },
  {
    id: 3,
    sku: 'PRD-2043',
    name: 'Warehouse Safety Gloves',
    brand: 'ShieldPro',
    category: 'Safety',
    price: 18.5,
    cost: 12.0,
    stock: 0,
    reorder: 120,
    status: 'OutOfStock',
    image: '🧤',
  },
  {
    id: 4,
    sku: 'PRD-2105',
    name: 'LED Aisle Light Kit',
    brand: 'LumenEdge',
    category: 'Facilities',
    price: 89.0,
    cost: 62.0,
    stock: 84,
    reorder: 30,
    status: 'InStock',
    image: '💡',
  },
  {
    id: 5,
    sku: 'PRD-2012',
    name: 'Pallet Jack 2T',
    brand: 'LiftMax',
    category: 'Equipment',
    price: 1850.0,
    cost: 1420.0,
    stock: 14,
    reorder: 10,
    status: 'LowStock',
    image: '🚛',
  },
]

const statusStyles = {
  InStock: 'bg-emerald-100 text-emerald-700',
  LowStock: 'bg-amber-100 text-amber-700',
  OutOfStock: 'bg-rose-100 text-rose-700',
}

function Products() {
  const dispatch = useDispatch()
  const { setConfig } = useTopbar()
  const { items: products, loading, error } = useSelector((state) => state.products)
  const { items: categories } = useSelector((state) => state.categories)
  const { items: brands } = useSelector((state) => state.brands)
  const { items: units } = useSelector((state) => state.units)
  const { stats } = useSelector((state) => state.stats)

  const [showModal, setShowModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [filter, setFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    sku: '',
    brand_id: '',
    category_id: '',
    unit_id: '',
    cost_price: '',
    selling_price: '',
    description: '',
    initial_stock: '',
  })

  useEffect(() => {
    dispatch(fetchProducts())
    dispatch(fetchCategories())
    dispatch(fetchBrands())
    dispatch(fetchUnits())
    dispatch(fetchStats())
  }, [dispatch])

  useEffect(() => {
    dispatch(setFilters({ search: searchTerm, status: filter }))
  }, [searchTerm, filter, dispatch])

  const filteredProducts = products.filter((product) => {
    const matchesFilter = filter === 'all' || product.status === filter
    const matchesSearch =
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase())
    return matchesFilter && matchesSearch
  })

  const handleOpenModal = useCallback((product = null) => {
    if (product) {
      setEditingProduct(product)
      setFormData({
        name: product.name,
        sku: product.sku,
        brand_id: product.brand_id || '',
        category_id: product.category_id || '',
        unit_id: product.unit_id || '',
        cost_price: product.cost_price,
        selling_price: product.selling_price,
        description: product.description || '',
        initial_stock: product.stock_quantity || 0,
      })
    } else {
      setEditingProduct(null)
      setFormData({
        name: '',
        sku: '',
        brand_id: '',
        category_id: '',
        unit_id: '',
        cost_price: '',
        selling_price: '',
        description: '',
        initial_stock: '',
      })
    }
    setShowModal(true)
  }, [])

  const handleCloseModal = useCallback(() => {
    setShowModal(false)
    setEditingProduct(null)
    setFormData({
      name: '',
      sku: '',
      brand_id: '',
      category_id: '',
      unit_id: '',
      cost_price: '',
      selling_price: '',
      description: '',
      initial_stock: '',
    })
  }, [])

  const topbarConfig = useMemo(
    () => ({
      eyebrow: 'Product Management',
      title: 'Products',
      actions: (
        <button
          type="button"
          onClick={() => handleOpenModal()}
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800"
        >
          Add Product
        </button>
      ),
    }),
    [handleOpenModal]
  )

  useEffect(() => {
    setConfig(topbarConfig)
  }, [setConfig, topbarConfig])

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingProduct) {
        await dispatch(updateProduct({ id: editingProduct.id, data: formData })).unwrap()
      } else {
        await dispatch(createProduct(formData)).unwrap()
      }
      handleCloseModal()
      // Refresh stats after product change
      dispatch(fetchStats())
      // Refresh products list to show updated data
      dispatch(fetchProducts())
    } catch (err) {
      console.error('Failed to save product:', err)
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this product?')) {
      try {
        await dispatch(deleteProduct(id)).unwrap()
        // Refresh stats after product deletion
        dispatch(fetchStats())
        // Refresh products list
        dispatch(fetchProducts())
      } catch (err) {
        console.error('Failed to delete product:', err)
      }
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  // Calculate stats from Redux backend data
  const pageStats = {
    totalProducts: stats.total_products || 0,
    totalCategories: categories.length,
    totalValue: (stats.total_value || 0).toFixed(2),
    lowStock: stats.low_stock || 0,
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Total Products</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{pageStats.totalProducts}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Categories</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{pageStats.totalCategories}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Total Value</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">${pageStats.totalValue}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Low Stock</p>
          <p className="mt-2 text-3xl font-semibold text-rose-600">{pageStats.lowStock}</p>
        </div>
      </div>

      <SectionCard title="Product Catalog">
        <div className="mb-4 flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="Search by name or SKU..."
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
            <option value="InStock">In Stock</option>
            <option value="LowStock">Low Stock</option>
            <option value="OutOfStock">Out of Stock</option>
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
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Stock</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-slate-500">
                    Loading products...
                  </td>
                </tr>
              ) : filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan="7" className="px-4 py-8 text-center text-slate-500">
                    No products found
                  </td>
                </tr>
              ) : (
                filteredProducts.map((product) => (
                  <tr key={product.id} className="bg-white">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-lg">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              className="h-full w-full rounded-xl object-cover"
                            />
                          ) : (
                            '📦'
                          )}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{product.name}</p>
                          <p className="text-xs text-slate-400">{product.brand_name || 'No Brand'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700">{product.sku}</td>
                    <td className="px-4 py-3 text-slate-600">{product.category_name || '-'}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      ${parseFloat(product.selling_price).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{product.stock_quantity || 0}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                          statusStyles[product.status || 'InStock']
                        }`}
                      >
                        {(product.status || 'InStock').replace(/([A-Z])/g, ' $1').trim()}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenModal(product)}
                          className="text-slate-500 hover:text-slate-900"
                        >
                          ✏️
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(product.id)}
                          className="text-slate-500 hover:text-rose-600"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </SectionCard>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">
                {editingProduct ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={handleCloseModal}
                className="text-slate-400 hover:text-slate-900"
              >
                ✕
              </button>
            </div>

            <form className="space-y-4" onSubmit={handleSubmit}>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Product Name
                  </label>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                    placeholder="Enter product name"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">SKU</label>
                  <input
                    type="text"
                    name="sku"
                    value={formData.sku}
                    onChange={handleInputChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                    placeholder="PRD-XXXX"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Brand</label>
                  <select
                    name="brand_id"
                    value={formData.brand_id}
                    onChange={handleInputChange}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  >
                    <option value="">Select brand</option>
                    {brands.map((brand) => (
                      <option key={brand.id} value={brand.id}>
                        {brand.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Category
                  </label>
                  <select
                    name="category_id"
                    value={formData.category_id}
                    onChange={handleInputChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  >
                    <option value="">Select category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Unit</label>
                  <select
                    name="unit_id"
                    value={formData.unit_id}
                    onChange={handleInputChange}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  >
                    <option value="">Select unit</option>
                    {units.map((unit) => (
                      <option key={unit.id} value={unit.id}>
                        {unit.name} ({unit.symbol})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Cost Price
                  </label>
                  <input
                    type="number"
                    name="cost_price"
                    value={formData.cost_price}
                    onChange={handleInputChange}
                    required
                    step="0.01"
                    min="0"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Selling Price
                  </label>
                  <input
                    type="number"
                    name="selling_price"
                    value={formData.selling_price}
                    onChange={handleInputChange}
                    required
                    step="0.01"
                    min="0"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">
                    Initial Stock
                  </label>
                  <input
                    type="number"
                    name="initial_stock"
                    value={formData.initial_stock}
                    onChange={handleInputChange}
                    step="1"
                    min="0"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                    placeholder="0"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Description
                </label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  rows="3"
                  placeholder="Product description..."
                />
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {typeof error === 'string' ? error : 'Failed to save product. Please try again.'}
                </div>
              )}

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
                  {loading ? 'Saving...' : editingProduct ? 'Update Product' : 'Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Products
