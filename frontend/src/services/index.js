import api from './api'

// Products API
export const productsAPI = {
  getAll: (params) => api.get('/products/products/', { params }),
  getById: (id) => api.get(`/products/products/${id}/`),
  create: (data) => api.post('/products/products/', data),
  update: (id, data) => api.put(`/products/products/${id}/`, data),
  partialUpdate: (id, data) => api.patch(`/products/products/${id}/`, data),
  delete: (id) => api.delete(`/products/products/${id}/`),
  bulkDelete: (ids) => api.post('/products/products/bulk_delete/', { ids }),
  export: (params) => api.get('/products/products/export/', { params, responseType: 'blob' }),
  getStats: () => api.get('/products/products/stats/'),
  getLowStock: (params) => api.get('/products/products/low_stock/', { params }),
}

// Categories API
export const categoriesAPI = {
  getAll: (params) => api.get('/products/categories/', { params }),
  getById: (id) => api.get(`/products/categories/${id}/`),
  create: (data) => api.post('/products/categories/', data),
  update: (id, data) => api.put(`/products/categories/${id}/`, data),
  delete: (id) => api.delete(`/products/categories/${id}/`),
  getStats: () => api.get('/products/categories/stats/'),
}

// Brands API
export const brandsAPI = {
  getAll: (params) => api.get('/products/brands/', { params }),
  getById: (id) => api.get(`/products/brands/${id}/`),
  create: (data) => api.post('/products/brands/', data),
  update: (id, data) => api.put(`/products/brands/${id}/`, data),
  delete: (id) => api.delete(`/products/brands/${id}/`),
}

// Units API
export const unitsAPI = {
  getAll: (params) => api.get('/products/units/', { params }),
  getById: (id) => api.get(`/products/units/${id}/`),
  create: (data) => api.post('/products/units/', data),
  update: (id, data) => api.put(`/products/units/${id}/`, data),
  delete: (id) => api.delete(`/products/units/${id}/`),
}

// Suppliers API
export const suppliersAPI = {
  getAll: (params) => api.get('suppliers/suppliers/', { params }),
  getById: (id) => api.get(`suppliers/suppliers/${id}/`),
  create: (data) => api.post('suppliers/suppliers/', data),
  update: (id, data) => api.put(`suppliers/suppliers/${id}/`, data),
  delete: (id) => api.delete(`suppliers/suppliers/${id}/`),
}

// Purchases API
export const purchasesAPI = {
  getAll: (params) => api.get('purchases/purchases/', { params }),
  getById: (id) => api.get(`purchases/purchases/${id}/`),
  create: (data) => api.post('purchases/purchases/', data),
  update: (id, data) => api.put(`purchases/purchases/${id}/`, data),
  delete: (id) => api.delete(`purchases/purchases/${id}/`),
  receive: (id, data) => api.post(`purchases/purchases/${id}/receive/`, data),
  getStats: () => api.get('purchases/purchases/stats/'),
}

// Sales API
export const salesAPI = {
  getAll: (params) => api.get('sales/sales/', { params }),
  getById: (id) => api.get(`sales/sales/${id}/`),
  create: (data) => api.post('sales/sales/', data),
  update: (id, data) => api.put(`sales/sales/${id}/`, data),
  delete: (id) => api.delete(`sales/sales/${id}/`),
  markPaid: (id, data) => api.post(`sales/sales/${id}/mark_paid/`, data),
  getStats: () => api.get('sales/sales/stats/'),
}

// Users API
export const usersAPI = {
  getAll: (params) => api.get('/products/users/', { params }),
  getById: (id) => api.get(`/products/users/${id}/`),
  create: (data) => api.post('/products/users/register/', data),
  update: (id, data) => api.put(`/products/users/${id}/`, data),
  delete: (id) => api.delete(`/products/users/${id}/`),
}

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login/', credentials),
  logout: () => api.post('/auth/logout/'),
  register: (data) => api.post('/auth/register/', data),
  verifyEmail: (uidb64, token) => api.get(`/auth/verify_email/${uidb64}/${token}/`),
  forgotPassword: (data) => api.post('/auth/forgot-password/', data),
  resetPassword: (uidb64, token, data) =>
    api.post(`/auth/reset-password/${uidb64}/${token}/`, data),
  changePassword: (data) => api.post('/auth/change-password/', data),
  getProfile: () => api.get('/auth/me/'),
  updateProfile: (data) => api.put('/auth/me/', data),
}
