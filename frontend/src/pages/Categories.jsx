import { useState, useEffect, useCallback, useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import SectionCard from '../components/SectionCard.jsx'
import { useTopbar } from '../components/TopbarContext.jsx'
import {
  fetchCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../store/slices/categoriesSlice'
import { fetchCategoryStats } from '../store/slices/categoryStatsSlice'

function Categories() {
  const dispatch = useDispatch()
  const { setConfig } = useTopbar()
  const { items: categories, loading, error } = useSelector((state) => state.categories)
  const { stats: categoryStats } = useSelector((state) => state.categoryStats)
  
  const [showModal, setShowModal] = useState(false)
  const [editingCategory, setEditingCategory] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [formData, setFormData] = useState({
    name: '',
    description: '',
  })

  useEffect(() => {
    dispatch(fetchCategories())
    dispatch(fetchCategoryStats())
  }, [dispatch])

  const filteredCategories = categories.filter((category) =>
    category.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const stats = {
    totalCategories: categoryStats.total_categories || 0,
    totalProducts: categories.reduce((sum, cat) => sum + (cat.product_count || 0), 0),
    totalValue: `$${(categoryStats.total_value || 0).toFixed(2)}`,
    avgPerCategory: `$${(categoryStats.avg_value_per_category || 0).toFixed(2)}`,
  }

  const handleOpenModal = useCallback((category = null) => {
    if (category) {
      setEditingCategory(category)
      setFormData({
        name: category.name,
        description: category.description || '',
      })
    } else {
      setEditingCategory(null)
      setFormData({
        name: '',
        description: '',
      })
    }
    setShowModal(true)
  }, [])

  const handleCloseModal = useCallback(() => {
    setShowModal(false)
    setEditingCategory(null)
    setFormData({
      name: '',
      description: '',
    })
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      if (editingCategory) {
        await dispatch(updateCategory({ id: editingCategory.id, data: formData })).unwrap()
      } else {
        await dispatch(createCategory(formData)).unwrap()
      }
      handleCloseModal()
      dispatch(fetchCategories())
      dispatch(fetchCategoryStats())
    } catch (err) {
      console.error('Failed to save category:', err)
    }
  }

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this category?')) {
      try {
        await dispatch(deleteCategory(id)).unwrap()
        dispatch(fetchCategories())
        dispatch(fetchCategoryStats())
      } catch (err) {
        console.error('Failed to delete category:', err)
      }
    }
  }

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
  }

  const topbarConfig = useMemo(
    () => ({
      eyebrow: 'Catalog Organization',
      title: 'Categories',
      actions: (
        <button
          type="button"
          onClick={() => handleOpenModal()}
          className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800"
        >
          Add Category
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
          <p className="text-sm font-medium text-slate-500">Total Categories</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{stats.totalCategories}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Active Products</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{stats.totalProducts}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Total Value</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{stats.totalValue}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-medium text-slate-500">Avg per Category</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{stats.avgPerCategory}</p>
        </div>
      </div>

      <SectionCard title="Category Management">
        <div className="mb-4 flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="Search categories..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm text-slate-700 outline-none focus:border-slate-300 focus:bg-white"
          />
          <button
            type="button"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700"
          >
            Export
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <p className="text-slate-500">Loading categories...</p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <p className="text-slate-500">No categories found</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCategories.map((category) => (
              <div
                key={category.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-2xl">
                    📁
                  </div>
                  <div className="flex gap-2">
                    <button 
                      type="button" 
                      onClick={() => handleOpenModal(category)}
                      className="text-slate-400 hover:text-slate-900"
                    >
                      ✏️
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleDelete(category.id)}
                      className="text-slate-400 hover:text-rose-600"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{category.name}</h3>
                <p className="mt-1 text-sm text-slate-500">{category.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-xs text-slate-400">Products</p>
                    <p className="text-lg font-semibold text-slate-900">{category.product_count || 0}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-slate-400">Status</p>
                    <p className="text-lg font-semibold text-emerald-600">
                      {category.is_active ? 'Active' : 'Inactive'}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-slate-900">
                {editingCategory ? 'Edit Category' : 'Add New Category'}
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
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Category Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                  placeholder="Enter category name"
                />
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
                  placeholder="Category description..."
                />
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
                  {typeof error === 'string' ? error : 'Failed to save category. Please try again.'}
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
                  {loading ? 'Saving...' : editingCategory ? 'Update Category' : 'Add Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

export default Categories
