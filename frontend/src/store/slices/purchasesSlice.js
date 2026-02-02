import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { purchasesAPI } from '../../services'

export const fetchPurchases = createAsyncThunk(
  'purchases/fetchPurchases',
  async (params = {}, { rejectWithValue }) => {
    try {
      const response = await purchasesAPI.getAll(params)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const createPurchase = createAsyncThunk(
  'purchases/createPurchase',
  async (data, { rejectWithValue }) => {
    try {
      const response = await purchasesAPI.create(data)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const updatePurchase = createAsyncThunk(
  'purchases/updatePurchase',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await purchasesAPI.update(id, data)
      return response.data
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const deletePurchase = createAsyncThunk(
  'purchases/deletePurchase',
  async (id, { rejectWithValue }) => {
    try {
      await purchasesAPI.delete(id)
      return id
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message)
    }
  }
)

export const fetchPurchaseStats = createAsyncThunk(
  'purchases/fetchStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await purchasesAPI.getStats()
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

const purchasesSlice = createSlice({
  name: 'purchases',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPurchases.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchPurchases.fulfilled, (state, action) => {
        state.loading = false
        state.items = Array.isArray(action.payload) ? action.payload : action.payload.results || []
        state.error = null
      })
      .addCase(fetchPurchases.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
      .addCase(fetchPurchaseStats.fulfilled, (state, action) => {
        state.stats = action.payload
      })
      .addCase(createPurchase.fulfilled, (state) => {
        state.loading = false
      })
      .addCase(updatePurchase.fulfilled, (state) => {
        state.loading = false
      })
      .addCase(deletePurchase.fulfilled, (state) => {
        state.loading = false
      })
  },
})

export const { clearError } = purchasesSlice.actions
export default purchasesSlice.reducer
