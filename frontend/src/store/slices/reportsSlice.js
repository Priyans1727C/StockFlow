import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'

const API_BASE_URL = 'http://localhost:8000/api/v1'

// Create API instances for each report type
const reportsAPI = {
  getDashboard: async (params = {}) => {
    const response = await axios.get(`${API_BASE_URL}/reports/dashboard/`, { params })
    return response
  },
  getRevenueTrend: async (params = {}) => {
    const response = await axios.get(`${API_BASE_URL}/reports/revenue-trend/`, { params })
    return response
  },
  getPurchaseTrend: async (params = {}) => {
    const response = await axios.get(`${API_BASE_URL}/reports/purchase-trend/`, { params })
    return response
  },
  getTopProducts: async (params = {}) => {
    const response = await axios.get(`${API_BASE_URL}/reports/top-products/`, { params })
    return response
  },
  getTopSuppliers: async (params = {}) => {
    const response = await axios.get(`${API_BASE_URL}/reports/top-suppliers/`, { params })
    return response
  },
  getInventoryValuation: async (params = {}) => {
    const response = await axios.get(`${API_BASE_URL}/reports/inventory-valuation/`, { params })
    return response
  },
  getLowStockAlert: async (params = {}) => {
    const response = await axios.get(`${API_BASE_URL}/reports/low-stock-alert/`, { params })
    return response
  },
  getSalesPerformance: async (params = {}) => {
    const response = await axios.get(`${API_BASE_URL}/reports/sales-performance/`, { params })
    return response
  },
  getPurchaseHistory: async (params = {}) => {
    const response = await axios.get(`${API_BASE_URL}/reports/purchase-history/`, { params })
    return response
  },
}

export const fetchDashboard = createAsyncThunk(
  'reports/fetchDashboard',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await reportsAPI.getDashboard(params)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const fetchRevenueTrend = createAsyncThunk(
  'reports/fetchRevenueTrend',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await reportsAPI.getRevenueTrend(params)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const fetchPurchaseTrend = createAsyncThunk(
  'reports/fetchPurchaseTrend',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await reportsAPI.getPurchaseTrend(params)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const fetchTopProducts = createAsyncThunk(
  'reports/fetchTopProducts',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await reportsAPI.getTopProducts(params)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const fetchTopSuppliers = createAsyncThunk(
  'reports/fetchTopSuppliers',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await reportsAPI.getTopSuppliers(params)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const fetchInventoryValuation = createAsyncThunk(
  'reports/fetchInventoryValuation',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await reportsAPI.getInventoryValuation(params)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const fetchLowStockAlert = createAsyncThunk(
  'reports/fetchLowStockAlert',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await reportsAPI.getLowStockAlert(params)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const fetchSalesPerformance = createAsyncThunk(
  'reports/fetchSalesPerformance',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await reportsAPI.getSalesPerformance(params)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const fetchPurchaseHistory = createAsyncThunk(
  'reports/fetchPurchaseHistory',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await reportsAPI.getPurchaseHistory(params)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

const initialState = {
  dashboard: {
    revenue_mtd: 0,
    revenue_change: 0,
    expenses_mtd: 0,
    expenses_change: 0,
    profit_margin: 0,
    profit_margin_change: 0,
    inventory_turnover: 0,
    industry_avg: 0,
  },
  revenueTrend: [],
  purchaseTrend: [],
  topProducts: [],
  topSuppliers: [],
  inventoryValuation: [],
  lowStockAlert: [],
  salesPerformance: {},
  purchaseHistory: [],
  timeframe: 'last_30_days',
  loading: false,
  error: null,
}

const reportsSlice = createSlice({
  name: 'reports',
  initialState,
  reducers: {
    setTimeframe: (state, action) => {
      state.timeframe = action.payload
    },
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboard.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchDashboard.fulfilled, (state, action) => {
        state.loading = false
        state.dashboard = action.payload
        state.error = null
      })
      .addCase(fetchDashboard.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(fetchRevenueTrend.fulfilled, (state, action) => {
        state.revenueTrend = Array.isArray(action.payload) ? action.payload : action.payload.results || []
      })
      .addCase(fetchPurchaseTrend.fulfilled, (state, action) => {
        state.purchaseTrend = Array.isArray(action.payload) ? action.payload : action.payload.results || []
      })
      .addCase(fetchTopProducts.fulfilled, (state, action) => {
        state.topProducts = Array.isArray(action.payload) ? action.payload : action.payload.results || []
      })
      .addCase(fetchTopSuppliers.fulfilled, (state, action) => {
        state.topSuppliers = Array.isArray(action.payload) ? action.payload : action.payload.results || []
      })
      .addCase(fetchInventoryValuation.fulfilled, (state, action) => {
        state.inventoryValuation = Array.isArray(action.payload) ? action.payload : action.payload.results || []
      })
      .addCase(fetchLowStockAlert.fulfilled, (state, action) => {
        state.lowStockAlert = Array.isArray(action.payload) ? action.payload : action.payload.results || []
      })
      .addCase(fetchSalesPerformance.fulfilled, (state, action) => {
        state.salesPerformance = action.payload
      })
      .addCase(fetchPurchaseHistory.fulfilled, (state, action) => {
        state.purchaseHistory = Array.isArray(action.payload) ? action.payload : action.payload.results || []
      })
  },
})

export const { setTimeframe, clearError } = reportsSlice.actions
export default reportsSlice.reducer
