import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { salesAPI } from '../../services'

export const fetchSales = createAsyncThunk(
  'sales/fetchSales',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await salesAPI.getAll(params)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const createSale = createAsyncThunk(
  'sales/createSale',
  async (data, { rejectWithValue }) => {
    try {
      const response = await salesAPI.create(data)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const updateSale = createAsyncThunk(
  'sales/updateSale',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await salesAPI.update(id, data)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const deleteSale = createAsyncThunk(
  'sales/deleteSale',
  async (id, { rejectWithValue }) => {
    try {
      await salesAPI.delete(id)
      return id
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const fetchSalesStats = createAsyncThunk(
  'sales/fetchStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await salesAPI.getStats()
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

const initialState = {
  items: [],
  stats: {
    this_month: 0,
    pending_orders: 0,
    total_orders: 0,
    avg_order_value: 0,
  },
  loading: false,
  error: null,
}

const salesSlice = createSlice({
  name: 'sales',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSales.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchSales.fulfilled, (state, action) => {
        state.loading = false
        state.items = Array.isArray(action.payload) ? action.payload : action.payload.results || []
        state.error = null
      })
      .addCase(fetchSales.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(fetchSalesStats.fulfilled, (state, action) => {
        state.stats = action.payload
      })
      .addCase(createSale.fulfilled, (state) => {
        state.loading = false
      })
      .addCase(updateSale.fulfilled, (state) => {
        state.loading = false
      })
      .addCase(deleteSale.fulfilled, (state) => {
        state.loading = false
      })
  },
})

export const { clearError } = salesSlice.actions
export default salesSlice.reducer
