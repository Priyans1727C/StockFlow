import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import { categoriesAPI } from '../../services'

export const fetchCategoryStats = createAsyncThunk(
  'categoryStats/fetchCategoryStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await categoriesAPI.getStats()
      return response.data
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.detail || 'Failed to fetch category stats'
      )
    }
  }
)

const initialState = {
  stats: {
    total_categories: 0,
    total_value: 0,
    avg_value_per_category: 0,
  },
  loading: false,
  error: null,
}

const categoryStatsSlice = createSlice({
  name: 'categoryStats',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCategoryStats.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchCategoryStats.fulfilled, (state, action) => {
        state.loading = false
        state.stats = action.payload
        state.error = null
      })
      .addCase(fetchCategoryStats.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload
      })
  },
})

export const { clearError } = categoryStatsSlice.actions
export default categoryStatsSlice.reducer
