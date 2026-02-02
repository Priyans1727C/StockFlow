import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import axios from 'axios'

const API_BASE_URL = 'http://localhost:8000/api/v1'

const dashboardAPI = {
  getStats: async () => {
    const response = await axios.get(`${API_BASE_URL}/dashboard/stats/`)
    return response
  },
  getInventoryValue: async () => {
    const response = await axios.get(`${API_BASE_URL}/dashboard/inventory-value/`)
    return response
  },
  getInventoryStatus: async () => {
    const response = await axios.get(`${API_BASE_URL}/dashboard/inventory-status/`)
    return response
  },
  getRecentActivity: async () => {
    const response = await axios.get(`${API_BASE_URL}/dashboard/recent-activity/`)
    return response
  },
  getLowStockAlerts: async () => {
    const response = await axios.get(`${API_BASE_URL}/dashboard/low-stock-alerts/`)
    return response
  },
}

export const fetchDashboardStats = createAsyncThunk(
  'dashboard/fetchStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getStats()
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const fetchInventoryValue = createAsyncThunk(
  'dashboard/fetchInventoryValue',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getInventoryValue()
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const fetchInventoryStatus = createAsyncThunk(
  'dashboard/fetchInventoryStatus',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getInventoryStatus()
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const fetchRecentActivity = createAsyncThunk(
  'dashboard/fetchRecentActivity',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getRecentActivity()
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const fetchLowStockAlerts = createAsyncThunk(
  'dashboard/fetchLowStockAlerts',
  async (_, { rejectWithValue }) => {
    try {
      const response = await dashboardAPI.getLowStockAlerts()
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

const initialState = {
  stats: [
    { title: 'Total Products', value: 0, change: 0, trend: 'neutral' },
    { title: 'Low Stock Items', value: 0, change: 0, trend: 'neutral' },
    { title: 'Monthly Purchases', value: 0, change: 0, trend: 'neutral' },
    { title: 'Monthly Sales', value: 0, change: 0, trend: 'neutral' },
  ],
  inventoryValue: { total: 0, by_category: [] },
  inventoryStatus: [],
  recentActivity: [],
  lowStockAlerts: [],
  loading: false,
  error: null,
}

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchDashboardStats.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchDashboardStats.fulfilled, (state, action) => {
        state.loading = false
        state.stats = action.payload.stats || []
        state.error = null
      })
      .addCase(fetchDashboardStats.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(fetchInventoryValue.fulfilled, (state, action) => {
        state.inventoryValue = action.payload
      })
      .addCase(fetchInventoryStatus.fulfilled, (state, action) => {
        state.inventoryStatus = Array.isArray(action.payload)
          ? action.payload
          : action.payload.results || []
      })
      .addCase(fetchRecentActivity.fulfilled, (state, action) => {
        state.recentActivity = Array.isArray(action.payload)
          ? action.payload
          : action.payload.results || []
      })
      .addCase(fetchLowStockAlerts.fulfilled, (state, action) => {
        state.lowStockAlerts = Array.isArray(action.payload)
          ? action.payload
          : action.payload.results || []
      })
  },
})

export const { clearError } = dashboardSlice.actions
export default dashboardSlice.reducer
